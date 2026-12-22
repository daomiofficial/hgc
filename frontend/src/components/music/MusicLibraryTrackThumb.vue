<template>
  <ThumbnailWrapper
    :src="onlineThumbnailSrc"
    :alt="track?.title || track?.name || ''"
    :load-thumb="isOnline ? null : loadThumb"
    :cancel-thumb="isOnline ? null : cancelThumb"
    :load-hq="loadHq"
    :cancel-hq="cancelHq"
    :low-res-width="isOnline ? 320 : 256"
    :load-full="loadFull"
    :item-key="track?.id || track?.path || ''"
    :hq-cache-key="hqCacheKey"
  />
</template>

<script setup>
import {computed} from 'vue'

import ThumbnailWrapper from '@/components/library/ThumbnailWrapper.vue'
import {
  cancelTrackCoverHq,
  cancelTrackCoverThumb,
  loadTrackCoverFull,
  requestTrackCoverHq,
  requestTrackCoverThumb
} from '@/services/music/musicCoverService'
import {
  extractYouTubeId,
  loadYouTubeFullThumbnail,
  youtubeThumbnailUrl
} from '@/utils/youtube'

const props = defineProps({
  track: {
    type: Object,
    default: null
  }
})

const isOnline = computed(() => Boolean(
  props.track?.youtubeId ||
  (!props.track?.path && Boolean(props.track?.video))
))

const youtubeId = computed(() => String(
  props.track?.youtubeId ||
  props.track?.video?.youtubeId ||
  extractYouTubeId(props.track?.url) ||
  ''
).trim())

const onlineThumbnailSrc = computed(() =>
  isOnline.value
    ? youtubeThumbnailUrl(youtubeId.value, 'mq')
    : ''
)

// Gleicher Key wie `setHqCached` in `musicCoverService` (`music:${path}`);
// Online-/YouTube-Cover liegen nicht im HQ-Cache → leer.
const hqCacheKey = computed(() => {
  if (isOnline.value) {
    return ''
  }

  const path = String(props.track?.path || '')

  return path ? `music:${path}` : ''
})

function loadThumb() {
  return requestTrackCoverThumb(props.track)
}

function cancelThumb() {
  cancelTrackCoverThumb(props.track)
}

function loadHq() {
  if (isOnline.value) {
    return loadYouTubeFullThumbnail(youtubeId.value)
  }

  return requestTrackCoverHq(props.track)
}

function cancelHq() {
  if (!isOnline.value) {
    cancelTrackCoverHq(props.track)
  }
}

function loadFull() {
  if (isOnline.value) {
    return loadYouTubeFullThumbnail(youtubeId.value)
  }

  return loadTrackCoverFull(props.track)
}
</script>
