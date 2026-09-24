<template>
  <q-page>
    <!-- VIDEO LIBRARY -->
    <wrapper-card>
      <wrapper-header :title="'Video Library'"/>

      <VideoLibraryContent
        :active-video-id="activeVideoId"
        @select-video="selectVideo"
      />
    </wrapper-card>

    <!-- VIDEO PLAYER -->
    <wrapper-card>
      <div
        ref="youtubeContainer"
        class="youtube-container"
      >
        <div id="youtube-player"></div>

        <div class="video-overlay">
          <q-btn
            flat
            round
            dense
            icon="fullscreen"
            size="lg"
            class="fullscreen-btn"
            @click="toggleFullscreen"
          >
            <q-tooltip>Fullscreen</q-tooltip>
          </q-btn>
        </div>
      </div>
    </wrapper-card>
  </q-page>
</template>

<script setup>
// region IMPORTS
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'

import WrapperCard from "@/components/wrapper/WrapperCard.vue";
import WrapperHeader from "@/components/wrapper/WrapperHeader.vue";

import VideoLibraryContent from '@/components/video-library/VideoLibraryContent.vue'

import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
// endregion

// region VARIABLES
const storeVideoLibrary = useStoreVideoLibrary()

const youtubeContainer = ref(null)
let youtubePlayer = null
const lastScrollPosition = ref(0)

const activeVideoId = ref(storeVideoLibrary.videos[0]?.youtubeId ?? null)
// endregion

// region LIFECYCLE HOOKS
/**
 * Initial setup loading phase
 */
onMounted(async () => {
  window.addEventListener('scroll', rememberScrollPosition)
  document.addEventListener('fullscreenchange', handleFullscreenChange)

  // Initialize YouTube only after activeVideoId exists
  if (activeVideoId.value) {
    await initializeYouTubePlayer()
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', rememberScrollPosition)
  document.removeEventListener('fullscreenchange', handleFullscreenChange)

  youtubePlayer?.destroy()
  youtubePlayer = null
})
// endregion

// region FUNCTIONS
watch(activeVideoId, async (newVideoId) => {
  if (!newVideoId) {
    return
  }

  if (!youtubePlayer) {
    await initializeYouTubePlayer()
    return
  }

  youtubePlayer.loadVideoById(newVideoId)
})

function selectVideo(video) {
  activeVideoId.value = video.youtubeId
}

async function toggleFullscreen() {
  if (!youtubeContainer.value) {
    return
  }

  if (document.fullscreenElement) {
    await document.exitFullscreen()

    try {
      await screen.orientation.unlock()
    } catch {
      // Orientation Lock wird nicht unterstützt
    }
  } else {
    await youtubeContainer.value.requestFullscreen()

    try {
      await screen.orientation.lock('landscape')
    } catch {
      // Orientation Lock wird nicht unterstützt
    }
  }
}

function handleFullscreenChange() {
  if (document.fullscreenElement) {
    return
  }

  requestAnimationFrame(() => {
    window.scrollTo({
      top: lastScrollPosition.value,
      behavior: 'instant'
    })
  })
}

function loadYouTubeAPI() {
  return new Promise((resolve) => {
    if (window.YT?.Player) {
      resolve()
      return
    }

    const existingScript = document.querySelector(
      'script[src="https://www.youtube.com/iframe_api"]'
    )

    if (existingScript) {
      window.onYouTubeIframeAPIReady = resolve
      return
    }

    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'

    window.onYouTubeIframeAPIReady = resolve

    document.head.appendChild(script)
  })
}

async function initializeYouTubePlayer() {
  await loadYouTubeAPI()

  youtubePlayer = new window.YT.Player('youtube-player', {
    videoId: activeVideoId.value,
    playerVars: {
      controls: 1,
      fs: 0,
      rel: 0,
      iv_load_policy: 3,
      disablekb: 0
    }
  })
}

function rememberScrollPosition() {
  if (!document.fullscreenElement) {
    lastScrollPosition.value = window.scrollY
  }
}
// endregion
</script>

<style lang="scss">
// SORT OPTIONS / FILTERS
.filters {
  display: flex;
  flex-wrap: nowrap;
  gap: 8px;
  min-width: 0;
  width: 100%;
  overflow-x: auto;
}

.filter {
  flex: 0 0 auto;
}

@media (min-width: 768px) {
  .filters {
    justify-content: flex-end;
  }
}

@media (max-width: 767px) {
  .filters {
    justify-content: flex-start;
    scrollbar-width: none;
  }

  .filters::-webkit-scrollbar {
    display: none;
  }
}

// VIDEO CONTAINER
.video-overlay {
  position: absolute;
  right: 20px;
  bottom: 30px;

  z-index: 20;

  pointer-events: none;
}

.youtube-container {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: black;
}

.youtube-container #youtube-player {
  width: 100%;
  height: 100%;
}

.youtube-container:fullscreen .video-overlay {
  font-size: 48px;
  right: 40px;
  bottom: 40px;
}

.fullscreen-btn {
  color: white;
  background: rgba(0, 0, 0, 0.45);

  pointer-events: auto;
}

.youtube-container:fullscreen {
  width: 100vw;
  height: 100vh;
  aspect-ratio: auto;

  display: flex;
  align-items: center;
  justify-content: center;
}

.youtube-container:fullscreen #youtube-player {
  width: 100%;
  height: 100%;
}
</style>
