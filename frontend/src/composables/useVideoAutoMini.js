/**
 * Gemeinsame Auto-Mini-Konfiguration für Seiten-Player (Video Library und
 * Workout Builder).
 *
 * Beide Seiten markieren ihren Player-Slot mit `data-video-auto-mini-slot`.
 * Der Player dockt lokal in den Mini, sobald der Slot nur noch zu
 * <= 35 % sichtbar ist, und dockt ab > 35 % wieder aus. Schwellenwert,
 * Sperrfrist und Sichtbarkeits-Wächter leben hier zentral, damit beide
 * Seiten identisch reagieren.
 */

export const AUTO_MINI_VISIBLE_RATIO = 0.35
export const AUTO_MINI_SUPPRESS_MS = 2500
export const AUTO_MINI_SLOT_SELECTOR = '[data-video-auto-mini-slot]'

/**
 * Beobachtet den markierten Player-Slot. Meldet `onVisible`, sobald mehr als
 * `AUTO_MINI_VISIBLE_RATIO` sichtbar ist, sonst `onHidden`.
 *
 * @param {Element|null} playerElement
 * @param {{onVisible?: () => void, onHidden?: () => void}} handlers
 * @returns {IntersectionObserver|null}
 */
export function observeAutoMiniSlot(playerElement, {onVisible, onHidden} = {}) {
  if (!playerElement || typeof IntersectionObserver === 'undefined') {
    return null
  }

  const target = playerElement.closest(AUTO_MINI_SLOT_SELECTOR) || playerElement
  const thresholds = new Set([0, 1, AUTO_MINI_VISIBLE_RATIO])

  for (let step = 0; step <= 10; step++) {
    thresholds.add(step / 10)
  }

  const observer = new IntersectionObserver(entries => {
    const entry = entries[0]

    if (!entry) {
      return
    }

    if (entry.intersectionRatio > AUTO_MINI_VISIBLE_RATIO) {
      onVisible?.()
      return
    }

    onHidden?.()
  }, {
    threshold: [...thresholds].sort((a, b) => a - b)
  })

  observer.observe(target)

  return observer
}
