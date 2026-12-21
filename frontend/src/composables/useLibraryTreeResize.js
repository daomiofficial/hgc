/**
 * Ziehbare Trennlinie zwischen Bibliotheks-Baum (links) und Liste (rechts).
 *
 * Modell wie in der Musikbibliothek:
 * - Auto-Breite = ein Drittel der Containerbreite
 * - im Schmal-Modus 140–420 px, im Breit-Modus bis halbe Containerbreite
 * - Wert wird pro Gerät in `hgc-config` gespeichert (0 = automatisch)
 */
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'

import {useStoreConfig} from '@/stores/storeConfig'

export function useLibraryTreeResize({
  widthKey,
  wideWidthKey,
  wideSettingKey
}) {
  // Grenzen: mind. 1/5 (20 %) und höchstens 1/2 (50 %) der Containerbreite.
  const MIN_RATIO = 0.2
  const MAX_RATIO = 0.5
  const FALLBACK_WIDTH = 800

  const configStore = useStoreConfig()

  const rootEl = ref(null)
  const containerWidth = ref(0)
  const resizing = ref(false)

  let observer = null
  let startX = 0
  let startWidth = 0

  const isWidePage = computed(
    () => configStore.settings[wideSettingKey] === true
  )

  const widthBasis = () => (
    containerWidth.value > 0 ? containerWidth.value : FALLBACK_WIDTH
  )

  const widthMin = computed(() => Math.round(widthBasis() * MIN_RATIO))

  const widthMax = computed(() => Math.max(
    widthMin.value,
    Math.round(widthBasis() * MAX_RATIO)
  ))

  function clampWidth(value) {
    const width = Math.round(Number(value))
    const safe = Number.isFinite(width) ? width : widthMin.value

    return Math.min(widthMax.value, Math.max(widthMin.value, safe))
  }

  function autoWidth() {
    return clampWidth(widthBasis() / 3)
  }

  function storedWidth() {
    const key = isWidePage.value ? wideWidthKey : widthKey
    const stored = Number(configStore.settings[key]) || 0

    return stored > 0 ? clampWidth(stored) : autoWidth()
  }

  const treeWidth = ref(storedWidth())

  function commitWidth() {
    const key = isWidePage.value ? wideWidthKey : widthKey
    configStore.settings[key] = treeWidth.value
    configStore.saveStore?.()
  }

  function handleMove(event) {
    if (!resizing.value) {
      return
    }

    treeWidth.value = clampWidth(
      startWidth + (event.clientX - startX)
    )
  }

  function stopResize() {
    if (!resizing.value) {
      return
    }

    resizing.value = false
    commitWidth()

    window.removeEventListener('pointermove', handleMove)
    window.removeEventListener('pointerup', stopResize)
    window.removeEventListener('pointercancel', stopResize)
  }

  function startResize(event) {
    if (event.pointerType === 'mouse' && event.button !== 0) {
      return
    }

    resizing.value = true
    startX = event.clientX
    startWidth = treeWidth.value

    window.addEventListener('pointermove', handleMove)
    window.addEventListener('pointerup', stopResize)
    window.addEventListener('pointercancel', stopResize)
  }

  function nudgeResize(step) {
    treeWidth.value = clampWidth(treeWidth.value + step)
    commitWidth()
  }

  function resetResize() {
    const key = isWidePage.value ? wideWidthKey : widthKey
    configStore.settings[key] = 0
    treeWidth.value = autoWidth()
    configStore.saveStore?.()
  }

  let windowObserver = null

  function measureViewport() {
    containerWidth.value = window.innerWidth || 0
  }

  onMounted(() => {
    if (rootEl.value && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(entries => {
        const width = Math.round(entries[0]?.contentRect?.width || 0)

        if (width > 0) {
          containerWidth.value = width
        }
      })

      observer.observe(rootEl.value)
      return
    }

    measureViewport()
    window.addEventListener('resize', measureViewport)
    windowObserver = measureViewport
  })

  onBeforeUnmount(() => {
    stopResize()
    observer?.disconnect()
    observer = null

    if (windowObserver) {
      window.removeEventListener('resize', windowObserver)
      windowObserver = null
    }
  })

  watch(
    [isWidePage, containerWidth],
    () => {
      if (resizing.value) {
        return
      }

      treeWidth.value = storedWidth()
    },
    {immediate: true}
  )

  return {
    rootEl,
    treeWidth,
    widthMin,
    widthMax,
    resizing,
    startResize,
    nudgeResize,
    resetResize
  }
}
