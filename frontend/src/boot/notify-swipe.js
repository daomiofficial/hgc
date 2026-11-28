/**
 * -------------------------------------------------------------------------
 * Notify-Swipe (Quasar Boot)
 *
 * Quasar-Notifications kennen von Haus aus kein Wisch-Gesture. Dieser Boot
 * hängt sich global an alle `.q-notification`-Elemente:
 *
 * - Maus: klicken + nach links/rechts ziehen.
 * - Touch: horizontal swipen.
 * - Ab ~70 px (oder kurzem, schnellem Wisch) fliegt die Notification zur
 *   Seite raus und wird über ihr `dismiss()`-Handle geschlossen.
 *
 * Vertikales Scrollen bleibt erlaubt (`touch-action: pan-y`).
 * -------------------------------------------------------------------------
 */

import {nextTick} from 'vue'
import {Notify} from 'quasar'

const START_DISTANCE = 8
const DISMISS_DISTANCE = 70
const FAST_SWIPE_DISTANCE = 24
const FAST_SWIPE_MS = 250
const FADE_DISTANCE = 240
const EXIT_MS = 170

// Noch nicht zugeordnete dismiss-Handles (Quasar liefert sie beim Create).
const pendingDismisses = []

/** Ordnet neue DOM-Knoten den zuletzt erzeugten dismiss-Handles zu. */
function bindDismissHandles() {
  if (!pendingDismisses.length) {
    return
  }

  const nodes = Array.from(document.querySelectorAll('.q-notification'))
    .filter(node => node.__hgcSwipeBound !== true)

  for (const node of nodes) {
    const dismiss = pendingDismisses.shift()

    if (!dismiss) {
      break
    }

    node.__hgcSwipeBound = true
    node.__hgcDismissNotification = dismiss
  }
}

/**
 * Ersetzt eine Create-Funktion (Notify.create bzw. $q.notify) durch eine
 * Variante, die das dismiss-Handle mitschneidet. Eigenschaften wie
 * `setDefaults`/`registerType` bleiben erhalten.
 *
 * @param {Object} target
 * @param {string} key
 */
function wrapNotifyCreate(target, key) {
  const original = target?.[key]

  if (typeof original !== 'function' || original.__hgcNotifyWrapped) {
    return
  }

  function createTrackedNotification(options) {
    const dismiss = original.call(target, options)

    pendingDismisses.push(dismiss)
    void nextTick(bindDismissHandles)

    return dismiss
  }

  createTrackedNotification.__hgcNotifyWrapped = true
  Object.assign(createTrackedNotification, original)

  target[key] = createTrackedNotification
}

export default function notifySwipeBoot({app}) {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return
  }

  // Beide Einstiegspunkte abdecken: `Notify.create` (direkt importiert) und
  // `$q.notify` (Options API / useQuasar()).
  const quasar = app?.config?.globalProperties?.$q

  if (quasar) {
    wrapNotifyCreate(quasar, 'notify')
  }

  wrapNotifyCreate(Notify, 'create')

  let drag = null
  let swallowClick = false

  function dismissElement(element) {
    const direction = element.__hgcSwipeDirection || 1

    element.style.transition = `transform ${EXIT_MS}ms ease, opacity ${EXIT_MS}ms ease`
    element.style.transform = `translateX(${direction * 120}%)`
    element.style.opacity = '0'

    window.setTimeout(() => {
      if (typeof element.__hgcDismissNotification === 'function') {
        element.__hgcDismissNotification()
      } else {
        element.remove()
      }
    }, EXIT_MS)
  }

  function resetElement(element) {
    element.classList.remove('hgc-notification--dragging')
    element.style.transition = `transform ${EXIT_MS}ms ease, opacity ${EXIT_MS}ms ease`
    element.style.transform = ''
    element.style.opacity = ''
  }

  function onPointerDown(event) {
    if (event.button !== undefined && event.button !== 0) {
      return
    }

    const target = event.target

    if (!(target instanceof Element)) {
      return
    }

    if (target.closest('button, a, input, textarea, select')) {
      return
    }

    const element = target.closest('.q-notification')

    if (!element) {
      return
    }

    drag = {
      element,
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startedAt: Date.now(),
      dx: 0,
      active: false
    }
  }

  function onPointerMove(event) {
    if (!drag || event.pointerId !== drag.pointerId) {
      return
    }

    // Maus-Taste zwischenzeitlich losgelassen (z. B. außerhalb des Fensters).
    if (event.pointerType === 'mouse' && event.buttons === 0) {
      finishDrag(event)
      return
    }

    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY

    if (!drag.active) {
      if (
        Math.abs(dx) < START_DISTANCE ||
        Math.abs(dx) < Math.abs(dy)
      ) {
        return
      }

      drag.active = true
      drag.element.classList.add('hgc-notification--dragging')
      drag.element.style.transition = 'none'
    }

    drag.dx = dx
    drag.element.style.transform = `translateX(${dx}px)`
    drag.element.style.opacity = String(
      Math.max(0.2, 1 - Math.abs(dx) / FADE_DISTANCE)
    )
  }

  function finishDrag(event) {
    if (!drag || (event && event.pointerId !== drag.pointerId)) {
      return
    }

    const {element, dx, active, startedAt} = drag

    drag = null

    if (!active) {
      return
    }

    swallowClick = true
    window.setTimeout(() => {
      swallowClick = false
    }, 0)

    const elapsed = Date.now() - startedAt
    const fastSwipe = Math.abs(dx) > FAST_SWIPE_DISTANCE && elapsed < FAST_SWIPE_MS

    if (Math.abs(dx) >= DISMISS_DISTANCE || fastSwipe) {
      element.__hgcSwipeDirection = dx < 0 ? -1 : 1
      element.classList.remove('hgc-notification--dragging')
      dismissElement(element)

      return
    }

    resetElement(element)
  }

  document.addEventListener('pointerdown', onPointerDown, true)
  document.addEventListener('pointermove', onPointerMove, true)
  document.addEventListener('pointerup', finishDrag, true)
  document.addEventListener('pointercancel', finishDrag, true)
  window.addEventListener('blur', () => finishDrag())

  // Nach einem Wisch keinen Klick auf darunterliegende Elemente auslösen.
  document.addEventListener('click', event => {
    if (!swallowClick) {
      return
    }

    swallowClick = false
    event.preventDefault()
    event.stopPropagation()
  }, true)
}
