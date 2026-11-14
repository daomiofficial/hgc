/**
 * -------------------------------------------------------------------------
 * Questline-Sounds
 *
 * Feste Sound-Dateien liegen unter `frontend/public/sounds/` und werden
 * als `/sounds/<datei>` ausgeliefert (dev + production, kein Build-Hash).
 *
 * Die `value`-Strings sind stabile Datenwerte. Wenn Dateien umbenannt
 * werden, hier den Pfad anpassen – alte gespeicherte Pfade werden beim
 * Laden verworfen (Config) bzw. ignoriert.
 * -------------------------------------------------------------------------
 */

export const DEFAULT_QUESTLINE_SOUND_VOLUME = 0.6

export const QUESTLINE_SOUND_OPTIONS = [
  {
    value: '',
    label: 'Aus (Default)',
    description: 'Kein Sound.',
    icon: 'mdi-volume-off'
  },
  {
    value: '/sounds/RLG%20Next%20Button%20Sound.wav',
    label: 'RLG Next Button',
    description: 'Kurzer Sound beim Wechsel zum nächsten Text (WAV).',
    icon: 'mdi-gesture-tap-button'
  },
  {
    value: '/sounds/Moments%20(RLG%20Intro).mp3',
    label: 'Moments (RLG Intro)',
    description: 'Intro-/Quest-Song beim Start einer Questline (optional als Loop).',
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

export function resolveQuestlineSound(value) {
  const normalized = normalizeQuestlineSoundUrl(value)

  return QUESTLINE_SOUND_OPTIONS.find(
    option => option.value === normalized
  ) ?? QUESTLINE_SOUND_OPTIONS[0]
}
