/**
 * -------------------------------------------------------------------------
 * Challenge Realtime
 *
 * Beschreibung:
 * Abonniert Änderungen an den Challenge-Tabellen und meldet sie gebündelt
 * an den Store. Es werden bewusst keine Daten übertragen – nur ein Signal,
 * damit der Store die Übersicht per RPC frisch lädt.
 *
 * Der Kanal nutzt dieselbe Supabase-WebSocket-Verbindung wie andere
 * Realtime-Channels. RLS entscheidet, welche Änderungen der User sehen darf.
 * -------------------------------------------------------------------------
 */

import {supabase} from '@/services/supabase'

const CHANNEL_NAME = 'hgc-challenges-realtime'
const TABLES = [
  'challenges',
  'challenge_participants',
  'challenge_entries'
]
const DEFAULT_DEBOUNCE_MS = 400

let channel = null
let debounceTimer = null

/**
 * Startet den Realtime-Kanal, falls er noch nicht läuft.
 *
 * @param {Function} onChange Wird nach Änderungen (debounced) gerufen
 * @param {{debounceMs?: number}} [options] Debounce-Zeit
 */
export function startChallengeRealtime(
  onChange,
  {debounceMs = DEFAULT_DEBOUNCE_MS} = {}
) {
  if (channel !== null) {
    return
  }

  const notify = () => {
    if (debounceTimer) {
      clearTimeout(debounceTimer)
    }

    debounceTimer = setTimeout(() => {
      debounceTimer = null

      try {
        onChange()
      } catch (error) {
        console.warn('Challenge-Realtime-Handler fehlgeschlagen:', error)
      }
    }, debounceMs)
  }

  channel = supabase.channel(CHANNEL_NAME)

  const currentChannel = channel

  for (const table of TABLES) {
    channel.on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table
      },
      notify
    )
  }

  channel.subscribe(status => {
    if (status === 'CLOSED' && channel === currentChannel) {
      channel = null
    }

    if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
      console.warn(
        `Challenge-Realtime gestört (${status}) – ` +
        'der Refresh-Button bleibt als Fallback.'
      )
    }
  })
}

/**
 * Schließt den Kanal und verwirft ein eventuell laufendes Debounce.
 */
export function stopChallengeRealtime() {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }

  if (channel === null) {
    return
  }

  const closing = channel

  channel = null

  void supabase.removeChannel(closing)
}

/**
 * Ist der Kanal gerade offen?
 *
 * @returns {boolean}
 */
export function isChallengeRealtimeActive() {
  return channel !== null
}
