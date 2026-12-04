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
      :id="youtubeHostId"
      ref="youtubeHost"
      class="video-youtube-host"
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
        :label="$t('videoPlayer.retry')"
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
        <q-tooltip>{{ $t('videoPlayer.previous') }}</q-tooltip>
      </q-btn>

      <!-- Button: Optionen (ausfahrbare Mini-Toolbar) -->
      <q-btn
        flat
        round
        dense
        size="md"
        icon="menu"
        class="fullscreen-btn q-mr-xs"
        :aria-label="$t('videoPlayer.options')"
        @click.stop
      >
        <q-tooltip>{{ $t('videoPlayer.options') }}</q-tooltip>

        <q-menu
          v-model="controlsMenuOpen"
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
              :aria-label="$t('videoPlayer.toggleLoop')"
              :class="{ 'video-controls-btn--active': loopEnabled }"
              @click="toggleLoop"
            >
              <q-tooltip>
                {{ loopEnabled
                  ? $t('videoPlayer.loopOff')
                  : $t('videoPlayer.loopOn') }}
              </q-tooltip>
            </q-btn>

            <q-btn
              ref="muteButtonRef"
              flat
              round
              dense
              :icon="isMuted ? 'volume_off' : 'volume_up'"
              :class="{ 'video-controls-btn--active': isMuted }"
              :aria-label="isMuted
                ? $t('videoPlayer.unmute')
                : $t('videoPlayer.mute')"
              @click="toggleMute"
              @mouseenter="openVolumeMenu"
              @mouseleave="scheduleVolumeMenuClose"
            >
              <q-tooltip v-if="!volumeMenuOpen">
                {{ isMuted
                  ? $t('videoPlayer.unmute')
                  : $t('videoPlayer.mute') }}
              </q-tooltip>

              <q-menu
                v-model="volumeMenuOpen"
                anchor="top middle"
                self="bottom middle"
                dark
                class="video-volume-menu"
                @mouseenter="cancelVolumeMenuClose"
                @mouseleave="scheduleVolumeMenuClose"
                @click.stop
              >
                <div class="video-volume-menu__body">
                  <q-icon
                    :name="volumeLevel === 0
                      ? 'volume_off'
                      : volumeLevel < 50
                        ? 'volume_down'
                        : 'volume_up'"
                    size="18px"
                  />

                  <q-slider
                    :model-value="volumeLevel"
                    :min="0"
                    :max="100"
                    :step="5"
                    class="video-volume-menu__slider"
                    :aria-label="$t('videoPlayer.volume')"
                    @update:model-value="setVolumePercent"
                  />

                  <span class="video-volume-menu__value">
                    {{ volumeLevel }}%
                  </span>
                </div>
              </q-menu>
            </q-btn>

            <q-btn
              flat
              round
              dense
              icon="mdi-speedometer"
              :class="{ 'video-controls-btn--active': speed !== 1 }"
              :aria-label="$t('videoPlayer.speed')"
              @click.stop
            >
              <q-tooltip>
                {{ $t('videoPlayer.speed') }}: {{ speed }}x
              </q-tooltip>

              <q-menu
                anchor="top middle"
                self="bottom middle"
                dark
                class="video-speed-menu"
                @click.stop
              >
                <div class="video-speed-menu__body">
                  <div class="video-speed-menu__head">
                    <span>{{ $t('videoPlayer.speed') }}</span>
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
              :aria-label="$t('videoPlayer.musicPlayer')"
              @click="toggleMusicPlayer"
            >
              <q-tooltip>
                {{ isMusicPlayerVisible ? 'Musikplayer ausblenden' : 'Musikplayer öffnen' }}
              </q-tooltip>
            </q-btn>

            <q-btn
              v-if="!miniPlayer"
              flat
              round
              dense
              icon="mdi-picture-in-picture-bottom-right"
              :aria-label="$t('videoPlayer.miniPlayer')"
              @click.stop="openInMiniPlayer"
            >
              <q-tooltip>{{ $t('videoPlayer.miniPlayer') }}</q-tooltip>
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
        <q-tooltip>{{ $t('videoPlayer.fullscreen') }}</q-tooltip>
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
        :aria-label="tracked
          ? $t('videoPlayer.unmarkDone')
          : $t('videoPlayer.markDone')"
        @click="handleTrackClick($event)"
      >
        <q-tooltip v-if="!trackAsMenu">
          {{
            tracked
              ? $t('videoPlayer.unmarkDone')
              : $t('videoPlayer.markDone')
          }}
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
        <q-tooltip>{{ $t('videoPlayer.next') }}</q-tooltip>
      </q-btn>
    </div>
  </div>
</template>

<script setup>
// region IMPORTS
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {onBeforeRouteLeave} from 'vue-router'

import {fileSystemService} from '@/services/files/fileSystemService'
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {i18n} from '@/boot/i18n'
import {useStoreConfig} from '@/stores/storeConfig'
import {extractYouTubeId} from '@/utils/youtube'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {
  isActiveVideoPlayer,
  registerVideoPlayer,
  setActiveVideoPlayer,
  setVideoPlayerPlaying
} from '@/composables/useVideoPlaybackManager'
import {useVideoMiniPlayer} from '@/composables/useVideoMiniPlayer'
import {useMediaFocus} from '@/composables/useMediaFocus'
// endregion

// region PROPS / EMITS
const props = defineProps({
  video: {
    type: Object,
    default: null
  },

  // Deprecated/ignoriert: Es wird nie automatisch gestartet (immer nur
  // cue/preload). Nur noch der API-Kompatibilität wegen vorhanden.
  autoplay: {
    type: Boolean,
    default: false
  },

  // Inline im Vue-Flow-Canvas (Content-Node): Der Canvas ist transformiert,
  // deshalb funktioniert `position: fixed` dort nicht. Vollbild wird dann
  // über die Element-Fullscreen-API genommen (Top-Layer, füllt den Screen).
  inline: {
    type: Boolean,
    default: false
  },

  // Im Mini-Player selbst: Das Menü bietet dann nicht noch einmal
  // „Im Mini-Player öffnen“ an.
  miniPlayer: {
    type: Boolean,
    default: false
  },

  // Startposition in Sekunden (Mini-Player setzt die Wiedergabe dort fort).
  startTime: {
    type: Number,
    default: 0
  },

  /*
   * Auto-Mini (Video-Bibliothek): Läuft das Video und der Player verschwindet
   * aus dem Sichtfeld oder die Seite wird verlassen, wandert die Wiedergabe
   * in den globalen Mini-Player unten rechts – inklusive Position.
   */
  autoMini: {
    type: Boolean,
    default: false
  },

  /*
   * Mini-Player: startet die Quelle selbst, sobald sie bereit ist. Ein
   * externes `play()` käme bei YouTube zu früh (Video noch nicht gecued).
   */
  startPlaying: {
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
  'change-playback-rate',
  'mini-player'
])
// endregion

// region VARIABLES
const videoContainer = ref(null)
const localVideo = ref(null)
const localVideoUrl = ref(null)

// Räumt die zuletzt erzeugte Objekt-URL auf (kommt aus dem Datei-Service).
let localVideoRevoker = null

// Eindeutige Instanz: mehrere Player (z. B. inline in Inhalts-Nodes)
// dürfen nicht denselben YouTube-Host bzw. dieselbe Tastatur-Zuordnung
// verwenden.
const playerInstanceId = `video-player-${crypto.randomUUID()}`
const youtubeHostId = `youtube-host-${crypto.randomUUID()}`
const youtubeHost = ref(null)
let unregisterVideoPlayer = null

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

const {
  isOpen: miniPlayerOpen,
  activeVideo: miniPlayerVideo,
  openMiniPlayer: showVideoMiniPlayer,
  closeMiniPlayer
} = useVideoMiniPlayer()

const {activeMedia, setActiveMedia} = useMediaFocus()

const localFiles = useLocalFileAccessStore()
const storeConfig = useStoreConfig()

// Script-Übersetzungen (Fehlertexte, Button-Labels).
const t = i18n.global.t

// Lautstärke kommt aus der globalen Geräte-Einstellung (Default 50 %).
const clampVolume = value => Math.min(1, Math.max(0, Number(value) || 0))

// volume overlay
const volumeOverlayVisible = ref(false)
const volumeLevel = ref(Math.round(clampVolume(storeConfig.settings.volume) * 100))
let volumeOverlayTimeout = null

// Hover-Lautstärkekarte am Mute-Button
const muteButtonRef = ref(null)
const volumeMenuOpen = ref(false)
let volumeMenuCloseTimeout = null

// Wiedergabe-Optionen (Mini-Toolbar)
const loopEnabled = ref(false)
const isMuted = ref(false)
const controlsMenuOpen = ref(false)

let controlsHideTimeout = null
let playerHovered = false
let controlsHold = false

let youtubePlayer = null
let youtubePlayerReady = null
let playbackRequest = 0
let youtubeProgressInterval = null
let playRequested = false

/*
 * Website-Vollbild (Header, Skilltree-Toolbar, RLG-Settings über
 * AppFullscreen) und Player-Vollbild (dieser Button) benutzen beide den
 * Dokument-Fullscreen. Ohne dieses Flag würde der Player bei jedem fremden
 * Fullscreen-Aufruf in sein eigenes Layout springen.
 */
let ownsDocumentFullscreen = false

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
    return t('videoPlayer.errors.offlineTitle')
  }
  if (errorType.value === 'no_source' || errorType.value === 'no_video') {
    return t('videoPlayer.errors.noSourceTitle')
  }
  if (errorType.value === 'local_file_missing_and_no_youtube') {
    return t('videoPlayer.errors.localMissingTitle')
  }
  if (errorType.value === 'youtube_error') {
    return t('videoPlayer.errors.youtubeTitle')
  }
  return t('videoPlayer.errors.genericTitle')
})

const errorDescription = computed(() => {
  if (errorType.value === 'offline') {
    return t('videoPlayer.errors.offlineDescription')
  }
  if (errorType.value === 'local_file_missing_and_no_youtube') {
    return t('videoPlayer.errors.localMissingDescription')
  }
  if (errorType.value === 'no_source' || errorType.value === 'no_video') {
    return t('videoPlayer.errors.noSourceDescription')
  }
  if (errorType.value === 'youtube_error') {
    return t('videoPlayer.errors.youtubeDescription')
  }
  return t('videoPlayer.errors.genericDescription')
})
// endregion

// region LIFECYCLE HOOKS
// Initializes the player when the component is mounted.
onMounted(async () => {
  document.addEventListener('fullscreenchange', handleFullscreenChange)
  window.addEventListener('keydown', handleKeyboardShortcuts, true)
  window.addEventListener('online', handleOnline)

  unregisterVideoPlayer = registerVideoPlayer(playerInstanceId, {pause})
  setActiveVideoPlayer(playerInstanceId)

  if (props.autoMini) {
    setupAutoMiniObserver()
  }

  if (props.video) {
    await playVideo(props.video)
  }
})

// Cleans up the player and local video URL.
onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
  window.removeEventListener('keydown', handleKeyboardShortcuts, true)
  window.removeEventListener('online', handleOnline)

  unregisterVideoPlayer?.()
  unregisterVideoPlayer = null

  teardownAutoMiniObserver()

  document.documentElement.classList.remove('video-fullscreen')
  document.body.classList.remove('video-fullscreen')

  // Nur den vom Player geöffneten Fullscreen beenden. Ein Website-Vollbild
  // (Header/Toolbar) gehört nicht dem Player und bleibt beim Navigieren offen.
  if (ownsDocumentFullscreen) {
    ownsDocumentFullscreen = false
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {})
    }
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

/*
 * Beobachtet die **Wiedergabe-Identität**, nicht das Objekt: Eltern bauen
 * die `video`-Prop teilweise bei jedem Render neu (z. B.
 * `resolveSkillVideo()` direkt im Template). Ein Watcher auf der Objekt-
 * Referenz würde dann bei jedem Render `playVideo()` auslösen – das Video
 * springt zurück auf das YouTube-Thumbnail und beginnt von vorn.
 */
const playbackKey = computed(() => {
  const video = props.video

  if (!video) {
    return ''
  }

  return [
    video.id ?? '',
    extractYouTubeId(video.youtubeId || video.id) ?? '',
    video.localFilePath ?? ''
  ].join('|')
})

watch(
  playbackKey,
  async () => {
    await playVideo(props.video)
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
/**
 * Setzt die Startposition (Mini-Player) auf ein `<video>`-Element. Läuft
 * erst, wenn die Metadaten da sind – sonst wird der Seek ignoriert.
 */
function applyStartTime(element) {
  const start = Number(props.startTime)

  if (!element || !Number.isFinite(start) || start <= 0) {
    return
  }

  const seek = () => {
    const mediaDuration = Number(element.duration)
    const target = Number.isFinite(mediaDuration) && mediaDuration > 0
      ? Math.min(start, Math.max(0, mediaDuration - 0.5))
      : start

    try {
      element.currentTime = target
    } catch {
      // Seek nicht möglich (z. B. noch nicht geladen) – Start bleibt 0.
    }
  }

  if (element.readyState >= 1) {
    seek()
    return
  }

  element.addEventListener('loadedmetadata', seek, {once: true})
}

// STARTS THE LOCAL VIDEO ONCE IT IS READY FOR PLAYBACK.
function handleLocalVideoReady() {
  isLoading.value = false

  duration.value = localVideo.value?.duration ?? 0

  if (localVideo.value) {
    localVideo.value.playbackRate = props.playbackRate

    const initialVolume = clampVolume(storeConfig.settings.volume)

    localVideo.value.volume = initialVolume
    localVideo.value.muted = initialVolume === 0

    volumeLevel.value = Math.round(initialVolume * 100)
    isMuted.value = localVideo.value.muted

    // Mini-Player: an der übergebenen Position fortsetzen.
    applyStartTime(localVideo.value)
  }

  emit('ready')

  // Regel: nie automatisch starten – nur cue/preload. `autoplay` wird
  // bewusst ignoriert; Play nur über explizite Nutzer-Interaktion.
  if (!playRequested) {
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

  localVideoRevoker?.()
  localVideoRevoker = null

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

    const fileHandle = await fileSystemService.findFile(
      directoryHandle,
      video.localFilePath
    )

    if (!fileHandle) {
      return false
    }

    const {url, revoke} = await fileSystemService.createObjectUrl(fileHandle)

    localVideoRevoker = revoke

    return url
  } catch (error) {
    emit('error', error)

    return false
  }
}

// Handles local video playback.
function handleLocalVideoPlay() {
  isPlaying.value = true
  setVideoPlayerPlaying(playerInstanceId, true)
  setActiveMedia('video')

  // Playback counts as interaction: show the overlay and start the
  // inactivity timer.
  showPlayerControls()
}

// Handles local video pause.
function handleLocalVideoPause() {
  isPlaying.value = false
  setVideoPlayerPlaying(playerInstanceId, false)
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

  // Regel: nie automatisch starten (Ausnahme: `startPlaying` im Mini-Player).

  if (props.startPlaying) {
    playRequested = true
  }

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

    if (playRequested) {
      youtubePlayer.loadVideoById({
        videoId: youtubeId,
        startSeconds: Math.max(0, Number(props.startTime) || 0)
      })
      playRequested = false
    } else {
      youtubePlayer.cueVideoById({
        videoId: youtubeId,
        startSeconds: Math.max(0, Number(props.startTime) || 0)
      })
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

  // YouTube: gecued → direkt starten; sonst erledigt das playVideo().
  if (youtubePlayer) {
    youtubePlayer.playVideo?.()
    playRequested = false
  }
}

// Play/Pause für die Leertaste.
function togglePlayback() {
  if (isPlaying.value) {
    pause()
    return
  }

  play()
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
  holdControls,
  getPlaybackState
})
// endregion

// region AUTO-MINI
//
// Video-Bibliothek: Verschwindet der Player aus dem Sichtfeld oder wird die
// Seite verlassen, läuft die Wiedergabe in der globalen Mini-Ansicht weiter.
// Gilt für lokale Videos und YouTube gleichermaßen, weil die Position aus
// `<video>` bzw. der YouTube-API gelesen wird.

let visibilityObserver = null

function getPlaybackState() {
  const time = localVideo.value
    ? localVideo.value.currentTime
    : Number(youtubePlayer?.getCurrentTime?.())

  return {
    currentTime: Number.isFinite(time) ? time : 0,
    playing: isPlaying.value,
    duration: duration.value
  }
}

function handOffToMiniPlayer() {
  if (!props.autoMini || !props.video || props.miniPlayer || props.inline) {
    return false
  }

  if (!isPlaying.value) {
    return false
  }

  return openInMiniPlayer()
}

function setupAutoMiniObserver() {
  if (visibilityObserver || typeof IntersectionObserver === 'undefined') {
    return
  }

  visibilityObserver = new IntersectionObserver(entries => {
    const entry = entries[0]

    if (!entry || entry.intersectionRatio > 0.35) {
      return
    }

    handOffToMiniPlayer()
  }, {threshold: [0, 0.35, 1]})

  if (videoContainer.value) {
    visibilityObserver.observe(videoContainer.value)
  }
}

function teardownAutoMiniObserver() {
  visibilityObserver?.disconnect()
  visibilityObserver = null
}

// Seitenwechsel (andere Section/Route) → Mini-Player, bevor die Seite weg ist.
if (props.autoMini) {
  onBeforeRouteLeave(() => {
    handOffToMiniPlayer()
  })
}

// Spielt der sichtbare Player wieder, schließt sich die Mini-Ansicht.
watch(isPlaying, playing => {
  if (!playing || !props.autoMini || props.miniPlayer) {
    return
  }

  if (miniPlayerOpen.value && miniPlayerVideo.value === props.video) {
    closeMiniPlayer()
  }
})
// endregion

// region CONTROLS


function handleKeyboardShortcuts(event) {
  // Nur der zuletzt aktive Player reagiert – sonst würden mehrere inline
  // Player mit derselben Leertaste gleichzeitig schalten.
  if (!isActiveVideoPlayer(playerInstanceId)) {
    return
  }

  // Nicht auslösen, wenn gerade in ein Eingabefeld getippt wird
  const target = event.target

  if (
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target?.isContentEditable
  ) {
    return
  }

  // Leertaste: immer Play/Pause – auch bei offenem Menü. Ausnahme ist
  // der Mute-Button: hat er den Fokus, bleibt Space sein nativer Klick.
  if (event.code === 'Space' || event.key === ' ') {
    // Nur wenn der Video-Player zuletzt benutzt wurde (nicht der Audio-Player).
    if (activeMedia.value !== 'video') {
      return
    }

    const muteElement = muteButtonRef.value?.$el ?? muteButtonRef.value

    if (
      muteElement instanceof HTMLElement &&
      muteElement.contains(document.activeElement)
    ) {
      return
    }

    event.preventDefault()
    togglePlayback()
    handleUserInteraction()
    return
  }

  // Pfeiltasten: Lautstärke (↑/↓) und 5 s springen (←/→) – global, wenn
  // dieser Player der zuletzt benutzte ist, sonst nur bei Hover/Fokus.
  const playerIsActive =
    playerHovered ||
    activeMedia.value === 'video' ||
    videoContainer.value?.contains(document.activeElement)

  if (
    playerIsActive &&
    (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
  ) {
    event.preventDefault()

    seekRelative(event.key === 'ArrowRight' ? 5 : -5)
    handleUserInteraction()
    return
  }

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


/** Springt relativ (Sekunden) – lokal über currentTime, YouTube über seekTo. */
function seekRelative(seconds) {
  if (localVideo.value) {
    const max = Number(localVideo.value.duration) || 0
    const next = localVideo.value.currentTime + seconds

    localVideo.value.currentTime = max > 0
      ? Math.max(0, Math.min(max, next))
      : Math.max(0, next)

    return
  }

  if (youtubePlayer) {
    const time = Number(youtubePlayer.getCurrentTime?.()) || 0
    youtubePlayer.seekTo?.(Math.max(0, time + seconds), true)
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

  persistVolume()
  showVolumeOverlay()
}

// Übernimmt die aktuelle Lautstärke in die globale Geräte-Einstellung.
function persistVolume() {
  storeConfig.settings.volume = clampVolume(volumeLevel.value / 100)
}

// Setzt die Lautstärke direkt (Slider in der Hover-Karte und Keyboard).
function setVolumePercent(percent) {
  const value = Math.max(0, Math.min(100, Math.round(Number(percent) || 0)))

  if (localVideo.value) {
    localVideo.value.volume = value / 100
    localVideo.value.muted = value === 0
  }

  if (youtubePlayerReady && youtubePlayer) {
    youtubePlayer.setVolume(value)

    if (value === 0) {
      youtubePlayer.mute()
    } else if (youtubePlayer.isMuted()) {
      youtubePlayer.unMute()
    }
  }

  volumeLevel.value = value
  isMuted.value = value === 0
  persistVolume()
}

// Hover-Karte am Mute-Button (Desktop): kurz offen halten, damit die
// Maus vom Button in die Karte wandern kann.
function openVolumeMenu() {
  clearTimeout(volumeMenuCloseTimeout)
  volumeMenuOpen.value = true
}

function cancelVolumeMenuClose() {
  clearTimeout(volumeMenuCloseTimeout)
}

function scheduleVolumeMenuClose() {
  clearTimeout(volumeMenuCloseTimeout)
  volumeMenuCloseTimeout = window.setTimeout(() => {
    volumeMenuOpen.value = false
  }, 250)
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

  // Auch Änderungen über die nativen Controls gelten global.
  persistVolume()
}

// handle video navigation
function navigateVideo(direction) {
  handleUserInteraction()
  emit(direction)
}

// handle checkbox tracking (Parent schreibt in die Statistik)
function toggleTracked(event) {
  handleUserInteraction()
  emit('toggle-track', event)
}

// Klick auf den Track-Button: im Menü-Modus übernimmt das eingebettete
// q-menu das Öffnen, sonst direkt togglen.
function handleTrackClick(event) {
  if (props.trackAsMenu) {
    return
  }

  toggleTracked(event)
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
        if (!youtubeHost.value) {
          reject(new Error('YouTube host element missing'))
          return
        }

        youtubePlayer = new window.YT.Player(youtubeHost.value, {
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

              const initialVolume = Math.round(
                clampVolume(storeConfig.settings.volume) * 100
              )

              youtubePlayer.setVolume(initialVolume)

              if (initialVolume === 0) {
                youtubePlayer.mute()
                isMuted.value = true
              } else {
                isMuted.value = Boolean(youtubePlayer.isMuted?.())
              }

              volumeLevel.value = initialVolume

              resolve()
            },

            onStateChange: event => {
              if (event.data === window.YT.PlayerState.PLAYING) {
                isLoading.value = false
                hasError.value = false
                isPlaying.value = true
                playRequested = false
                setVideoPlayerPlaying(playerInstanceId, true)
                setActiveMedia('video')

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
                setVideoPlayerPlaying(playerInstanceId, false)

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
                setVideoPlayerPlaying(playerInstanceId, false)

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
/**
 * Es gibt zwei Vollbild-Begriffe, die sich denselben Dokument-Fullscreen
 * teilen:
 *  - **Website-Vollbild** → `AppFullscreen` (Header-Reveal, Skilltree-Toolbar,
 *    RLG-Settings). Nur die Browser-Chrome verschwindet.
 *  - **Player-Vollbild** → dieser Button. Zusätzlich wird das Player-Layout
 *    aktiviert (`video-container--fullscreen`, `body.video-fullscreen`).
 *
 * `ownsDocumentFullscreen` unterscheidet beides: Fremde Aufrufe dürfen das
 * Player-Layout weder aktivieren noch beenden.
 */

function applyPlayerFullscreenLayout(withDocumentClasses = true) {
  isFullscreen.value = true

  if (withDocumentClasses) {
    document.documentElement.classList.add('video-fullscreen')
    document.body.classList.add('video-fullscreen')
  }
}

function clearPlayerFullscreenLayout() {
  isFullscreen.value = false
  document.documentElement.classList.remove('video-fullscreen')
  document.body.classList.remove('video-fullscreen')
}

function focusPlayer() {
  if (localVideo.value) {
    localVideo.value.focus()
  } else {
    videoContainer.value?.querySelector('iframe')?.focus()
  }
}

async function unlockOrientation() {
  try {
    await screen.orientation.unlock()
  } catch {
    // Orientation Lock wird nicht unterstützt
  }
}

// Toggles the player fullscreen (not the website fullscreen).
async function toggleFullscreen() {
  if (!videoContainer.value) {
    return
  }

  // Player-Vollbild verlassen
  if (isFullscreen.value) {
    clearPlayerFullscreenLayout()
    await unlockOrientation()

    // Nur den Fullscreen beenden, den der Player selbst geöffnet hat.
    // Ein Website-Vollbild (Header) bleibt bestehen.
    if (ownsDocumentFullscreen) {
      ownsDocumentFullscreen = false
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {})
      }
    }

    centerPlayerInViewport()
    return
  }

  if (!document.fullscreenElement) {
    let entered = false

    // Inline im Canvas: Der Canvas ist transformiert, `position: fixed`
    // würde nur die Node füllen. Das Player-Element selbst in den
    // Fullscreen-Top-Layer nehmen – es füllt dann den echten Screen.
    if (props.inline) {
      try {
        await videoContainer.value.requestFullscreen()
        entered = true
      } catch {
        // Fallback unten: Dokument-Fullscreen (ältere/eingeschränkte Browser).
      }
    }

    if (!entered) {
      // Das komplette Dokument in Fullscreen nehmen, damit Music-Overlay
      // und Quasar-Dialoge (Portale im <body>) sichtbar bleiben.
      try {
        await document.documentElement.requestFullscreen()
      } catch {
        return
      }
    }

    ownsDocumentFullscreen = true

    // Beim Element-Fullscreen keine Body-/HTML-Klassen: Die App-Chrome
    // liegt ohnehin unter dem Top-Layer und soll nach dem Exit unverändert sein.
    applyPlayerFullscreenLayout(!entered)
  } else {
    applyPlayerFullscreenLayout()
  }

  handleUserInteraction()
  focusPlayer()

  try {
    await screen.orientation.lock('landscape')
  } catch {
    // Orientation Lock wird nicht unterstützt
  }
}

// Öffnet den aktuellen Film in der globalen schwebenden Mini-Ansicht.
// Die Quelle wird pausiert; der Mini-Player übernimmt an derselben Position
// (Autoplay, wenn die Quelle lief). Das Event erlaubt dem Aufrufer, seine
// Ansicht zu schließen.
function openInMiniPlayer(options = {}) {
  if (!props.video) {
    return false
  }

  const state = getPlaybackState()
  const time = Number(options.startTime ?? state.currentTime) || 0
  const shouldPlay = options.autoplay ?? state.playing

  pause()
  controlsMenuOpen.value = false

  if (!showVideoMiniPlayer(props.video, {
    autoplay: shouldPlay,
    startTime: time
  })) {
    return false
  }

  emit('mini-player', props.video)

  return true
}

/**
 * Reagiert nur auf das **Verlassen** des Fullscreens. Aktiviert wird das
 * Player-Layout ausschließlich in `toggleFullscreen()` – sonst würde jeder
 * Website-Fullscreen (Header/Toolbar) den Player mitnehmen.
 */
function handleFullscreenChange() {
  if (document.fullscreenElement) {
    return
  }

  ownsDocumentFullscreen = false

  if (!isFullscreen.value) {
    return
  }

  clearPlayerFullscreenLayout()
  unlockOrientation()
  centerPlayerInViewport()
  handleUserInteraction()
  focusPlayer()
}

// Nach dem Fullscreen wird der Viewport auf den Player zentriert
// (im Builder liegt er am Seitenende ⇒ effektiv ganz nach unten).
function centerPlayerInViewport() {
  requestAnimationFrame(() => {
    const element = videoContainer.value

    if (!element) {
      return
    }

    const rect = element.getBoundingClientRect()
    const viewportHeight = window.innerHeight
    const offset = Math.max(0, (viewportHeight - rect.height) / 2)
    const target = window.scrollY + rect.top - offset

    window.scrollTo({
      top: Math.max(0, target),
      behavior: 'instant'
    })
  })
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
  setActiveVideoPlayer(playerInstanceId)
  setActiveMedia('video')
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
  setActiveMedia('video')
  showPlayerControls()
}

// Only needed for the keyboard shortcuts (volume keys).
function handlePlayerLeave() {
  playerHovered = false

  // Verlässt die Maus den Player, läuft die Inaktivitätsuhr weiter.
  if (isPlaying.value && !controlsHold) {
    scheduleControlsHide()
  }
}

// Starts the timer that hides the overlay while playing.
// Solange die Maus über dem Player steht (auch über dem YouTube-iframe,
// der keine mousemove-Events liefert), bleibt das Overlay sichtbar.
function scheduleControlsHide() {
  clearTimeout(controlsHideTimeout)

  if (controlsHold) {
    return
  }

  controlsHideTimeout = window.setTimeout(() => {
    if (isPlaying.value && !controlsHold && !playerHovered) {
      showControls.value = false

      // Menüs hängen in `body` und würden sonst sichtbar bleiben.
      controlsMenuOpen.value = false
      volumeMenuOpen.value = false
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

.video-container .video-youtube-host,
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

// Hover-Lautstärkekarte über dem Mute-Button
.video-volume-menu__body {
  display: flex;
  align-items: center;
  gap: 10px;

  width: 200px;
  padding: 8px 12px;
}

.video-volume-menu__slider {
  flex: 1 1 auto;
}

.video-volume-menu__value {
  min-width: 34px;

  font-size: 11px;
  text-align: right;
  opacity: 0.85;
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

// Element-Fullscreen (inline im Canvas): Der Browser stellt das Element in
// den Top-Layer. Explizit auf die volle Fläche ziehen, damit die
// Canvas-Transform-Kette keine Rolle spielt.
.video-container:fullscreen {
  position: fixed;
  inset: 0;

  width: 100%;
  height: 100%;

  aspect-ratio: auto;

  background: #000;
}

.video-container--fullscreen .video-youtube-host {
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
