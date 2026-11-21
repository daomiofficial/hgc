/**
 * -------------------------------------------------------------------------
 * Sleep-Tracking für Questline-Antworten
 *
 * Die Zustandsregel lebt im Sleep-Store (`trackEntry`). Dieses Composable
 * übersetzt das Ergebnis nur noch in die deutschen Rückmeldungen für
 * Narrator/Storyline.
 * -------------------------------------------------------------------------
 */

import {useStoreSleep} from '@/stores/RLG/storeSleep'

const TRACK_MESSAGES = {
  wake: {
    empty: 'Du bist bereits wach.',
    created: 'Aufwachen erfasst.',
    invalid: 'Aufwachen konnte nicht erfasst werden.'
  },
  sleep: {
    empty: 'Du schläfst bereits.',
    created: 'Schlafen erfasst.',
    invalid: 'Schlafen konnte nicht erfasst werden.'
  }
}

export function useSleepTracking() {
  const sleepStore = useStoreSleep()

  /**
   * Erfasst ein Sleep-Ereignis, wenn der Zustand es zulässt.
   *
   * @param {'wake'|'sleep'} kind
   * @returns {{tracked: boolean, kind: 'wake'|'sleep', entry: Object|null, message: string}}
   */
  function trackSleep(kind) {
    const normalizedKind = kind === 'wake' ? 'wake' : 'sleep'
    const messages = TRACK_MESSAGES[normalizedKind]
    const result = sleepStore.trackEntry(normalizedKind)

    return {
      tracked: Boolean(result.entry),
      kind: normalizedKind,
      entry: result.entry,
      reason: result.reason,
      message: result.entry
        ? messages.created
        : result.reason === 'invalid'
          ? messages.invalid
          : messages.empty
    }
  }

  return {
    sleepStore,
    trackSleep
  }
}
