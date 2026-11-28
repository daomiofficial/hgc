/**
 * -------------------------------------------------------------------------
 * Overlay-Layer
 *
 * Globale Messstelle für alle unten liegenden Overlays (Narrator, Audio-
 * Player, künftige Dialoge). Jeder `OverlayWrapper` meldet seine sichtbare
 * Höhe an; der größte offene Overlay bestimmt den Freiraum am Seitenende.
 *
 * Bewusst nur so viel Platz wie der tatsächlich offene Overlay braucht —
 * nicht die Summe aller Overlays (sie überlagern sich am unteren Rand).
 * -------------------------------------------------------------------------
 */

import {computed, reactive} from 'vue'

const heights = reactive(new Map())

let sequence = 0

/**
 * @returns {string} eindeutige Overlay-ID
 */
export function createOverlayId() {
  sequence += 1

  return `overlay-${sequence}`
}

/**
 * @param {string} id
 * @param {number} height sichtbare Höhe in px (0 = geschlossen)
 */
export function setOverlayHeight(id, height) {
  const value = Math.max(0, Math.ceil(Number(height) || 0))

  if (value > 0) {
    heights.set(id, value)
  } else {
    heights.delete(id)
  }
}

/**
 * @param {string} id
 */
export function removeOverlay(id) {
  heights.delete(id)
}

/** Höhe des größten offenen Overlays (px). */
export const overlayBottomSpace = computed(() => {
  let max = 0

  for (const value of heights.values()) {
    if (value > max) {
      max = value
    }
  }

  return max
})
