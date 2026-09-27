// region EXPORT FUNCTIONS
/**
 * Get the global language as string
 * @returns {string} 'de' or 'en' depending on browser language
 */
export function getGlobalLanguage () {
  if (navigator.language.slice(0, 2) === 'de') {
    return 'de'
  } else {
    return 'en'
  }
}

// endregion
