import {computed, onBeforeUnmount, ref, unref} from 'vue'

/**
 * Einheitliche Node-Größenänderung (alle Skilltree-Node-Typen).
 *
 * - Startgröße: gespeicherte `data.size` oder die gemessene Node-Fläche.
 * - Maus-/Touch-Delta wird durch den Canvas-Zoom geteilt (1:1 zum Zeiger).
 * - Während des Ziehens nur lokal (`liveSize`); gespeichert wird beim
 *   Loslassen über `onEnd` (→ `updateNodeSize`, persistiert `data.size`).
 */

export const NODE_RESIZE_MIN_WIDTH = 120
export const NODE_RESIZE_MIN_HEIGHT = 96

function asValue(value) {
  return typeof value === 'function' ? value() : unref(value)
}

function clampSize(size, minWidth, minHeight) {
  return {
    width: Math.max(minWidth, Number(size?.width) || minWidth),
    height: Math.max(minHeight, Number(size?.height) || minHeight)
  }
}

export function nodeSizeFromData(data, minWidth = NODE_RESIZE_MIN_WIDTH, minHeight = NODE_RESIZE_MIN_HEIGHT) {
  const size = data?.size

  if (!size?.width || !size?.height) {
    return null
  }

  return {
    width: Math.max(minWidth, Number(size.width) || 0),
    height: Math.max(minHeight, Number(size.height) || 0)
  }
}

export function useNodeResize(options = {}) {
  const liveSize = ref(null)
  const resizing = ref(false)
  // Doppelklick-Zustand: zuletzt gesetzte User-Größe + „gerade zurückgesetzt“.
  const previousSize = ref(null)
  const atDefault = ref(false)
  let state = null

  const minWidth = () => Number(asValue(options.minWidth)) || NODE_RESIZE_MIN_WIDTH
  const minHeight = () => Number(asValue(options.minHeight)) || NODE_RESIZE_MIN_HEIGHT

  const storedSize = computed(() => {
    const stored = asValue(options.size)

    if (!stored?.width || !stored?.height) {
      return null
    }

    return clampSize(stored, minWidth(), minHeight())
  })

  function hasCustomSize() {
    if (options.hasCustomSize !== undefined) {
      return Boolean(asValue(options.hasCustomSize))
    }

    return Boolean(storedSize.value)
  }

  const currentSize = computed(() => liveSize.value ?? storedSize.value)

  // Kein `size` gespeichert → natürliche Größe (CSS) bleibt erhalten.
  const style = computed(() => {
    const size = currentSize.value

    if (!size) {
      return null
    }

    return {
      width: `${Math.round(size.width)}px`,
      height: `${Math.round(size.height)}px`,
      // CSS-Mindestgrößen (z. B. Skill 160 px) würden das Verkleinern
      // blockieren; die Grenzen kommen ausschließlich aus dem Service.
      minWidth: '0px',
      minHeight: '0px'
    }
  })

  function resolveStartSize() {
    const stored = storedSize.value

    if (stored) {
      return stored
    }

    const root = asValue(options.rootRef)
    const width = root?.offsetWidth
    const height = root?.offsetHeight

    if (!width || !height) {
      return null
    }

    return clampSize({width, height}, minWidth(), minHeight())
  }

  function startResize(event) {
    if (!asValue(options.enabled)) {
      return
    }

    const start = resolveStartSize()

    if (!start) {
      return
    }

    event?.preventDefault?.()
    event?.stopPropagation?.()

    const zoom = Number(asValue(options.zoom)) || 1

    state = {
      startX: event.clientX,
      startY: event.clientY,
      width: start.width,
      height: start.height,
      zoom: zoom > 0 ? zoom : 1
    }

    liveSize.value = {...start}
    resizing.value = true

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', stopResize, {once: true})
    window.addEventListener('pointercancel', stopResize, {once: true})
  }

  function handleMove(event) {
    if (!state) {
      return
    }

    liveSize.value = clampSize(
      {
        width: state.width + (event.clientX - state.startX) / state.zoom,
        height: state.height + (event.clientY - state.startY) / state.zoom
      },
      minWidth(),
      minHeight()
    )
  }

  function stopResize() {
    window.removeEventListener('pointermove', handleMove)

    if (state && liveSize.value) {
      const next = {
        width: Math.round(liveSize.value.width),
        height: Math.round(liveSize.value.height)
      }
      const changed = next.width !== Math.round(state.width) ||
        next.height !== Math.round(state.height)

      // Klick ohne Ziehen (z. B. erster Teil eines Doppelklicks) speichert
      // nichts – sonst entstünde aus einem reinen Klick eine User-Größe.
      if (changed) {
        atDefault.value = false
        previousSize.value = null
        options.onEnd?.(next)
      }
    }

    state = null
    liveSize.value = null
    resizing.value = false
  }

  /**
   * Doppelklick auf den Griff:
   * 1. User-Größe → Default (Größe wird gemerkt).
   * 2. Nochmal → gemerkte User-Größe zurück.
   * Ändert der Nutzer danach manuell, gilt wieder die neue User-Größe.
   */
  function toggleDefaultSize() {
    if (!asValue(options.enabled) || resizing.value) {
      return
    }

    if (hasCustomSize()) {
      previousSize.value = currentSize.value
        ? {...currentSize.value}
        : null
      atDefault.value = true
      liveSize.value = null
      options.onReset?.()

      return
    }

    if (atDefault.value && previousSize.value) {
      const restore = {...previousSize.value}

      atDefault.value = false
      previousSize.value = null
      options.onEnd?.(restore)
    }
  }

  onBeforeUnmount(() => {
    window.removeEventListener('pointermove', handleMove)
    window.removeEventListener('pointerup', stopResize)
    window.removeEventListener('pointercancel', stopResize)
  })

  return {
    currentSize,
    resizing,
    startResize,
    style,
    toggleDefaultSize
  }
}
