<template>
  <q-header
    :elevated="!$q.dark.isActive"
    :class="{
      'layout-header--hidden': !headerVisible,
      'layout-header--instant': instant,
      [`layout-header--design-${headerDesign}`]: headerDesign !== 'default'
    }"
    :style="headerStyle"
    @mouseenter="layoutHeaderStore.setHeaderHovered(true)"
    @mouseleave="layoutHeaderStore.setHeaderHovered(false)"
  >
    <q-toolbar
      class="layout-header-toolbar"
      :style="$q.screen.lt.sm ? 'height: 44px; min-height: 44px' : 'height: auto'"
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

      <!-- right: alle Buttons in einem Cluster mit identischem Abstand -->
      <div class="layout-header__actions row items-center no-wrap">
        <OfflineFilesButton />

        <MusicPlayerButton v-if="!isMusicPage" />

        <MusicPlayer />

        <!-- Dark-Mode-Toggle: auf dem Desktop hier, auf dem Handy in den
             Einstellungen (der Header ist dort zu schmal für das breite Element). -->
        <ToggleDarkMode
          v-if="!$q.screen.lt.sm"
          class="layout-header__dark-toggle q-px-sm"
        />

        <!-- SETTINGS (einen Platz links vom Rand) -->
        <LayoutSettings />

        <!-- ANSICHT & LAYOUT: ersetzt Chevron + Vollbild als Direkt-Buttons.
             Icon wie der Cover-Format-Button auf /music. -->
        <q-btn
          flat
          round
          dense
          icon="mdi-aspect-ratio"
          :size="$q.screen.lt.xs ? 'sm' : 'md'"
          class="layout-header-view-btn toolbar-btn"
          :aria-label="$t('header.viewLayout')"
        >
          <q-tooltip>{{ $t('header.viewLayout') }}</q-tooltip>

          <q-menu
            v-model="layoutMenuOpen"
            anchor="bottom right"
            self="top right"
          >
            <q-list dense style="min-width: 260px">
              <q-item
                clickable
                v-close-popup
                @click="layoutHeaderStore.hideHeader()"
              >
                <q-item-section avatar>
                  <q-icon
                    name="mdi-chevron-up"
                    size="18px"
                  />
                </q-item-section>

                <q-item-section>{{ $t('header.hide') }}</q-item-section>
              </q-item>

              <q-item
                v-if="AppFullscreen.isCapable"
                clickable
                v-close-popup
                @click="toggleWebsiteFullscreen"
              >
                <q-item-section avatar>
                  <q-icon
                    :name="isFullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'"
                    size="18px"
                  />
                </q-item-section>

                <q-item-section>
                  {{ isFullscreen ? $t('header.fullscreenExit') : $t('header.fullscreen') }}
                </q-item-section>
              </q-item>

              <q-separator/>

              <div class="q-px-md q-py-sm">
                <ToolSwitcherSelect class="full-width"/>
              </div>
            </q-list>
          </q-menu>
        </q-btn>
      </div>
    </q-toolbar>
  </q-header>

  <!-- Einmal global: der Offline-Button existiert auch im Audio-Player,
       dort aber ohne eigenen Dialog. -->
  <OfflineFilesDialog
    v-model="offlineDialogOpen"
    :open-kind="offlineDialogKind"
  />
</template>

<script setup>
// region IMPORTS
import {computed, onMounted, onUnmounted, watch} from 'vue'
import {storeToRefs} from 'pinia'
import {AppFullscreen, useQuasar} from "quasar";
import {useRoute} from 'vue-router'

import {useStoreConfig} from '@/stores/storeConfig'
import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'
import {resolveHeaderGradient} from '@/data/headerGradients'
import {MUSIC_PAGE_PATH} from '@/composables/useMusicNavigation'
import {
  refreshWebsiteFullscreenState,
  toggleWebsiteFullscreen
} from '@/composables/useWebsiteFullscreen'

import ButtonLayoutMenu from '@/components/button/ButtonLayoutMenu.vue'
import ButtonHome from '@/components/button/ButtonHome.vue'
import ToggleDarkMode from '@/components/toggle/ToggleDarkMode.vue'
import LayoutToolbar from '@/components/layout/LayoutToolbar.vue'
import ToolSwitcherSelect from '@/components/layout/ToolSwitcherSelect.vue'
import {useStoreUiSurfaces} from '@/stores/storeUiSurfaces'
import LayoutSettings from "@/components/layout/LayoutSettings.vue";
import OfflineFilesButton from "@/components/localFiles/OfflineFilesButton.vue";
import OfflineFilesDialog from "@/components/localFiles/OfflineFilesDialog.vue";
import MusicPlayerButton from "@/components/button/MusicPlayerButton.vue";
import MusicPlayer from "@/components/MusicPlayer.vue";
// endregion

// region VARIABLES
// framework
const $q = useQuasar()
const route = useRoute()

// Auf der Music-Page gibt es keinen Musik-Button – die Page ist der Player.
const isMusicPage = computed(() => route.path === MUSIC_PAGE_PATH)

// stores
const storeConfig = useStoreConfig()
const layoutHeaderStore = useLayoutHeaderStore()
const {headerVisible, instant} = storeToRefs(layoutHeaderStore)

// Ansicht-/Layout-Menü und Offline-Dialog: Zustand im gemeinsamen Store,
// damit Questline-Antworten sie öffnen können. Der Dialog hängt genau
// einmal hier – der Offline-Button selbst rendert nur den Button.
const {layoutMenuOpen, offlineDialogOpen, offlineDialogKind} = storeToRefs(useStoreUiSurfaces())

/*
 * Header-Hintergrund aus dem gewählten Preset (data/headerGradients.js).
 * Inline-Style statt Klasse, damit Einstellungen und Swatches dieselbe
 * CSS-Recipe verwenden und nichts doppelt gepflegt werden muss.
 */
const headerBackground = computed(
  () => resolveHeaderGradient(storeConfig.settings.headerGradient).css
)

// Header-Design: `default` nutzt den Verlauf inline; alle anderen Varianten
// legen ihre Optik als CSS-Klasse über einen Pseudo-Hintergrund.
const headerDesign = computed(
  () => storeConfig.settings.headerDesign ?? 'default'
)

const headerStyle = computed(() => ({
  '--header-bg': headerBackground.value,
  background: headerDesign.value === 'default'
    ? headerBackground.value
    : 'transparent'
}))

// Header-Verhalten: auto | hidden | pinned | scroll (data/headerModes.js)
const headerMode = computed(() => storeConfig.settings.headerMode ?? 'auto')

// Website-Vollbild (nicht das Player-Vollbild). F11 kennt die
// AppFullscreen-API nicht – der gemeinsame Config-Merker schon.
const isFullscreen = computed(() => storeConfig.fullscreen)

// Scroll-/Gesten-Logik gibt es nur im Modus 'scroll'.
const scrollMode = computed(() => headerMode.value === 'scroll')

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
 * TOUCH bewusst OHNE Geste: Auf dem Handy konkurriert ein "nach unten
 * ziehen am oberen Rand" mit dem browser-eigenen Pull-to-Refresh, mit
 * Momentum-Scrolling (der Finger, der das Nachlaufen stoppt, ist schon eine
 * Geste) und mit der Adressleisten-Höhe, die `scrollY` wandern lässt. Alles
 * davon ist geraten und fühlt sich unzuverlässig an. Dort gibt es darum
 * einen sichtbaren Zugang: den Chevron im Header (zum Ausblenden) und in
 * der Skilltree-Toolbar das Menü mit "Header anzeigen".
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
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('scrollend', handleScrollEnd)
  window.removeEventListener('wheel', handleWheel)

  window.removeEventListener('pointerdown', handlePointerDown)
  window.removeEventListener('pointermove', handlePointerMove)
  window.removeEventListener('pointerup', handlePointerEnd)
  window.removeEventListener('pointercancel', handlePointerEnd)

  disarm()
  endEdgePull()
})

// Moduswechsel: auto/pinned zeigen den Header, hidden blendet ihn aus,
// scroll lässt ihn stehen (erstes Scrollen blendet aus). Im laufenden
// Vollbild wendet `refreshWebsiteFullscreenState()` die neue Richtlinie an.
watch(
  headerMode,
  mode => {
    layoutHeaderStore.syncFromMode(mode)
    refreshWebsiteFullscreenState()
  },
  {immediate: true}
)

// Seitenwechsel beendet die temporäre Header-Freigabe aus Modus `hidden`
// (sie gilt nur für die aktuelle Ansicht).
watch(
  () => route.path,
  () => layoutHeaderStore.resetTemporaryReveal()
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
  if (!scrollMode.value) {
    return
  }

  const scrollTop = window.scrollY
  const scrollingDown = scrollTop > lastScrollTop

  lastScrollTop = scrollTop

  // Nur nach unten. Nach oben scrollen ist die Reveal-Richtung und darf
  // den Header nicht wieder wegräumen.
  if (scrollingDown) {
    layoutHeaderStore.hideHeaderOnScroll()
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
  if (!scrollMode.value) {
    return
  }

  clearTimeout(armTimer)
  armTimer = null

  armed = isAtTop()
}

function handleWheel(event) {
  if (!scrollMode.value || isCanvasEvent(event)) {
    return
  }

  const deltaY = wheelDeltaY(event)

  // Header sichtbar: runterscrollen räumt ihn weg.
  if (headerVisible.value) {
    if (deltaY > 0) {
      layoutHeaderStore.hideHeaderOnScroll()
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
 * gedacht, wo die Wheel-Logik nicht greift. Nur Maus/Stift: auf Touch wird
 * bewusst keine Geste angeboten (siehe Kopfkommentar), dort übernimmt der
 * Griff in der Ecke.
 */
function handlePointerDown(event) {
  // Keine Zieh-Geste außerhalb des Scroll-Modus ('auto' = nur Chevron).
  if (!scrollMode.value || headerVisible.value) {
    return
  }

  if (event.button !== 0) {
    return
  }

  // Touch hat keine Zieh-Geste – dort übernimmt der Griff in der Ecke.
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

/*
 * Auf schmalen Geräten zählt jeder Pixel Breite. Statt die Buttons zu
 * verkleinern (Tap-Ziele sollen >= 36px bleiben) wird der Rahmen enger:
 * Quasars Standard sind 12px links/rechts.
 */
@media only screen and (max-width: 599px) {
  .layout-header-toolbar {
    padding-left: 4px;
    padding-right: 4px;
  }
}

/*
 * Rechter Header-Cluster: gleicher Abstand zwischen allen Buttons.
 * (Die frühere Einzelregel für den Chevron entfällt – die Position ergibt
 * sich jetzt aus der Reihenfolge im Cluster.)
 */
.layout-header__actions {
  gap: 4px;
}

/*
 * Der Dark-Mode-Toggle bringt links/rechts je 12 px Innenabstand mit
 * (`.q-toggle__inner`); negativ ausgeglichen, damit der sichtbare Abstand
 * dem Gap der Buttons entspricht.
 */
.layout-header__dark-toggle {
  margin-left: -12px;
  margin-right: -12px;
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

/* Vollbild: Header ohne Nachlauf-Animation wegschalten. */
.layout-header--instant {
  transition: none !important;
}

/* region HEADER-DESIGNS (data/headerDesigns.js) */

.layout-header--design-glass50,
.layout-header--design-glass50-blur,
.layout-header--design-glass25-blur,
.layout-header--design-glass10-blur,
.layout-header--design-line,
.layout-header--design-line-glow,
.layout-header--design-ghost,
.layout-header--design-tint,
.layout-header--design-neon {
  position: relative;

  background: transparent !important;
}

.layout-header--design-glass50::before,
.layout-header--design-glass50-blur::before,
.layout-header--design-glass25-blur::before,
.layout-header--design-glass10-blur::before,
.layout-header--design-line::before,
.layout-header--design-line-glow::before,
.layout-header--design-ghost::before,
.layout-header--design-tint::before,
.layout-header--design-neon::before {
  content: '';

  position: absolute;
  inset: 0;
  z-index: 0;

  background: var(--header-bg);
  pointer-events: none;
}

.layout-header--design-glass50::before {
  opacity: 0.5;
}

.layout-header--design-glass50-blur::before {
  opacity: 0.5;
  backdrop-filter: blur(10px);
}

.layout-header--design-glass25-blur::before {
  opacity: 0.25;
  backdrop-filter: blur(12px);
}

.layout-header--design-glass10-blur::before {
  opacity: 0.1;
  backdrop-filter: blur(14px);
}

.layout-header--design-line {
  border-bottom: 1px solid var(--q-primary);
}

.layout-header--design-line::before {
  opacity: 0.1;
  backdrop-filter: blur(14px);
}

.layout-header--design-line-glow {
  border-bottom: 1px solid var(--q-primary);
  box-shadow:
    0 2px 0 var(--q-primary),
    0 8px 24px color-mix(in srgb, var(--q-primary) 40%, transparent);
}

.layout-header--design-line-glow::before {
  opacity: 0.1;
  backdrop-filter: blur(14px);
}

.layout-header--design-ghost {
  border: 1px solid var(--q-primary);
  box-shadow:
    inset 0 0 18px color-mix(in srgb, var(--q-primary) 18%, transparent),
    0 10px 26px color-mix(in srgb, var(--q-primary) 26%, transparent);
}

.layout-header--design-ghost::before {
  opacity: 0;
  backdrop-filter: blur(16px);
}

/* Kreativ 9: getöntes Glas mit kräftigem Primary-Verlauf. */
.layout-header--design-tint::before {
  background: linear-gradient(
    180deg,
    color-mix(in srgb, var(--q-primary) 38%, transparent),
    color-mix(in srgb, var(--q-primary) 10%, transparent)
  );
  backdrop-filter: blur(12px);
}

/* Kreativ 10: Neon-Kanten oben und unten mit doppeltem Glow. */
.layout-header--design-neon {
  border-top: 1px solid var(--q-primary);
  border-bottom: 1px solid var(--q-primary);
  box-shadow:
    0 -1px 12px color-mix(in srgb, var(--q-primary) 55%, transparent),
    0 1px 14px color-mix(in srgb, var(--q-primary) 55%, transparent);
}

.layout-header--design-neon::before {
  opacity: 0;
  backdrop-filter: blur(10px);
}

.layout-header--design-glass50 :deep(.q-toolbar),
.layout-header--design-glass50-blur :deep(.q-toolbar),
.layout-header--design-glass25-blur :deep(.q-toolbar),
.layout-header--design-glass10-blur :deep(.q-toolbar),
.layout-header--design-line :deep(.q-toolbar),
.layout-header--design-line-glow :deep(.q-toolbar),
.layout-header--design-ghost :deep(.q-toolbar),
.layout-header--design-tint :deep(.q-toolbar),
.layout-header--design-neon :deep(.q-toolbar) {
  position: relative;
  z-index: 1;
}

/* endregion */
</style>
