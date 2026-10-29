<template>
  <!-- Audio Player Container -->
  <q-footer class="bg-transparent q-px-md q-pb-md audio-player-footer">
    <transition name="audio-player-fade" appear>
      <q-card v-if="isPlayerVisible" flat class="wrapper" style="max-width: 900px; margin: auto">
        <q-card-section class="row items-center q-pa-none container">
          <!-- Play / Pause -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="q-ml-xs btn--no-hover"
            color="primary"
            :icon="playback ? 'mdi-pause' : 'mdi-play'"
            @click="onPlayButton"
          >
            <q-tooltip>{{ playback ? 'Pause' : 'Play' }}</q-tooltip>
          </q-btn>

        <!-- Playback Timeline -->
        <!-- old daomi color scheme: color="orange" -->
        <q-slider
          v-model="time"
          class="col q-ml-md"
          track-size="7px"
          thumb-size="17px"
          color="primary"
          selection-color="secondary"
          inner-track-color="black"
          :min="0"
          :max="length"
          @pan="onTimeDrag"
          @change="onTimeInput"
        />

        <!-- Playback Timestamp -->
        <div class="q-ml-sm">
          {{ timestamp }}
        </div>

        <!-- Volume On / Off -->
        <q-btn
          dense
          round
          flat
          :ripple="false"
          class="q-ml-md btn--no-hover"
          color="primary"
          :icon="volume > 0 ? 'mdi-volume-high' : 'mdi-volume-off'"
          @click="onVolumeButton"
        >
          <q-tooltip>Volume On/Off</q-tooltip>
        </q-btn>

        <!-- Volume Slider -->
        <!-- old daomi color scheme: color="orange" -->
        <q-slider
          v-model="volume"
          class="col-3 q-ml-sm"
          track-size="7px"
          thumb-size="17px"
          color="primary"
          selection-color="secondary"
          inner-track-color="black"
          :min="0"
          :max="1"
          :step="0.01"
        />

        <!-- Settings / File Picker -->
        <q-btn
          dense
          round
          flat
          :ripple="false"
          class="q-ml-sm q-mr-xs btn--no-hover"
          color="primary"
          icon="mdi-cog-outline"
        >
          <q-menu anchor="top right" self="bottom right">
            <div class="q-pa-md" style="min-width: 250px">
              <q-file
                v-model="audioFile"
                label="Audiodatei auswählen"
                accept="audio/*"
                outlined
                dense
              />
            </div>
          </q-menu>
          <q-tooltip>Einstellungen</q-tooltip>
        </q-btn>
      </q-card-section>
    </q-card>
    </transition>
  </q-footer>
</template>

<script setup>
import {onMounted, onUnmounted, ref, watch} from 'vue'
import {useMusicPlayer} from '@/composables/useMusicPlayer'

const props = defineProps({
  src: {
    type: String,
    default: ''
  }
})

const {audioFile, isPlayerVisible} = useMusicPlayer()

// Audio element
const audio = new Audio()

if (props.src) {
  audio.src = props.src
}

// Reactive state
const playback = ref(false)
const time = ref(0)
const length = ref(0)
const timestamp = ref('0:00')
const volume = ref(1)

// Internal state
let timeIsBeingDragged = false
let rememberVolume = 1

// Format seconds as m:ss or h:mm:ss
function formatTimestamp(totalSeconds) {
  if (!Number.isFinite(totalSeconds) || totalSeconds < 0) {
    return '0:00'
  }

  const seconds = Math.floor(totalSeconds)
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const remainingSeconds = seconds % 60

  const paddedMinutes = String(minutes).padStart(2, '0')
  const paddedSeconds = String(remainingSeconds).padStart(2, '0')

  if (hours > 0) {
    return `${hours}:${paddedMinutes}:${paddedSeconds}`
  }

  return `${minutes}:${paddedSeconds}`
}

// Initialize duration after metadata loads
function audioPlayerInitialize() {
  length.value = Number.isFinite(audio.duration) && audio.duration !== Infinity ? audio.duration : 0
}

// Update timeline while playing
function onTimeUpdate() {
  if (timeIsBeingDragged) {
    return
  }

  time.value = audio.currentTime
  timestamp.value = formatTimestamp(audio.currentTime)
}

// Keep playback state synchronized with the audio element
function onPlay() {
  playback.value = true
}

function onPause() {
  playback.value = false
}

function onEnded() {
  playback.value = false
}

// Play / Pause
async function onPlayButton() {
  if (audio.paused) {
    try {
      await audio.play()
    } catch (error) {
      playback.value = false
      console.error('Audio playback could not be started:', error)
    }
  } else {
    audio.pause()
  }
}

// Track dragging
function onTimeDrag(phase) {
  if (phase === 'start') {
    timeIsBeingDragged = true
  } else if (phase === 'end') {
    timeIsBeingDragged = false
  }
}

// Seek to selected position
function onTimeInput() {
  audio.currentTime = time.value
  timestamp.value = formatTimestamp(time.value)
  timeIsBeingDragged = false
}

// Mute / Unmute
function onVolumeButton() {
  if (volume.value > 0) {
    rememberVolume = volume.value
    volume.value = 0
  } else {
    volume.value = rememberVolume > 0 ? rememberVolume : 1
  }
}

// Lifecycle
onMounted(() => {
  audio.addEventListener('loadedmetadata', audioPlayerInitialize)
  audio.addEventListener('timeupdate', onTimeUpdate)
  audio.addEventListener('play', onPlay)
  audio.addEventListener('pause', onPause)
  audio.addEventListener('ended', onEnded)

  audio.volume = volume.value

  if (audio.readyState >= 1) {
    audioPlayerInitialize()
  }

  // Beim ersten Öffnen (Datei wurde gerade gewählt) direkt starten.
  // Der File-Pick ist ein User-Gesture, deshalb erlauben Browser play().
  if (audio.src && audio.src !== window.location.href) {
    audio.play().catch(() => {
      // Autoplay wurde vom Browser blockiert – kein Fehler, User kann manuell starten.
      playback.value = false
    })
  }
})

// Update audio source when the prop changes
watch(
  () => props.src,
  async (newSrc) => {
    // Gleiche Quelle erneut setzen: nichts tun, sonst startet der Track neu.
    if (newSrc === audio.getAttribute('src')) {
      return
    }

    audio.pause()

    time.value = 0
    length.value = 0
    timestamp.value = '0:00'
    playback.value = false
    timeIsBeingDragged = false

    if (!newSrc) {
      // Quelle entfernt: Player bleibt, zeigt aber nur noch Leerzustand.
      audio.removeAttribute('src')
      audio.load()
      return
    }

    audio.src = newSrc
    audio.load()

    try {
      await audio.play()
    } catch (error) {
      playback.value = false
      console.error('Audio playback could not be started:', error)
    }
  }
)

// Synchronize volume slider with audio element
watch(volume, (newVolume) => {
  audio.volume = newVolume
})

// Cleanup
onUnmounted(() => {
  audio.pause()

  audio.removeEventListener('loadedmetadata', audioPlayerInitialize)
  audio.removeEventListener('timeupdate', onTimeUpdate)
  audio.removeEventListener('play', onPlay)
  audio.removeEventListener('pause', onPause)
  audio.removeEventListener('ended', onEnded)

  audio.removeAttribute('src')
  audio.load()
})
</script>

<style scoped lang="scss">
.audio-player-footer {
  pointer-events: none;
}

.audio-player-footer :deep(.q-card) {
  pointer-events: all;
}

.audio-player-fade-enter-active,
.audio-player-fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.audio-player-fade-enter-from,
.audio-player-fade-leave-to {
  opacity: 0;
  transform: translateY(12px);
}

.audio-player-fade-enter-to,
.audio-player-fade-leave-from {
  opacity: 1;
  transform: translateY(0);
}

.wrapper {
  width: 100%;
  border-radius: 100px;
  /* background: linear-gradient(355deg, orange, darkmagenta); // old daomi color scheme */
  background: linear-gradient(355deg, var(--q-primary), var(--q-secondary));
  padding: 3px 4px;
}

.container {
  /* background: rgba(0, 0, 0, 0.2); */
  /* background: rgba(255, 255, 255, 0.2); */
  background: rgba(255, 255, 255, 0.7);
}
body.body--dark .container {
  background: rgba(0, 0, 0, 0.7);
}

.q-btn .q-focus-helper {
  display: none;
}

:deep(.q-btn.btn--no-hover .q-focus-helper) {
  display: none;
}
</style>
