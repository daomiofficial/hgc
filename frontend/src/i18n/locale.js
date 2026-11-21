/**
 * -------------------------------------------------------------------------
 * UI-Sprache (de/en)
 *
 * Die App spiegelt immer die Browsersprache. JavaScript kann
 * `navigator.language` nicht ändern; deshalb gibt es keinen eigenen
 * App-Override mehr. Die Sprache wird erst nach einem Browser-Reload
 * aktualisiert.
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
