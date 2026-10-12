<template>
  <div
    ref="videoContainer"
    class="video-container"
    :class="{
      'video-container--local': localVideoUrl,
      'video-container--youtube': !localVideoUrl
    }"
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
      @loadstart="console.log('VIDEO: loadstart')"
      @loadedmetadata="console.log('VIDEO: loadedmetadata')"
      @canplay="handleLocalVideoReady"
      @error="console.error('VIDEO: ERROR', $event)"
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

    <!-- VIDEO OVERLAY -->
    <div
      v-if="$slots.overlay && showOverlay"
      class="video-player-overlay"
    >
      <slot name="overlay"/>
    </div>

    <!-- VOLUME OVERLAY -->
    <Transition name="volume-overlay">
      <div v-if="volumeOverlayVisible" class="volume-overlay">
        <q-icon
          :name="
            volumeLevel === 0
              ? 'volume_off'
              : volumeLevel < 50
                ? 'volume_down'
                : 'volume_up'
          "
          size="28px"
        />

        <div class="volume-overlay__bar">
          <div
            class="volume-overlay__fill"
            :style="{ width: `${volumeLevel}%` }"
          />
        </div>

        <span>{{ volumeLevel }}%</span>
      </div>
    </Transition>

    <!-- PREVIOUS - FULLSCREEN - NEXT -->
    <div
      class="video-overlay"
      :class="{ 'video-overlay--hidden': isPlaying && !showControls }"
    >
      <!-- Button: Vorheriges Video -->
      <q-btn
        flat
        round
        dense
        size="md"
        icon="skip_previous"
        class="fullscreen-btn q-mr-xs"
        @click="navigateVideo('previous')"
      >
        <q-tooltip>Vorheriges Video</q-tooltip>
      </q-btn>

      <!-- Button: Fullscreen -->
      <q-btn
        flat
        round
        dense
        icon="fullscreen"
        class="fullscreen-btn"
        @click="toggleFullscreen"
      >
        <q-tooltip>Fullscreen</q-tooltip>
      </q-btn>

      <!-- Button: Nächstes Video -->
      <q-btn
        flat
        round
        dense
        size="md"
        icon="skip_next"
        class="fullscreen-btn q-ml-xs"
        @click="navigateVideo('next')"
      >
        <q-tooltip>Nächstes Video</q-tooltip>
      </q-btn>
    </div>
  </div>
</template>

<script setup>
// region IMPORTS
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'

import {
  createVideoUrl,
  getFileHandleByPath,
  loadDirectoryHandle,
  verifyDirectoryPermission
} from '@/utils/localFileSystem'
import {extractYouTubeId} from '@/utils/youtube'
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
  'error',
  'previous',
  'next'
])
// endregion

// region VARIABLES
const videoContainer = ref(null)
const localVideo = ref(null)
const localVideoUrl = ref(null)

const isLoading = ref(false)
const isPlaying = ref(false)
const showControls = ref(true)
const duration = ref(0)

// volume overlay
const volumeOverlayVisible = ref(false)
const volumeLevel = ref(100)
let volumeOverlayTimeout = null

let controlsHideTimeout = null
let playerHovered = false

let youtubePlayer = null
let youtubePlayerReady = null
let playbackRequest = 0
let lastScrollPosition = 0
let youtubeProgressInterval = null
let playRequested = false

const showOverlay = computed(() => {
  if (!duration.value) {
    return false
  }

  // Kurze Videos: Overlay dauerhaft sichtbar.
  if (duration.value < 60) {
    return true
  }

  // Lange Videos: Overlay folgt der normalen Control-Sichtbarkeit.
  return showControls.value
})
// endregion

// region LIFECYCLE HOOKS
// Initializes the player when the component is mounted.
onMounted(async () => {
  window.addEventListener('scroll', rememberScrollPosition)
  document.addEventListener('fullscreenchange', handleFullscreenChange)
  window.addEventListener('keydown', handleKeyboardShortcuts)

  if (props.video) {
    await playVideo(props.video)
  }
})

// Cleans up the player and local video URL.
onBeforeUnmount(() => {
  window.removeEventListener('scroll', rememberScrollPosition)
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
  window.removeEventListener('keydown', handleKeyboardShortcuts)

  clearTimeout(controlsHideTimeout)
  clearTimeout(volumeOverlayTimeout)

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
  async video => {
    await playVideo(video)
    await nextTick()

    // fokus player after video change
    if (localVideo.value) {
      localVideo.value.focus({ preventScroll: true })
    } else {
      const iframe = videoContainer.value?.querySelector('iframe')
      iframe?.focus()
    }
  }
)


// Updates the playback rate without reloading the video.
watch(
  () => props.playbackRate,
  rate => {
    setPlaybackRate(rate)
  }
)
// endregion

// region FUNCTIONS
// STARTS THE LOCAL VIDEO ONCE IT IS READY FOR PLAYBACK.
function handleLocalVideoReady() {
  isLoading.value = false

  duration.value = localVideo.value?.duration ?? 0

  localVideo.value.playbackRate = props.playbackRate

  emit('ready')

  if (!props.autoplay && !playRequested) {
    return
  }

  playRequested = false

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

  console.log('LOCAL: REVOKING VIDEO URL', {
    url: localVideoUrl.value
  })

  URL.revokeObjectURL(localVideoUrl.value)
  localVideoUrl.value = null
}

// Loads the local file assigned to a video.
async function loadLocalVideo(video) {
  try {
    console.log('LOCAL: START', {
      path: video.localFilePath
    })

    const directoryHandle = await loadDirectoryHandle()

    if (!directoryHandle) {
      console.log('LOCAL: NO DIRECTORY HANDLE')
      return false
    }

    if (!await verifyDirectoryPermission(directoryHandle)) {
      console.log('LOCAL: NO PERMISSION')
      return false
    }

    console.log('LOCAL: ACCESS SUCCESS')

    const fileHandle = await getFileHandleByPath(
      directoryHandle,
      video.localFilePath
    )

    if (!fileHandle) {
      console.log('LOCAL: FILE HANDLE NOT FOUND')
      return false
    }

    console.log('LOCAL: FILE HANDLE FOUND', {
      name: fileHandle.name
    })

    const url = await createVideoUrl(fileHandle)

    console.log('LOCAL: VIDEO URL CREATED', {
      url
    })

    return url
  } catch (error) {
    console.error('LOCAL: FAILED', error)

    emit('error', error)

    return false
  }
}

// Handles local video playback.
function handleLocalVideoPlay() {
  isPlaying.value = true

  if (!playerHovered) {
    scheduleControlsHide()
  }
}

// Handles local video pause.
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

  console.log('PLAY VIDEO', {
    name: video.name,
    localFilePath: video.localFilePath
  })

  const request = ++playbackRequest

  console.log('PLAYBACK: START', {
    request,
    name: video.name
  })

  duration.value = 0
  isLoading.value = true
  isPlaying.value = false
  showPlayerControls()

  playRequested = playRequested || props.autoplay

  stopYoutubeProgressPolling()

  youtubePlayer?.pauseVideo?.()
  localVideo.value?.pause()

  console.log('PLAYBACK: REVOKE OLD URL', {
    request,
    name: video.name
  })

  revokeLocalVideoUrl()

  if (video.localFilePath) {
    const localUrl = await loadLocalVideo(video)

    console.log('LOCAL: loadLocalVideo RESULT', localUrl)

    if (request !== playbackRequest) {
      if (localUrl) {
        URL.revokeObjectURL(localUrl)
      }

      return
    }

    if (localUrl) {
      console.log('LOCAL: SETTING VIDEO URL')

      localVideoUrl.value = localUrl
      return
    }
  }

  // YouTube fallback ...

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

  youtubePlayer.setPlaybackRate(props.playbackRate)

  if (props.autoplay || playRequested) {
    youtubePlayer.loadVideoById(youtubeId)
    playRequested = false
  } else {
    youtubePlayer.cueVideoById(youtubeId)
    isLoading.value = false
  }
}

// Plays the currently loaded video.
function play() {
  playRequested = true

  if (localVideo.value) {
    localVideo.value.play().catch(() => {
    })

    return
  }

  // YouTube wird von playVideo() gestartet,
  // sobald das aktuell angeforderte Video geladen/gecued wurde.
}

// Pauses the currently playing video.
function pause() {
  playRequested = false

  localVideo.value?.pause()
  youtubePlayer?.pauseVideo?.()
}

// Restarts the current video from the beginning.
function restart() {
  playRequested = true

  if (localVideo.value) {
    localVideo.value.currentTime = 0

    localVideo.value.play().catch(() => {
    })

    return
  }

  if (youtubePlayer) {
    youtubePlayer.seekTo(0, true)
    youtubePlayer.playVideo()
  }
}

// Sets the playback rate for the active player.
function setPlaybackRate(rate) {
  if (localVideo.value) {
    localVideo.value.playbackRate = rate
  }

  youtubePlayer?.setPlaybackRate?.(rate)
}

// Handles the end of a local video.
function handleVideoEnded() {
  playRequested = false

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
    const youtubeDuration = youtubePlayer.getDuration?.()

    if (
      !Number.isFinite(currentTime) ||
      !Number.isFinite(youtubeDuration)
    ) {
      return
    }

    duration.value = youtubeDuration

    emit('progress', {
      currentTime,
      duration: youtubeDuration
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

// Exposes playback controls to parent components.
defineExpose({
  play,
  pause,
  restart
})
// endregion

// region CONTROLS


function handleKeyboardShortcuts(event) {
  // Nicht auslösen, wenn gerade in ein Eingabefeld getippt wird
  const target = event.target

  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target?.isContentEditable
  ) {
    return
  }

  // Pfeiltasten nur steuern, wenn der Player aktiv ist
  const playerIsActive =
    playerHovered ||
    videoContainer.value?.contains(document.activeElement)

  if (
    playerIsActive &&
    (event.key === 'ArrowUp' || event.key === 'ArrowDown')
  ) {
    event.preventDefault()

    changeVolume(event.key === 'ArrowUp' ? 1 : -1)
    handleUserInteraction()
    return
  }

  // M = Mute / Unmute (bestehendes Verhalten)
  if (event.key.toLowerCase() === 'm') {
    event.preventDefault()
    toggleMute()
  }
}


function changeVolume(direction) {
  if (localVideo.value) {
    const video = localVideo.value

    const currentVolume = video.muted ? 0 : video.volume
    const nextVolume = Math.max(
      0,
      Math.min(1, currentVolume + direction * 0.05)
    )

    video.volume = nextVolume
    video.muted = nextVolume === 0

    volumeLevel.value = Math.round(nextVolume * 100)
  } else if (youtubePlayerReady && youtubePlayer) {
    const currentVolume = youtubePlayer.isMuted()
      ? 0
      : youtubePlayer.getVolume()

    const nextVolume = Math.max(
      0,
      Math.min(100, currentVolume + direction * 5)
    )

    youtubePlayer.setVolume(nextVolume)

    if (nextVolume > 0 && youtubePlayer.isMuted()) {
      youtubePlayer.unMute()
    }

    if (nextVolume === 0) {
      youtubePlayer.mute()
    }

    volumeLevel.value = nextVolume
  } else {
    return
  }

  showVolumeOverlay()
}

function showVolumeOverlay() {
  volumeOverlayVisible.value = true

  clearTimeout(volumeOverlayTimeout)

  volumeOverlayTimeout = window.setTimeout(() => {
    volumeOverlayVisible.value = false
  }, 1200)
}

function toggleMute() {
  if (localVideo.value) {
    localVideo.value.muted = !localVideo.value.muted
    return
  }

  if (youtubePlayerReady && youtubePlayer) {
    if (youtubePlayer.isMuted()) {
      youtubePlayer.unMute()
    } else {
      youtubePlayer.mute()
    }
  }
}

// handle video navigation
function navigateVideo(direction) {
  handleUserInteraction()
  emit(direction)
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
            youtubePlayer.setPlaybackRate(props.playbackRate)

            resolve()
          },

          onStateChange: event => {
            if (event.data === window.YT.PlayerState.PLAYING) {
              isLoading.value = false
              isPlaying.value = true
              playRequested = false

              startYoutubeProgressPolling()

              if (!playerHovered) {
                scheduleControlsHide()
              }

              emit('ready')
            }

            if (event.data === window.YT.PlayerState.PAUSED) {
              isPlaying.value = false

              stopYoutubeProgressPolling()
              showPlayerControls()
            }

            if (event.data === window.YT.PlayerState.ENDED) {
              isPlaying.value = false
              playRequested = false

              stopYoutubeProgressPolling()
              showPlayerControls()

              emit('ended')
            }
          },

          onError: event => {
            console.error('YouTube player error:', event.data)

            isLoading.value = false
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
    // focus player after fullscreen change
    await videoContainer.value.requestFullscreen()
    handleUserInteraction()
    if (localVideo.value) {
      localVideo.value.focus()
    } else {
      const iframe = videoContainer.value?.querySelector('iframe')
      iframe?.focus()
    }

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

  // wenn fullscreen verlassen wird → fokus auf player
  if (!document.fullscreenElement) {
    handleUserInteraction()

    if (localVideo.value) {
      localVideo.value.focus()
    } else {
      const iframe = videoContainer.value?.querySelector('iframe')
      iframe?.focus()
    }
  }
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

  if (isPlaying.value) {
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
    if (isPlaying.value) {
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

// FULLSCREEN BUTTON
.video-overlay {
  position: absolute;
  left: 50%;

  z-index: 20;

  transform: translateX(-50%);

  pointer-events: none;
  opacity: 1;
}

.video-container--youtube .video-overlay {
  bottom: 13px;
}

.video-container--local .video-overlay {
  bottom: 35px;
}

.video-overlay--hidden {
  opacity: 0;
  pointer-events: none;
}

.fullscreen-btn {
  color: white;
  background: rgba(0, 0, 0, 0.45);

  pointer-events: auto;

  //width: clamp(32px, 10vw, 48px);
  //height: clamp(32px, 10vw, 48px);
  //min-width: 0;
  //min-height: 0;
  //
  //padding: 0;

  font-size: clamp(12px, 4vw, 20px);
}

// FULLSCREEN CONTAINER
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

// FULLSCREEN BUTTON POSITION
.video-container--youtube:fullscreen .video-overlay {
  bottom: 13px;
}

.video-container--local:fullscreen .video-overlay {
  bottom: 35px;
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

// OVERLAY CONTAINER (e.g. REPS)
.video-player-overlay {
  position: absolute;
  right: 20px;

  z-index: 20;

  display: flex;
  align-items: center;
  gap: 8px;

  color: white;
  font-size: 32px;
  font-weight: bold;

  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.9),
  0 0 10px rgba(0, 0, 0, 0.8);

  pointer-events: none;
}

.video-container--youtube .video-player-overlay {
  bottom: 90px;
}

.video-container--local .video-player-overlay {
  bottom: 75px;
}

.video-container--youtube:fullscreen .video-player-overlay {
  bottom: 90px;
  right: 40px;
  font-size: 48px;
}

.video-container--local:fullscreen .video-player-overlay {
  bottom: 75px;
  right: 40px;
  font-size: 48px;
}

// VOLUME OVERLAY


/* VOLUME OVERLAY */
.volume-overlay {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  z-index: 30;

  display: flex;
  align-items: center;
  gap: 12px;

  padding: 14px 18px;
  border-radius: 12px;

  color: white;
  background: rgba(0, 0, 0, 0.75);

  pointer-events: none;
  font-size: 14px;
  font-weight: 600;
}

.volume-overlay__bar {
  width: 100px;
  height: 5px;
  overflow: hidden;
  border-radius: 5px;
  background: rgba(255, 255, 255, 0.3);
}

.volume-overlay__fill {
  height: 100%;
  background: white;
  transition: width 0.08s ease;
}

.volume-overlay-enter-active,
.volume-overlay-leave-active {
  transition: opacity 0.15s ease;
}

.volume-overlay-enter-from,
.volume-overlay-leave-to {
  opacity: 0;
}

</style>
