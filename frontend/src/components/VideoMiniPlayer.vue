<template>
  <Teleport to="body">
    <section
      v-if="isOpen && activeVideo"
      ref="panelRef"
      class="video-mini"
      :style="panelStyle"
      role="dialog"
      aria-label="Mini-Player"
    >
      <header
        class="video-mini__head"
        @pointerdown="startDrag"
      >
        <q-icon
          name="mdi-picture-in-picture-bottom-right"
          size="16px"
        />

        <span class="video-mini__title">{{ title }}</span>

        <q-btn
          class="video-mini__close toolbar-btn"
          flat
          round
          dense
          icon="close"
          aria-label="Mini-Player schließen"
          @pointerdown.stop
          @click.stop="closeMiniPlayer"
        />
      </header>

      <div class="video-mini__body">
        <VideoPlayer
          ref="playerRef"
          :video="activeVideo"
          inline
          mini-player
          @ready="handleReady"
        />
      </div>
    </section>
  </Teleport>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'

import VideoPlayer from '@/components/VideoPlayer.vue'
import {useVideoMiniPlayer} from '@/composables/useVideoMiniPlayer'

const {
  isOpen,
  activeVideo,
  autoplay,
  closeMiniPlayer
} = useVideoMiniPlayer()

const panelRef = ref(null)
const playerRef = ref(null)

const EDGE = 8
const DEFAULT_PADDING = 24
const DEFAULT_WIDTH = 360

const width = ref(DEFAULT_WIDTH)
const position = ref({x: EDGE, y: EDGE})
const shouldAutoplay = ref(false)

let dragState = null

const title = computed(
  () => activeVideo.value?.name || activeVideo.value?.title || 'Video'
)

const panelStyle = computed(() => ({
  left: `${Math.round(position.value.x)}px`,
  top: `${Math.round(position.value.y)}px`,
  width: `${Math.round(width.value)}px`
}))

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

function panelSize() {
  const rect = panelRef.value?.getBoundingClientRect()

  return {
    width: rect?.width || width.value,
    height: rect?.height || Math.round(width.value * 9 / 16) + 38
  }
}

function placeDefault() {
  const available = window.innerWidth - DEFAULT_PADDING * 2
  width.value = Math.max(180, Math.min(DEFAULT_WIDTH, available))

  // Sofort eine Schätzung setzen, damit der erste Frame nicht oben links
  // aufblitzt; danach die echte gemessene Höhe nachziehen.
  const estimatedHeight = Math.round(width.value * 9 / 16) + 38

  position.value = {
    x: Math.max(EDGE, window.innerWidth - width.value - DEFAULT_PADDING),
    y: Math.max(EDGE, window.innerHeight - estimatedHeight - DEFAULT_PADDING)
  }

  nextTick(() => {
    const size = panelSize()

    position.value = {
      x: Math.max(EDGE, window.innerWidth - size.width - DEFAULT_PADDING),
      y: Math.max(EDGE, window.innerHeight - size.height - DEFAULT_PADDING)
    }
  })
}

function clampIntoViewport() {
  const size = panelSize()

  position.value = {
    x: clamp(
      position.value.x,
      EDGE,
      window.innerWidth - size.width - EDGE
    ),
    y: clamp(
      position.value.y,
      EDGE,
      window.innerHeight - size.height - EDGE
    )
  }
}

function startDrag(event) {
  if (event.pointerType === 'mouse' && event.button !== 0) {
    return
  }

  const rect = panelRef.value?.getBoundingClientRect()

  if (!rect) {
    return
  }

  dragState = {
    dx: event.clientX - rect.left,
    dy: event.clientY - rect.top,
    width: rect.width,
    height: rect.height
  }

  window.addEventListener('pointermove', handleDrag)
  window.addEventListener('pointerup', stopDrag, {once: true})
  window.addEventListener('pointercancel', stopDrag, {once: true})
  event.preventDefault()
}

function handleDrag(event) {
  if (!dragState) {
    return
  }

  position.value = {
    x: clamp(
      event.clientX - dragState.dx,
      EDGE,
      window.innerWidth - dragState.width - EDGE
    ),
    y: clamp(
      event.clientY - dragState.dy,
      EDGE,
      window.innerHeight - dragState.height - EDGE
    )
  }
}

function stopDrag() {
  dragState = null
  window.removeEventListener('pointermove', handleDrag)
  window.removeEventListener('pointerup', stopDrag)
  window.removeEventListener('pointercancel', stopDrag)
}

function playIfWanted() {
  if (!shouldAutoplay.value) {
    return
  }

  shouldAutoplay.value = false
  playerRef.value?.play()
}

function handleReady() {
  playIfWanted()
}

watch(isOpen, open => {
  if (!open) {
    return
  }

  shouldAutoplay.value = autoplay.value
  placeDefault()

  nextTick(() => {
    playIfWanted()
  })
})

watch(activeVideo, video => {
  if (!video || !isOpen.value) {
    return
  }

  shouldAutoplay.value = autoplay.value

  nextTick(() => {
    playIfWanted()
  })
})

onMounted(() => {
  window.addEventListener('resize', clampIntoViewport)
})

onBeforeUnmount(() => {
  stopDrag()
  window.removeEventListener('resize', clampIntoViewport)
})
</script>

<style scoped lang="scss">
.video-mini {
  position: fixed;
  z-index: 3400;

  display: flex;
  flex-direction: column;

  overflow: hidden;

  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 12px;

  background: #111;

  box-shadow: 0 14px 44px rgba(0, 0, 0, 0.5);
}

.video-mini__head {
  display: flex;
  align-items: center;
  gap: 8px;

  height: 36px;
  padding: 0 4px 0 10px;

  background: #1b1922;
  color: #e9e6f2;

  cursor: grab;
  touch-action: none;
  user-select: none;

  &:active {
    cursor: grabbing;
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

  &:hover {
    opacity: 1;
  }
}

.video-mini__body {
  background: #000;
}
</style>
