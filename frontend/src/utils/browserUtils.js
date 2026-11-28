import {currentAppLocale} from '@/i18n/locale'

// region EXPORT FUNCTIONS
/**
 * Get the global language as string
 * @returns {string} 'de' or 'en' depending on the saved/browser language
 */
export function getGlobalLanguage () {
  return currentAppLocale.value === 'de' ? 'de' : 'en'
}

/**
 * Ob F11 das Vollbild-Kürzel des Browsers ist.
 *
 * Chrome, Edge und Firefox nutzen F11 auf Windows und Linux. macOS nutzt
 * Ctrl+Cmd+F (bzw. den grünen Fenster-Button), mobil gibt es kein
 * Tastatur-Vollbild. Nur dort zeigen wir den „F11"-Hinweis.
 *
 * @returns {boolean}
 */
export function isF11FullscreenPlatform () {
  const ua = String(navigator.userAgent || '')
  const isApple = /Macintosh|Mac OS X|iPhone|iPad|iPod/i.test(ua)
  const isMobile = /Android|iPhone|iPad|iPod|Mobile/i.test(ua)

  return !isApple && !isMobile
}

// endregion
