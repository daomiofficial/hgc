<template>
  <div
    ref="videoContainer"
    class="video-container"
    :class="{
      'video-container--local': localVideoUrl,
      'video-container--youtube': !localVideoUrl,
      'video-container--fullscreen': isFullscreen
    }"
    @mouseenter="handlePlayerEnter"
    @mouseleave="handlePlayerLeave"
    @mousemove="handleUserInteraction"
    @pointerdown="handleUserInteraction"
    @touchstart="handleUserInteraction"
    @click="handleUserInteraction"
  >
    <!-- YOUTUBE -->
    <div
      id="youtube-player"
      :class="{ 'video-hidden': localVideoUrl || hasError }"
    />

    <!-- LOCAL VIDEO -->
    <video
      v-if="localVideoUrl && !hasError"
      ref="localVideo"
      :src="localVideoUrl"
      class="video-player"
      controls
      playsinline
      :loop="loopEnabled"
      @canplay="handleLocalVideoReady"
      @error="handleLocalVideoError"
      @play="handleLocalVideoPlay"
      @pause="handleLocalVideoPause"
      @volumechange="handleLocalVolumeChange"
      @timeupdate="handleLocalVideoProgress"
      @ended="handleVideoEnded"
      @click="handleVideoClick"
      @touchend="handleVideoTouchEnd"
    />

    <!-- LOADING -->
    <div
      v-if="isLoading && !hasError"
      class="video-loading"
    >
      <div class="video-spinner"/>
    </div>

    <!-- ERROR / UNAVAILABLE SCREEN -->
    <div
      v-if="hasError"
      class="video-unavailable-screen column flex-center text-center"
    >
      <q-icon
        :name="errorIcon"
        class="video-unavailable-screen__icon"
      />
      <div class="video-unavailable-screen__title text-weight-medium text-grey-2">
        {{ errorTitle }}
      </div>
      <div class="video-unavailable-screen__description text-grey-4">
        {{ errorDescription }}
      </div>
      <q-btn
        flat
        dense
        color="primary"
        icon="refresh"
        label="Erneut versuchen"
        class="video-unavailable-screen__btn"
        @click="retryPlayback"
      />
    </div>

    <!-- TOP-RIGHT OVERLAY -->
    <div
      v-if="$slots['top-right']"
      class="video-overlay-top-right"
      :class="{ 'video-overlay--hidden': isPlaying && !showControls }"
    >
      <slot name="top-right"/>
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

      <!-- Button: Optionen (ausfahrbare Mini-Toolbar) -->
      <q-btn
        flat
        round
        dense
        size="md"
        icon="menu"
        class="fullscreen-btn q-mr-xs"
        aria-label="Wiedergabe-Optionen"
        @click.stop
      >
        <q-tooltip>Wiedergabe-Optionen</q-tooltip>

        <q-menu
          anchor="top middle"
          self="bottom middle"
          dark
          transition-show="scale"
          transition-hide="scale"
          class="video-controls-menu"
          @click.stop
        >
          <div class="video-controls-toolbar">
            <q-btn
              flat
              round
              dense
              :icon="loopEnabled ? 'repeat_on' : 'repeat'"
              :class="{ 'video-controls-btn--active': loopEnabled }"
              aria-label="Loop umschalten"
              @click="toggleLoop"
            >
              <q-tooltip>{{ loopEnabled ? 'Loop aus' : 'Loop an' }}</q-tooltip>
            </q-btn>

            <q-btn
              flat
              round
              dense
              :icon="isMuted ? 'volume_off' : 'volume_up'"
              :class="{ 'video-controls-btn--active': isMuted }"
              :aria-label="isMuted ? 'Ton an' : 'Stummschalten'"
              @click="toggleMute"
            >
              <q-tooltip>{{ isMuted ? 'Ton an' : 'Stummschalten' }}</q-tooltip>
            </q-btn>

            <q-btn
              flat
              round
              dense
              icon="mdi-speedometer"
              :class="{ 'video-controls-btn--active': speed !== 1 }"
              aria-label="Wiedergabegeschwindigkeit"
              @click.stop
            >
              <q-tooltip>Speed: {{ speed }}x</q-tooltip>

              <q-menu
                anchor="top middle"
                self="bottom middle"
                dark
                class="video-speed-menu"
                @click.stop
              >
                <div class="video-speed-menu__body">
                  <div class="video-speed-menu__head">
                    <span>Speed</span>
                    <strong>{{ speed }}x</strong>
                  </div>

                  <q-slider
                    :model-value="speed"
                    :min="0.25"
                    :max="2"
                    :step="0.25"
                    label
                    :label-value="`${speed}x`"
                    @update:model-value="onSpeedChange"
                  />
                </div>
              </q-menu>
            </q-btn>

            <q-btn
              flat
              round
              dense
              icon="mdi-music"
              :class="{ 'video-controls-btn--active': isMusicPlayerVisible }"
              aria-label="Musikplayer"
              @click="toggleMusicPlayer"
            >
              <q-tooltip>
                {{ isMusicPlayerVisible ? 'Musikplayer ausblenden' : 'Musikplayer öffnen' }}
              </q-tooltip>
            </q-btn>
          </div>
        </q-menu>
      </q-btn>

      <!-- Button: Fullscreen -->
      <q-btn
        flat
        round
        dense
        size="md"
        icon="fullscreen"
        class="fullscreen-btn"
        @click="toggleFullscreen"
      >
        <q-tooltip>Fullscreen</q-tooltip>
      </q-btn>

      <!-- Button: Check (nur im Workout Builder) -->
      <q-btn
        v-if="trackable"
        flat
        round
        dense
        size="md"
        :color="tracked ? 'primary' : ''"
        :icon="tracked ? 'mdi-checkbox-marked-outline' : 'mdi-checkbox-blank-outline'"
        class="fullscreen-btn overlay-check-btn q-ml-xs"
        :aria-label="tracked ? 'Erledigung entfernen' : 'Als erledigt markieren'"
        @click="handleTrackClick"
      >
        <q-tooltip v-if="!trackAsMenu">
          {{ tracked ? 'Erledigung entfernen' : 'Als erledigt markieren' }}
        </q-tooltip>

        <!-- Optionales Tracking-Menü (Reps/Sets) aus der Parent-Komponente.
             Im Menü-Modus öffnet der Klick auf den Button dieses q-menu. -->
        <slot name="track-menu"/>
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
  getFileHandleByPath
} from '@/utils/localFileSystem'
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {extractYouTubeId} from '@/utils/youtube'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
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
  },

  // Checkbox-Tracking (nur Workout Builder). Der Player kennt keine
  // Stores – die Parent-Komponente liefert Zustand und Aktion.
  trackable: {
    type: Boolean,
    default: false
  },

  tracked: {
    type: Boolean,
    default: false
  },

  // Öffnet statt des direkten Toggles ein Tracking-Menü (Slot
  // `track-menu`, z. B. Sätze/Reps erfassen). Der Commit selbst läuft
  // weiterhin über die Parent-Komponente.
  trackAsMenu: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'progress',
  'ended',
  'ready',
  'error',
  'previous',
  'next',
  'toggle-track',
  'change-playback-rate'
])
// endregion

// region VARIABLES
const videoContainer = ref(null)
const localVideo = ref(null)
const localVideoUrl = ref(null)

const isLoading = ref(false)
const hasError = ref(false)
const errorType = ref('')
const isPlaying = ref(false)
const showControls = ref(true)
const isFullscreen = ref(false)
const duration = ref(0)

// Wiedergabegeschwindigkeit im Player (funktioniert auch ohne Parent-Handler).
const speed = ref(Number(props.playbackRate) || 1)

const {
  isPlayerVisible: isMusicPlayerVisible,
  togglePlayer: toggleMusicPlayer
} = useMusicPlayer()

const localFiles = useLocalFileAccessStore()

// volume overlay
const volumeOverlayVisible = ref(false)
const volumeLevel = ref(100)
let volumeOverlayTimeout = null

// Wiedergabe-Optionen (Mini-Toolbar)
const loopEnabled = ref(false)
const isMuted = ref(false)

let controlsHideTimeout = null
let playerHovered = false
let controlsHold = false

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

const errorIcon = computed(() => {
  if (errorType.value === 'offline') {
    return 'cloud_off'
  }
  return 'videocam_off'
})

const errorTitle = computed(() => {
  if (errorType.value === 'offline') {
    return 'Video offline nicht verfügbar'
  }
  if (errorType.value === 'no_source' || errorType.value === 'no_video') {
    return 'Kein Video verfügbar'
  }
  if (errorType.value === 'local_file_missing_and_no_youtube') {
    return 'Lokale Datei nicht gefunden'
  }
  return 'Video nicht verfügbar'
})

const errorDescription = computed(() => {
  if (errorType.value === 'offline') {
    return 'Keine lokale Videodatei zugeordnet und keine Internetverbindung für YouTube vorhanden.'
  }
  if (errorType.value === 'local_file_missing_and_no_youtube') {
    return 'Die verknüpfte lokale Videodatei konnte nicht geladen werden und es ist keine YouTube-ID vorhanden.'
  }
  if (errorType.value === 'no_source' || errorType.value === 'no_video') {
    return 'Für dieses Element wurde weder eine lokale Datei noch eine gültige Video-ID hinterlegt.'
  }
  if (errorType.value === 'youtube_error') {
    return 'Das Video konnte auf YouTube nicht abgespielt werden.'
  }
  return 'Das Video konnte weder lokal noch über YouTube geladen werden.'
})
// endregion

// region LIFECYCLE HOOKS
// Initializes the player when the component is mounted.
onMounted(async () => {
  window.addEventListener('scroll', rememberScrollPosition)
  document.addEventListener('fullscreenchange', handleFullscreenChange)
  window.addEventListener('keydown', handleKeyboardShortcuts)
  window.addEventListener('online', handleOnline)

  if (props.video) {
    await playVideo(props.video)
  }
})

// Cleans up the player and local video URL.
onBeforeUnmount(() => {
  window.removeEventListener('scroll', rememberScrollPosition)
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
  window.removeEventListener('keydown', handleKeyboardShortcuts)
  window.removeEventListener('online', handleOnline)

  document.documentElement.classList.remove('video-fullscreen')
  document.body.classList.remove('video-fullscreen')

  if (document.fullscreenElement === document.documentElement) {
    document.exitFullscreen().catch(() => {})
  }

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
    speed.value = Number(rate) || 1
    setPlaybackRate(speed.value)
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

  URL.revokeObjectURL(localVideoUrl.value)
  localVideoUrl.value = null
}

// Loads the local file assigned to a video.
async function loadLocalVideo(video) {
  try {
    await localFiles.init()

    const directoryHandle = localFiles.videoHandle

    if (!directoryHandle) {
      return false
    }

    const hasPermission = await localFiles.refreshPermission('video')

    if (!hasPermission) {
      return false
    }

    const fileHandle = await getFileHandleByPath(
      directoryHandle,
      video.localFilePath
    )

    if (!fileHandle) {
      return false
    }

    const url = await createVideoUrl(fileHandle)

    return url
  } catch (error) {
    emit('error', error)

    return false
  }
}

// Handles local video playback.
function handleLocalVideoPlay() {
  isPlaying.value = true

  // Playback counts as interaction: show the overlay and start the
  // inactivity timer.
  showPlayerControls()
}

// Handles local video pause.
function handleLocalVideoPause() {
  isPlaying.value = false
  showPlayerControls()
}

function handleLocalVideoError(event) {
  console.error('VIDEO: ERROR', event)
  isLoading.value = false
  const youtubeId = extractYouTubeId(props.video?.youtubeId || props.video?.id)
  if (youtubeId && navigator.onLine) {
    localVideoUrl.value = null
    playVideo(props.video)
  } else {
    hasError.value = true
    errorType.value = !navigator.onLine ? 'offline' : 'local_file_missing_and_no_youtube'
    emit('error', event)
  }
}

function handleOnline() {
  if (hasError.value && (errorType.value === 'offline' || errorType.value === 'network_error')) {
    retryPlayback()
  }
}

function retryPlayback() {
  hasError.value = false
  errorType.value = ''
  youtubePlayerReady = null
  isLoading.value = true
  if (props.video) {
    playVideo(props.video)
  }
}

// endregion

// region PLAYBACK
// Switches between local playback and YouTube.
async function playVideo(video) {
  if (!video) {
    isLoading.value = false
    hasError.value = true
    errorType.value = 'no_video'
    return
  }

  const request = ++playbackRequest

  hasError.value = false
  errorType.value = ''
  duration.value = 0
  isLoading.value = true
  isPlaying.value = false
  showPlayerControls()

  playRequested = playRequested || props.autoplay

  stopYoutubeProgressPolling()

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
      isLoading.value = false
      hasError.value = false
      return
    }
  }

  // Fall back to YouTube.
  const youtubeId = extractYouTubeId(video.youtubeId || video.id)

  if (!youtubeId) {
    isLoading.value = false
    hasError.value = true
    errorType.value = video.localFilePath ? 'local_file_missing_and_no_youtube' : 'no_source'
    return
  }

  if (!navigator.onLine) {
    isLoading.value = false
    hasError.value = true
    errorType.value = 'offline'
    return
  }

  try {
    if (!youtubePlayer) {
      await initializeYouTubePlayer()
    } else {
      await youtubePlayerReady
    }
  } catch (err) {
    console.warn('[VideoPlayer] YouTube initialization failed:', err)
    if (request === playbackRequest) {
      isLoading.value = false
      hasError.value = true
      errorType.value = !navigator.onLine ? 'offline' : 'network_error'
    }
    return
  }

  // Ignore this request if a newer video was selected.
  if (request !== playbackRequest) {
    return
  }

  try {
    youtubePlayer.setPlaybackRate(props.playbackRate)

    if (props.autoplay || playRequested) {
      youtubePlayer.loadVideoById(youtubeId)
      playRequested = false
    } else {
      youtubePlayer.cueVideoById(youtubeId)
      isLoading.value = false
    }
  } catch (err) {
    console.error('YouTube loadVideo error:', err)
    isLoading.value = false
    hasError.value = true
    errorType.value = 'youtube_error'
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

// Nächstes Video nur laden (cue), nicht automatisch starten. Verwirft
// einen evtl. noch offenen Play-Wunsch vom vorherigen Video.
function preloadOnly() {
  playRequested = false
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

// Speed-Slider im Player-Menü: lokal anwenden und Parent informieren
// (Parent speichert die Rate ggf. am Playlist-Item).
function onSpeedChange(rate) {
  const value = Number(rate) || 1

  speed.value = value
  setPlaybackRate(value)
  emit('change-playback-rate', value)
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
  restart,
  preloadOnly,
  holdControls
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

    isMuted.value = video.muted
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
      isMuted.value = true
    } else {
      isMuted.value = youtubePlayer.isMuted()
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
    isMuted.value = localVideo.value.muted
    return
  }

  if (youtubePlayerReady && youtubePlayer) {
    if (youtubePlayer.isMuted()) {
      youtubePlayer.unMute()
      isMuted.value = false
    } else {
      youtubePlayer.mute()
      isMuted.value = true
    }
  }
}

function toggleLoop() {
  loopEnabled.value = !loopEnabled.value
}

// Hält Icon/Status synchron, wenn über die nativen Video-Controls
// stummgeschaltet oder die Lautstärke geändert wird.
function handleLocalVolumeChange() {
  if (!localVideo.value) {
    return
  }

  isMuted.value = localVideo.value.muted
  volumeLevel.value = Math.round(
    (localVideo.value.muted ? 0 : localVideo.value.volume) * 100
  )
}

// handle video navigation
function navigateVideo(direction) {
  handleUserInteraction()
  emit(direction)
}

// handle checkbox tracking (Parent schreibt in die Statistik)
function toggleTracked() {
  handleUserInteraction()
  emit('toggle-track')
}

// Klick auf den Track-Button: im Menü-Modus übernimmt das eingebettete
// q-menu das Öffnen, sonst direkt togglen.
function handleTrackClick() {
  if (props.trackAsMenu) {
    return
  }

  toggleTracked()
}

// endregion

// region YOUTUBE
// Loads the YouTube IFrame API when needed.
function loadYouTubeAPI() {
  return new Promise((resolve, reject) => {
    if (window.YT?.Player) {
      resolve()
      return
    }

    const previousCallback = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      if (typeof previousCallback === 'function') {
        previousCallback()
      }
      resolve()
    }

    const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]')
    if (existingScript) {
      setTimeout(() => {
        if (window.YT?.Player) {
          resolve()
        } else {
          reject(new Error('YouTube API timeout'))
        }
      }, 5000)
      return
    }

    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'

    const timeout = setTimeout(() => {
      reject(new Error('YouTube API timeout'))
    }, 5000)

    script.onload = () => {
      // API calls window.onYouTubeIframeAPIReady
    }

    script.onerror = () => {
      clearTimeout(timeout)
      reject(new Error('YouTube script load error'))
    }

    document.head.appendChild(script)
  })
}

// Creates the YouTube player and waits until it is ready.
function initializeYouTubePlayer() {
  if (youtubePlayerReady) {
    return youtubePlayerReady
  }

  youtubePlayerReady = loadYouTubeAPI().then(() => {
    return new Promise((resolve, reject) => {
      try {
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
              isMuted.value = Boolean(youtubePlayer.isMuted?.())

              resolve()
            },

            onStateChange: event => {
              if (event.data === window.YT.PlayerState.PLAYING) {
                isLoading.value = false
                hasError.value = false
                isPlaying.value = true
                playRequested = false

                startYoutubeProgressPolling()

                // Playback counts as interaction: show the overlay and
                // start the inactivity timer. Hovering must NOT keep it
                // visible – the iframe swallows mousemove events, so a
                // hover-based exception would keep the overlay forever.
                showPlayerControls()

                emit('ready')
              }

              if (event.data === window.YT.PlayerState.PAUSED) {
                isPlaying.value = false

                stopYoutubeProgressPolling()
                showPlayerControls()
              }

              if (event.data === window.YT.PlayerState.ENDED) {
                if (loopEnabled.value) {
                  playRequested = true
                  youtubePlayer.seekTo(0, true)
                  youtubePlayer.playVideo()
                  return
                }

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
              hasError.value = true
              errorType.value = 'youtube_error'
              emit('error', event.data)
            }
          }
        })
      } catch (err) {
        reject(err)
      }
    })
  }).catch(error => {
    youtubePlayerReady = null
    isLoading.value = false
    hasError.value = true
    errorType.value = !navigator.onLine ? 'offline' : 'network_error'
    throw error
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
    // Das komplette Dokument in Fullscreen nehmen, damit Music-Overlay
    // und Quasar-Dialoge (Portale im <body>) sichtbar bleiben.
    await document.documentElement.requestFullscreen()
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
  isFullscreen.value = document.fullscreenElement === document.documentElement
  document.documentElement.classList.toggle(
    'video-fullscreen',
    isFullscreen.value
  )
  document.body.classList.toggle('video-fullscreen', isFullscreen.value)

  if (isFullscreen.value) {
    return
  }

  requestAnimationFrame(() => {
    window.scrollTo({
      top: lastScrollPosition,
      behavior: 'instant'
    })
  })

  // wenn fullscreen verlassen wird → fokus auf player
  handleUserInteraction()

  if (localVideo.value) {
    localVideo.value.focus()
  } else {
    const iframe = videoContainer.value?.querySelector('iframe')
    iframe?.focus()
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
 *
 * Hiding is purely inactivity-based: any interaction shows the overlay
 * and restarts the timer, and the timer always runs while playing.
 * Hover must not suppress hiding – otherwise the YouTube iframe (which
 * swallows mousemove) would keep the overlay on screen forever.
 */
// Shows the overlay and restarts the hide timer.
function handleUserInteraction() {
  showPlayerControls()
}

function handleVideoClick() {
  // Let native controls handle their own clicks, but also show our overlay
  handleUserInteraction()
  // Don't prevent default - let native controls work
}

function handleVideoTouchEnd() {
  handleUserInteraction()
}

// Entering the player counts as interaction (shows + restarts timer).
function handlePlayerEnter() {
  playerHovered = true
  showPlayerControls()
}

// Only needed for the keyboard shortcuts (volume keys).
function handlePlayerLeave() {
  playerHovered = false
}

// Starts the timer that hides the overlay while playing.
function scheduleControlsHide() {
  clearTimeout(controlsHideTimeout)

  if (controlsHold) {
    return
  }

  controlsHideTimeout = window.setTimeout(() => {
    if (isPlaying.value && !controlsHold) {
      showControls.value = false
    }
  }, 4000)
}

// Shows the overlay – and restarts the hide timer while playing.
function showPlayerControls() {
  clearTimeout(controlsHideTimeout)
  showControls.value = true

  if (isPlaying.value) {
    scheduleControlsHide()
  }
}

// Hält das Overlay sichtbar, solange z. B. ein Tracking-Menü offen ist.
function holdControls(value) {
  controlsHold = Boolean(value)

  if (controlsHold) {
    clearTimeout(controlsHideTimeout)
    showControls.value = true
    return
  }

  if (isPlaying.value) {
    scheduleControlsHide()
  }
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
  container-type: inline-size;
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

  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: nowrap;
  gap: 2px;

  max-width: calc(100% - 8px);

  transform: translateX(-50%);

  pointer-events: none;
  opacity: 1;
}

// Buttons behalten ihre Größe; die Zeile bricht nie um.
.video-overlay > * {
  flex: 0 0 auto;
}

// Ausgeblendet = wirklich nicht klickbar (Kinder haben pointer-events: auto).
.video-overlay.video-overlay--hidden > * {
  pointer-events: none;
}

// Android/Handy: kompaktere Buttons, damit alle 5 in eine Zeile passen.
@media (max-width: 599px) {
  .video-overlay {
    gap: 1px;
  }

  .video-overlay .fullscreen-btn {
    width: 30px;
    height: 30px;
    min-width: 30px;
    min-height: 30px;
    padding: 0;

    margin-left: 0 !important;
    margin-right: 0 !important;

    font-size: 14px;
  }
}

.video-container--youtube .video-overlay {
  bottom: 13px;
}

.video-container--local .video-overlay {
  bottom: 35px;
}

// Both overlay variants must hide. Two classes → higher specificity than
// the single-class base rules (.video-overlay / .video-overlay-top-right),
// which would otherwise win by source order and keep the top-right slot
// (e.g. the skill video 3-dots button) visible.
.video-overlay.video-overlay--hidden,
.video-overlay-top-right.video-overlay--hidden {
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

// AUSFAHRBARE WIEDERGABE-TOOLBAR
.video-controls-menu {
  padding: 3px;

  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 999px;

  background: rgba(20, 20, 20, 0.92);
  box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
}

.video-controls-toolbar {
  display: flex;
  align-items: center;
  gap: 4px;

  .q-btn {
    color: rgba(255, 255, 255, 0.85);

    &:hover {
      color: #fff;
    }
  }
}

.video-controls-btn--active {
  color: var(--q-primary) !important;
}

// Speed-Slider im Burger-Menü
.video-speed-menu__body {
  width: 220px;
  padding: 10px 16px 6px;
}

.video-speed-menu__head {
  display: flex;
  align-items: center;
  justify-content: space-between;

  margin-bottom: 2px;

  font-size: 11px;
  opacity: 0.85;
}

// Icon size of the check button only (not the button size).
// Change the variable to adjust: 18px, 1.25em, clamp(12px, 4vw, 20px) …
.video-overlay .overlay-check-btn {
  --overlay-check-icon-size: 1.4em;

  .q-icon {
    font-size: var(--overlay-check-icon-size);
  }
}

// FULLSCREEN CONTAINER
.video-container--fullscreen {
  position: fixed;
  inset: 0;
  z-index: 3000;

  // inset:0 füllt den Viewport ohne 100vw/100vh – 100vw würde die
  // Scrollbar-Breite mitzählen und einen horizontalen/vertikalen
  // Überlauf erzeugen.
  width: auto;
  height: auto;
  aspect-ratio: auto;

  background: #000;

  display: flex;
  align-items: center;
  justify-content: center;
}

.video-container--fullscreen #youtube-player {
  width: 100%;
  height: 100%;
}

// FULLSCREEN BUTTON POSITION
.video-container--youtube.video-container--fullscreen .video-overlay {
  bottom: 13px;
}

.video-container--local.video-container--fullscreen .video-overlay {
  bottom: 35px;
}

html.video-fullscreen,
body.video-fullscreen {
  overflow: hidden;
}

/*
 * Während des Video-Fullscreens ist die App-Chrome weg.
 *
 * Der Player nimmt bewusst das GANZE Dokument in Fullscreen (damit
 * Quasar-Portale wie Dialoge und das Musik-Overlay sichtbar bleiben).
 * Dadurch liegt der Layout-Header weiter im Dokument und wird nur vom
 * Player-Overlay (z-index 3000) überdeckt. Das ist eine reine
 * Stapelreihenfolge-Annahme: `.video-container` hat `container-type:
 * inline-size` (erzeugt Containment + Stacking Context) und der Header
 * `position: fixed` mit eigenem Kontext – je nach Browser/Scroll-Zustand
 * kann der Header dadurch wieder obenauf landen.
 *
 * Darum hier explizit ausblenden statt auf z-index zu vertrauen.
 */
html.video-fullscreen .q-header,
body.video-fullscreen .q-header {
  display: none !important;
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

.video-unavailable-screen {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background: #111;
  color: white;
  z-index: 15;
  user-select: none;
  padding: 8px 12px;
  box-sizing: border-box;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;

  &__icon {
    font-size: clamp(22px, 6.5cqi, 40px);
    color: #9e9e9e;
    margin-bottom: 2px;
    flex-shrink: 0;
  }

  &__title {
    font-size: clamp(11.5px, 3.4cqi, 15px);
    line-height: 1.2;
    margin-top: 2px;
    max-width: 95%;
    white-space: normal;
    word-break: break-word;
    flex-shrink: 0;
  }

  &__description {
    font-size: clamp(9.5px, 2.5cqi, 12px);
    line-height: 1.25;
    margin-top: 2px;
    max-width: 95%;
    white-space: normal;
    word-break: break-word;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }

  &__btn {
    margin-top: 4px;
    font-size: clamp(9.5px, 2.6cqi, 12.5px);
    padding: 1px 8px;
    flex-shrink: 0;
    min-height: 24px;
  }
}

// Compact containers (e.g. mobile or small skill detail panel widgets)
@container (max-width: 320px) {
  .video-unavailable-screen {
    padding: 4px 6px;

    &__icon {
      font-size: 20px;
      margin-bottom: 0px;
    }

    &__title {
      font-size: 11px;
      margin-top: 1px;
    }

    &__description {
      font-size: 9px;
      -webkit-line-clamp: 1;
      margin-top: 1px;
    }

    &__btn {
      margin-top: 2px;
      font-size: 9.5px;
      min-height: 20px;
      padding: 0 4px;
    }
  }
}

.video-overlay-top-right {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 25;
  pointer-events: auto;
  opacity: 1;
  transition: opacity 0.3s ease;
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

.video-container--youtube.video-container--fullscreen .video-player-overlay {
  bottom: 90px;
  right: 40px;
  font-size: 48px;
}

.video-container--local.video-container--fullscreen .video-player-overlay {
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
