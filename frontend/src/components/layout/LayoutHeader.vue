<template>
  <q-header
    :elevated="!$q.dark.isActive"
    :class="{ 'layout-header--hidden': !headerVisible }"
    class="bg-primary"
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

      <ToggleDarkMode />

      <!-- SETTINGS -->
      <LayoutSettings />
    </q-toolbar>
  </q-header>
</template>

<script setup>
// region IMPORTS
import {onMounted, onUnmounted, ref} from 'vue'
import {useQuasar} from "quasar";

import {useStoreConfig} from '@/stores/storeConfig'

import ButtonLayoutMenu from '@/components/button/ButtonLayoutMenu.vue'
import ButtonHome from '@/components/button/ButtonHome.vue'
import ToggleDarkMode from '@/components/toggle/ToggleDarkMode.vue'
import LayoutToolbar from '@/components/layout/LayoutToolbar.vue'
import LayoutSettings from "@/components/layout/LayoutSettings.vue";
import MusicPlayerButton from "@/components/button/MusicPlayerButton.vue";
// endregion

// region VARIABLES
// framework
const $q = useQuasar()

// stores
const storeConfig = useStoreConfig()

// refs
const headerVisible = ref(true)

const TOP_THRESHOLD = 5

let lastScrollTop = 0
let waitingForReveal = false

let wheelGestureActive = false
let wheelGestureTimeout = null

let headerHiding = false
let headerHidingTimeout = null

let touchStartY = 0
let touchGestureActive = false
let touchCanReveal = false

// endregion

// region LIFECYCLE HOOKS

onMounted(() => {
  lastScrollTop = window.scrollY

  window.addEventListener('scroll', handleScroll, {passive: true})
  window.addEventListener('wheel', handleWheel, {passive: false})

  window.addEventListener('touchstart', handleTouchStart, {passive: true})
  window.addEventListener('touchmove', handleTouchMove, {passive: false})
  window.addEventListener('touchend', handleTouchEnd, {passive: true})
})

onUnmounted(() => {
  window.removeEventListener('scroll', handleScroll)
  window.removeEventListener('wheel', handleWheel)

  window.removeEventListener('touchstart', handleTouchStart)
  window.removeEventListener('touchmove', handleTouchMove)
  window.removeEventListener('touchend', handleTouchEnd)

  clearTimeout(wheelGestureTimeout)
  clearTimeout(headerHidingTimeout)
})

// endregion

// region FUNCTIONS

function handleScroll() {
  const scrollTop = window.scrollY

  if (!storeConfig.settings.revealLayoutHeader) {
    headerVisible.value = true
    lastScrollTop = scrollTop
    waitingForReveal = false

    return
  }

  const scrollingDown = scrollTop > lastScrollTop
  const scrollingUp = scrollTop < lastScrollTop

  // USER SCROLLT NACH UNTEN
  if (scrollingDown) {
    headerVisible.value = false
    waitingForReveal = false
  }

  // USER SCROLLT NACH OBEN
  if (scrollingUp) {
    // Wir sind noch nicht oben.
    if (scrollTop > 0) {
      waitingForReveal = false
    }

    // Wir haben den oberen Rand erreicht.
    // Ab jetzt wartet der Header auf einen NEUEN Scroll-Impuls.
    if (scrollTop <= TOP_THRESHOLD) {
      waitingForReveal = true
    }
  }

  lastScrollTop = scrollTop
}

function handleWheel(event) {
  if (!storeConfig.settings.revealLayoutHeader) {
    return
  }

  // HEADER WIRD GERADE AUSGEBLENDET
  // Während der Animation darf die Page noch nicht scrollen.
  if (headerHiding) {
    event.preventDefault()
    return
  }

  // HEADER IST SICHTBAR UND USER SCROLLT NACH UNTEN
  // Erster Impuls: Header verstecken, Page noch nicht scrollen.
  if (
    headerVisible.value &&
    event.deltaY > 0
  ) {
    event.preventDefault()

    headerVisible.value = false
    waitingForReveal = false
    headerHiding = true

    clearTimeout(headerHidingTimeout)

    headerHidingTimeout = setTimeout(() => {
      headerHiding = false
      waitingForReveal = true
    }, 300)

    return
  }

  // Neue Wheel-Geste beginnen
  if (!wheelGestureActive) {
    wheelGestureActive = true

    // Diese Geste zählt nur dann zum Revealen,
    // wenn wir bereits VOR Beginn der Geste ganz oben waren.
    if (
      waitingForReveal &&
      event.deltaY < 0
    ) {
      headerVisible.value = true
      waitingForReveal = false
    }
  }

  // Nach kurzer Ruhe beginnt die nächste Wheel-Geste
  clearTimeout(wheelGestureTimeout)

  wheelGestureTimeout = setTimeout(() => {
    wheelGestureActive = false
  }, 120)
}

function handleTouchStart(event) {
  if (!storeConfig.settings.revealLayoutHeader) {
    return
  }

  touchStartY = event.touches[0].clientY
  touchGestureActive = true

  // Nur wenn wir VOR Beginn dieser Geste
  // bereits auf das Revealen gewartet haben,
  // darf diese Geste den Header revealen.
  touchCanReveal = waitingForReveal
}

function handleTouchMove(event) {
  if (!storeConfig.settings.revealLayoutHeader) {
    return
  }

  if (!touchGestureActive) {
    return
  }

  const currentY = event.touches[0].clientY
  const deltaY = touchStartY - currentY

  // HEADER WIRD GERADE AUSGEBLENDET
  // Während der Animation darf die Seite nicht scrollen.
  if (headerHiding) {
    event.preventDefault()
    return
  }

  // HEADER IST SICHTBAR
  // Finger bewegt sich nach unten:
  // Header verstecken und ersten Seiten-Scroll blockieren.
  if (
    headerVisible.value &&
    deltaY > 10
  ) {
    event.preventDefault()

    headerVisible.value = false
    waitingForReveal = false
    headerHiding = true

    clearTimeout(headerHidingTimeout)

    headerHidingTimeout = setTimeout(() => {
      headerHiding = false
      waitingForReveal = true
    }, 300)

    touchGestureActive = false

    return
  }

  // HEADER IST HIDDEN UND DIESE GESTE
  // begann bereits mit waitingForReveal = true.
  //
  // Nur eine NEUE Aufwärts-Geste darf revealen.
  if (
    touchCanReveal &&
    deltaY > 10
  ) {
    event.preventDefault()

    headerVisible.value = true
    waitingForReveal = false
    touchCanReveal = false
  }
}

function handleTouchEnd() {
  touchGestureActive = false
  touchCanReveal = false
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
