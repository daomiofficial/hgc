/**
 * -------------------------------------------------------------------------
 * Fokus-Stufen der Skill-Nodes
 *
 * Gespeichert werden die Werte 1–3 (3 = stärkster Fokus; so gewichtet auch
 * die Highlight-Logik). Angezeigt wird die Rangfolge: 1 = Primärer Fokus …
 * 3 = Beobachten, 0 = kein Fokus. Die Liste ist bewusst absteigend sortiert.
 * -------------------------------------------------------------------------
 */

export const FOCUS_TIER_OPTIONS = Object.freeze([
  {value: 3, label: 'Primärer Fokus'},
  {value: 2, label: 'Sekundärer Fokus'},
  {value: 1, label: 'Beobachten'},
  {value: 0, label: 'Kein Fokus'}
])

/**
 * Anzeige-Stufe: Primär = 1 … Beobachten = 3, kein Fokus = 0.
 *
 * @param {number} value gespeicherter Wert (0–3)
 * @returns {number}
 */
export function focusTierRank(value) {
  const tier = Number(value)

  return [1, 2, 3].includes(tier) ? 4 - tier : 0
}
