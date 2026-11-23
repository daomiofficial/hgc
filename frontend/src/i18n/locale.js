/**
 * -------------------------------------------------------------------------
 * UI-Sprache (de/en)
 *
 * Startwert ist immer die Browsersprache. Über das Sprachmenü im Header kann
 * sie für die laufende Sitzung umgestellt werden – bewusst OHNE Persistenz:
 * Beim nächsten Reload gilt wieder `navigator.language`.
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'

export const APP_LANGUAGES = [
  {
    value: 'de',
    label: 'Deutsch',
    flag: '🇩🇪'
  },
  {
    value: 'en',
    label: 'English',
    flag: '🇬🇧'
  }
]

function browserAppLocale() {
  if (typeof navigator === 'undefined') {
    return 'en'
  }

  return String(navigator.language || '').toLowerCase().startsWith('de')
    ? 'de'
    : 'en'
}

export function normalizeAppLocale(value) {
  return String(value || '').toLowerCase().startsWith('de') ? 'de' : 'en'
}

export const currentAppLocale = ref(browserAppLocale())
