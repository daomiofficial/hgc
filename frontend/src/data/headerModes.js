/**
 * -------------------------------------------------------------------------
 * Header-Verhalten
 *
 * Vier Richtlinien für die Header-Sichtbarkeit:
 *
 *   auto    Header folgt dem Vollbild: im Vollbild aus, sonst sichtbar.
 *           (Default; löst das frühere `normal` ab.)
 *   hidden  Header ist immer ausgeblendet – auch im Vollbild.
 *   pinned  Header ist immer sichtbar – auch im Vollbild.
 *   scroll  Header sichtbar; Scrollen/Pannen blendet aus, Chevron holt
 *           ihn zurück (bisheriges Verhalten).
 *
 * Storage-Key und IDs bleiben stabil; `normal` und das alte `auto`
 * („Header ist von sich aus weg") werden auf `auto` migriert.
 *
 * Quelle für das Settings-Select und die Validierung im Config-Store.
 * -------------------------------------------------------------------------
 */

export const headerModes = [
  {
    id: 'auto',
    labelKey: 'settings.menu.headerModes.auto.label',
    captionKey: 'settings.menu.headerModes.auto.caption'
  },
  {
    id: 'hidden',
    labelKey: 'settings.menu.headerModes.hidden.label',
    captionKey: 'settings.menu.headerModes.hidden.caption'
  },
  {
    id: 'pinned',
    labelKey: 'settings.menu.headerModes.pinned.label',
    captionKey: 'settings.menu.headerModes.pinned.caption'
  },
  {
    id: 'scroll',
    labelKey: 'settings.menu.headerModes.scroll.label',
    captionKey: 'settings.menu.headerModes.scroll.caption'
  }
]

export const headerModeIds = headerModes.map(mode => mode.id)

const LEGACY_MODE_MAP = {
  normal: 'auto'
}

/**
 * Liefert den Eintrag zu einer ID; unbekannte oder alte Werte fallen auf
 * `auto` (Default). `normal` wird auf `auto` abgebildet, der frühere
 * Boolean `revealLayoutHeader` wird im Config-Store separat migriert
 * (true → 'scroll').
 *
 * @param {string|null} value Gespeicherter Wert
 * @returns {Object} Eintrag aus headerModes
 */
export function resolveHeaderMode(value) {
  const id = LEGACY_MODE_MAP[value] ?? value

  return headerModes.find(mode => mode.id === id) ?? headerModes[0]
}

/**
 * Normalisiert einen gespeicherten Wert auf eine gültige Mode-ID.
 *
 * @param {string|null} value
 * @returns {string}
 */
export function normalizeHeaderModeId(value) {
  return resolveHeaderMode(value).id
}
