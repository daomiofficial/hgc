/**
 * Kleine Helfer für das Springen zu aktiven Player-Einträgen in Bibliotheken.
 */

export function cssEscape(value) {
  const input = String(value ?? '')

  return typeof CSS !== 'undefined' && typeof CSS.escape === 'function'
    ? CSS.escape(input)
    : input.replace(/["\\]/g, '\\$&')
}

export function scrollLibraryRowIntoView(element, {block = 'center'} = {}) {
  if (!element || typeof element.scrollIntoView !== 'function') {
    return false
  }

  const reduceMotion = typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  element.scrollIntoView({
    block,
    inline: 'nearest',
    behavior: reduceMotion ? 'auto' : 'smooth'
  })

  return true
}
