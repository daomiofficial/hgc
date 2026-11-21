/**
 * -------------------------------------------------------------------------
 * Sleep-Tracking für Questline-Antworten
 *
 * Kapselt das direkte Erfassen von „Aufwachen" und „Schlafen gehen", damit
 * Narrator, Storyline und Sleep-Modul dieselbe Zustandsprüfung verwenden.
 * Ein Eintrag wird nur angelegt, wenn er zum aktuellen Zustand passt.
 * -------------------------------------------------------------------------
 */

import {useStoreSleep} from '@/stores/RLG/storeSleep'

const TRACK_MESSAGES = {
  wake: {
    empty: 'Du bist bereits wach.',
    created: 'Aufwachen erfasst.'
  },
  sleep: {
    empty: 'Du schläfst bereits.',
    created: 'Schlafen erfasst.'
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
    const isAllowed = normalizedKind === 'wake'
      ? sleepStore.isSleeping
      : !sleepStore.isSleeping

    if (!isAllowed) {
      return {
        tracked: false,
        kind: normalizedKind,
        entry: null,
        message: messages.empty
      }
    }

    const entry = sleepStore.addEntry(normalizedKind)

    return {
      tracked: Boolean(entry),
      kind: normalizedKind,
      entry,
      message: entry ? messages.created : messages.empty
    }
  }

  return {
    sleepStore,
    trackSleep
  }
}
