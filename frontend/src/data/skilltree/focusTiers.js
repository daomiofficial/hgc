/**
 * -------------------------------------------------------------------------
 * Fokus-Stufen der Skill-Nodes
 *
 * Gespeichert werden die Werte 1–4 (4 = Hauptpfad; 3 = Primärer Fokus;
 * so gewichtet auch die Highlight-Logik). Angezeigt werden feste Kürzel:
 * Q = Hauptpfad, F1 = Primärer Fokus, F2 = Sekundärer Fokus,
 * F3 = Beobachten, 0 = kein Fokus. Die Liste ist bewusst absteigend sortiert.
 * -------------------------------------------------------------------------
 */

export const FOCUS_TIER_MAX = 4

export const FOCUS_TIER_OPTIONS = Object.freeze([
  {value: 4, label: 'Hauptpfad', badge: 'Q'},
  {value: 3, label: 'Primärer Fokus', badge: 'F1'},
  {value: 2, label: 'Sekundärer Fokus', badge: 'F2'},
  {value: 1, label: 'Beobachten', badge: 'F3'},
  {value: 0, label: 'Kein Fokus', badge: ''}
])

const FOCUS_TIER_VALUES = [1, 2, 3, 4]

export function normalizeFocusTier(value) {
  const tier = Number(value)

  return FOCUS_TIER_VALUES.includes(tier) ? tier : 0
}

/**
 * Anzeige-Stufe: Hauptpfad = 1 … Beobachten = 4, kein Fokus = 0.
 * Nur für Sortierung/Gewichtung – für die Anzeige `focusTierBadge` nutzen.
 *
 * @param {number} value gespeicherter Wert (0–4)
 * @returns {number}
 */
export function focusTierRank(value) {
  const tier = Number(value)

  return FOCUS_TIER_VALUES.includes(tier) ? 5 - tier : 0
}

export function focusTierBadge(value) {
  const tier = Number(value)

  return FOCUS_TIER_OPTIONS.find(
    option => option.value === tier
  )?.badge ?? ''
}

export function focusTierLabelFor(value) {
  const tier = Number(value)

  return FOCUS_TIER_OPTIONS.find(
    option => option.value === tier
  )?.label ?? ''
}
