<template>
  <!-- Audio Player Container -->
  <div class="audio-player-overlay">
    <transition name="audio-player-fade" appear>
      <q-card
        v-if="showPlayer"
        flat
        class="wrapper"
        style="max-width: 900px; margin: auto"
      >
        <q-card-section class="row items-center q-pa-none container">
          <!-- Previous -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="q-ml-xs btn--no-hover"
            color="primary"
            icon="mdi-skip-previous"
            :disable="!hasPrevious"
            @click="previous"
          >
            <q-tooltip>Vorheriger Titel</q-tooltip>
          </q-btn>

          <!-- Play / Pause -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="q-ml-xs btn--no-hover"
            color="primary"
            :icon="isPlaying ? 'mdi-pause' : 'mdi-play'"
            :disable="!hasTrack"
            @click="togglePlay"
          >
            <q-tooltip>{{ isPlaying ? 'Pause' : 'Play' }}</q-tooltip>
          </q-btn>

          <!-- Next -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="q-ml-xs btn--no-hover"
            color="primary"
            icon="mdi-skip-next"
            :disable="!hasNext"
            @click="next"
          >
            <q-tooltip>Nächster Titel</q-tooltip>
          </q-btn>

          <!-- Current track title (desktop) -->
          <div
            v-if="$q.screen.gt.sm && currentTrack"
            class="q-ml-sm music-track-title ellipsis"
          >
            {{ currentTrack.title }}
          </div>

          <!-- Playback Timeline -->
          <q-slider
            v-model="time"
            class="col q-ml-sm"
            track-size="7px"
            thumb-size="17px"
            color="primary"
            selection-color="secondary"
            inner-track-color="black"
            :min="0"
            :max="duration"
            @pan="onPan"
            @change="onChange"
          />

          <!-- Playback Timestamp (desktop) -->
          <div
            v-if="$q.screen.gt.sm"
            class="q-ml-sm"
          >
            {{ elapsed }}
          </div>

          <!-- Volume On / Off -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="q-ml-sm btn--no-hover"
            color="primary"
            :icon="volume > 0 ? 'mdi-volume-high' : 'mdi-volume-off'"
            @click="onVolumeButton"
          >
            <q-tooltip>Volume On/Off</q-tooltip>
          </q-btn>

          <!-- Volume Slider (desktop) -->
          <q-slider
            v-if="$q.screen.gt.sm"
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

          <!-- Playback error -->
          <q-icon
            v-if="error"
            name="mdi-alert-circle"
            color="negative"
            class="q-ml-sm"
          >
            <q-tooltip>{{ error }}</q-tooltip>
          </q-icon>

          <!-- Music page / minimize -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="q-ml-sm btn--no-hover"
            color="primary"
            :icon="onMusicPage ? 'mdi-chevron-down' : 'mdi-arrow-expand'"
            @click="toggleMusicPage"
          >
            <q-tooltip>
              {{ onMusicPage ? 'Player minimieren' : 'Music-Page öffnen' }}
            </q-tooltip>
          </q-btn>

          <!-- Music library -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="q-ml-sm btn--no-hover"
            color="primary"
            icon="mdi-playlist-music"
            @click="openLibrary"
          >
            <q-tooltip>Musikbibliothek</q-tooltip>
          </q-btn>

          <!-- Settings / Folder / File Picker -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="q-ml-xs q-mr-xs btn--no-hover"
            color="primary"
            icon="mdi-cog-outline"
          >
            <q-menu anchor="top right" self="bottom right">
              <div class="q-pa-md" style="min-width: 280px">
                <div class="row items-center no-wrap q-gutter-sm">
                  <q-icon name="mdi-folder-music-outline" size="22px" />

                  <div class="col" style="min-width: 0">
                    <div class="text-caption text-grey-6">Musikordner</div>
                    <div class="text-body2 ellipsis">
                      {{ musicStore.directoryName || 'Nicht verbunden' }}
                    </div>
                  </div>

                  <q-btn
                    dense
                    round
                    flat
                    icon="mdi-folder-open"
                    :disable="!supportsFileSystemAccess"
                    @click="onFolderButton"
                  >
                    <q-tooltip>Musikordner verbinden</q-tooltip>
                  </q-btn>

                  <q-btn
                    dense
                    round
                    flat
                    icon="mdi-sync"
                    :loading="musicStore.isScanning"
                    :disable="!musicStore.directoryPermissionGranted || musicStore.isScanning"
                    @click="onSyncButton"
                  >
                    <q-tooltip>Mit Ordner synchronisieren</q-tooltip>
                  </q-btn>
                </div>

                <div
                  v-if="musicStore.directoryName"
                  class="text-caption text-grey-6 q-mt-xs"
                >
                  {{ musicStore.availableCount }} Titel
                  <span v-if="musicStore.missingCount">
                    · {{ musicStore.missingCount }} fehlen
                  </span>
                </div>

                <q-banner
                  v-if="needsReconnect"
                  dense
                  class="bg-warning text-black q-mt-sm rounded-borders"
                >
                  Ordnerverbindung getrennt.
                  <template #action>
                    <q-btn
                      flat
                      dense
                      color="black"
                      label="Verbinden"
                      @click="onReconnectButton"
                    />
                  </template>
                </q-banner>

                <q-separator class="q-my-sm" />

                <!-- Fallback: einzelne Datei ohne Ordner spielen -->
                <q-file
                  label="Audiodatei auswählen"
                  accept="audio/*"
                  outlined
                  dense
                  @update:model-value="onFilePicked"
                />
              </div>
            </q-menu>
            <q-tooltip>Einstellungen</q-tooltip>
          </q-btn>
        </q-card-section>
      </q-card>
    </transition>
  </div>
</template>

<script setup>
import {computed, onMounted, watch} from 'vue'
import {useQuasar} from 'quasar'
import {useRoute, useRouter} from 'vue-router'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useMusicFolderActions} from '@/composables/useMusicFolderActions'
import {useMusicSeek} from '@/composables/useMusicSeek'
import {
  MUSIC_PAGE_PATH,
  useMusicNavigation
} from '@/composables/useMusicNavigation'

const $q = useQuasar()
const route = useRoute()
const router = useRouter()

const {
  isPlayerVisible,
  isPlaying,
  currentTrack,
  volume,
  error,
  hasTrack,
  hasNext,
  hasPrevious,
  togglePlay,
  next,
  previous,
  toggleMute,
  playFile,
  openPlayer,
  openLibrary
} = useMusicPlayer()

const {
  time,
  duration,
  onPan,
  onChange,
  elapsed
} = useMusicSeek()

const {
  store: musicStore,
  connect,
  reconnect,
  sync
} = useMusicFolderActions()

const {remember, getReturnPath} = useMusicNavigation()

const supportsFileSystemAccess = 'showDirectoryPicker' in window

const needsReconnect = computed(
  () => Boolean(musicStore.directoryName) && !musicStore.directoryPermissionGranted
)

const onMusicPage = computed(() => route.path === MUSIC_PAGE_PATH)

// Auf der Music-Page ist die Overlay-Leiste der Player – dort immer zeigen.
const showPlayer = computed(
  () => isPlayerVisible.value || onMusicPage.value
)

/*
 * Letzte Nicht-Music-Seite merken. Beim Verlassen der Music-Page die
 * Overlay-Leiste aktivieren, damit sie nach Browser-Back/Tool-Wechsel
 * sofort wieder da ist – ohne den laufenden Track anzufassen.
 */
let wasOnMusicPage = onMusicPage.value

watch(
  () => route.fullPath,
  () => {
    if (!onMusicPage.value) {
      remember(route.fullPath)
    }

    if (wasOnMusicPage && !onMusicPage.value) {
      openPlayer()
    }

    wasOnMusicPage = onMusicPage.value
  },
  {immediate: true}
)

function onVolumeButton() {
  toggleMute()
}

function onFilePicked(file) {
  if (file) {
    playFile(file)
  }
}

function onFolderButton() {
  connect()
}

function onSyncButton() {
  sync()
}

function onReconnectButton() {
  reconnect()
}

function toggleMusicPage() {
  if (onMusicPage.value) {
    openPlayer()
    router.push(getReturnPath())
    return
  }

  router.push(MUSIC_PAGE_PATH)
}

onMounted(async () => {
  // Erst den gespeicherten Stand laden, dann die Ordnerberechtigung prüfen.
  await musicStore.loadStore()
  await musicStore.restoreFolder()
})
</script>

<style scoped lang="scss">
.audio-player-overlay {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 3500;

  display: flex;
  justify-content: center;

  padding: 0 16px 16px;

  // Die Leiste selbst ist nicht klickbar, nur die sichtbare Karte.
  pointer-events: none;
}

/* Über dem Video-Fullscreen: Platz für dessen Bottom-Controls lassen. */
body.video-fullscreen .audio-player-overlay {
  bottom: 88px;
}

.audio-player-overlay .wrapper {
  pointer-events: auto;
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

.music-track-title {
  max-width: 180px;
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
