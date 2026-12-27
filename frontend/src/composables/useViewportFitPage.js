import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'

import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'
import {useStoreConfig} from '@/stores/storeConfig'

/**
 * Viewport-Fit für Seiten mit App-Header und Overlay-Leisten (z. B. `/music`,
 * Library-Seiten): misst den Seiten-Offset in `pageTop` und stellt ihn als
 * CSS-Variable bereit. Die Seiten-CSS nutzt
 * `height: calc(100dvh - var(--viewport-fit-top, 84px))`; Wrapper-Padding
 * (inkl. Audio-Player-Freiraum) bleibt dadurch innerhalb des Viewports.
 *
 * `null` = noch nicht gemessen (Fallback 84 px), `0` = Header hidden gültig.
 */
export function useViewportFitPage({cssVar = '--viewport-fit-top'} = {}) {
  const layoutHeaderStore = useLayoutHeaderStore()
  const storeConfig = useStoreConfig()

  const headerVisible = computed(() => layoutHeaderStore.headerVisible)
  const isFullscreen = computed(() => storeConfig.fullscreen)

  const pageRef = ref(null)
  const pageTop = ref(null)
  let measureFrame = null
  const measureTimers = new Set()

  const pageStyle = computed(() => ({
    [cssVar]: `${pageTop.value ?? 84}px`
  }))

  function measurePageTop() {
    const element = pageRef.value?.$el ?? pageRef.value
    const top = element?.getBoundingClientRect?.().top

    if (Number.isFinite(top)) {
      const nextTop = Math.max(0, Math.round(top + window.scrollY))

      if (nextTop !== pageTop.value) {
        pageTop.value = nextTop
      }
    }
  }

  // Header-Blende (0.3 s max-height-Transition) und QLayout-Padding
  // aktualisieren zeitversetzt – deshalb über einige Frames/Verzögerungen
  // nachmessen.
  function scheduleMeasurePageTop() {
    if (measureFrame) {
      cancelAnimationFrame(measureFrame)
    }

    for (const timer of measureTimers) {
      clearTimeout(timer)
    }
    measureTimers.clear()

    measureFrame = requestAnimationFrame(() => {
      measureFrame = null
      measurePageTop()
      measureFrame = requestAnimationFrame(() => {
        measureFrame = null
        measurePageTop()
      })
    })

    for (const delay of [80, 220, 380]) {
      const timer = window.setTimeout(() => {
        measureTimers.delete(timer)
        measurePageTop()
      }, delay)
      measureTimers.add(timer)
    }
  }

  watch(headerVisible, async () => {
    await nextTick()
    scheduleMeasurePageTop()
  })

  watch(isFullscreen, async () => {
    await nextTick()
    scheduleMeasurePageTop()
  })

  onMounted(() => {
    measurePageTop()
    scheduleMeasurePageTop()
    // Header-/Layout-Höhe ändert sich beim Resize ggf. erst nach dem Event:
    // deshalb wie bei Header-Blende zeitversetzt nachmessen.
    window.addEventListener('resize', scheduleMeasurePageTop)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', scheduleMeasurePageTop)

    if (measureFrame) {
      cancelAnimationFrame(measureFrame)
      measureFrame = null
    }

    for (const timer of measureTimers) {
      clearTimeout(timer)
    }

    measureTimers.clear()
  })

  return {
    pageRef,
    pageStyle,
    pageTop,
    measurePageTop,
    scheduleMeasurePageTop,
    headerVisible,
    isFullscreen
  }
}
