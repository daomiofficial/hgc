<template>
  <Teleport to="body">
    <section
      v-if="isOpen && activeVideo"
      ref="panelRef"
      class="video-mini"
      :class="{
        'video-mini--expanded': expanded,
        'video-mini--multi-accent': showMultiAccent
      }"
      :style="panelStyle"
      role="dialog"
      :aria-label="$t('videoMiniPlayer.dialogAria')"
      @mousemove="wakePlayerControls"
      @pointermove="wakePlayerControls"
      @pointerdown="wakePlayerControls"
      @touchstart="wakePlayerControls"
      @mouseleave="handlePanelLeave"
    >
      <header
        class="video-mini__head"
        @pointerdown="startDrag"
      >
        <span
          class="video-mini__resize-handle"
          role="button"
          tabindex="0"
          :aria-label="$t('videoMiniPlayer.maximize')"
          @pointerdown.stop="startResize($event, 'tl')"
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

        <span class="video-mini__title">{{ title }}</span>

        <!-- Online-/YouTube-Ton als Live-Audio (Tab-Capture mit Freigabe) -->
        <q-btn
          v-if="canCaptureAudio"
          class="video-mini__head-btn video-mini__music-btn toolbar-btn"
          :class="{'video-mini__music-btn--active': isCaptureActive}"
          flat
          round
          dense
          :icon="isCaptureActive ? 'mdi-waveform' : 'mdi-music'"
          :disable="isStarting"
          :aria-label="isCaptureActive
            ? $t('videoMiniPlayer.musicOff')
            : $t('videoMiniPlayer.musicOn')"
          @pointerdown.stop
          @click.stop="handleMusicButton"
        >
          <q-tooltip>
            {{ isCaptureActive
              ? $t('videoMiniPlayer.musicOff')
              : $t('videoMiniPlayer.musicOn') }}
          </q-tooltip>
        </q-btn>

        <q-btn
          v-if="canReturnToSource || canReturnToOrigin"
          class="video-mini__head-btn toolbar-btn"
          flat
          round
          dense
          icon="mdi-arrow-expand"
          :aria-label="returnLabel"
          @pointerdown.stop
          @click.stop="handleReturn"
        >
          <q-tooltip>{{ returnLabel }}</q-tooltip>
        </q-btn>

        <q-btn
          class="video-mini__close toolbar-btn"
          flat
          round
          dense
          icon="close"
          :aria-label="$t('videoMiniPlayer.close')"
          @pointerdown.stop
          @click.stop="handleClose"
        />
      </header>

      <div class="video-mini__body">
        <VideoPlayer
          ref="playerRef"
          :video="activeVideo"
          :start-time="startTime"
          :start-playing="autoplay"
          :playback-rate="playbackRate"
          inline
          mini-player
          @ended="handleVideoEnded"
        />
      </div>

      <!-- Ecken zum Vergrößern/Verkleinern -->
      <span
        v-for="corner in resizeCorners"
        :key="corner"
        class="video-mini__handle"
        :class="`video-mini__handle--${corner}`"
        @pointerdown="startResize($event, corner)"
      />
    </section>
  </Teleport>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {Notify} from 'quasar'
import {useRouter} from 'vue-router'

import VideoPlayer from '@/components/VideoPlayer.vue'
import {useVideoMiniPlayer} from '@/composables/useVideoMiniPlayer'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useStoreConfig} from '@/stores/storeConfig'
import {useVideoMiniPlayerLayers} from '@/composables/useVideoMiniPlayerLayers'
import {
  registerVideoAudioLinkControls,
  registerVideoCaptureToggleHandler,
  updateLinkedPlaybackState,
  useVideoAudioCapture
} from '@/composables/useVideoAudioCapture'
import {gestureService} from '@/services/ui/gestureService'
import {i18n} from '@/boot/i18n'
import {resolveAppRouteLabel} from '@/data/appRoutes'
import {extractYouTubeId} from '@/utils/youtube'

const {
  isOpen,
  activeVideo,
  autoplay,
  startTime,
  playbackRate,
  originPath,
  canReturnToSource,
  canReturnToOrigin,
  registerMiniPlayerState,
  returnFromMini,
  dismissMiniPlayer
} = useVideoMiniPlayer()

const router = useRouter()
const t = i18n.global.t

const {
  isCapturing,
  isStarting,
  captureError,
  captureLiveFallback,
  captureKey,
  startCapture,
  stopCapture,
  getVideoKey
} = useVideoAudioCapture()

// Musik-Leiste (Audio-Player) sitzt unten mittig – Mini rutscht darüber.
const {
  isPlayerVisible: isMusicPlayerVisible,
  pausePlayback
} = useMusicPlayer()
const configStore = useStoreConfig()

// Multi-Video-Modus: sanfter goldener Rand nur am globalen Mini-Player und
// erst wenn mehrere Video-Player (Haupt-Mini + Extra-Panel) aktiv sind;
// nicht im expandierten Vollbild und nicht am Seiten-Player (VideoPlayer).
const {layers: videoMiniLayers} = useVideoMiniPlayerLayers()
const showMultiAccent = computed(
  () => configStore.settings.videoLibraryMultiPlayer === true &&
    !expanded.value &&
    videoMiniLayers.value.length >= 1
)

const panelRef = ref(null)
const playerRef = ref(null)

const EDGE = 8
const DEFAULT_PADDING = 16
const DEFAULT_WIDTH = 360
const MIN_WIDTH = 200
const MAX_WIDTH = 640
const HEADER_HEIGHT = 36
const MUSIC_PLAYER_CLEARANCE = 136

const width = ref(DEFAULT_WIDTH)
const position = ref({x: EDGE, y: EDGE})
const resizeCorners = ['tl', 'tr', 'bl', 'br']

// Vergrößert (Doppelklick/Pinch): Vollbild-API, sonst füllt das Panel den
// Viewport – so reagiert die Geste auch ohne User-Activation (Trackpad-Pinch).
const expanded = ref(false)

let dragState = null
let resizeState = null
let unbindFullscreenGesture = null

function bottomPadding() {
  return DEFAULT_PADDING + (
    isMusicPlayerVisible.value ? MUSIC_PLAYER_CLEARANCE : 0
  )
}

// Mausbewegung irgendwo auf dem Mini-Panel (inkl. Kopfzeile) zeigt die
// Overlay-Controls des VideoPlayers wieder an; außerhalb bleibt der Timer aus.
function wakePlayerControls() {
  playerRef.value?.wakeControls?.()
}

// Maus verlässt das Mini-Panel (nicht in ein offenes Menü): Controls sofort
// ausblenden (Fade 0.4 s) statt auf den 4-s-Timer zu warten.
function handlePanelLeave(event) {
  playerRef.value?.hideControlsOnLeave?.(event)
}

// Zusätzlicher Dokument-Fallback: Über dem YouTube-iframe können
// mouseleave/mousemove des Panels verschluckt werden. Sobald sich die Maus
// irgendwo außerhalb von Panel/Menüs bewegt, sofort ausblenden.
function pointerOverMiniUi() {
  if (panelRef.value?.matches(':hover')) {
    return true
  }

  return [
    ...document.querySelectorAll(
      '.q-menu-wrapper, .video-controls-menu, ' +
      '.video-volume-menu, .video-speed-menu'
    )
  ].some(element => element.matches(':hover'))
}

function handleDocumentPointerMove() {
  if (!isOpen.value || expanded.value || isEnlarged()) {
    return
  }

  if (pointerOverMiniUi()) {
    return
  }

  playerRef.value?.hideControlsOnLeave?.()
}

/** Größte erlaubte Breite: Viewport (8-px-Margin) und 16:9-Höhe. */
function maxWidth() {
  const availableWidth = window.innerWidth - EDGE * 2
  const availableHeight = window.innerHeight - EDGE * 2 - HEADER_HEIGHT
  const byHeight = (availableHeight * 16) / 9

  return Math.max(
    MIN_WIDTH,
    Math.min(MAX_WIDTH, availableWidth, byHeight)
  )
}

function heightFor(value) {
  // Aufrunden: die echte Höhe (16:9 + Kopf) nie unterschätzen, damit der
  // 8-px-Rand unten auch bei krummen Breiten hält.
  return Math.ceil((value * 9) / 16) + HEADER_HEIGHT
}

const title = computed(
  () => activeVideo.value?.name || activeVideo.value?.title || 'Video'
)

// Live-Audio nur für Online-/YouTube-Videos: der Cross-Origin-IFrame-Ton ist
// nicht direkt greifbar, daher Tab-/System-Audio-Freigabe per User-Geste.
const activeCaptureKey = computed(() => getVideoKey(activeVideo.value))

const canCaptureAudio = computed(() => {
  const video = activeVideo.value

  if (!video) {
    return false
  }

  return Boolean(
    video.youtubeId ||
    extractYouTubeId(video.id) ||
    extractYouTubeId(video.url) ||
    extractYouTubeId(video.video?.youtubeId) ||
    extractYouTubeId(video.video?.url)
  )
})

const isCaptureActive = computed(
  () => isCapturing.value && captureKey.value === activeCaptureKey.value
)

const captureErrorKeys = {
  denied: 'captureDenied',
  unsupported: 'captureUnsupported',
  unavailable: 'captureUnavailable',
  'no-audio': 'captureNoAudio',
  failed: 'captureFailed'
}

let captureSyncTimer = null

function syncLinkedPlaybackState() {
  const state = playerRef.value?.getPlaybackState?.()

  if (state) {
    updateLinkedPlaybackState(state)
  }
}

function startCaptureSync() {
  stopCaptureSync()
  syncLinkedPlaybackState()
  captureSyncTimer = window.setInterval(syncLinkedPlaybackState, 120)
}

function stopCaptureSync() {
  if (captureSyncTimer !== null) {
    window.clearInterval(captureSyncTimer)
    captureSyncTimer = null
  }
}

function registerLinkBridge() {
  registerVideoAudioLinkControls({
    togglePlayback: () => {
      const player = playerRef.value

      if (!player) {
        return
      }

      const state = player.getPlaybackState?.()

      if (state?.playing) {
        player.pause?.()
      } else {
        player.play?.()
      }
    },
    seek: seconds => {
      playerRef.value?.seek?.(seconds)
      syncLinkedPlaybackState()
    },
    setVolume: value => {
      playerRef.value?.setVolume?.(value)
      syncLinkedPlaybackState()
    },
    toggleMute: () => {
      playerRef.value?.toggleMute?.()
      syncLinkedPlaybackState()
    },
    setOutputMuted: muted => {
      playerRef.value?.setExternalMuted?.(muted === true)
    },
    setCaptureOutputActive: active => {
      playerRef.value?.setCaptureOutputActive?.(active === true)
    }
  })
}

function stopLinkedCapture() {
  stopCaptureSync()

  if (isCapturing.value) {
    stopCapture()
  }
}

watch(isCapturing, active => {
  if (active) {
    pausePlayback()
    registerLinkBridge()
    startCaptureSync()
  } else {
    stopCaptureSync()
  }
})

async function startCaptureForCurrent({restart = false} = {}) {
  if (restart) {
    stopLinkedCapture()
  }

  const started = await startCapture({
    video: activeVideo.value,
    title: title.value,
    liveOutput: configStore.settings.audioPlayerDjLiveMode === true
  })

  if (!started) {
    const key = captureErrorKeys[captureError.value] || 'captureFailed'

    Notify.create({
      type: 'warning',
      message: t(`videoMiniPlayer.${key}`),
      timeout: 5000
    })
    return false
  }

  if (captureLiveFallback.value) {
    Notify.create({
      type: 'warning',
      message: t('videoMiniPlayer.captureLiveFallback'),
      timeout: 6500
    })
    return true
  }

  Notify.create({
    type: 'positive',
    message: t('videoMiniPlayer.captureStarted'),
    timeout: 2500
  })

  return true
}

async function handleMusicButton() {
  if (isCaptureActive.value) {
    stopLinkedCapture()
    return
  }

  await startCaptureForCurrent()
}

async function handleExternalCaptureToggle(enabled) {
  if (!enabled) {
    stopLinkedCapture()
    return true
  }

  if (!activeVideo.value) {
    Notify.create({
      type: 'warning',
      message: t('videoMiniPlayer.captureNoVideo'),
      timeout: 4000
    })
    return false
  }

  // Einschalten lädt die Capture immer frisch (stop + start).
  return startCaptureForCurrent({restart: true})
}

function handleVideoEnded() {
  stopLinkedCapture()
}

// Auf derselben Seite: "Zurück zum Player". Nach Seitenwechsel: zurück zur
// Ursprungsseite (z. B. "Zurück zu Video Library").
const returnLabel = computed(() => {
  if (canReturnToOrigin.value && originPath.value) {
    return t('videoPlayer.backToPage', {
      page: resolveAppRouteLabel(originPath.value)
    })
  }

  return t('videoPlayer.exitMiniPlayer')
})

const panelStyle = computed(() => {
  if (expanded.value) {
    return {
      left: '0px',
      top: '0px',
      width: '100vw',
      height: '100vh'
    }
  }

  return {
    left: `${Math.round(position.value.x)}px`,
    top: `${Math.round(position.value.y)}px`,
    width: `${Math.round(width.value)}px`
  }
})

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), Math.max(min, max))
}

function panelSize() {
  const rect = panelRef.value?.getBoundingClientRect()

  return {
    width: rect?.width || width.value,
    height: rect?.height || heightFor(width.value)
  }
}

// Start unten rechts, mit Musik-Leisten-Abstand; immer im Viewport.
function placeDefault() {
  width.value = Math.max(
    MIN_WIDTH,
    Math.min(DEFAULT_WIDTH, maxWidth())
  )

  // Sofort eine Schätzung setzen, damit der erste Frame nicht oben links
  // aufblitzt; danach die echte gemessene Höhe nachziehen.
  const estimatedHeight = heightFor(width.value)

  position.value = {
    x: Math.max(
      EDGE,
      window.innerWidth - width.value - DEFAULT_PADDING
    ),
    y: Math.max(
      EDGE,
      window.innerHeight - estimatedHeight - bottomPadding()
    )
  }

  nextTick(() => {
    const size = panelSize()

    position.value = {
      x: Math.max(EDGE, window.innerWidth - size.width - DEFAULT_PADDING),
      y: Math.max(EDGE, window.innerHeight - size.height - bottomPadding())
    }
  })
}

function clampIntoViewport() {
  width.value = clamp(width.value, MIN_WIDTH, maxWidth())

  const height = heightFor(width.value)

  position.value = {
    x: clamp(
      position.value.x,
      EDGE,
      window.innerWidth - width.value - EDGE
    ),
    y: clamp(
      position.value.y,
      EDGE,
      window.innerHeight - height - EDGE
    )
  }
}

function startDrag(event) {
  if (expanded.value) {
    return
  }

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

/**
 * Ecken-Resize: Die gegenüberliegende Ecke bleibt verankert, Breite folgt
 * Maus/Touch, Höhe ergibt sich aus 16:9 + Kopfzeile. Der Mini bleibt immer
 * vollständig im Viewport (8 px Rand).
 */
function startResize(event, corner) {
  if (expanded.value) {
    return
  }

  if (event.pointerType === 'mouse' && event.button !== 0) {
    return
  }

  const rect = panelRef.value?.getBoundingClientRect()

  if (!rect) {
    return
  }

  resizeState = {
    corner,
    width: rect.width,
    left: rect.left,
    right: rect.right,
    top: rect.top,
    bottom: rect.bottom
  }

  window.addEventListener('pointermove', handleResize)
  window.addEventListener('pointerup', stopResize, {once: true})
  window.addEventListener('pointercancel', stopResize, {once: true})
  event.preventDefault()
  event.stopPropagation()
}

function handleResize(event) {
  if (!resizeState) {
    return
  }

  const {corner, width: startWidth, left, right, top, bottom} = resizeState
  const anchorsLeft = corner === 'br' || corner === 'tr'
  const anchorsTop = corner === 'br' || corner === 'bl'

  const widthX = anchorsLeft ? event.clientX - left : right - event.clientX
  const heightY = anchorsTop ? event.clientY - top : bottom - event.clientY
  const widthY = ((heightY - HEADER_HEIGHT) * 16) / 9

  // Diagonale Geste: die Achse mit der größeren Änderung gewinnt.
  const candidate = Math.abs(widthX - startWidth) >= Math.abs(widthY - startWidth)
    ? widthX
    : widthY

  const nextWidth = clamp(candidate, MIN_WIDTH, maxWidth())
  const nextHeight = heightFor(nextWidth)
  const nextX = anchorsLeft ? left : right - nextWidth
  const nextY = anchorsTop ? top : bottom - nextHeight

  width.value = nextWidth
  position.value = {
    x: clamp(nextX, EDGE, window.innerWidth - nextWidth - EDGE),
    y: clamp(nextY, EDGE, window.innerHeight - nextHeight - EDGE)
  }

  // Nach dem Render exakt am gemessenen Rahmen nachklemmen (Subpixel).
  nextTick(clampIntoViewport)
}

function stopResize() {
  resizeState = null
  window.removeEventListener('pointermove', handleResize)
  window.removeEventListener('pointerup', stopResize)
  window.removeEventListener('pointercancel', stopResize)
}

/**
 * Pfeil im Kopf: zurück an den Ursprungs-Player (Node) – dort läuft das
 * Video an derselben Stelle weiter. Erst pausieren (kein doppelter Ton),
 * Zustand aber vorher sichern.
 */
function handleReturn() {
  const state = playerRef.value?.getPlaybackState?.() ?? null

  playerRef.value?.pause?.()

  const targetPath = returnFromMini(state)

  if (targetPath) {
    router.push(targetPath)
  }
}

/**
 * X im Kopf: Wiedergabe komplett schließen – Mini-Panel stoppen und den
 * aktiven Ursprungs-Player zurücksetzen, damit derselbe Film beim nächsten
 * Seitenwechsel nicht wieder als Mini auftaucht.
 */
function handleClose() {
  playerRef.value?.pause?.()
  dismissMiniPlayer()
}

/**
 * Vergrößern-Geste (Doppelklick/-Tap, Pinch): erst das echte Vollbild des
 * Players, sonst das Panel auf die volle Viewport-Größe (beim Trackpad-Pinch
 * fehlt die User-Activation für die Fullscreen-API). Erneute Geste
 * verkleinert wieder.
 */
async function enlargePlayer() {
  const player = playerRef.value
  const entered = await player?.enterPlayerFullscreen?.()

  if (!entered) {
    expanded.value = true
  }
}

function shrinkPlayer() {
  if (expanded.value) {
    expanded.value = false
    return
  }

  playerRef.value?.exitPlayerFullscreen?.()
}

function isEnlarged() {
  return expanded.value || Boolean(playerRef.value?.isPlayerFullscreen?.())
}

/**
 * Esc im Mini-Player: ausgeklappt → einklappen, Vollbild → Vollbild
 * verlassen, sonst zurück an den Ursprungs-Player (bzw. Mini schließen).
 * Offene Dialoge behalten Esc für sich.
 */
function handleMiniKeydown(event) {
  if (event.key !== 'Escape') {
    return
  }

  const tag = event.target?.tagName

  if (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    event.target?.isContentEditable
  ) {
    return
  }

  const dialogOpen = [...document.querySelectorAll('.q-dialog')]
    .some(dialog => dialog.getClientRects().length > 0)

  if (dialogOpen) {
    return
  }

  if (expanded.value) {
    expanded.value = false
    return
  }

  if (playerRef.value?.isPlayerFullscreen?.()) {
    playerRef.value.exitPlayerFullscreen?.()
    return
  }

  handleReturn()
}

function bindGesture() {
  unbindFullscreenGesture?.()
  unbindFullscreenGesture = gestureService.bindFullscreenGesture(
    panelRef.value,
    {
      isActive: isEnlarged,
      enlarge: enlargePlayer,
      shrink: shrinkPlayer
    }
  )
}

function unbindGesture() {
  unbindFullscreenGesture?.()
  unbindFullscreenGesture = null
}

// Neue Mini-Ansicht: unten rechts platzieren (danach frei verschiebbar).
// `immediate`, weil die Komponente erst beim Öffnen gemountet wird – sonst
// bliebe die Startposition beim Default oben links.
watch(isOpen, async open => {
  unbindGesture()
  window.removeEventListener('keydown', handleMiniKeydown)
  expanded.value = false

  if (!open) {
    stopLinkedCapture()
    return
  }

  placeDefault()
  await nextTick()
  bindGesture()
  window.addEventListener('keydown', handleMiniKeydown)
}, {immediate: true})

// Anderes Video oder kein Video mehr: laufende Audio-Freigabe sofort beenden.
watch(activeCaptureKey, key => {
  if (
    isCapturing.value &&
    (!key || captureKey.value !== key)
  ) {
    stopLinkedCapture()
  }
})

// Musik-Leiste erscheint: Mini darüber schieben, damit nichts verdeckt wird.
watch(isMusicPlayerVisible, visible => {
  if (!visible || !isOpen.value) {
    return
  }

  const size = panelSize()

  position.value = {
    x: position.value.x,
    y: clamp(
      position.value.y,
      EDGE,
      window.innerHeight - size.height - bottomPadding()
    )
  }
})

function handleDocumentMouseOut(event) {
  if (event.relatedTarget) {
    return
  }

  handleDocumentPointerMove()
}

onMounted(() => {
  window.addEventListener('resize', clampIntoViewport)
  document.addEventListener('mousemove', handleDocumentPointerMove, true)
  document.addEventListener('mouseout', handleDocumentMouseOut, true)

  registerMiniPlayerState(
    () => playerRef.value?.getPlaybackState?.() ?? null
  )
  registerVideoCaptureToggleHandler(handleExternalCaptureToggle)
})

onBeforeUnmount(() => {
  stopDrag()
  stopResize()
  unbindGesture()

  stopLinkedCapture()
  registerVideoCaptureToggleHandler(null)
  registerVideoAudioLinkControls(null)
  registerMiniPlayerState(null)
  window.removeEventListener('resize', clampIntoViewport)
  window.removeEventListener('keydown', handleMiniKeydown)
  document.removeEventListener('mousemove', handleDocumentPointerMove, true)
  document.removeEventListener('mouseout', handleDocumentMouseOut, true)
})
</script>

<style scoped lang="scss">
.video-mini {
  position: fixed;
  z-index: 3600;

  display: flex;
  flex-direction: column;

  overflow: hidden;

  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 12px;

  background: #111;

  box-shadow: 0 14px 44px rgba(0, 0, 0, 0.5);
}

/* Multi-Video-Player-Modus: sanfter goldener Rand am Haupt-Mini-Player. */
.video-mini--multi-accent {
  border-color: rgba(245, 200, 100, 0.62);

  box-shadow:
    0 0 0 1px rgba(245, 200, 100, 0.28),
    0 0 22px rgba(245, 200, 100, 0.26),
    0 14px 44px rgba(0, 0, 0, 0.5);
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

/* Sichtbarer Drag-Griff oben links: zieht den Mini diagonal größer/kleiner. */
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

.video-mini__head-btn,
.video-mini__close {
  color: inherit;
  opacity: 0.75;

  &:hover {
    opacity: 1;
  }
}

.video-mini__close {
  margin-right: 10px;
}

.video-mini__music-btn--active {
  color: var(--q-primary) !important;
  opacity: 1 !important;
  filter: drop-shadow(
    0 0 6px color-mix(in srgb, var(--q-primary) 65%, transparent)
  );
}

.video-mini__body {
  background: #000;
}

/*
 * Vergrößert per Geste (Doppelklick/Pinch): Panel füllt den Viewport, wenn
 * die Fullscreen-API die Geste nicht annimmt (Trackpad-Pinch).
 */
.video-mini--expanded {
  z-index: 3700;

  border: none;
  border-radius: 0;
}

.video-mini--expanded .video-mini__head {
  cursor: default;
}

.video-mini--expanded .video-mini__body {
  display: flex;
  flex: 1;

  min-height: 0;
}

.video-mini--expanded :deep(.video-container) {
  height: 100%;

  aspect-ratio: auto;
}

.video-mini--expanded :deep(.video-player) {
  object-fit: contain;
}

.video-mini--expanded .video-mini__handle,
.video-mini--expanded .video-mini__resize-handle {
  display: none;
}

/*
 * Ecken-Griffe: nur eine dezente Winkel-Linie, damit das Video die Fläche
 * behält. Ziehen respektiert Mindest-/Maximalgröße und den 8-px-Rand.
 */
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
