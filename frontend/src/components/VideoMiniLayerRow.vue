<template>
  <Teleport to="body">
    <div
      v-if="layers.length"
      ref="rowRef"
      class="video-mini-row"
      :style="rowStyle"
      role="region"
      :aria-label="$t('videoMiniPlayer.dialogAria')"
    >
      <div class="video-mini-row__track">
        <section
          v-for="layer in layers"
          :key="layer.id"
          class="video-mini video-mini--side"
          :style="itemStyle(layer)"
        >
          <header class="video-mini__head">
            <span
              class="video-mini__resize-handle"
              role="button"
              tabindex="0"
              :aria-label="$t('videoMiniPlayer.maximize')"
              @pointerdown.stop.prevent="startItemResize($event, layer.id)"
            >
              <q-icon
                name="mdi-arrow-top-left-bottom-right"
                size="16px"
              />
              <q-tooltip>{{ $t('videoMiniPlayer.dragToResize') }}</q-tooltip>
            </span>

            <q-icon
              name="mdi-picture-in-picture-bottom-right"
              size="16px"
            />

            <span class="video-mini__title">{{ layerTitle(layer.video) }}</span>

            <q-btn
              class="video-mini__close toolbar-btn"
              flat
              round
              dense
              icon="close"
              :aria-label="$t('videoMiniPlayer.close')"
              @pointerdown.stop
              @click.stop="closeVideoMiniLayer(layer.id)"
            />
          </header>

          <div class="video-mini__body">
            <VideoPlayer
              :video="layer.video"
              :start-time="layer.startTime"
              :start-playing="layer.autoplay"
              :playback-rate="layer.playbackRate"
              inline
              mini-player
            />
          </div>

          <span
            v-for="corner in resizeCorners"
            :key="corner"
            class="video-mini__handle"
            :class="`video-mini__handle--${corner}`"
            @pointerdown.stop.prevent="startItemResize($event, layer.id, corner)"
          />
        </section>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch} from 'vue'

import VideoPlayer from '@/components/VideoPlayer.vue'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useVideoMiniPlayer} from '@/composables/useVideoMiniPlayer'
import {useVideoMiniPlayerLayers} from '@/composables/useVideoMiniPlayerLayers'

const {layers, closeVideoMiniLayer} = useVideoMiniPlayerLayers()
const {isPlayerVisible: isMusicPlayerVisible} = useMusicPlayer()
const {isOpen: mainMiniOpen} = useVideoMiniPlayer()
const rowRef = ref(null)
const mainLeft = ref(null)
const mainBottom = ref(null)
const mainReady = ref(!mainMiniOpen.value)
const widths = reactive({})
const resizeCorners = ['tl', 'tr', 'bl', 'br']

const DEFAULT_WIDTH = 360
const MIN_WIDTH = 200
const MAX_WIDTH = 640

let resizeState = null
let measureTimer = null
let measureFrame = null

const rowStyle = computed(() => {
  const fallbackBottom = isMusicPlayerVisible.value ? 152 : 16
  const hasMain = mainMiniOpen.value && mainLeft.value !== null
  const right = hasMain
    ? Math.max(16, Math.round(window.innerWidth - mainLeft.value + 10))
    : 16
  const bottom = hasMain && mainBottom.value !== null
    ? Math.max(16, Math.round(window.innerHeight - mainBottom.value))
    : fallbackBottom

  return {
    right: `${right}px`,
    bottom: `${bottom}px`,
    maxWidth: `calc(100vw - ${right}px - 8px)`,
    visibility: mainReady.value ? 'visible' : 'hidden'
  }
})

function layerTitle(video) {
  return video?.name || video?.title || 'Video'
}

function itemStyle(layer) {
  const raw = widths[layer.id] ?? DEFAULT_WIDTH
  const maxWidth = Math.max(
    MIN_WIDTH,
    Math.min(MAX_WIDTH, window.innerWidth - 32)
  )
  const width = Math.min(Math.max(MIN_WIDTH, raw), maxWidth)

  return {
    width: `${Math.round(width)}px`
  }
}

function measureMainMini() {
  if (!mainMiniOpen.value) {
    mainLeft.value = null
    mainBottom.value = null
    mainReady.value = true
    stopMeasureTimer()
    return
  }

  const main = document.querySelector('.video-mini:not(.video-mini--side)')

  if (!main) {
    // Haupt-Mini wird asynchron nachgeladen (defineAsyncComponent): weiter
    // warten und die Extra-Reihe bis zur echten Position unsichtbar halten.
    mainReady.value = false
    startMeasureTimer()
    return
  }

  const rect = main.getBoundingClientRect()

  if (rect.width <= 0 || rect.height <= 0) {
    mainReady.value = false
    startMeasureTimer()
    return
  }

  mainLeft.value = rect.left
  mainBottom.value = rect.bottom
  mainReady.value = true
  stopMeasureTimer()
}

function scheduleMeasure() {
  if (measureFrame !== null) {
    return
  }

  measureFrame = requestAnimationFrame(() => {
    measureFrame = null
    measureMainMini()
  })
}

function startMeasureTimer() {
  if (measureTimer !== null) {
    return
  }

  measureTimer = window.setInterval(scheduleMeasure, 50)
}

function stopMeasureTimer() {
  if (measureTimer !== null) {
    window.clearInterval(measureTimer)
    measureTimer = null
  }
}

function startItemResize(event, id, corner = 'tr') {
  if (event.pointerType === 'mouse' && event.button !== 0) {
    return
  }

  const startWidth = widths[id] ?? DEFAULT_WIDTH
  const signX = corner === 'tl' || corner === 'bl' ? -1 : 1
  const signY = corner === 'tl' || corner === 'tr' ? -1 : 1

  resizeState = {
    id,
    startX: event.clientX,
    startY: event.clientY,
    startWidth
  }
  widths[id] = startWidth

  const onMove = moveEvent => {
    if (!resizeState) {
      return
    }

    const dx = (moveEvent.clientX - resizeState.startX) * signX
    const dy = (moveEvent.clientY - resizeState.startY) * signY
    const widthDelta = Math.abs(dx - dy) >= Math.abs(dy)
      ? dx
      : dy * (16 / 9)

    const maxWidth = Math.max(
      MIN_WIDTH,
      Math.min(MAX_WIDTH, window.innerWidth - 32)
    )

    widths[resizeState.id] = Math.min(
      maxWidth,
      Math.max(MIN_WIDTH, resizeState.startWidth + widthDelta)
    )
  }

  const onEnd = () => {
    resizeState = null
    window.removeEventListener('pointermove', onMove)
    window.removeEventListener('pointerup', onEnd)
    window.removeEventListener('pointercancel', onEnd)
  }

  window.addEventListener('pointermove', onMove)
  window.addEventListener('pointerup', onEnd, {once: true})
  window.addEventListener('pointercancel', onEnd, {once: true})
}

onMounted(() => {
  window.addEventListener('resize', scheduleMeasure)
  window.addEventListener('pointermove', scheduleMeasure, {passive: true})
  nextTick(scheduleMeasure)
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', scheduleMeasure)
  window.removeEventListener('pointermove', scheduleMeasure)
  stopMeasureTimer()

  if (measureFrame !== null) {
    cancelAnimationFrame(measureFrame)
    measureFrame = null
  }
})

watch(
  [mainMiniOpen, () => layers.value.length],
  scheduleMeasure,
  {flush: 'post'}
)

watch(
  () => layers.value.length,
  async () => {
    await nextTick()
    const row = rowRef.value

    if (row) {
      row.scrollTo({left: 0, behavior: 'smooth'})
    }
  },
  {flush: 'post'}
)
</script>

<style scoped lang="scss">
.video-mini-row {
  position: fixed;
  z-index: 3600;

  width: max-content;
  max-width: calc(100vw - 32px);

  overflow-x: auto;
  overflow-y: hidden;

  padding-bottom: 2px;

  pointer-events: auto;
}

.video-mini-row__track {
  display: flex;
  flex-direction: row;
  align-items: flex-start;
  gap: 10px;

  width: max-content;
}

/* Secondary Panels: gleiche Optik/Höhen wie der globale VideoMiniPlayer. */
.video-mini {
  position: relative;
  z-index: auto;

  display: flex;
  flex: 0 0 auto;
  flex-direction: column;

  overflow: hidden;

  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 12px;

  background: #111;

  box-shadow: 0 14px 44px rgba(0, 0, 0, 0.5);

  max-width: calc(100vw - 32px);
}

.video-mini__head {
  display: flex;
  align-items: center;
  gap: 8px;

  height: 36px;
  padding: 0 4px 0 10px;

  background: #1b1922;
  color: #e9e6f2;

  user-select: none;
}

.video-mini__resize-handle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;

  width: 24px;
  height: 24px;
  border-radius: 6px;

  color: inherit;
  opacity: 0.7;
  cursor: nwse-resize;
  touch-action: none;

  transition: opacity 0.15s ease, background 0.15s ease;

  &:hover {
    opacity: 1;
    background: rgba(255, 255, 255, 0.12);
  }
}

.video-mini__title {
  flex: 1;
  min-width: 0;

  overflow: hidden;

  font-size: 12px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.video-mini__close {
  color: inherit;
  opacity: 0.75;
  margin-right: 10px;

  &:hover {
    opacity: 1;
  }
}

.video-mini__body {
  background: #000;
}

.video-mini__handle {
  position: absolute;
  z-index: 4;

  width: 14px;
  height: 14px;

  opacity: 0.45;
  transition: opacity 0.15s ease;

  &:hover {
    opacity: 1;
  }
}

.video-mini__handle--tl {
  top: 2px;
  left: 2px;
  border-top: 2px solid rgba(255, 255, 255, 0.75);
  border-left: 2px solid rgba(255, 255, 255, 0.75);
  border-top-left-radius: 9px;
  cursor: nwse-resize;
}

.video-mini__handle--tr {
  top: 2px;
  right: 2px;
  border-top: 2px solid rgba(255, 255, 255, 0.75);
  border-right: 2px solid rgba(255, 255, 255, 0.75);
  border-top-right-radius: 9px;
  cursor: nesw-resize;
}

.video-mini__handle--bl {
  bottom: 2px;
  left: 2px;
  border-bottom: 2px solid rgba(255, 255, 255, 0.75);
  border-left: 2px solid rgba(255, 255, 255, 0.75);
  border-bottom-left-radius: 9px;
  cursor: nesw-resize;
}

.video-mini__handle--br {
  right: 2px;
  bottom: 2px;
  border-right: 2px solid rgba(255, 255, 255, 0.75);
  border-bottom: 2px solid rgba(255, 255, 255, 0.75);
  border-bottom-right-radius: 9px;
  cursor: nwse-resize;
}
</style>
