<template>
  <div
    ref="videoContainer"
    class="video-container"
    @mouseenter="handlePlayerEnter"
    @mouseleave="handlePlayerLeave"
    @mousemove="handleUserInteraction"
    @pointerdown="handleUserInteraction"
  >
    <!-- YOUTUBE -->
    <div
      id="youtube-player"
      :class="{ 'video-hidden': localVideoUrl }"
    />

    <!-- LOCAL VIDEO -->
    <video
      v-if="localVideoUrl"
      ref="localVideo"
      :src="localVideoUrl"
      class="video-player"
      controls
      playsinline
      @canplay="handleLocalVideoReady"
      @play="handleLocalVideoPlay"
      @pause="handleLocalVideoPause"
      @timeupdate="handleLocalVideoProgress"
      @ended="handleVideoEnded"
    />

    <!-- LOADING -->
    <div
      v-if="isLoading"
      class="video-loading"
    >
      <div class="video-spinner"/>
    </div>

    <!-- FULLSCREEN -->
    <div
      class="video-overlay"
      :class="{ 'video-overlay--hidden': isPlaying && !showControls }"
    >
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
</template>

<script setup>
// region IMPORTS
import {onBeforeUnmount, onMounted, ref, watch} from 'vue'

import {
  createVideoUrl,
  getFileHandleByPath,
  loadDirectoryHandle,
  verifyDirectoryPermission
} from '@/utils/localFileSystem'
import {extractYouTubeId} from "@/utils/youtube";
// endregion

// region PROPS / EMITS
const props = defineProps({
  video: {
    type: Object,
    default: null
  },

  autoplay: {
    type: Boolean,
    default: false
  },

  playbackRate: {
    type: Number,
    default: 1
  }
})

const emit = defineEmits([
  'progress',
  'ended',
  'ready',
  'error'
])
// endregion

// region VARIABLES
const videoContainer = ref(null)
const localVideo = ref(null)
const localVideoUrl = ref(null)

const isLoading = ref(false)
const isPlaying = ref(false)
const showControls = ref(true)

let controlsHideTimeout = null
let playerHovered = false

let youtubePlayer = null
let youtubePlayerReady = null
let playbackRequest = 0
let lastScrollPosition = 0
let youtubeProgressInterval = null
// endregion

// region LIFECYCLE HOOKS
// Initializes the player when the component is mounted.
onMounted(async () => {
  window.addEventListener('scroll', rememberScrollPosition)
  document.addEventListener('fullscreenchange', handleFullscreenChange)

  if (props.video) {
    await playVideo(props.video)
  }
})

// Cleans up the player and local video URL.
onBeforeUnmount(() => {
  window.removeEventListener('scroll', rememberScrollPosition)
  document.removeEventListener('fullscreenchange', handleFullscreenChange)

  clearTimeout(controlsHideTimeout)

  stopYoutubeProgressPolling()

  youtubePlayer?.destroy()
  youtubePlayer = null
  youtubePlayerReady = null
  playbackRequest++

  revokeLocalVideoUrl()
})
// endregion

// region WATCHERS
// Reloads the player whenever the supplied video changes.
watch(
  () => props.video,
  video => {
    playVideo(video)
  },
  {deep: true}
)
// endregion

// region FUNCTIONS
// STARTS THE LOCAL VIDEO ONCE IT IS READY FOR PLAYBACK.
function handleLocalVideoReady() {
  isLoading.value = false

  emit('ready')

  if (!props.autoplay) {
    return
  }

  localVideo.value?.play().catch(() => {
  })
}

// Reports local video playback progress.
function handleLocalVideoProgress() {
  if (!localVideo.value) {
    return
  }

  emit('progress', {
    currentTime: localVideo.value.currentTime,
    duration: localVideo.value.duration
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

    emit('error', error)

    return false
  }
}

// HANDLE LOCAL VIDEO PLAY
function handleLocalVideoPlay() {
  isPlaying.value = true

  if (!playerHovered) {
    scheduleControlsHide()
  }
}

// HANDLE LOCAL VIDEO PAUSE
function handleLocalVideoPause() {
  isPlaying.value = false
  showPlayerControls()
}
// endregion

// region PLAYBACK
// Switches between local playback and YouTube.
async function playVideo(video) {
  if (!video) {
    return
  }

  const request = ++playbackRequest

  isLoading.value = true
  isPlaying.value = false
  showPlayerControls()

  stopYoutubeProgressPolling()

  youtubePlayer?.pauseVideo?.()
  localVideo.value?.pause()

  revokeLocalVideoUrl()

  // Try local video first.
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

  // Fall back to YouTube.
  const youtubeId = extractYouTubeId(video.youtubeId)

  if (!youtubeId) {
    isLoading.value = false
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

  if (props.autoplay) {
    youtubePlayer.loadVideoById(youtubeId)
    startYoutubeProgressPolling()
  } else {
    youtubePlayer.cueVideoById(youtubeId)
    isLoading.value = false
  }
}

// Handles the end of a local video.
function handleVideoEnded() {
  emit('ended')
}

// Polls YouTube playback progress because the YouTube API
// does not provide a continuous timeupdate event like <video>.
function startYoutubeProgressPolling() {
  stopYoutubeProgressPolling()

  youtubeProgressInterval = window.setInterval(() => {
    if (!youtubePlayer) {
      return
    }

    const currentTime = youtubePlayer.getCurrentTime?.()
    const duration = youtubePlayer.getDuration?.()

    if (!Number.isFinite(currentTime) || !Number.isFinite(duration)) {
      return
    }

    emit('progress', {
      currentTime,
      duration
    })
  }, 250)
}

// Stops YouTube progress polling.
function stopYoutubeProgressPolling() {
  if (!youtubeProgressInterval) {
    return
  }

  clearInterval(youtubeProgressInterval)
  youtubeProgressInterval = null
}
// endregion

// region YOUTUBE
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
          onReady: () => {
            resolve()
          },

          onStateChange: event => {
            if (event.data === window.YT.PlayerState.PLAYING) {
              isLoading.value = false
              isPlaying.value = true

              if (!playerHovered) {
                scheduleControlsHide()
              }

              emit('ready')
            }

            if (event.data === window.YT.PlayerState.PAUSED) {
              isPlaying.value = false
              showPlayerControls()
            }

            if (event.data === window.YT.PlayerState.ENDED) {
              isPlaying.value = false
              showPlayerControls()

              emit('ended')
            }
          },

          onError: event => {
            console.error('YouTube player error:', event.data)

            emit('error', event.data)
          }
        }
      })
    })
  })

  return youtubePlayerReady
}
// endregion

// region FULLSCREEN
// Toggles fullscreen mode for the entire player.
async function toggleFullscreen() {
  if (!videoContainer.value) {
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
    await videoContainer.value.requestFullscreen()

    try {
      await screen.orientation.lock('landscape')
    } catch {
      // Orientation Lock wird nicht unterstützt
    }
  }
}

// Restores the previous scroll position after leaving fullscreen.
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

// Remembers the scroll position before entering fullscreen.
function rememberScrollPosition() {
  if (!document.fullscreenElement) {
    lastScrollPosition = window.scrollY
  }
}

/**
 * SHOW/HIDE CONTROLS (FULLSCREEN)
 */
// Shows the fullscreen button and restarts the hide timer.
function handleUserInteraction() {
  showPlayerControls()

  if (isPlaying.value && playerHovered) {
    scheduleControlsHide()
  }
}

// Shows the fullscreen button when the mouse enters the player.
function handlePlayerEnter() {
  playerHovered = true
  showPlayerControls()
}

// Hides the fullscreen button after the mouse leaves the player.
function handlePlayerLeave() {
  playerHovered = false

  if (isPlaying.value) {
    scheduleControlsHide()
  }
}

// Starts the timer that hides the fullscreen button.
function scheduleControlsHide() {
  clearTimeout(controlsHideTimeout)

  controlsHideTimeout = window.setTimeout(() => {
    if (isPlaying.value && !playerHovered) {
      showControls.value = false
    }
  }, 4000)
}

// Shows the fullscreen button and clears the hide timer.
function showPlayerControls() {
  clearTimeout(controlsHideTimeout)
  showControls.value = true
}
// endregion
</script>

<style lang="scss">
// VIDEO CONTAINER
.video-container {
  position: relative;
  width: 100%;
  aspect-ratio: 16 / 9;
  background: black;
  overflow: hidden;
}

.video-container #youtube-player,
.video-player {
  position: absolute;
  inset: 0;

  width: 100%;
  height: 100%;
}

.video-overlay {
  position: absolute;
  right: 20px;
  bottom: 30px;

  z-index: 20;

  pointer-events: none;

  opacity: 1;
  //transition: opacity 0.25s ease;
}

.video-overlay--hidden {
  opacity: 0;
  pointer-events: none;
}

.fullscreen-btn {
  color: white;
  background: rgba(0, 0, 0, 0.45);

  pointer-events: auto;
}

.video-container:fullscreen {
  width: 100vw;
  height: 100vh;
  aspect-ratio: auto;

  display: flex;
  align-items: center;
  justify-content: center;
}

.video-container:fullscreen #youtube-player {
  width: 100%;
  height: 100%;
}

.video-container:fullscreen .video-overlay {
  font-size: 48px;
  right: 40px;
  bottom: 40px;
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
