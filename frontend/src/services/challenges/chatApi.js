/**
 * -------------------------------------------------------------------------
 * Chat API
 *
 * Kapselt die Supabase-RPCs für Schlüssel, Konversationen und Nachrichten.
 * Die Identität kommt serverseitig aus auth.uid(); User-IDs werden nur
 * dort übergeben, wo sie fachlich nötig sind (Freund/Konversation).
 * -------------------------------------------------------------------------
 */

import {supabase} from '@/services/supabase'
import {toFriendlyMessage} from '@/services/supabaseErrors'

const CHAT_ERROR_TEXT = {
  not_friends: 'Ihr seid noch keine Freunde.',
  not_participant: 'Du bist kein Teilnehmer dieser Konversation.',
  rate_limit: 'Zu viele Nachrichten in kurzer Zeit. Bitte kurz warten.',
  ciphertext_invalid: 'Die Nachricht ist ungültig oder zu lang.',
  iv_invalid: 'Die Verschlüsselungsdaten sind ungültig.',
  public_key_invalid: 'Der Chat-Schlüssel ist ungültig.',
  client_id_missing: 'Die Nachricht konnte nicht eindeutig zugeordnet werden.',
  message_not_saved: 'Die Nachricht konnte nicht gespeichert werden.',
  invalid_friend: 'Dieser Chatpartner ist ungültig.',
  chat_key_missing: 'Der Chat-Schlüssel fehlt. Bitte Chat neu öffnen.',
  backup_invalid: 'Das Chat-Backup ist ungültig.'
}

async function callRpc(name, args = {}) {
  const {data, error} = await supabase.rpc(name, args)

  if (error) {
    const key = String(error.message || '').trim()
    const message = CHAT_ERROR_TEXT[key] ?? toFriendlyMessage(error)
    const friendly = new Error(message)

    friendly.cause = error
    throw friendly
  }

  return data
}

function mapMessage(row) {
  if (!row) {
    return null
  }

  return {
    id: row.id,
    conversationId: row.conversation_id,
    senderId: row.sender_id,
    clientId: row.client_id,
    ciphertext: row.ciphertext,
    iv: row.iv,
    alg: row.alg,
    createdAt: row.created_at
  }
}

export async function publishChatKey(publicKeyText) {
  await callRpc('publish_chat_key', {
    p_public_key: publicKeyText
  })
}

/**
 * Passphrase-verschlüsseltes Backup des privaten Chat-Schlüssels.
 */
export async function publishChatKeyBackup({
  wrappedPrivateKey,
  wrapSalt,
  wrapIv,
  wrapIterations,
  publicKey
}) {
  await callRpc('publish_chat_key_backup', {
    p_wrapped_private_key: wrappedPrivateKey,
    p_wrap_salt: wrapSalt,
    p_wrap_iv: wrapIv,
    p_wrap_iterations: wrapIterations,
    p_public_key: publicKey
  })
}

/**
 * Eigenes Backup lesen. null, wenn noch keines existiert.
 */
export async function getMyChatKeyBackup() {
  const data = await callRpc('get_my_chat_key_backup')

  if (!data?.wrappedPrivateKey) {
    return null
  }

  return {
    publicKey: data.publicKey ?? '',
    backupPublicKey: data.backupPublicKey ?? '',
    wrappedPrivateKey: data.wrappedPrivateKey,
    wrapSalt: data.wrapSalt,
    wrapIv: data.wrapIv,
    wrapIterations: Number(data.wrapIterations) || 0,
    wrapAlg: data.wrapAlg ?? ''
  }
}

export async function getFriendChatKey(friendId) {
  return callRpc('get_friend_chat_key', {
    p_friend_id: friendId
  })
}

export async function getOrCreateChatConversation(friendId) {
  return callRpc('get_or_create_chat_conversation', {
    p_friend_id: friendId
  })
}

export async function getChatMessages(
  conversationId,
  {before = null, limit = 20} = {}
) {
  const rows = await callRpc('get_chat_messages', {
    p_conversation_id: conversationId,
    p_before: before,
    p_limit: limit
  })

  return (rows ?? []).map(mapMessage)
}

export async function sendChatMessage({
  conversationId,
  clientId,
  ciphertext,
  iv,
  alg
}) {
  const row = await callRpc('send_chat_message', {
    p_conversation_id: conversationId,
    p_client_id: clientId,
    p_ciphertext: ciphertext,
    p_iv: iv,
    p_alg: alg
  })

  return mapMessage(row)
}

/**
 * Eigenen Lesestand der Konversation setzen (für den Ungelesen-Badge).
 *
 * @param {string} conversationId Konversation
 * @param {string|null} readAt Zeitpunkt der zuletzt gesehenen Nachricht
 */
export async function markChatRead(conversationId, readAt = null) {
  await callRpc('mark_chat_read', {
    p_conversation_id: conversationId,
    p_read_at: readAt || new Date().toISOString()
  })
}
