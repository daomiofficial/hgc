/**
 * -------------------------------------------------------------------------
 * Questline-Sounds
 *
 * Feste Sound-Dateien liegen unter `frontend/public/sounds/` und werden
 * als `/sounds/<datei>` ausgeliefert (dev + production, kein Build-Hash).
 *
 * Es gibt zwei getrennte Sound-Ebenen pro Questline:
 * - Next Dialog Sound: kurzer Sound beim Wechsel zum nächsten Text.
 * - Questline Background Music: Song, der während der Questline looped.
 *
 * Die `value`-Strings sind stabile Datenwerte. Wenn Dateien umbenannt
 * werden, hier den Pfad anpassen – alte gespeicherte Pfade werden beim
 * Laden verworfen (Config) bzw. ignoriert.
 * -------------------------------------------------------------------------
 */

export const DEFAULT_QUESTLINE_SOUND_VOLUME = 0.6

export const NEXT_BUTTON_SOUND_URL = '/sounds/RLG%20Next%20Button%20Sound.wav'
export const BACKGROUND_MUSIC_URL = '/sounds/Moments%20(RLG%20Intro).mp3'

export const QUESTLINE_NEXT_SOUND_OPTIONS = [
  {
    value: '',
    label: 'Aus (Default)',
    description: 'Kein Sound beim Wechsel zum nächsten Text.',
    icon: 'mdi-volume-off'
  },
  {
    value: NEXT_BUTTON_SOUND_URL,
    label: 'RLG Next Button',
    description: 'Kurzer Sound beim Wechsel zum nächsten Text (WAV).',
    icon: 'mdi-gesture-tap-button'
  }
]

export const QUESTLINE_BACKGROUND_MUSIC_OPTIONS = [
  {
    value: '',
    label: 'Aus (Default)',
    description: 'Keine Hintergrundmusik.',
    icon: 'mdi-volume-off'
  },
  {
    value: BACKGROUND_MUSIC_URL,
    label: 'RLG Moments',
    description: 'Song, der während der Questline im Hintergrund läuft (Loop).',
    icon: 'mdi-music-note'
  }
]

/**
 * Erlaubt leere Werte, root-relative Pfade (public/) und http(s)-URLs.
 * Alles andere wird verworfen, damit kein `javascript:` o. Ä. im
 * Audio-Element landet.
 */
export function normalizeQuestlineSoundUrl(value) {
  const trimmed = String(value || '').trim()

  if (!trimmed) {
    return ''
  }

  if (trimmed.startsWith('/')) {
    return trimmed
  }

  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed
  }

  return ''
}
