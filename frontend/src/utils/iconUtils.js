/**
 * Helper für MDI-Icon-Namen in Nutzer-Eingaben.
 *
 * Akzeptiert `mdi-fire`, `mdi:fire`, `mdi fire` und `fire`; normalisiert
 * immer auf die Schreibweise `mdi-…`.
 */

export const MDI_LIBRARY_URL = 'https://pictogrammers.com/library/mdi/'

export function normalizeMdiIconName(value) {
  let name = String(value ?? '').trim().toLowerCase()

  if (!name) {
    return ''
  }

  name = name
    .replace(/^mdi[:\s]+/, '')
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')

  if (!name) {
    return ''
  }

  return name.startsWith('mdi-') ? name : `mdi-${name}`
}

export function normalizeMdiIconList(value, max = 24) {
  if (!Array.isArray(value)) {
    return []
  }

  const result = []

  for (const item of value) {
    const name = normalizeMdiIconName(item)

    if (name && !result.includes(name)) {
      result.push(name)
    }

    if (result.length >= max) {
      break
    }
  }

  return result
}

/**
 * Prüft zur Laufzeit, ob für den Namen eine MDI-Glyphe im Stylesheet
 * existiert. Das Icon-Font selbst muss dafür nicht geladen sein – die
 * `::before`-Regel ist bereits da, sobald das MDI-CSS eingebunden ist.
 */
export function isMdiIconAvailable(value) {
  const name = normalizeMdiIconName(value)

  if (!name) {
    return false
  }

  if (typeof document === 'undefined') {
    return true
  }

  const probe = document.createElement('i')
  probe.className = `mdi ${name}`
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText =
    'position:absolute;left:-9999px;top:-9999px;visibility:hidden;'
  document.body.appendChild(probe)

  const content = window.getComputedStyle(probe, '::before').content
  probe.remove()

  return Boolean(content) &&
    content !== 'none' &&
    content !== 'normal' &&
    content !== '""' &&
    content !== "''"
}
