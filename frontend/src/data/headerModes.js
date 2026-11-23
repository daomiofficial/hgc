/**
 * -------------------------------------------------------------------------
 * Header-Verhalten
 *
 * Zwei Zustände statt eines Booleans:
 *
 *   normal  Header ist sichtbar und lässt sich über die Chevron-Zugänge
 *           ausblenden (Header-Chevron, Settings-Zeile, 3-Dots-Menü,
 *           Pull-Geste). Keine Scroll-Logik.
 *   scroll  Wie `normal`, zusätzlich blendet Scrollen/Pannen ihn aus.
 *
 * Das frühere `auto` („Header ist von sich aus weg") ist entfallen: Der
 * Ausgangszustand „Header sichtbar" gilt immer, das Ausblenden ist eine
 * Handlung. Alte gespeicherte Werte (`auto`) fallen über `headerModeIds`
 * in `storeConfig` auf `normal` zurück – Storage-Keys und IDs werden nicht
 * umbenannt.
 *
 * Quelle für das Settings-Select und die Validierung im Config-Store.
 * -------------------------------------------------------------------------
 */

export const headerModes = [
  {
    id: 'normal',
    labelKey: 'settings.menu.headerModes.normal.label',
    captionKey: 'settings.menu.headerModes.normal.caption'
  },
  {
    id: 'scroll',
    labelKey: 'settings.menu.headerModes.scroll.label',
    captionKey: 'settings.menu.headerModes.scroll.caption'
  }
]

export const headerModeIds = headerModes.map(mode => mode.id)

/**
 * Liefert den Eintrag zu einer ID; unbekannte oder alte Werte (z. B. das
 * entfernte `auto`) fallen auf 'normal'. Der frühere Boolean
 * `revealLayoutHeader` wird im Config-Store separat migriert
 * (true → 'scroll').
 *
 * @param {string|null} value Gespeicherter Wert
 * @returns {Object} Eintrag aus headerModes
 */
export function resolveHeaderMode(value) {
  return headerModes.find(mode => mode.id === value) ?? headerModes[0]
}
