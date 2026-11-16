/**
 * -------------------------------------------------------------------------
 * useFriendChat
 *
 * Verbindet das Chatfenster mit Supabase: Schlüssel austauschen,
 * Konversation öffnen, Nachrichten ver-/entschlüsseln, History laden und
 * neue Nachrichten per Realtime empfangen.
 *
 * Die eigentliche Krypto liegt in services/challenges/chatCrypto.js.
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'

import {getSessionInfo} from '@/services/auth/session'
import {supabase} from '@/services/supabase'
import {
  CHAT_ENCRYPTION_ALGORITHM,
  decryptChatText,
  deriveChatKey,
  encryptChatText,
  publicKeyText
} from '@/services/challenges/chatCrypto'
import {
  BACKUP_MISMATCH,
  PASSPHRASE_CANCELLED,
  PASSPHRASE_INVALID,
  prepareChatIdentity
} from '@/services/challenges/chatIdentity'
import {
  getChatMessages,
  getFriendChatKey,
  getOrCreateChatConversation,
  markChatRead,
  publishChatKey,
  sendChatMessage
} from '@/services/challenges/chatApi'

const MESSAGE_PAGE_SIZE = 20
const MESSAGE_HISTORY_LIMIT = 100
const MAX_MESSAGE_LENGTH = 2000

/*
 * Fortlaufender Suffix für Realtime-Topics. `supabase.channel(topic)`
 * liefert bei gleichem Topic eine bereits abonnierte Instanz zurück;
 * ein weiteres `.on()` nach `.subscribe()` wirft dann
 * "cannot add postgres_changes callbacks ... after subscribe()".
 * Eindeutige Topics umgehen den Channel-Cache zuverlässig.
 */
let channelSequence = 0

export function useFriendChat() {
  const messages = ref([])
  const loading = ref(false)
  const loadingOlder = ref(false)
  const sending = ref(false)
  const error = ref('')
  const keyStatus = ref('idle')
  const hasMore = ref(false)

  let session = null
  let friend = null
  let identity = null
  let aesKey = null
  let conversationId = null
  let channel = null
  let generation = 0
  let visibilityHandler = null
  let lastReadMarkerAt = 0

  function resetState() {
    messages.value = []
    loading.value = false
    loadingOlder.value = false
    sending.value = false
    error.value = ''
    keyStatus.value = 'idle'
    hasMore.value = false
  }

  function isCurrent(token) {
    return token === generation
  }

  function isDocumentVisible() {
    return typeof document === 'undefined' ||
      document.visibilityState === 'visible'
  }

  /**
   * Setzt den serverseitigen Lesestand auf die zuletzt gesehene Nachricht.
   * Mehrere Realtime-Nachrichten in kurzer Folge werden gedrosselt.
   *
   * @param {boolean} force Ignoriert die Drosselung
   */
  function markConversationRead(force = false) {
    if (!conversationId) {
      return
    }

    const now = Date.now()

    if (!force && now - lastReadMarkerAt < 1000) {
      return
    }

    lastReadMarkerAt = now

    const latest = messages.value[messages.value.length - 1]

    void markChatRead(
      conversationId,
      latest?.createdAt || null
    ).catch(error => {
      console.warn('Chat-Lesestatus konnte nicht gespeichert werden:', error)
    })
  }

  function messageFromRow(row) {
    return {
      id: row.id,
      senderId: row.senderId ?? row.sender_id,
      createdAt: row.createdAt ?? row.created_at,
      ciphertext: row.ciphertext,
      iv: row.iv,
      alg: row.alg
    }
  }

  async function decryptRow(row) {
    const normalized = messageFromRow(row)
    const own = normalized.senderId === session?.userId

    try {
      const text = await decryptChatText(
        aesKey,
        normalized.ciphertext,
        normalized.iv
      )

      return {
        id: normalized.id,
        own,
        text,
        createdAt: normalized.createdAt,
        decryptFailed: false
      }
    } catch {
      return {
        id: normalized.id,
        own,
        text: 'Nachricht konnte nicht entschlüsselt werden.',
        createdAt: normalized.createdAt,
        decryptFailed: true
      }
    }
  }

  function sortMessages(list) {
    return [...list].sort((a, b) => {
      const diff = new Date(a.createdAt).getTime()
        - new Date(b.createdAt).getTime()

      if (diff !== 0) {
        return diff
      }

      return String(a.id).localeCompare(String(b.id))
    })
  }

  function insertMessage(message) {
    if (!message?.id) {
      return
    }

    if (messages.value.some(item => item.id === message.id)) {
      return
    }

    messages.value = sortMessages([...messages.value, message])
  }

  async function decryptRows(rows) {
    const decrypted = []

    for (const row of rows) {
      decrypted.push(await decryptRow(row))
    }

    return decrypted
  }

  async function loadLatest(token) {
    const rows = await getChatMessages(conversationId, {
      limit: MESSAGE_PAGE_SIZE
    })

    if (!isCurrent(token)) {
      return
    }

    const decrypted = await decryptRows(rows)

    if (!isCurrent(token)) {
      return
    }

    messages.value = sortMessages(decrypted)
    hasMore.value = rows.length === MESSAGE_PAGE_SIZE

    // Beim Öffnen gelten die geladenen Nachrichten als gelesen.
    markConversationRead(true)
  }

  async function loadOlderMessages() {
    if (
      !conversationId
      || !aesKey
      || loadingOlder.value
      || !hasMore.value
    ) {
      return 0
    }

    const first = messages.value[0]

    if (!first) {
      return 0
    }

    const token = generation

    loadingOlder.value = true

    try {
      const rows = await getChatMessages(conversationId, {
        before: first.createdAt,
        limit: MESSAGE_PAGE_SIZE
      })

      if (!isCurrent(token)) {
        return 0
      }

      if (rows.length === 0) {
        hasMore.value = false
        return 0
      }

      const decrypted = await decryptRows(rows)

      if (!isCurrent(token)) {
        return 0
      }

      const existing = new Set(messages.value.map(item => item.id))
      const older = decrypted.filter(item => !existing.has(item.id))
      const all = sortMessages([...older, ...messages.value])
      const trimmed = all.slice(-MESSAGE_HISTORY_LIMIT)

      messages.value = trimmed
      hasMore.value = rows.length === MESSAGE_PAGE_SIZE
        && trimmed.length < all.length

      return older.length
    } finally {
      if (isCurrent(token)) {
        loadingOlder.value = false
      }
    }
  }

  async function handleRealtimePayload(payload) {
    if (!aesKey || !session?.userId) {
      return
    }

    const row = payload?.new

    if (!row?.id) {
      return
    }

    const message = await decryptRow(row)

    insertMessage(message)

    // Nur als gelesen markieren, wenn der Chat wirklich sichtbar ist.
    if (isDocumentVisible()) {
      markConversationRead()
    }
  }

  function subscribeToMessages() {
    if (!conversationId || !session?.userId) {
      return
    }

    channelSequence += 1

    const topic = [
      'hgc-chat',
      conversationId,
      session.userId,
      channelSequence
    ].join(':')

    channel = supabase
      .channel(topic)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages',
          filter: `conversation_id=eq.${conversationId}`
        },
        payload => {
          void handleRealtimePayload(payload)
        }
      )
      .subscribe()
  }

  function disconnect() {
    generation += 1

    if (channel) {
      void supabase.removeChannel(channel)
      channel = null
    }

    if (visibilityHandler && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', visibilityHandler)
    }

    visibilityHandler = null
    lastReadMarkerAt = 0
    session = null
    friend = null
    identity = null
    aesKey = null
    conversationId = null

    resetState()
  }

  async function connect(targetFriend, options = {}) {
    disconnect()

    friend = targetFriend
    resetState()

    if (!friend?.userId) {
      keyStatus.value = 'error'
      error.value = 'Für diesen Freund fehlt die Nutzer-ID.'
      return
    }

    const token = generation
    loading.value = true
    keyStatus.value = 'preparing'

    try {
      const sessionInfo = await getSessionInfo()

      if (!isCurrent(token)) {
        return
      }

      if (!sessionInfo) {
        keyStatus.value = 'error'
        error.value = 'Bitte melde dich an, um zu chatten.'
        return
      }

      session = sessionInfo

      identity = await prepareChatIdentity(
        session.userId,
        options.requestPassphrase
      )

      if (!isCurrent(token)) {
        return
      }

      await publishChatKey(publicKeyText(identity))

      if (!isCurrent(token)) {
        return
      }

      const conversation = await getOrCreateChatConversation(friend.userId)

      if (!isCurrent(token)) {
        return
      }

      conversationId = conversation?.id ?? null

      if (!conversationId) {
        throw new Error('Konversation konnte nicht geöffnet werden.')
      }

      const friendPublicKey = await getFriendChatKey(friend.userId)

      if (!isCurrent(token)) {
        return
      }

      if (!friendPublicKey) {
        keyStatus.value = 'friend-key-missing'
        return
      }

      aesKey = await deriveChatKey(identity, friendPublicKey)

      if (!isCurrent(token)) {
        return
      }

      await loadLatest(token)

      if (!isCurrent(token)) {
        return
      }

      subscribeToMessages()

      if (typeof document !== 'undefined') {
        visibilityHandler = () => {
          if (isDocumentVisible()) {
            markConversationRead(true)
          }
        }

        document.addEventListener('visibilitychange', visibilityHandler)
      }

      keyStatus.value = 'ready'
    } catch (connectError) {
      if (!isCurrent(token)) {
        return
      }

      if (connectError?.code === PASSPHRASE_CANCELLED) {
        keyStatus.value = 'locked'
        error.value = ''
        return
      }

      if (connectError?.code === PASSPHRASE_INVALID) {
        keyStatus.value = 'locked'
        error.value = connectError.message
        return
      }

      if (connectError?.code === BACKUP_MISMATCH) {
        keyStatus.value = 'error'
        error.value = connectError.message
        return
      }

      console.error('Chat konnte nicht geöffnet werden:', connectError)
      keyStatus.value = 'error'
      error.value = connectError instanceof Error
        ? connectError.message
        : 'Chat konnte nicht geöffnet werden.'
    } finally {
      if (isCurrent(token)) {
        loading.value = false
      }
    }
  }

  async function send(text) {
    const value = String(text || '').trim().slice(0, MAX_MESSAGE_LENGTH)

    if (
      !value
      || !conversationId
      || !aesKey
      || sending.value
      || keyStatus.value !== 'ready'
    ) {
      return false
    }

    const token = generation

    sending.value = true
    error.value = ''

    try {
      const clientId = crypto.randomUUID()
      const encrypted = await encryptChatText(aesKey, value)
      const row = await sendChatMessage({
        conversationId,
        clientId,
        ciphertext: encrypted.ciphertext,
        iv: encrypted.iv,
        alg: CHAT_ENCRYPTION_ALGORITHM
      })

      if (!isCurrent(token)) {
        return false
      }

      const message = await decryptRow(row)

      insertMessage(message)

      return true
    } catch (sendError) {
      console.error('Nachricht konnte nicht gesendet werden:', sendError)
      error.value = sendError instanceof Error
        ? sendError.message
        : 'Nachricht konnte nicht gesendet werden.'
      return false
    } finally {
      sending.value = false
    }
  }

  return {
    messages,
    loading,
    loadingOlder,
    sending,
    error,
    keyStatus,
    hasMore,

    connect,
    disconnect,
    loadOlderMessages,
    send
  }
}
