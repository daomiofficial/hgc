/**
 * -------------------------------------------------------------------------
 * Button-Stil für die Overlay-Buttons im Skilltree-Canvas
 *
 * Betrifft die kleinen Bedienelemente am Rand von Nodes und Verbindungen:
 * die vier Randbuttons am Skill-Node (3-Punkte, Node-Zoom, Auf-/Zuklappen)
 * sowie Kanten-Bubble, Header-, Karten- und Frame-Menüs.
 *
 * - `primary`: mit Rahmen. Am Skill-Node in der Rahmenfarbe des Nodes,
 *   bei den übrigen Overlays in der Primärfarbe.
 * - `soft`: ohne Rahmen, leicht transparenter Hintergrund.
 * -------------------------------------------------------------------------
 */

export const DEFAULT_OVERLAY_BUTTON_DESIGN = 'primary'

export const OVERLAY_BUTTON_DESIGNS = [
  {
    value: 'primary',
    label: 'Rand',
    caption: 'Mit Rahmen, in der Farbe des jeweiligen Elements.'
  },
  {
    value: 'soft',
    label: 'Weich',
    caption: 'Ohne Rahmen, leicht transparenter Hintergrund.'
  }
]

export const OVERLAY_BUTTON_DESIGN_IDS = OVERLAY_BUTTON_DESIGNS.map(
  design => design.value
)

/**
 * Normalisiert den gespeicherten Button-Stil.
 *
 * @param {*} value Rohwert
 * @returns {string} gültige ID
 */
export function normalizeOverlayButtonDesign(value) {
  return OVERLAY_BUTTON_DESIGN_IDS.includes(value)
    ? value
    : DEFAULT_OVERLAY_BUTTON_DESIGN
}
