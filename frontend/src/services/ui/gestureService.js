/**
 * -------------------------------------------------------------------------
 * Gesture Service
 *
 * Erkennt „vergrößern“-Gesten auf einem Element und meldet sie einem
 * Controller (z. B. Mini-Player → Vollbild):
 *
 * - **Doppelklick / Doppel-Tap** (Maus oder Touch, 320 ms, ≤ 28 px Abstand)
 * - **Pinch-Zoom**: Trackpad als `Ctrl/⌘ + Wheel`, Touch als Zwei-Finger-
 *   Geste mit ≥ 1,25× Abstand
 *
 * Der Service kennt kein UI und keinen Player. Er ruft nur `controller.…`:
 * `isActive()` entscheidet, ob vergrößert oder verkleinert wird.
 *
 * Grenzen: Gesten innerhalb eines cross-origin iframes (YouTube) erreichen
 * das Dokument nicht – dort greift nur der Rahmen um den Player.
 * -------------------------------------------------------------------------
 */

const DOUBLE_TAP_MS = 320
const DOUBLE_TAP_DISTANCE = 28
const PINCH_WHEEL_THRESHOLD = 60
const PINCH_WHEEL_IDLE_MS = 240
const PINCH_COOLDOWN_MS = 700
const TOUCH_PINCH_SCALE = 1.25

// Doppelklicks auf Bedienelemente (Buttons, Slider) sind keine Geste.
const INTERACTIVE_SELECTOR = 'button, a, input, textarea, select, .q-btn, .q-slider'

function touchDistance(touches) {
  const [first, second] = touches

  return Math.hypot(
    first.clientX - second.clientX,
    first.clientY - second.clientY
  )
}

export const gestureService = {
  /**
   * Bindet Doppelklick/-Tap und Pinch an `element`.
   *
   * @param {HTMLElement} element
   * @param {{isActive?: Function, enlarge?: Function, shrink?: Function}} controller
   * @param {object} [options] Schwellen überschreiben (Tests/Feintuning).
   * @returns {Function} Abmelden (im `onBeforeUnmount` aufrufen).
   */
  bindFullscreenGesture(element, controller = {}, options = {}) {
    if (!element) {
      return () => {}
    }

    const doubleTapMs = options.doubleTapMs ?? DOUBLE_TAP_MS
    const doubleTapDistance = options.doubleTapDistance ?? DOUBLE_TAP_DISTANCE
    const pinchThreshold = options.pinchThreshold ?? PINCH_WHEEL_THRESHOLD
    const cooldownMs = options.cooldownMs ?? PINCH_COOLDOWN_MS
    const touchPinchScale = options.touchPinchScale ?? TOUCH_PINCH_SCALE

    let lastGestureAt = 0
    let pinchSum = 0
    let pinchTimer = null
    let lastTapAt = 0
    let lastTapX = 0
    let lastTapY = 0
    let touchStartDistance = 0

    function isActive() {
      return Boolean(controller.isActive?.())
    }

    // Eine Geste = ein Umschalten (Cooldown verhindert Dauerfeuer beim Pinch).
    function trigger() {
      if (Date.now() - lastGestureAt < cooldownMs) {
        return
      }

      lastGestureAt = Date.now()
      pinchSum = 0

      if (isActive()) {
        controller.shrink?.()
        return
      }

      controller.enlarge?.()
    }

    function handleDoubleClick(event) {
      if (event.target?.closest?.(INTERACTIVE_SELECTOR)) {
        return
      }

      event.preventDefault()
      trigger()
    }

    function handlePointerUp(event) {
      // Doppel-Tap/-Klick über Pointer-Events: greift auch dort, wo ein
      // `preventDefault()` im Drag-Handler den nativen `dblclick` schluckt
      // (z. B. die Kopfleiste des Mini-Players).
      if (event.target?.closest?.(INTERACTIVE_SELECTOR)) {
        return
      }

      const now = Date.now()
      const isDouble = now - lastTapAt <= doubleTapMs &&
        Math.hypot(event.clientX - lastTapX, event.clientY - lastTapY) <=
          doubleTapDistance

      lastTapAt = now
      lastTapX = event.clientX
      lastTapY = event.clientY

      if (isDouble) {
        lastTapAt = 0
        trigger()
      }
    }

    function handleWheel(event) {
      // Pinch auf dem Trackpad kommt als Ctrl/⌘ + Wheel.
      if (!event.ctrlKey && !event.metaKey) {
        return
      }

      // Browser-Zoom der Seite raushalten – die Geste gehört dem Controller.
      event.preventDefault()

      if (Date.now() - lastGestureAt < cooldownMs) {
        return
      }

      pinchSum += Math.abs(event.deltaY)

      clearTimeout(pinchTimer)
      pinchTimer = window.setTimeout(() => {
        pinchSum = 0
      }, PINCH_WHEEL_IDLE_MS)

      if (pinchSum >= pinchThreshold) {
        trigger()
      }
    }

    function handleTouchStart(event) {
      touchStartDistance = event.touches.length === 2
        ? touchDistance(event.touches)
        : 0
    }

    function handleTouchMove(event) {
      if (event.touches.length !== 2 || !touchStartDistance) {
        return
      }

      const scale = touchDistance(event.touches) / touchStartDistance

      if (scale < touchPinchScale) {
        return
      }

      event.preventDefault()
      touchStartDistance = 0
      trigger()
    }

    function handleTouchEnd() {
      touchStartDistance = 0
    }

    element.addEventListener('dblclick', handleDoubleClick)
    element.addEventListener('pointerup', handlePointerUp)
    element.addEventListener('wheel', handleWheel, {passive: false})
    element.addEventListener('touchstart', handleTouchStart, {passive: true})
    element.addEventListener('touchmove', handleTouchMove, {passive: false})
    element.addEventListener('touchend', handleTouchEnd, {passive: true})
    element.addEventListener('touchcancel', handleTouchEnd, {passive: true})

    return () => {
      clearTimeout(pinchTimer)

      element.removeEventListener('dblclick', handleDoubleClick)
      element.removeEventListener('pointerup', handlePointerUp)
      element.removeEventListener('wheel', handleWheel)
      element.removeEventListener('touchstart', handleTouchStart)
      element.removeEventListener('touchmove', handleTouchMove)
      element.removeEventListener('touchend', handleTouchEnd)
      element.removeEventListener('touchcancel', handleTouchEnd)
    }
  }
}
