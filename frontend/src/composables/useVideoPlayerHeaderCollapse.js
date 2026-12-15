/**
 * Video Library: blendet den globalen MainLayout-Header aus, sobald der
 * Videoplayer beim Scrollen die Header-Unterkante erreicht. Beim Hochscrollen
 * zur Liste erscheint der Header mit einer Hysterese wieder, damit an der
 * Grenze kein Flackern entsteht.
 *
 * Breakpoint: Player-Oberkante <= gemessene Header-Höhe (dynamisch, Desktop/
 * Mobil). Reveal-Puffer: 60 % der Header-Höhe, mindestens 32 px.
 */

import {onBeforeUnmount, onMounted, watch} from 'vue'

import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'

const HEADER_HIT_TOLERANCE_PX = 1
const REVEAL_MIN_BUFFER_PX = 32
const REVEAL_BUFFER_RATIO = 0.6
// Header-Transition (max-height/transform 0.3 s) abwarten, bevor erneut
// eingeklappt wird. Sonst würde der Player während des Aufklappens noch
// unter der Header-Kante liegen und der Header sofort wieder zuschnappen.
const REVEAL_SETTLE_MS = 360

export function useVideoPlayerHeaderCollapse(playerSlotRef) {
  const headerStore = useLayoutHeaderStore()

  let frame = 0
  let headerHeight = 0
  let hiddenByPage = false
  let resizeObserver = null
  let revealGuardUntil = 0
  let revealGuardTimer = null

  function measureHeaderHeight() {
    if (typeof document === 'undefined') {
      return headerHeight
    }

    const header = document.querySelector('.q-header')

    if (!header) {
      return headerHeight
    }

    const toolbar = header.querySelector('.layout-header-toolbar')
    const measured = Math.max(
      header.getBoundingClientRect().height || 0,
      toolbar?.offsetHeight || 0
    )

    if (measured > 0) {
      headerHeight = measured
    }

    return headerHeight
  }

  function clearRevealGuard() {
    revealGuardUntil = 0
    clearTimeout(revealGuardTimer)
    revealGuardTimer = null
  }

  function armRevealGuard() {
    clearRevealGuard()
    revealGuardUntil = Date.now() + REVEAL_SETTLE_MS
    revealGuardTimer = setTimeout(() => {
      revealGuardTimer = null
      revealGuardUntil = 0
      schedule()
    }, REVEAL_SETTLE_MS)
  }

  function restoreHeader() {
    clearRevealGuard()

    if (!hiddenByPage) {
      return
    }

    hiddenByPage = false
    headerStore.revealHeader()
  }

  function evaluate() {
    frame = 0

    const slot = playerSlotRef.value
    const mode = headerStore.currentMode()

    if (!slot || mode === 'hidden' || mode === 'pinned') {
      if (hiddenByPage && headerStore.headerVisible) {
        hiddenByPage = false
      }

      return
    }

    const measuredHeader = measureHeaderHeight()

    if (measuredHeader <= 0) {
      return
    }

    const playerTop = slot.getBoundingClientRect().top

    if (hiddenByPage && headerStore.headerVisible) {
      hiddenByPage = false
    }

    if (!hiddenByPage) {
      if (
        headerStore.headerVisible &&
        playerTop <= measuredHeader + HEADER_HIT_TOLERANCE_PX
      ) {
        if (revealGuardUntil && Date.now() < revealGuardUntil) {
          return
        }

        headerStore.hideHeader()
        hiddenByPage = !headerStore.headerVisible
      }

      return
    }

    const revealBuffer = Math.max(
      REVEAL_MIN_BUFFER_PX,
      Math.round(measuredHeader * REVEAL_BUFFER_RATIO)
    )

    if (playerTop >= revealBuffer) {
      headerStore.revealHeader()

      if (headerStore.headerVisible) {
        hiddenByPage = false
        armRevealGuard()
      }
    }
  }

  function schedule() {
    if (frame || typeof window === 'undefined') {
      return
    }

    frame = window.requestAnimationFrame(evaluate)
  }

  onMounted(() => {
    const header = document.querySelector('.q-header')
    const toolbar = header?.querySelector('.layout-header-toolbar')

    if (typeof ResizeObserver !== 'undefined' && toolbar) {
      resizeObserver = new ResizeObserver(schedule)
      resizeObserver.observe(toolbar)
    }

    window.addEventListener('scroll', schedule, {passive: true})
    window.addEventListener('resize', schedule, {passive: true})
    document.addEventListener('fullscreenchange', schedule)

    measureHeaderHeight()
    schedule()
  })

  watch(
    () => headerStore.headerVisible,
    visible => {
      if (visible && hiddenByPage) {
        hiddenByPage = false
      }
    }
  )

  // Moduswechsel (z. B. auf `auto` oder `pinned`) sofort neu bewerten.
  watch(
    () => headerStore.currentMode(),
    () => schedule()
  )

  onBeforeUnmount(() => {
    if (frame) {
      window.cancelAnimationFrame(frame)
      frame = 0
    }

    window.removeEventListener('scroll', schedule)
    window.removeEventListener('resize', schedule)
    document.removeEventListener('fullscreenchange', schedule)
    resizeObserver?.disconnect()
    resizeObserver = null

    restoreHeader()
  })
}
