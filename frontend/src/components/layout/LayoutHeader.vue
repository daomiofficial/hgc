<template>
  <q-header
    :elevated="!$q.dark.isActive"
    :class="{ 'layout-header--hidden': !headerVisible }"
    class="bg-primary"
    @mouseenter="layoutHeaderStore.setHeaderHovered(true)"
    @mouseleave="layoutHeaderStore.setHeaderHovered(false)"
  >
    <q-toolbar
      class="layout-header-toolbar"
      :style="$q.screen.lt.sm ? 'height: 44px' : 'height: auto'"
    >
      <!-- left -->
      <div class="row items-center no-wrap">
        <ButtonLayoutMenu />

        <ButtonHome
          v-if="$q.screen.lt.sm"
        />
      </div>

      <q-space />

      <!-- center -->
      <LayoutToolbar />

      <q-space />

      <!-- right -->
      <MusicPlayerButton />

      <MusicPlayer />

      <ToggleDarkMode />

      <!-- SETTINGS -->
      <LayoutSettings />
    </q-toolbar>
  </q-header>
</template>

<script setup>
// region IMPORTS
import {onMounted, onUnmounted, watch} from 'vue'
import {storeToRefs} from 'pinia'
import {useQuasar} from "quasar";

import {useStoreConfig} from '@/stores/storeConfig'
import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'

import ButtonLayoutMenu from '@/components/button/ButtonLayoutMenu.vue'
import ButtonHome from '@/components/button/ButtonHome.vue'
import ToggleDarkMode from '@/components/toggle/ToggleDarkMode.vue'
import LayoutToolbar from '@/components/layout/LayoutToolbar.vue'
import LayoutSettings from "@/components/layout/LayoutSettings.vue";
import MusicPlayerButton from "@/components/button/MusicPlayerButton.vue";
import MusicPlayer from "@/components/MusicPlayer.vue";
// endregion

// region VARIABLES
// framework
const $q = useQuasar()

// stores
const storeConfig = useStoreConfig()
const layoutHeaderStore = useLayoutHeaderStore()
const {headerVisible} = storeToRefs(layoutHeaderStore)

/*
 * PULL-TO-REVEAL
 *
 * Der Header ist im App-Modus standardmäßig weg und kommt nur auf Anfrage.
 * Die Anfrage ist eine bewusste Zieh-Bewegung am oberen Rand.
 *
 * WARUM ES BEI MAUSRAD KEINE GESTEN GIBT
 * Ein Mausrad liefert nur Wheel-Events. "Eine Geste" wäre dort eine Vermutung
 * über Pausen – jede Zeitgrenze ist entweder zu kurz (eine Bewegung zerfällt
 * in mehrere) oder zu lang (ein zügiger zweiter Scroll greift nicht). Darum
 * wird hier nicht geraten, sondern auf das echte Signal gewartet:
 *
 *   `scrollend` – feuert, wenn die Seite tatsächlich zur Ruhe gekommen ist.
 *
 * Erst danach ist das Reveal "bewaffnet" (armed), und nur dann kann ein
 * weiterer Aufwärts-Impuls den Header holen. Eine große Scroll-Bewegung kann
 * damit nie auslösen: solange sie läuft, feuert kein scrollend.
 *
 * TOUCH ist exakt: touchstart … touchend sind echte Gesten. Dort braucht es
 * keine Bewaffnung – eine Geste, die oben beginnt, ist per Definition die
 * zweite Bewegung.
 *
 * CANVAS-SEITEN (VueFlow) haben kein `scrollY` und damit kein "oben", an dem
 * man ankommen könnte. Dort – und überall sonst – greift stattdessen ein
 * echter Zeiger-Zug vom oberen Bildschirmrand nach unten (TOP_EDGE_PULL).
 * Der Anker ist der Viewport-Rand, nicht der Inhalt. Weil ein Pan immer
 * pointerdown … pointerup ist, sind die Gestengrenzen exakt und brauchen
 * keine Zeitvermutung.
 */
const TOP_TOLERANCE = 2          // px – strenger Test auf "ganz oben"
const ARM_FALLBACK_MS = 250      // Fallback, falls `scrollend` nicht feuert
const PULL_REVEAL_THRESHOLD = 40 // px Zug nach der Bewaffnung
const TOUCH_JITTER = 1           // px, darunter ist es kein Wischen

// Zeiger-Zug vom oberen Rand (Canvas-Seiten, Maus/Stift)
const TOP_EDGE_ZONE = 24         // px – so nah am Rand muss der Zug beginnen
const TOP_EDGE_PULL = 60         // px – so weit nach unten ziehen

// Mausrad/Trackpad
let armed = false
let armTimer = null
let pullAccumulator = 0

// Zeiger-Zug
let edgePullStartY = null
let edgePullTriggered = false

// Touch
let touchActive = false
let touchStartedAtTop = false
let touchLastY = 0

let lastScrollTop = 0

// endregion

// region LIFECYCLE HOOKS

onMounted(() => {
  lastScrollTop = window.scrollY

  window.addEventListener('scroll', handleScroll, {passive: true})
  window.addEventListener('scrollend', handleScrollEnd, {passive: true})
  window.addEventListener('wheel', handleWheel, {passive: true})

  window.addEventListener('pointerdown', handlePointerDown, {passive: true})
  window.addEventListener('pointermove', handlePointerMove, {passive: true})
  window.addEventListener('pointerup', handlePointerEnd, {passive: true})
  window.addEventListener('pointercancel', handlePointerEnd, {passive: true})

  window.addEventListener('touchstart', handleTouchStart, {passive: true})
  window.addEventListener('touchmove', handleTouchMove, {passive: true})
  window.addEventListener('touchend', handleTouchEnd, {passive: true})
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('scrollend', handleScrollEnd)
  window.removeEventListener('wheel', handleWheel)

  window.removeEventListener('pointerdown', handlePointerDown)
  window.removeEventListener('pointermove', handlePointerMove)
  window.removeEventListener('pointerup', handlePointerEnd)
  window.removeEventListener('pointercancel', handlePointerEnd)

  window.removeEventListener('touchstart', handleTouchStart)
  window.removeEventListener('touchmove', handleTouchMove)
  window.removeEventListener('touchend', handleTouchEnd)

  disarm()
  endEdgePull()
  endTouchGesture()
})

// Setting aus: Header sofort wieder einblenden.
watch(
  () => storeConfig.settings.revealLayoutHeader,
  enabled => layoutHeaderStore.syncFromSetting(enabled),
  {immediate: true}
)

// endregion

// region FUNCTIONS

// Auf Canvas-Seiten (VueFlow) übernimmt die Canvas-Komponente selbst das
// "virtuelle Scrollen" (Pan-Richtung). Wheel dort nicht auswerten: auf dem
// Canvas bedeutet es Zoom, nicht Seiten-Scroll.
function isCanvasEvent(event) {
  return Boolean(event.target?.closest?.('.vue-flow'))
}

function isAtTop() {
  return window.scrollY <= TOP_TOLERANCE
}

/**
 * deltaY ist je nach Browser/Gerät in Pixel, Zeilen oder Seiten angegeben.
 * Für den Akkumulator brauchen wir vergleichbare Pixel.
 */
function wheelDeltaY(event) {
  if (event.deltaMode === 1) {
    return event.deltaY * 16
  }

  if (event.deltaMode === 2) {
    return event.deltaY * window.innerHeight
  }

  return event.deltaY
}

function disarm() {
  armed = false
  pullAccumulator = 0

  clearTimeout(armTimer)
  armTimer = null
}

/**
 * Fallback-Bewaffnung für Browser ohne `scrollend`: kurze Ruhe am Rand.
 * Wird von jedem Scroll-/Wheel-Event zurückgesetzt, solange Bewegung herrscht.
 */
function scheduleArmFallback() {
  clearTimeout(armTimer)

  armTimer = setTimeout(() => {
    armTimer = null
    armed = isAtTop()
  }, ARM_FALLBACK_MS)
}

function accumulatePull(distance) {
  pullAccumulator += distance

  if (pullAccumulator < PULL_REVEAL_THRESHOLD) {
    return
  }

  disarm()
  layoutHeaderStore.revealHeader()
}

function handleScroll() {
  const scrollTop = window.scrollY
  const scrollingDown = scrollTop > lastScrollTop

  lastScrollTop = scrollTop

  // Nur nach unten. Nach oben scrollen ist die Reveal-Richtung und darf
  // den Header nicht wieder wegräumen.
  if (scrollingDown) {
    layoutHeaderStore.hideHeader()
  }

  if (headerVisible.value) {
    return
  }

  // Es bewegt sich etwas – also nicht bewaffnet.
  disarm()
  scheduleArmFallback()
}

/**
 * Die Seite steht. Das ist das einzige verlässliche Zeichen dafür, dass eine
 * Scroll-Bewegung vorbei ist – unabhängig davon, wie sie ausgelöst wurde.
 */
function handleScrollEnd() {
  clearTimeout(armTimer)
  armTimer = null

  armed = isAtTop()
}

function handleWheel(event) {
  if (isCanvasEvent(event)) {
    return
  }

  const deltaY = wheelDeltaY(event)

  // Header sichtbar: runterscrollen räumt ihn weg.
  if (headerVisible.value) {
    if (deltaY > 0) {
      layoutHeaderStore.hideHeader()
    }

    return
  }

  if (deltaY > 0) {
    disarm()

    return
  }

  if (!isAtTop()) {
    disarm()

    return
  }

  // Noch nicht bewaffnet: die Bewegung läuft noch. Bewaffnung neu ansetzen,
  // falls der Browser kein `scrollend` liefert.
  if (!armed) {
    scheduleArmFallback()

    return
  }

  accumulatePull(-deltaY)
}

function handleTouchStart(event) {
  touchActive = true
  touchLastY = event.touches[0].clientY

  // Echte Gestengrenze: hier ist exakt bekannt, ob die Geste oben beginnt.
  touchStartedAtTop = isAtTop()
  pullAccumulator = 0
}

function handleTouchMove(event) {
  if (!touchActive) {
    return
  }

  if (isCanvasEvent(event)) {
    touchActive = false

    return
  }

  const currentY = event.touches[0].clientY
  // positiv = Finger nach oben (Content scrollt runter)
  const moved = touchLastY - currentY

  touchLastY = currentY

  if (Math.abs(moved) < TOUCH_JITTER) {
    return
  }

  if (headerVisible.value) {
    if (moved > 0) {
      layoutHeaderStore.hideHeader()
    }

    return
  }

  // Geste begann unterhalb des Rands – das ist die erste Bewegung.
  if (!touchStartedAtTop) {
    pullAccumulator = 0

    return
  }

  if (moved > 0) {
    pullAccumulator = 0

    return
  }

  if (!isAtTop()) {
    pullAccumulator = 0

    return
  }

  accumulatePull(-moved)
}

function handleTouchEnd() {
  endTouchGesture()
}

function endTouchGesture() {
  touchActive = false
  touchStartedAtTop = false
  pullAccumulator = 0
}

/*
 * ZEIGER-ZUG VOM OBEREN RAND
 *
 * Für Seiten ohne Scrollbereich (VueFlow-Canvas). Dort gibt es kein "oben",
 * an dem man ankommen könnte – also ist der obere Bildschirmrand der Anker.
 * Ein Zug, der dort beginnt und nach unten geht, ist eine bewusste Geste:
 *
 *   pointerdown (clientY <= TOP_EDGE_ZONE)
 *   pointermove nach unten >= TOP_EDGE_PULL
 *   → Header
 *
 * Das funktioniert auf jeder Seite, ist aber vor allem für Canvas-Seiten
 * gedacht, wo die Wheel-Logik nicht greift. Nur Maus/Stift: auf Touch würde
 * ein normaler Wisch am Seitenanfang kollidieren – dort gilt die Touch-Logik
 * oben, die echte Gestengrenzen hat.
 */
function handlePointerDown(event) {
  if (headerVisible.value) {
    return
  }

  if (event.button !== 0) {
    return
  }

  // Touch hat seine eigene, exakte Logik.
  if (event.pointerType === 'touch') {
    return
  }

  // Bedienelemente am oberen Rand nicht als Zieh-Fläche missbrauchen.
  if (event.target?.closest?.('a, button, input, select, textarea, [contenteditable]')) {
    return
  }

  if (event.clientY > TOP_EDGE_ZONE) {
    return
  }

  edgePullStartY = event.clientY
  edgePullTriggered = false
}

function handlePointerMove(event) {
  if (edgePullStartY === null || edgePullTriggered) {
    return
  }

  // Knopf wurde außerhalb des Fensters losgelassen – Zug verwerfen.
  if (event.buttons === 0) {
    endEdgePull()

    return
  }

  if (event.clientY - edgePullStartY < TOP_EDGE_PULL) {
    return
  }

  edgePullTriggered = true
  layoutHeaderStore.revealHeader()
}

function handlePointerEnd() {
  endEdgePull()
}

function endEdgePull() {
  edgePullStartY = null
  edgePullTriggered = false
}

// endregion
</script>

<style scoped>
.layout-header-toolbar {
  flex-wrap: nowrap;
}

.layout-header-toolbar > :deep(.layout-toolbar-scroll) {
  min-width: 0;
}

.q-header {
  max-height: 100px;
  overflow: hidden;
  transition:
    max-height 0.3s ease,
    transform 0.3s ease;
}

.layout-header--hidden {
  max-height: 0 !important;
  transform: translateY(-100%);
}
</style>
