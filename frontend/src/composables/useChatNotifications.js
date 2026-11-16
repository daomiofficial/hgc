/**
 * -------------------------------------------------------------------------
 * useChatNotifications
 *
 * Globale Benachrichtigung bei neuen Chat-Nachrichten.
 *
 * Ablauf:
 * - Ein einziger Realtime-Kanal hört auf INSERTs in `chat_messages`.
 * - Die RLS-Policy der Tabelle sorgt dafür, dass nur Nachrichten aus
 *   eigenen Konversationen ankommen.
 * - Bei aktivierter Einstellung und wenn HGC nicht im Fokus ist, wird
 *   eine OS-Benachrichtigung über den Service Worker gezeigt.
 *
 * Kein Web Push: Ist der Tab/Browser geschlossen, kommt nichts an.
 * -------------------------------------------------------------------------
 */

import {onBeforeUnmount, watch} from 'vue'

import {supabase} from '@/services/supabase'
import {useFriendsStore} from '@/stores/challenges/storeFriends'
import {useStoreConfig} from '@/stores/storeConfig'
import {
  sendBrowserNotification
} from '@/services/notifications/browserNotifications'

let channelSequence = 0

function isAppInBackground() {
  if (typeof document === 'undefined') {
    return false
  }

  return document.visibilityState !== 'visible' || !document.hasFocus()
}

export function useChatNotifications() {
  const friendsStore = useFriendsStore()
  const storeConfig = useStoreConfig()

  let channel = null

  function isEnabled() {
    return storeConfig.settings.chatMessageNotifications === true
  }

  function handleInsert(payload) {
    if (!isEnabled() || !isAppInBackground()) {
      return
    }

    const row = payload?.new

    if (!row?.id || !row.sender_id) {
      return
    }

    const currentUserId = friendsStore.session?.userId

    if (!currentUserId || row.sender_id === currentUserId) {
      return
    }

    const friend = friendsStore.friends.find(
      item => item.userId === row.sender_id
    )

    if (!friend) {
      return
    }

    const name = String(friend.displayName || '').trim() || 'Freund'

    void sendBrowserNotification({
      title: `Neue Nachricht von ${name}`,
      body: 'Du hast eine neue Chat-Nachricht.',
      tag: `hgc-chat-${row.conversation_id}`,
      icon: '/icons/icon-192x192.png',
      requireInteraction: false,
      renotify: true,
      vibrate: [100, 50, 100],
      data: {url: '/challenges'}
    })
  }

  function stop() {
    if (!channel) {
      return
    }

    void supabase.removeChannel(channel)
    channel = null
  }

  function start() {
    stop()

    const userId = friendsStore.session?.userId

    if (!isEnabled() || !userId) {
      return
    }

    channelSequence += 1

    const topic = [
      'hgc-chat-notify',
      userId,
      channelSequence
    ].join(':')

    channel = supabase
      .channel(topic)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'chat_messages'
        },
        payload => {
          handleInsert(payload)
        }
      )
      .subscribe(status => {
        if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          console.warn('[HGC Chat] Benachrichtigungs-Kanal:', status)
        }
      })
  }

  watch(
    [
      () => storeConfig.settings.chatMessageNotifications === true,
      () => friendsStore.session?.userId
    ],
    ([enabled, userId]) => {
      if (enabled && userId) {
        start()
      } else {
        stop()
      }
    },
    {immediate: true}
  )

  onBeforeUnmount(stop)
}
