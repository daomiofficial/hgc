<template>
  <div
    class="video-thumbnail"
    @click="handleClick"
  >
    <!-- THUMBNAIL -->
    <img
      :src="thumbnailUrl"
      :alt="videoTitle || $t('videoLibrary.thumbnailAlt')"
      class="video-thumbnail__image"
    >

    <!-- PLAY BUTTON -->
    <div class="video-thumbnail__play">
      <q-icon
        name="play_arrow"
        size="42px"
      />
    </div>
  </div>
</template>

<script setup>
// region PROPS / EMITS
import {computed} from 'vue'

import {extractYouTubeId} from '@/utils/youtube'

const props = defineProps({
  video: {
    type: Object,
    required: true
  },

  videoTitle: {
    type: String,
    default: ''
  }
})

const emit = defineEmits([
  'play'
])
// endregion

// region COMPUTED
// Creates the YouTube thumbnail URL.
const thumbnailUrl = computed(() => {
  const youtubeId = extractYouTubeId(props.video.youtubeId)

  if (!youtubeId) {
    return ''
  }

  return `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
})
// endregion

// region EVENTS
// Notifies the parent that the thumbnail was clicked.
const handleClick = () => {
  emit('play')
}
// endregion
</script>

<style scoped lang="scss">
// VIDEO THUMBNAIL
.video-thumbnail {
  position: relative;

  width: 100%;
  aspect-ratio: 16 / 9;

  overflow: hidden;

  background: #111;

  cursor: pointer;

  &:hover {
    .video-thumbnail__image {
      transform: scale(1.03);
    }

    .video-thumbnail__play {
      transform: translate(-50%, -50%) scale(1.1);
    }
  }
}

// THUMBNAIL IMAGE
.video-thumbnail__image {
  position: absolute;
  inset: 0;

  width: 100%;
  height: 100%;

  object-fit: cover;

  transition: transform 0.2s ease;
}

// PLAY BUTTON
.video-thumbnail__play {
  position: absolute;
  top: 50%;
  left: 50%;

  width: 64px;
  height: 64px;

  display: flex;
  align-items: center;
  justify-content: center;

  transform: translate(-50%, -50%);

  border-radius: 50%;

  color: white;
  background: rgba(0, 0, 0, 0.7);

  transition: transform 0.2s ease;
}
</style>
