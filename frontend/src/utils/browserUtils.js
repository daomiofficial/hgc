import {currentAppLocale} from '@/i18n/locale'

// region EXPORT FUNCTIONS
/**
 * Get the global language as string
 * @returns {string} 'de' or 'en' depending on the saved/browser language
 */
export function getGlobalLanguage () {
  return currentAppLocale.value === 'de' ? 'de' : 'en'
}

// endregion
