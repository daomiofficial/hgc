/**
 * -------------------------------------------------------------------------
 * UI-Sprache (de/en)
 *
 * Die Sprache ist gerätespezifisch: Sie startet mit der Browsersprache und
 * wird nach einer bewussten Wahl unter `hgc-locale` gespeichert. Der
 * Vue-i18n-Store und `getGlobalLanguage()` lesen denselben Zustand, damit
 * UI-Texte und sprachabhängige Inhalte zusammenbleiben.
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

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

/**
 * Lädt die gespeicherte Sprache; ohne Eintrag bleibt die Browsersprache.
 */
export async function loadAppLocale() {
  let stored = null

  try {
    stored = await storageService.load(STORAGE_KEYS.locale)
  } catch (error) {
    console.error('Sprache konnte nicht geladen werden:', error)
  }

  const value = stored?.locale ?? stored
  const locale = value ? normalizeAppLocale(value) : browserAppLocale()

  currentAppLocale.value = locale

  return locale
}

export async function saveAppLocale(value) {
  const locale = normalizeAppLocale(value)

  currentAppLocale.value = locale

  try {
    await storageService.save(STORAGE_KEYS.locale, {locale})
  } catch (error) {
    console.error('Sprache konnte nicht gespeichert werden:', error)
  }

  return locale
}
