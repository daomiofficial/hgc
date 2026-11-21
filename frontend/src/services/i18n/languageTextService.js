/**
 * Auflösungsregel für user-eigene Sprachtexte:
 * User-Override → i18n → Kontext-Fallback.
 *
 * Der Override ist bewusst die erste Instanz: Er hängt an der stabilen
 * Entity-ID, nicht am i18n-Key. Neue oder geänderte i18n-Einträge können
 * einen bestehenden User-Text daher nicht überschreiben.
 */
export function resolveLanguageText({
  override = null,
  i18nValue = null,
  fallback = ''
} = {}) {
  const own = String(override ?? '').trim()

  if (own) {
    return own
  }

  const translated = String(i18nValue ?? '').trim()

  if (translated) {
    return translated
  }

  return String(fallback ?? '')
}
