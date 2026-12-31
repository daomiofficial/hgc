<template>
  <Teleport to="body">
    <div
      v-if="layers.length"
      class="audio-layer-stack"
      :style="stackStyle"
    >
      <AudioPlayer
        v-for="layer in layers"
        :key="layer.id"
        :player="layer.controller"
        stacked
      />
    </div>
  </Teleport>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'

import AudioPlayer from '@/components/AudioPlayer.vue'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useAudioPlayerLayers} from '@/composables/useAudioPlayerLayers'

const {layers} = useAudioPlayerLayers()
const {
  isPlayerVisible: isMainVisible,
  hasTrack: mainHasTrack
} = useMusicPlayer()

const mainHeight = ref(0)

function measureMainOverlay() {
  const main = document.querySelector(
    '.audio-player-overlay:not(.audio-player-overlay--stacked)'
  )
  const card = main?.querySelector('.wrapper') ?? null

  if (!main || !card) {
    mainHeight.value = 0
    observedMain = null
    observedCard = null
    observer?.disconnect()
    return
  }

  if (observedMain !== main) {
    observedMain = main

    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(scheduleMeasure)
      observer.observe(main)
    }
  }

  if (card !== observedCard) {
    observedCard = card

    if (typeof ResizeObserver !== 'undefined') {
      cardObserver?.disconnect()
      cardObserver = new ResizeObserver(scheduleMeasure)
      cardObserver.observe(card)
    }
  }

  // Layout-Höhe (nicht getBoundingClientRect): bleibt während der
  // FLIP-Transform-Animation des Kartenwechsels stabil und entspricht der
  // Oberkante der Haupt-Karte (Padding-Top = 0).
  mainHeight.value = main.offsetHeight
}

// Extra-Layer immer mit 8 px Abstand über der tatsächlichen Haupt-Karte
// stapeln (nicht über Container-/Page-Padding).
const stackStyle = computed(() => {
  const mainShown = (
    isMainVisible.value &&
    mainHasTrack.value &&
    mainHeight.value > 0
  )

  return {
    bottom: mainShown ? `${mainHeight.value + 8}px` : '16px'
  }
})

let observer = null
let cardObserver = null
let observedMain = null
let observedCard = null
let measureFrame = null
let measureRetryTimer = null

function scheduleMeasure() {
  if (measureFrame !== null) {
    return
  }

  measureFrame = requestAnimationFrame(() => {
    measureFrame = null
    measureMainOverlay()

    // Haupt-Karte kann initial noch nicht gemountet sein (Teleport/Async);
    // dann kurz erneut versuchen, bis sie da ist.
    if (!observedMain && isMainVisible.value && mainHasTrack.value) {
      startMeasureRetry()
    } else {
      stopMeasureRetry()
    }
  })
}

function startMeasureRetry() {
  if (measureRetryTimer !== null) {
    return
  }

  measureRetryTimer = window.setInterval(scheduleMeasure, 60)
}

function stopMeasureRetry() {
  if (measureRetryTimer !== null) {
    window.clearInterval(measureRetryTimer)
    measureRetryTimer = null
  }
}

onMounted(async () => {
  await nextTick()
  measureMainOverlay()
  window.addEventListener('resize', scheduleMeasure)
})

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
  cardObserver?.disconnect()
  cardObserver = null
  observedMain = null
  observedCard = null
  stopMeasureRetry()
  window.removeEventListener('resize', scheduleMeasure)

  if (measureFrame !== null) {
    cancelAnimationFrame(measureFrame)
    measureFrame = null
  }
})

watch(
  [
    isMainVisible,
    mainHasTrack,
    () => layers.value.length,
    () => layers.value.map(layer => layer.id)
  ],
  scheduleMeasure,
  {flush: 'post'}
)
</script>

<style scoped lang="scss">
.audio-layer-stack {
  position: fixed;
  right: 0;
  left: 0;
  z-index: 3501;

  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;

  max-height: 100vh;
  padding: 0;

  overflow-y: auto;
  overflow-x: hidden;

  pointer-events: none;
}
</style>
