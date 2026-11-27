/**
 * -------------------------------------------------------------------------
 * Questline Narrator-Modi
 *
 * `default`  = klassische Textblase ohne Bild.
 * `narrator` = zusätzlich ein Charakterbild rechts neben der Textblase.
 *
 * Die `value`-Strings sind stabile Datenwerte und dürfen NICHT umbenannt
 * werden (gespeichert wird immer `value`). Labels, Beschreibungen und Icons
 * dürfen angepasst werden.
 * -------------------------------------------------------------------------
 */

export const DEFAULT_QUESTLINE_NARRATOR_MODE = 'default'

export const QUESTLINE_NARRATOR_MODES = [
  {
    value: 'default',
    label: 'Default (nur Textblase)',
    description: 'Einfache Sprechblase ohne Bild – nur der Text.',
    icon: 'mdi-message-text-outline'
  },
  {
    value: 'narrator',
    label: 'Narrator (Charakterbild)',
    description: 'Rechts erscheint ein Bild als der Charakter, der mit dir spricht.',
    icon: 'mdi-account-box-outline'
  }
]

export function normalizeQuestlineNarratorMode(value) {
  return value === 'narrator' ? 'narrator' : DEFAULT_QUESTLINE_NARRATOR_MODE
}

/**
 * Ergänzt fehlendes "https://" und trimmt. Leer bleibt leer.
 * Erlaubt sind http(s)-URLs, root-relative Pfade aus `public/`
 * (z. B. `/images/charakter.png`) und hochgeladene Data-URLs
 * (`data:image/…`, siehe Bild-Upload in den Storyline-Settings).
 */
export function normalizeNarratorImageUrl(value) {
  const trimmed = String(value || '').trim()

  if (!trimmed) {
    return ''
  }

  if (trimmed.startsWith('/')) {
    return trimmed
  }

  if (/^data:image\//i.test(trimmed)) {
    return trimmed
  }

  return /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`
}

export function isValidNarratorImageUrl(value) {
  const normalized = normalizeNarratorImageUrl(value)

  if (!normalized) {
    return false
  }

  if (normalized.startsWith('/')) {
    return true
  }

  if (/^data:image\//i.test(normalized)) {
    return true
  }

  try {
    const url = new URL(normalized)

    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}
