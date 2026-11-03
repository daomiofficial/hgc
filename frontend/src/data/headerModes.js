/**
 * -------------------------------------------------------------------------
 * Header-Verhalten
 *
 * Drei Zustände statt eines Booleans:
 *
 *   normal  Header bleibt immer sichtbar. Keine Ausblend-Logik.
 *   scroll  Scrollen/Pannen blendet aus; zurück per Chevron/Pull-Geste.
 *   auto    Header ist von sich aus weg (kein Scroll nötig). Keine
 *           Scroll-Logik: nur die Chevron-Zugänge holen ihn zurück.
 *
 * Quelle für das Settings-Select und die Validierung im Config-Store.
 * -------------------------------------------------------------------------
 */

export const headerModes = [
  {
    id: 'normal',
    label: 'Normal',
    caption: 'Header bleibt immer sichtbar'
  },
  {
    id: 'scroll',
    label: 'Beim Scrollen ausblenden',
    caption: 'Scrollen blendet aus, Chevron holt zurück'
  },
  {
    id: 'auto',
    label: 'Automatisch ausblenden',
    caption: 'Ohne Scroll-Logik, nur über Chevron'
  }
]

export const headerModeIds = headerModes.map(mode => mode.id)

/**
 * Liefert den Eintrag zu einer ID; unbekannte oder alte Werte fallen auf
 * 'normal'. Der frühere Boolean `revealLayoutHeader` wird in den Stores
 * separat migriert (true → 'scroll').
 *
 * @param {string|null} value Gespeicherter Wert
 * @returns {Object} Eintrag aus headerModes
 */
export function resolveHeaderMode(value) {
  return headerModes.find(mode => mode.id === value) ?? headerModes[0]
}
