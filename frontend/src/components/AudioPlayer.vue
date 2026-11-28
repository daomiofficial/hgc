<template>
  <!-- Audio Player Container -->
  <OverlayWrapper
    class="audio-player-overlay"
    :class="[
      {
        'audio-player-overlay--compact': !isInline && ($q.platform.is.android || $q.screen.lt.sm),
        'audio-player-overlay--inline': isInline,
        'audio-player-overlay--docked': docked && !isInline
      },
      edgeClass
    ]"
    :active="showPlayer && !isInline"
  >
    <transition name="audio-player-fade" appear>
      <q-card
        v-if="showPlayer"
        flat
        class="wrapper"
        :style="isInline || docked ? undefined : 'max-width: 900px; margin: auto'"
      >
        <q-card-section class="q-pa-none container">
          <div class="audio-player__row audio-player__row--main">
          <!-- Previous -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="q-ml-xs btn--no-hover toolbar-btn"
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
            class="q-ml-xs btn--no-hover toolbar-btn"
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
            class="q-ml-xs btn--no-hover toolbar-btn"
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
            {{ trackTitle(currentTrack) }}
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

          <!-- Video Library -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="q-ml-sm btn--no-hover toolbar-btn"
            color="primary"
            icon="mdi-bookshelf"
            to="/video-library"
          >
            <q-tooltip>Videobibliothek</q-tooltip>
          </q-btn>

          <!-- Current playlist + music library -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="q-ml-sm btn--no-hover toolbar-btn"
            color="primary"
            icon="mdi-playlist-music"
          >
            <q-menu anchor="top right" self="bottom right">
              <q-list
                dense
                style="min-width: 280px; max-width: 360px; max-height: 60vh; overflow-y: auto"
              >
                <q-item
                  clickable
                  v-close-popup
                  to="/music-library"
                >
                  <q-item-section avatar>
                    <q-icon name="mdi-bookshelf"/>
                  </q-item-section>
                  <q-item-section>Musikbibliothek öffnen</q-item-section>
                </q-item>

                <q-separator/>

                <div class="q-pa-sm">
                  <q-input
                    v-model="playlistSearch"
                    dense
                    outlined
                    clearable
                    debounce="100"
                    placeholder="Playlist suchen"
                    @keyup.enter="playFirstPlaylistMatch"
                  >
                    <template #prepend>
                      <q-icon name="mdi-magnify"/>
                    </template>
                  </q-input>
                </div>

                <template v-if="playlistSearch.trim()">
                  <q-item-label header>
                    Playlists
                  </q-item-label>

                  <q-item
                    v-for="playlist in playlistMatches"
                    :key="playlist.id"
                    clickable
                    :disable="playlistTrackCount(playlist) === 0"
                    v-close-popup
                    @click="playSelectedPlaylist(playlist)"
                  >
                    <q-item-section avatar>
                      <q-icon
                        :name="playlist.type === 'folder'
                          ? 'mdi-folder-music-outline'
                          : 'mdi-playlist-music'"
                      />
                    </q-item-section>

                    <q-item-section>
                      <q-item-label lines="1">
                        {{ playlist.name }}
                      </q-item-label>
                      <q-item-label caption>
                        {{ playlistTrackCount(playlist) }} Titel
                      </q-item-label>
                    </q-item-section>
                  </q-item>

                  <q-item v-if="!playlistMatches.length">
                    <q-item-section class="text-grey-6">
                      Keine Playlist gefunden.
                    </q-item-section>
                  </q-item>

                  <q-separator/>
                </template>

                <q-item-label header class="ellipsis">
                  {{ queueLabel || 'Aktuelle Playlist' }}
                </q-item-label>

                <q-item
                  v-for="(track, index) in queue"
                  :key="track.id"
                  clickable
                  :active="index === queueIndex"
                  active-class="text-primary"
                  v-close-popup
                  @click="playQueue(queue, index, queueLabel)"
                >
                  <q-item-section avatar>
                    <q-icon
                      :name="index === queueIndex && isPlaying
                        ? 'mdi-volume-high'
                        : 'mdi-music-note'"
                    />
                  </q-item-section>

                  <q-item-section>
                    <q-item-label lines="1">{{ trackTitle(track) }}</q-item-label>
                    <q-item-label
                      v-if="trackMetaLine(track)"
                      caption
                      lines="1"
                    >
                      {{ trackMetaLine(track) }}
                    </q-item-label>
                    <q-item-label
                      v-if="trackThirdLine(track)"
                      caption
                      lines="1"
                    >
                      {{ trackThirdLine(track) }}
                    </q-item-label>
                  </q-item-section>
                </q-item>

                <q-item v-if="!queue.length">
                  <q-item-section class="text-grey-6">
                    Keine Titel in der Playlist.
                  </q-item-section>
                </q-item>
              </q-list>
            </q-menu>

            <q-tooltip>Aktuelle Playlist</q-tooltip>
          </q-btn>

          <!-- Music page (CD) -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="q-ml-sm btn--no-hover toolbar-btn"
            color="primary"
            icon="mdi-album"
            @click="openMusicPage"
          >
            <q-tooltip>{{ musicViewTooltip }}</q-tooltip>
          </q-btn>
          </div>

          <div class="audio-player__row audio-player__row--secondary">
            <!-- Loop (Queue) -->
            <q-btn
              dense
              round
              flat
              :ripple="false"
              class="q-ml-xs btn--no-hover toolbar-btn"
              :color="isLooping ? 'primary' : 'grey-6'"
              :icon="isLooping ? 'mdi-repeat' : 'mdi-repeat-off'"
              :aria-label="isLooping ? 'Loop aus' : 'Loop an'"
              @click="toggleLoop"
            >
              <q-tooltip>{{ isLooping ? 'Loop aus' : 'Loop an' }}</q-tooltip>
            </q-btn>

            <!-- Volume On / Off -->
            <template v-if="isCompactVolume">
              <q-btn
                dense
                round
                flat
                :ripple="false"
                class="q-ml-sm btn--no-hover toolbar-btn"
                color="primary"
                :icon="volume > 0 ? 'mdi-volume-high' : 'mdi-volume-off'"
              >
                <q-tooltip>{{ volume > 0 ? 'Audio aus' : 'Audio an' }}</q-tooltip>

                <q-menu
                  anchor="top middle"
                  self="bottom middle"
                  class="audio-volume-menu"
                >
                  <div class="audio-volume-menu__body">
                    <q-btn
                      dense
                      round
                      flat
                      :ripple="false"
                      class="toolbar-btn audio-volume-menu__mute"
                      :color="volume > 0 ? 'grey-6' : 'primary'"
                      icon="mdi-volume-off"
                      @click="toggleMute"
                    >
                      <q-tooltip>{{ volume > 0 ? 'Audio aus' : 'Audio an' }}</q-tooltip>
                    </q-btn>

                    <q-slider
                      v-model="volume"
                      vertical
                      class="audio-volume-menu__slider"
                      track-size="6px"
                      thumb-size="15px"
                      color="primary"
                      selection-color="secondary"
                      inner-track-color="black"
                      :min="0"
                      :max="1"
                      :step="0.01"
                    />
                  </div>
                </q-menu>
              </q-btn>
            </template>

            <q-btn
              v-else
              dense
              round
              flat
              :ripple="false"
              class="q-ml-sm btn--no-hover toolbar-btn"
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
              class="audio-player__volume-slider q-ml-sm"
              track-size="7px"
              thumb-size="17px"
              color="primary"
              selection-color="secondary"
              inner-track-color="black"
              :min="0"
              :max="1"
              :step="0.01"
            />

            <q-space />

          <!-- Playback error -->
          <q-icon
            v-if="error"
            name="mdi-alert-circle"
            color="negative"
            class="q-ml-sm"
          >
            <q-tooltip>{{ error }}</q-tooltip>
          </q-icon>

          <!-- Settings / Folder / File Picker -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="q-ml-xs q-mr-xs btn--no-hover toolbar-btn"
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

                  <OfflineFilesButton />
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

                <!-- Rand-Design (nur Overlay-Leiste) -->
                <template v-if="!isInline">
                  <q-separator class="q-my-sm" />

                  <q-item-label header>
                    Rand-Design
                  </q-item-label>

                  <q-item
                    v-for="option in edgeOptions"
                    :key="option.value"
                    clickable
                    v-close-popup
                    :active="edge === option.value"
                    active-class="audio-player__edge-active"
                    @click="configStore.settings.audioPlayerEdge = option.value"
                  >
                    <q-item-section avatar>
                      <q-icon :name="option.icon"/>
                    </q-item-section>

                    <q-item-section>
                      <q-item-label>{{ option.label }}</q-item-label>
                      <q-item-label caption>{{ option.caption }}</q-item-label>
                    </q-item-section>

                    <q-item-section v-if="edge === option.value" side>
                      <q-icon name="mdi-check"/>
                    </q-item-section>
                  </q-item>
                </template>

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

          <!-- Close player UI -->
          <q-btn
            v-if="!onMusicPage"
            dense
            round
            flat
            :ripple="false"
            class="q-ml-xs q-mr-xs btn--no-hover toolbar-btn audio-player__close-btn"
            color="primary"
            icon="mdi-close"
            @click="closePlayer"
          >
            <q-tooltip>Player schließen</q-tooltip>
          </q-btn>

          <!-- Ansicht wechseln: mittig ↔ am rechten Rand (nur Overlay) -->
          <q-btn
            v-if="!isInline"
            dense
            round
            flat
            :ripple="false"
            class="q-ml-xs q-mr-xs btn--no-hover toolbar-btn audio-player__dock-btn"
            color="primary"
            :icon="docked ? 'mdi-chevron-left' : 'mdi-chevron-right'"
            :aria-label="docked ? 'Player einblenden' : 'Player an den Rand schieben'"
            @click="docked = !docked"
          >
            <q-tooltip>{{ docked ? 'Player einblenden' : 'An den Rand schieben' }}</q-tooltip>
          </q-btn>
          </div>
        </q-card-section>
      </q-card>
    </transition>
  </OverlayWrapper>
</template>

<script setup>
import {computed, onMounted, ref, watch} from 'vue'
import {useQuasar} from 'quasar'
import {useRoute, useRouter} from 'vue-router'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useMusicDisplay} from '@/composables/useMusicDisplay'
import {useMusicSeek} from '@/composables/useMusicSeek'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import OfflineFilesButton from '@/components/localFiles/OfflineFilesButton.vue'
import OverlayWrapper from '@/components/overlay/OverlayWrapper.vue'
import {
  MUSIC_PAGE_PATH,
  useMusicNavigation
} from '@/composables/useMusicNavigation'

const $q = useQuasar()
const route = useRoute()
const router = useRouter()

/*
 * Zwei Darstellungen aus einer Komponente:
 *   'overlay' (Default) = fixierte Leiste unten, teleportiert von MusicPlayer
 *   'inline'            = Karte im Seitenfluss (Music-Page, dritte Card)
 * Beide teilen denselben Player-Zustand (Composables sind Singletons).
 */
const props = defineProps({
  variant: {
    type: String,
    default: 'overlay',
    validator: value => ['overlay', 'inline'].includes(value)
  }
})

const isInline = computed(() => props.variant === 'inline')

/*
 * Kleine Screens/Android: Der Toolbar-Button öffnet statt Mute ein q-menu
 * mit vertikalem Slider + Mute-Toggle. Desktop behält den Direkt-Mute.
 */
const isCompactVolume = computed(
  () => $q.platform.is.android || $q.screen.width <= 600
)

const {trackTitle, trackMetaLine, trackThirdLine} = useMusicDisplay()

const {
  isPlayerVisible,
  isPlaying,
  currentTrack,
  queue,
  queueIndex,
  queueLabel,
  volume,
  error,
  isLooping,
  hasTrack,
  hasNext,
  hasPrevious,
  togglePlay,
  next,
  previous,
  toggleMute,
  toggleLoop,
  playFile,
  playQueue,
  openPlayer,
  closePlayer
} = useMusicPlayer()

const {
  time,
  duration,
  onPan,
  onChange,
  elapsed
} = useMusicSeek()

const musicStore = useStoreMusicLibrary()

const playlistSearch = ref('')

/*
 * Zweite Ansicht der Overlay-Leiste: mittig (Default) oder am rechten Rand.
 * `docked` ist reine UI-Ansicht und wird nicht persistiert.
 */
const docked = ref(false)

/*
 * Rand-Design der Overlay-Leiste (gerätespezifisch in `hgc-config`).
 * Betrifft nur das Overlay, nicht die Inline-Karte auf `/music`.
 */
const configStore = useStoreConfig()

const edge = computed(
  () => configStore.settings.audioPlayerEdge ?? 'fade'
)

const edgeClass = computed(
  () => isInline.value ? null : `audio-player-overlay--edge-${edge.value}`
)

const edgeOptions = [
  {
    value: 'fade',
    label: 'Verlauf',
    caption: 'Bloom, Blur, weicher Rand',
    icon: 'mdi-blur'
  },
  {
    value: 'soft',
    label: 'Weich',
    caption: 'Leichter Transparenz-Verlauf',
    icon: 'mdi-blur-radial'
  },
  {
    value: 'classic',
    label: 'Klassisch',
    caption: 'Runde Kante, keine Maske',
    icon: 'mdi-square-rounded-outline'
  },
  {
    value: 'hard',
    label: 'Harte Kante',
    caption: 'Eckig, kein Verlauf',
    icon: 'mdi-square-outline'
  }
]

// Wird der Player geschlossen, ist die nächste Öffnung wieder mittig.
watch(isPlayerVisible, visible => {
  if (!visible) {
    docked.value = false
  }
})

const playlistMatches = computed(() => {
  const query = playlistSearch.value.trim().toLowerCase()

  if (!query) {
    return []
  }

  return (musicStore.playlists ?? [])
    .filter(playlist => playlist.name.toLowerCase().includes(query))
    .slice(0, 8)
})

function playlistTracks(playlist) {
  return musicStore.getPlaylistTracks(playlist)
    .filter(track => !track.missing)
}

function playlistTrackCount(playlist) {
  return playlistTracks(playlist).length
}

function playSelectedPlaylist(playlist) {
  const tracks = playlistTracks(playlist)

  if (!tracks.length) {
    return
  }

  playlistSearch.value = ''
  void playQueue(tracks, 0, playlist.name)
}

function playFirstPlaylistMatch() {
  const first = playlistMatches.value.find(
    playlist => playlistTrackCount(playlist) > 0
  )

  if (first) {
    playSelectedPlaylist(first)
  }
}

const {remember, getReturnPath} = useMusicNavigation()

const onMusicPage = computed(() => route.path === MUSIC_PAGE_PATH)

// Button-Ziel hängt am Zustand: auf /music minimiert er zurück.
const musicViewTooltip = computed(() => {
  if (onMusicPage.value) {
    return 'Player minimieren'
  }

  return 'Zur Music-Page'
})

// Auf der Music-Page übernimmt die Inline-Karte den Player; die Overlay-
// Leiste bleibt dort ausgeblendet (sonst zwei identische Player).
const showPlayer = computed(() => {
  if (isInline.value) {
    return true
  }

  return isPlayerVisible.value && !onMusicPage.value
})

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

/**
 * Music-Page öffnen. Auf `/music` selbst minimiert derselbe Button zurück
 * zur zuletzt besuchten Seite.
 */
function openMusicPage() {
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
  /*
   * `container-type` macht die Leiste zum Größen-Container: `cqw` misst dann
   * die Inhaltsbreite (ohne Scrollbar). Damit landet die angedockte Karte
   * exakt am Rand, nicht ein paar Pixel daneben wie mit `50vw`.
   */
  container-type: inline-size;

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

/* Android / schmale Displays: alle Controls deutlich kompakter. */
.audio-player-overlay--compact {
  padding: 0 8px 8px;
}

.audio-player-overlay--compact .wrapper {
  padding: 2px 3px;
  border-radius: 999px;
}

.audio-player-overlay--compact .container {
  padding: 0 1px;
}

.audio-player-overlay--compact .container :deep(.q-btn) {
  min-width: 28px;
  min-height: 28px;
  padding: 3px;
  margin-left: 0 !important;
  margin-right: 0 !important;
}

.audio-player-overlay--compact .container :deep(.q-btn .q-icon) {
  font-size: 18px;
}

.audio-player-overlay--compact .container :deep(.q-slider) {
  margin-left: 4px !important;
  margin-right: 2px !important;
}

.audio-player-overlay--compact .container :deep(.q-slider__track-container) {
  height: 5px;
}

.audio-player-overlay .wrapper {
  pointer-events: auto;
  min-width: 0;
  overflow: hidden;

  /* Gleiche Optik wie die Music-Panels: halbtransparente Primär-Tönung
     statt der schwarzen Standard-Karte. */
  background: color-mix(in srgb, var(--q-primary) 6%, transparent);

  /* Wash um die Leiste: dunkler Falloff + weicher Primär-Glow. */
  box-shadow:
    0 14px 38px rgba(0, 0, 0, 0.32),
    0 4px 12px rgba(0, 0, 0, 0.22),
    0 0 26px color-mix(in srgb, var(--q-primary) 24%, transparent);

  transition:
    max-width 0.42s cubic-bezier(0.4, 0, 0.2, 1),
    transform 0.42s cubic-bezier(0.4, 0, 0.2, 1);
}

body.body--dark .audio-player-overlay .wrapper {
  box-shadow:
    0 16px 42px rgba(0, 0, 0, 0.55),
    0 4px 14px rgba(0, 0, 0, 0.4),
    0 0 30px color-mix(in srgb, var(--q-primary) 32%, transparent);
}

/*
 * Rand-Designs (nur Overlay, `hgc-config.audioPlayerEdge`):
 *   fade    Bloom + Blur + weicher Verlauf (Default)
 *   soft    leichter Verlauf, etwas Blur
 *   classic alte Optik: runde Kante, keine Maske
 *   hard    keine Rundung, kein Verlauf, harte Kante
 */
.audio-player-overlay--edge-fade .wrapper {
  background: color-mix(in srgb, var(--q-primary) 9%, transparent);
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  filter: drop-shadow(
    0 0 18px color-mix(in srgb, var(--q-primary) 32%, transparent)
  );
  mask-image: radial-gradient(120% 160% at 50% 50%, #000 55%, transparent 100%);
  -webkit-mask-image: radial-gradient(120% 160% at 50% 50%, #000 55%, transparent 100%);
}

.audio-player-overlay--edge-soft .wrapper {
  background: color-mix(in srgb, var(--q-primary) 6%, transparent);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  mask-image: radial-gradient(140% 200% at 50% 50%, #000 78%, transparent 100%);
  -webkit-mask-image: radial-gradient(140% 200% at 50% 50%, #000 78%, transparent 100%);
}

.audio-player-overlay--edge-classic .wrapper {
  background: color-mix(in srgb, var(--q-primary) 6%, transparent);
}

.audio-player-overlay--edge-hard .wrapper {
  background: color-mix(in srgb, var(--q-primary) 6%, transparent);
  border-radius: 0;
}

.audio-player__edge-active {
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
}

/*
 * Zweite Ansicht: Die Leiste fährt an den rechten Rand (gleicher Abstand wie
 * unten) und schrumpft; alles außer X und Chevron läuft in `overflow: hidden`
 * hinein. `translateX` richtet die rechte Kante exakt am Rand aus, ohne dass
 * die Zentrierung des Flex-Containers springt.
 */
.audio-player-overlay--docked .wrapper {
  max-width: 108px;
  transform: translateX(calc(50cqw - 50%));

  /* Weicher Rand: das Pill läuft links in die Seite aus. */
  mask-image: linear-gradient(to right, transparent 0, #000 22px);
  -webkit-mask-image: linear-gradient(to right, transparent 0, #000 22px);
}

/*
 * Overlay: feste Zeilen. Die Controls behalten ihre Größe, werden nie
 * umgebrochen und bleiben an der rechten Kante verankert. Die Karte ist nur
 * das Fenster: Beim Aufziehen gibt sie die bereits positionierten Controls
 * von links nach und nach frei (Overflow klippt der Wrapper).
 */
.audio-player__row {
  display: flex;
  align-items: center;
  flex-wrap: nowrap;
  justify-content: flex-end;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

/* Mehr Luft zum Rand: innen links/rechts, nicht der farbige Rahmen. */
.audio-player-overlay:not(.audio-player-overlay--inline) .audio-player__row {
  padding-inline: 10px;
}

.audio-player-overlay--compact .audio-player__row {
  padding-inline: 6px;
}

/* Zwei Zeilen: Zeile 2 links (Loop/Volume) und rechts (Settings/X/Chevron). */
.audio-player__row--secondary {
  justify-content: space-between;
}

.audio-player-overlay--docked .audio-player__row--secondary {
  justify-content: flex-end;
}

/* Volume-Slider: feste, kompakte Breite statt 25 % der Leiste. */
.audio-player__volume-slider {
  flex: 0 0 110px;
  width: 110px;
  min-width: 80px;
}

.audio-player-overlay--compact .audio-player__volume-slider {
  flex-basis: 72px;
  width: 72px;
  min-width: 56px;
}

.audio-player__row > * {
  flex-shrink: 0;
}

/* Im Mini-Fenster bleiben nur X und Chevron bedienbar; der Rest ist ohnehin
   vom Kartenrand überdeckt. Kein Opacity-Hide – die Zeilen bleiben sichtbar. */
.audio-player-overlay--docked
  .container
  .audio-player__row
  > *:not(.audio-player__dock-btn):not(.audio-player__close-btn) {
  pointer-events: none;
}

/*
 * Inline-Variante: Karte im Seitenfluss (Music-Page). Gleiche Optik wie die
 * beiden `.music-panel`-Karten, ~120 px hoch; kein Fixed, kein Z-Index.
 */
.audio-player-overlay--inline {
  position: static;
  z-index: auto;
  padding: 0;
  pointer-events: auto;
}

.audio-player-overlay--inline .wrapper {
  width: 100%;
  max-width: none;
  margin: 0;
  border-radius: 18px;
}

.audio-player-overlay--inline .container {
  /* q-pa-none setzt 0 !important – hier bewusst zurückholen. */
  min-height: 112px;
  padding: 14px 12px !important;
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
  display: flex;
  flex-direction: column;
  gap: 2px;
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

/* Kleine Screens: dünnes Menü über dem Mute-Button (Toggle + vertikaler Slider). */
.audio-volume-menu__body {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;

  padding: 8px 6px;
}

.audio-volume-menu__mute {
  min-width: 32px;
  min-height: 32px;
}

.audio-volume-menu__slider {
  height: 168px;
  margin: 2px 0 4px;
}
</style>
