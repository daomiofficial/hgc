<template>
  <q-page>
    <!-- VIDEO LIBRARY -->
    <wrapper-card>
      <wrapper-header :title="'Video Library'"/>

      <VideoLibraryContent
        :active-video-id="activeVideo?.youtubeId ?? null"
        @select-video="selectVideo"
      />
    </wrapper-card>

    <!-- VIDEO PLAYER -->
    <wrapper-card>
      <div
        ref="youtubeContainer"
        class="youtube-container"
      >
        <div
          id="youtube-player"
          :class="{ 'video-hidden': localVideoUrl }"
        />

        <video
          v-if="localVideoUrl"
          ref="localVideo"
          :src="localVideoUrl"
          class="video-player"
          :controls="!isLoadingVideo"
          playsinline
          @canplay="handleLocalVideoReady"
        />

        <div
          v-if="isLoadingVideo"
          class="video-loading"
        >
          <div class="video-spinner"/>
        </div>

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

import {
  createVideoUrl,
  getFileHandleByPath,
  loadDirectoryHandle,
  verifyDirectoryPermission
} from "@/utils/localFileSystem";
// endregion

// region VARIABLES
const storeVideoLibrary = useStoreVideoLibrary()

const youtubeContainer = ref(null)
const localVideo = ref(null)
const localVideoUrl = ref(null)
const activeVideo = ref(storeVideoLibrary.videos[0] ?? null)
const isLoadingVideo = ref(false)

let youtubePlayer = null
let youtubePlayerReady = null
let playbackRequest = 0
let lastScrollPosition = 0
// endregion

// region LIFECYCLE HOOKS
// Initializes the player and fullscreen handling.
onMounted(async () => {
  window.addEventListener('scroll', rememberScrollPosition)
  document.addEventListener('fullscreenchange', handleFullscreenChange)

  await initializeYouTubePlayer()

  // Initialize the player only after an active video exists.
  if (activeVideo.value) {
    await playActiveVideo(activeVideo.value)
  }
})

// Cleans up the player and local video URL.
onBeforeUnmount(() => {
  window.removeEventListener('scroll', rememberScrollPosition)
  document.removeEventListener('fullscreenchange', handleFullscreenChange)

  youtubePlayer?.destroy()
  youtubePlayer = null
  youtubePlayerReady = null
  playbackRequest++

  revokeLocalVideoUrl()
})
// endregion

// region FUNCTIONS
// Plays the selected video when the active video changes.
watch(activeVideo, playActiveVideo)

// Starts the local video once it is ready for playback.
function handleLocalVideoReady() {
  isLoadingVideo.value = false
  localVideo.value?.play().catch(() => {
  })
}

// Releases the current local video URL.
function revokeLocalVideoUrl() {
  if (!localVideoUrl.value) {
    return
  }

  URL.revokeObjectURL(localVideoUrl.value)
  localVideoUrl.value = null
}

// Loads the local file assigned to a video.
async function loadLocalVideo(video) {
  try {
    const directoryHandle = await loadDirectoryHandle()

    if (!directoryHandle) {
      return false
    }

    if (!await verifyDirectoryPermission(directoryHandle)) {
      return false
    }

    const fileHandle = await getFileHandleByPath(
      directoryHandle,
      video.localFilePath
    )

    if (!fileHandle) {
      return false
    }

    return await createVideoUrl(fileHandle)
  } catch (error) {
    console.error('Failed to load local video:', error)
    return false
  }
}

// Switches between local playback and YouTube.
async function playActiveVideo(video) {
  if (!video) {
    return
  }

  const request = ++playbackRequest

  isLoadingVideo.value = true

  youtubePlayer?.pauseVideo?.()
  localVideo.value?.pause()
  revokeLocalVideoUrl()

  if (video.localFilePath) {
    const localUrl = await loadLocalVideo(video)

    if (request !== playbackRequest) {
      if (localUrl) {
        URL.revokeObjectURL(localUrl)
      }

      return
    }

    if (localUrl) {
      localVideoUrl.value = localUrl
      return
    }
  }

  if (!video.youtubeId) {
    isLoadingVideo.value = false
    return
  }

  if (!youtubePlayer) {
    await initializeYouTubePlayer()
  } else {
    await youtubePlayerReady
  }

  // Ignore this request if a newer video was selected.
  if (request !== playbackRequest) {
    return
  }

  youtubePlayer.loadVideoById(video.youtubeId)
  isLoadingVideo.value = false
}

function selectVideo(video) {
  activeVideo.value = video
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
      top: lastScrollPosition,
      behavior: 'instant'
    })
  })
}

// Loads the YouTube IFrame API when needed.
function loadYouTubeAPI() {
  return new Promise(resolve => {
    if (window.YT?.Player) {
      resolve()
      return
    }

    window.onYouTubeIframeAPIReady = resolve

    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'

    document.head.appendChild(script)
  })
}

// Creates the YouTube player and waits until it is ready.
function initializeYouTubePlayer() {
  if (youtubePlayerReady) {
    return youtubePlayerReady
  }

  youtubePlayerReady = loadYouTubeAPI().then(() => {
    return new Promise(resolve => {
      youtubePlayer = new window.YT.Player('youtube-player', {
        playerVars: {
          controls: 1,
          fs: 0,
          rel: 0,
          iv_load_policy: 3,
          disablekb: 0
        },
        events: {
          onReady: resolve
        }
      })
    })
  })

  return youtubePlayerReady
}

function rememberScrollPosition() {
  if (!document.fullscreenElement) {
    lastScrollPosition = window.scrollY
  }
}

// endregion
</script>

<style lang="scss">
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
  overflow: hidden;
}

.youtube-container #youtube-player,
.video-player {
  position: absolute;
  inset: 0;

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

.video-player {
  object-fit: contain;
}

//noinspection CssUnknownPseudoSelector
.video-player::-webkit-media-controls-fullscreen-button {
  display: none;
}

.video-hidden {
  display: none;
}

.video-loading {
  position: absolute;
  inset: 0;

  display: flex;
  align-items: center;
  justify-content: center;

  background: black;
  z-index: 10;
}

.video-spinner {
  width: 42px;
  height: 42px;
  border: 3px solid rgba(255, 255, 255, 0.25);
  border-top-color: white;
  border-radius: 50%;
  animation: video-spinner-rotate 0.8s linear infinite;
}

@keyframes video-spinner-rotate {
  to {
    transform: rotate(360deg);
  }
}
</style>
