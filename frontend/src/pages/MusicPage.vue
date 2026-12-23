<template>
  <q-page class="music-page">
    <!-- Default-Page-Wrapper: randlos, volle Breite, ohne Karten-Chrome. -->
    <wrapper-card
      :width="showCard ? 'narrow' : 'full'"
      :margin="showCard"
      :appearance="showCard ? 'auto' : 'plain'"
      :no-header="design !== 'default'"
    >
      <wrapper-header :title="$t('musicPage.title')" />

      <div class="music-page__grid">
        <!-- LINKS: Now playing -->
        <section class="music-panel music-panel--now">
          <!-- Zurück zur Musikbibliothek -->
          <q-btn
            flat
            round
            dense
            icon="mdi-arrow-left"
            to="/music-library"
            class="music-page__back toolbar-btn"
            :aria-label="$t('musicPage.backToLibrary')"
          >
            <q-tooltip>{{ $t('musicPage.backToLibrary') }}</q-tooltip>
          </q-btn>

          <template v-if="currentTrack">
            <!-- Cover/Video: Audio bleibt primär, Video ist der zweite Blick. -->
            <q-btn-toggle
              v-model="stageSelection"
              :options="mediaViewOptions"
              dense
              no-caps
              rounded
              unelevated
              toggle-color="primary"
              class="music-page__media-toggle"
            />

            <!-- Vergleich: BtnTabs Design B (gleiches Design, aber Wrapper) -->
            <BtnTabs
              v-model="stageSelection"
              :options="mediaViewOptions"
              design="b"
              class="music-page__media-toggle"
            />

            <div
              v-if="showVideo"
              class="music-page__video"
            >
              <!-- Gemeinsamer VideoPlayer statt nacktem iframe: gleiche
                   Tastatur/Vollbild/Mini-Gesten wie überall. -->
              <VideoPlayer
                :video="currentVideo"
                :start-time="videoStart"
                :start-playing="videoAutoplay"
                @progress="handleStageVideoProgress"
                @play="handleStageVideoPlay"
                @pause="handleStageVideoPause"
                @ended="handleStageVideoEnded"
                @previous="handleStageVideoPrevious"
                @next="handleStageVideoNext"
              />
            </div>

            <div
              v-else
              class="music-page__cover"
              :class="`music-page__cover--${coverSize}`"
            >
              <MusicCover
                v-model:aspect="coverAspect"
                v-model:size="coverSize"
                :track="currentTrack"
                :cover-url="coverUrl"
              />
            </div>

            <div
              class="music-page__title"
              :title="trackTitle(currentTrack)"
            >
              {{ trackTitle(currentTrack) }}
            </div>

            <div
              v-if="trackArtist(currentTrack)"
              class="music-page__artist"
              :title="trackArtist(currentTrack)"
            >
              {{ trackArtist(currentTrack) }}
            </div>

            <div
              v-if="!titleUsesFileName && currentTrack.fileName"
              class="music-page__filename text-caption text-grey-6"
              :title="currentTrack.fileName"
            >
              {{ currentTrack.fileName }}
            </div>
          </template>

          <!-- Empty state -->
          <div v-else class="music-page__empty">
            <q-icon
              name="mdi-music-note-off-outline"
              size="56px"
              class="text-grey-6"
            />

            <div class="text-h6 q-mt-md">
              {{ $t('musicPage.noTrack') }}
            </div>

            <div class="text-body2 text-grey-6 q-mt-xs">
              {{ $t('musicPage.noTrackHint') }}
            </div>

            <q-btn
              class="q-mt-lg toolbar-btn"
              color="primary"
              icon="mdi-playlist-music"
              :label="$t('musicPage.openLibrary')"
              @click="openLibrary"
            />
          </div>
        </section>

        <!-- RECHTS: Playlist -->
        <section class="music-panel music-panel--list">
          <header class="music-list__head">
            <div class="music-list__head-main">
              <div class="music-list__eyebrow">
                {{ $t('musicPage.playlist') }}
              </div>

              <div class="music-list__title-row">
                <span class="music-list__title">
                  {{ queueLabel || $t('musicPage.currentPlaylist') }}
                </span>

                <span v-if="queue.length" class="music-list__count text-grey-6">
                  (<span class="music-list__count-number text-primary">{{ queue.length }}</span>)
                </span>
              </div>
            </div>

            <div class="music-list__actions">
              <q-btn
                v-if="queue.length"
                flat
                round
                dense
                icon="mdi-delete-sweep"
                class="toolbar-btn"
                :aria-label="$t('musicPage.clearQueue')"
                @click="clearQueueWithNotice"
              >
                <q-tooltip>{{ $t('musicPage.clearQueue') }}</q-tooltip>
              </q-btn>

              <q-btn
                flat
                round
                dense
                icon="settings"
                class="music-list__settings toolbar-btn"
                :aria-label="$t('musicPage.playlistDesign')"
              >
                <q-tooltip>{{ $t('musicPage.design') }}</q-tooltip>

                <q-menu anchor="bottom right" self="top right">
                  <q-list style="min-width: 280px; max-width: 340px">
                    <q-item-label header>
                      {{ $t('musicPage.pageDesign') }}
                    </q-item-label>

                    <q-item
                      v-for="option in designOptions"
                      :key="option.value"
                      clickable
                      v-close-popup
                      :active="design === option.value"
                      active-class="music-list__design-active"
                      @click="selectDesign(option.value)"
                    >
                      <q-item-section avatar>
                        <q-icon :name="option.icon"/>
                      </q-item-section>

                      <q-item-section>
                        <q-item-label>{{ option.label }}</q-item-label>
                        <q-item-label caption>{{ option.caption }}</q-item-label>
                      </q-item-section>

                      <q-item-section v-if="design === option.value" side>
                        <q-icon name="mdi-check"/>
                      </q-item-section>
                    </q-item>

                    <q-separator/>

                    <q-item tag="label" v-ripple>
                      <q-item-section>
                        <q-item-label>{{ $t('musicPage.showCard') }}</q-item-label>
                        <q-item-label caption>
                          {{ $t('musicPage.showCardCaption') }}
                        </q-item-label>
                      </q-item-section>

                      <q-item-section side>
                        <q-toggle
                          v-model="cardEnabled"
                          :disable="design === 'fullscreen'"
                        />
                      </q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
              </q-btn>

              <!-- Nur bei verstecktem App-Header: Direktzugänge zurück -->
              <template v-if="!headerVisible">
                <q-btn
                  flat
                  round
                  dense
                  icon="mdi-chevron-down"
                  class="toolbar-btn"
                  :aria-label="$t('header.show')"
                  @click="revealAppHeader"
                >
                  <q-tooltip>{{ $t('header.show') }}</q-tooltip>
                </q-btn>

                <q-btn
                  v-if="AppFullscreen.isCapable"
                  flat
                  round
                  dense
                  :icon="isFullscreen ? 'mdi-fullscreen-exit' : 'mdi-fullscreen'"
                  class="toolbar-btn"
                  :aria-label="isFullscreen ? $t('header.fullscreenExit') : $t('header.fullscreen')"
                  @click="toggleWebsiteFullscreen"
                >
                  <q-tooltip>{{ isFullscreen ? $t('header.fullscreenExit') : $t('header.fullscreen') }}</q-tooltip>
                </q-btn>
              </template>
            </div>
          </header>

          <div
            v-if="queue.length"
            ref="queueListBodyRef"
            class="music-list__body"
          >
            <q-list class="music-list">
              <q-item
                v-for="(track, index) in queue"
                :key="track.id"
                clickable
                :active="index === queueIndex"
                active-class="music-list__item--active"
                class="music-list__item"
                @click="playFromQueue(index)"
              >
                <q-item-section class="music-list__index">
                  <q-icon
                    v-if="index === queueIndex && isPlaying"
                    name="mdi-volume-high"
                    size="18px"
                    class="music-list__index-icon"
                  />
                  <span v-else class="music-list__index-number">
                    {{ index + 1 }}
                  </span>
                </q-item-section>

                <q-item-section>
                  <q-item-label
                    class="music-list__row-title"
                    :class="{ 'music-list__row-title--active': index === queueIndex }"
                    lines="1"
                  >
                    {{ trackTitle(track) }}
                  </q-item-label>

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

                <q-item-section side>
                  <q-btn
                    flat
                    round
                    dense
                    :icon="index === queueIndex && isPlaying ? 'mdi-pause' : 'mdi-play'"
                    :aria-label="index === queueIndex && isPlaying ? $t('musicPage.pause') : $t('musicPage.play')"
                    class="music-list__play-btn toolbar-btn"
                    @click.stop="toggleOrPlayAt(index)"
                  />
                </q-item-section>

                <!-- Eintrag-Menü (erst UI, noch ohne Aktion) -->
                <q-item-section side>
                  <q-btn
                    flat
                    round
                    dense
                    icon="mdi-dots-vertical"
                    :aria-label="$t('musicPage.trackMenu')"
                    class="music-list__row-menu-btn toolbar-btn"
                    @click.stop
                  >
                    <q-menu
                      anchor="bottom right"
                      self="top right"
                    >
                      <q-list dense style="min-width: 200px">
                        <q-item
                          clickable
                          v-close-popup
                          @click.stop="openTrackEditor(track)"
                        >
                          <q-item-section avatar>
                            <q-icon name="mdi-pencil-outline" />
                          </q-item-section>
                          <q-item-section>{{ $t('musicPage.editTrack') }}</q-item-section>
                        </q-item>

                        <q-separator />

                        <q-item-label header>{{ $t('musicLibrary.toPlaylist') }}</q-item-label>

                        <template v-if="localQueueTrack(track)">
                          <q-item
                            v-for="playlist in recentPlaylists"
                            :key="playlist.id"
                            clickable
                            v-close-popup
                            @click.stop="addQueueTrackToPlaylist(track, playlist)"
                          >
                            <q-item-section avatar>
                              <q-icon name="mdi-playlist-music" />
                            </q-item-section>
                            <q-item-section>
                              <q-item-label lines="1">{{ playlist.name }}</q-item-label>
                            </q-item-section>
                          </q-item>

                          <q-item
                            clickable
                            v-close-popup
                            @click.stop="addQueueTrackToNewPlaylist(track)"
                          >
                            <q-item-section avatar>
                              <q-icon name="mdi-plus" />
                            </q-item-section>
                            <q-item-section>{{ $t('musicLibrary.newPlaylistDots') }}</q-item-section>
                          </q-item>
                        </template>

                        <q-item v-else>
                          <q-item-section class="text-caption text-grey-6">
                            {{ $t('audioPlayer.playlistLocalOnly') }}
                          </q-item-section>
                        </q-item>

                        <q-separator />

                        <q-item
                          clickable
                          v-close-popup
                          @click.stop="openQueueTrackInLibrary(track)"
                        >
                          <q-item-section avatar>
                            <q-icon name="mdi-folder-open-outline" />
                          </q-item-section>
                          <q-item-section>{{ $t('audioPlayer.openInLibrary') }}</q-item-section>
                        </q-item>

                        <q-separator />

                        <q-item
                          clickable
                          v-close-popup
                          @click.stop="removeQueueEntry(index)"
                        >
                          <q-item-section avatar>
                            <q-icon name="mdi-playlist-remove" />
                          </q-item-section>
                          <q-item-section>{{ $t('musicPage.removeFromQueue') }}</q-item-section>
                        </q-item>
                      </q-list>
                    </q-menu>
                  </q-btn>
                </q-item-section>
              </q-item>
            </q-list>
          </div>

          <div v-else class="music-list__empty">
            <q-icon
              name="mdi-playlist-music"
              size="40px"
              class="text-grey-6"
            />

            <div class="text-body2 text-grey-6 q-mt-sm">
              {{ $t('musicPage.queueEmpty') }}
            </div>
          </div>
        </section>
      </div>
    </wrapper-card>

    <MusicEntryDialog
      v-model="editDialogOpen"
      mode="edit"
      :track="editTrack"
      :tag-options="editTagOptions"
      :genre-options="editGenreOptions"
      :write-capable="editWriteCapable"
      :mp3-write-capable="editMp3WriteCapable"
      :write-unavailable-reason="editWriteUnavailableReason"
      :tag-space="editTagSpace"
      @save="handleSaveTrackEdit"
      @close="editDialogOpen = false"
    />
  </q-page>
</template>

<script setup>
import {computed, nextTick, onMounted, onUnmounted, ref, watch} from 'vue'
import {AppFullscreen, Notify} from 'quasar'
import {useI18n} from 'vue-i18n'
import {useRouter} from 'vue-router'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import BtnTabs from '@/components/button/BtnTabs.vue'
import MusicCover from '@/components/MusicCover.vue'
import VideoPlayer from '@/components/VideoPlayer.vue'
import MusicEntryDialog from '@/components/music/MusicEntryDialog.vue'
import {useTrackMetadataEditor} from '@/composables/useTrackMetadataEditor'

import {getVideoSource, useMusicPlayer} from '@/composables/useMusicPlayer'
import {useMusicStage} from '@/composables/useMusicStage'
import {useMusicCover} from '@/composables/useMusicCover'
import {useMusicDisplay} from '@/composables/useMusicDisplay'
import {useVideoMiniPlayer} from '@/composables/useVideoMiniPlayer'
import {useMusicPlaylistActions} from '@/composables/useMusicPlaylistActions'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'
import {toggleWebsiteFullscreen} from '@/composables/useWebsiteFullscreen'
import {scrollLibraryRowIntoView} from '@/utils/libraryFocus'
import {
  DEFAULT_MUSIC_COVER_ASPECT,
  musicCoverAspectValues
} from '@/data/musicCoverAspects'

const {t} = useI18n()
const router = useRouter()

const {
  currentTrack,
  queue,
  queueIndex,
  queueLabel,
  queueOrigin,
  isPlaying,
  playQueue,
  loadQueue,
  togglePlay,
  pausePlayback,
  hasNext,
  next,
  openLibrary,
  focusPlayer,
  removeFromQueue,
  clearQueue,
  queueFocusRequest,
  isCurrentQueueIndex
} = useMusicPlayer()

const {coverUrl} = useMusicCover()
const queueListBodyRef = ref(null)

async function scrollToCurrentQueueTrack() {
  await nextTick()
  await new Promise(resolve => requestAnimationFrame(resolve))

  const active = queueListBodyRef.value?.querySelector?.(
    '.music-list__item--active'
  )

  if (!active) {
    return
  }

  scrollLibraryRowIntoView(active, {block: 'center'})
}

// Playlist-Start: Player fokussieren, damit die Tastaturkürzel direkt greifen.
function playFromQueue(index) {
  if (isCurrentQueueIndex(index)) {
    void scrollToCurrentQueueTrack()
    return
  }

  playQueue(queue.value, index, queueLabel.value)
  focusPlayer()
}

function toggleOrPlayAt(index) {
  if (index === queueIndex.value) {
    togglePlay()
  } else {
    playQueue(queue.value, index, queueLabel.value)
  }

  focusPlayer()
}

async function removeQueueEntry(index) {
  await removeFromQueue(index)
}

function clearQueueWithNotice() {
  if (!queue.value.length) {
    return
  }

  clearQueue()
  Notify.create({type: 'positive', message: t('musicPage.queueCleared')})
}

// „Eintrag bearbeiten" (3-Punkte-Menü in der Playlist) – gemeinsamer Editor.
const {
  open: editDialogOpen,
  target: editTrack,
  tagSpace: editTagSpace,
  writeCapable: editWriteCapable,
  mp3WriteCapable: editMp3WriteCapable,
  writeUnavailableReason: editWriteUnavailableReason,
  tagOptions: editTagOptions,
  genreOptions: editGenreOptions,
  openEditor: openTrackEditor,
  save: saveTrackEdit
} = useTrackMetadataEditor()

async function handleSaveTrackEdit(payload, meta = {}) {
  const result = await saveTrackEdit(payload, {close: !meta.field})
  meta.done?.(result === 'saved')
}

const currentVideo = computed(() => getVideoSource(currentTrack.value))

/*
 * Anzeige links: Cover (Default) oder Video. Der Zustand liegt im gemeinsamen
 * Stage-Composable, damit die Player-Leiste dieselbe Bühne umschalten kann.
 */
const {
  mediaView,
  stageSelection,
  switchTime,
  switchAutoplay,
  setMediaView,
  markVideoPlayback
} = useMusicStage()
const mediaViewOptions = computed(() => [
  {label: t('musicPage.mediaCover'), value: 'cover', class: 'toolbar-btn'},
  {
    label: t('musicPage.mediaVideo'),
    value: 'video',
    class: 'toolbar-btn',
    disable: !currentVideo.value
  }
])
const showVideo = computed(
  () => mediaView.value === 'video' && Boolean(currentVideo.value)
)

// Startposition des Stage-Videos (Übergabe aus dem Mini-Player).
const videoStart = ref(0)
const videoAutoplay = ref(false)

// Letzte gemeldete Video-Sekunde: Basis für die Zeit-Schätzung beim
// Zurückwechseln aufs Cover (genauer als die Wall-Clock allein).
const stageVideoTime = ref(0)

function handleStageVideoProgress(payload) {
  const time = Math.max(0, Number(payload?.currentTime) || 0)

  stageVideoTime.value = time
  markVideoPlayback(time, true)
}

function handleStageVideoPlay() {
  markVideoPlayback(stageVideoTime.value, true)

  // Nie zwei Tonspuren: läuft das Video, pausiert die Audio-Bühne.
  if (isPlaying.value) {
    pausePlayback()
  }
}

function handleStageVideoPause() {
  markVideoPlayback(stageVideoTime.value, false)
}

function handleStageVideoEnded() {
  stageVideoTime.value = 0
  markVideoPlayback(0, false)

  // Wiedergabeliste: am Video-Ende automatisch zum nächsten Eintrag.
  if (hasNext.value) {
    next()
  }
}

// Vor/Zurück der Video-Bühne folgt der Queue (nicht der Audio-Heuristik).
function handleStageVideoNext() {
  next()
}

function handleStageVideoPrevious() {
  if (queueIndex.value > 0) {
    playQueue(queue.value, queueIndex.value - 1, queueLabel.value)
  }
}

const {
  isOpen: miniPlayerOpen,
  activeVideo: miniPlayerVideo,
  source: miniPlayerSource,
  handoff: videoHandoff,
  readMiniPlayerState,
  closeMiniPlayer: closeVideoMiniPlayer,
  clearHandoff: clearVideoHandoff
} = useVideoMiniPlayer()

function isSameVideo(a, b) {
  return Boolean(a?.youtubeId) && a.youtubeId === b?.youtubeId
}

/*
 * Musik-Track aus der Online Library: Die Stage übernimmt den laufenden
 * Mini-Player an dessen Position. Nur `source === 'music'` – Workout- oder
 * Library-Videos bleiben beim Seitenwechsel im Mini.
 */
function adoptMusicMiniPlayer() {
  if (!miniPlayerOpen.value || miniPlayerSource.value !== 'music') {
    return
  }

  if (!isSameVideo(miniPlayerVideo.value, currentVideo.value)) {
    return
  }

  const state = readMiniPlayerState()

  setMediaView('video', {
    time: Math.max(0, Math.floor(Number(state?.currentTime) || 0)),
    autoplay: state?.playing !== false
  })
  closeVideoMiniPlayer()
}

watch([miniPlayerOpen, miniPlayerSource], () => {
  adoptMusicMiniPlayer()
})

/*
 * Mini-Player geschlossen → Stage übernimmt an derselben Stelle. Kein
 * zweiter Player: die Mini-Ansicht ist danach zu.
 */
watch(videoHandoff, payload => {
  if (!payload) {
    return
  }

  clearVideoHandoff()

  if (!isSameVideo(payload.video, currentVideo.value)) {
    return
  }

  setMediaView('video', {
    time: Math.max(0, Math.floor(payload.currentTime)),
    autoplay: payload.playing
  })
})

/*
 * Nur eine Tonspur: Startet das Audio (z. B. über die Leiste) wieder, während
 * die Video-Bühne zu sehen ist, wechselt die Bühne zurück aufs Cover.
 */
watch(isPlaying, playing => {
  if (playing && mediaView.value === 'video') {
    setMediaView('cover', {time: 0, autoplay: false})
  }
})

/*
 * Bühnenwechsel: Video-Start aus `switchTime` (+ Autoplay-Wunsch), beim
 * Zurückwechseln Audio an die geschätzte Video-Sekunde setzen.
 * `musicMediaSwitchMode` entscheidet: weiter oder von vorn.
 */
watch(mediaView, (view, previous) => {
  const mode = storeConfig.settings.musicMediaSwitchMode

  if (view === 'video') {
    const start = mode === 'continue' ? switchTime.value : 0

    videoStart.value = Math.max(0, Math.floor(start))
    videoAutoplay.value = switchAutoplay.value ?? false
    markVideoPlayback(videoStart.value, videoAutoplay.value)

    if (miniPlayerOpen.value &&
      isSameVideo(miniPlayerVideo.value, currentVideo.value)) {
      const state = readMiniPlayerState()

      videoStart.value = Math.max(0, Math.floor(Number(state?.currentTime) || 0))
      videoAutoplay.value = state?.playing !== false
      markVideoPlayback(videoStart.value, videoAutoplay.value)
      closeVideoMiniPlayer()
    }

    return
  }

  // Cover: nächstes Video startet wieder bei 0 ohne Autoplay. Das Audio-Seek
  // beim Zurückwechseln erledigt `switchStage()` im Stage-Composable.
  if (previous === 'video') {
    markVideoPlayback(0, false)
  }

  videoStart.value = 0
  videoAutoplay.value = false
})

// Titelwechsel: Video-Zustand zurücksetzen; im Video-Blick läuft das nächste
// Video direkt weiter. Ohne Videoquelle zurück aufs Cover.
watch(currentVideo, video => {
  const keepVideoStage = mediaView.value === 'video'

  videoStart.value = 0
  videoAutoplay.value = keepVideoStage
  stageVideoTime.value = 0

  if (!video) {
    if (mediaView.value === 'video') {
      setMediaView('cover')
    }

    return
  }

  if (mediaView.value === 'cover' &&
    storeConfig.settings.musicPreferredMedia === 'video') {
    setMediaView('video', {time: 0, autoplay: false})
  }
})
const {
  trackTitle,
  trackArtist,
  trackMetaLine,
  trackThirdLine,
  titleUsesFileName
} = useMusicDisplay()

const storeConfig = useStoreConfig()
const musicStore = useStoreMusicLibrary()

const {
  recentPlaylists,
  localTrack: localQueueTrack,
  addTrackToPlaylist: addTrackToQueuePlaylist,
  addTrackToNewPlaylist: addTrackToNewQueuePlaylist,
  libraryLocationForTrack
} = useMusicPlaylistActions()

function addQueueTrackToPlaylist(track, playlist) {
  addTrackToQueuePlaylist(track, playlist)
}

function addQueueTrackToNewPlaylist(track) {
  addTrackToNewQueuePlaylist(track)
}

function openQueueTrackInLibrary(track) {
  void router.push(libraryLocationForTrack(track, {
    origin: queueOrigin.value,
    label: queueLabel.value
  }))
}

/*
 * Bevorzugte Bühne (Gerät): Die Music-Seite merkt sich Cover/Video und
 * startet beim nächsten Öffnen mit der Wahl aus den Anzeige-Einstellungen.
 */
watch(mediaView, view => {
  const preferred = view === 'video' ? 'video' : 'cover'

  if (storeConfig.settings.musicPreferredMedia !== preferred) {
    storeConfig.settings.musicPreferredMedia = preferred
    storeConfig.saveStore?.()
  }
})

/*
 * Erster Aufbau: bevorzugte Bühne anwenden (Video nur mit Videoquelle).
 * Weitere Wechsel regelt der `currentVideo`-Watcher oben.
 */
if (currentVideo.value &&
  storeConfig.settings.musicPreferredMedia === 'video') {
  setMediaView('video', {time: 0, autoplay: false})
}

const layoutHeaderStore = useLayoutHeaderStore()

// App-Header versteckt? Dann erscheinen die Direktzugänge im Playlist-Kopf.
const headerVisible = computed(() => layoutHeaderStore.headerVisible)
const isFullscreen = computed(() => storeConfig.fullscreen)

function revealAppHeader() {
  layoutHeaderStore.revealHeader(true)
}

/*
 * Seiten-Design (gerätespezifisch in `hgc-config`):
 *   default    = Karte + Standard-Margin + Seitenkopf
 *   no-header  = Karte + Standard-Margin, ohne Seitenkopf
 *   fullscreen = randlos ohne Karte/Kopf + Browser-Vollbild
 * Der Karten-Toggle überlagert `default`/`no-header`.
 */
const designOptions = computed(() => [
  {
    value: 'default',
    label: t('musicPage.designDefault'),
    caption: t('musicPage.designDefaultCaption'),
    icon: 'mdi-card-outline'
  },
  {
    value: 'no-header',
    label: t('musicPage.designNoHeader'),
    caption: t('musicPage.designNoHeaderCaption'),
    icon: 'mdi-card-text-outline'
  },
  {
    value: 'fullscreen',
    label: t('musicPage.designFullscreen'),
    caption: t('musicPage.designFullscreenCaption'),
    icon: 'mdi-fullscreen'
  }
])

const design = computed(() => storeConfig.settings.musicPageDesign)

const cardEnabled = computed({
  get: () => storeConfig.settings.musicPageCard === true,
  set: value => {
    storeConfig.settings.musicPageCard = value === true
  }
})

const showCard = computed(
  () => cardEnabled.value && design.value !== 'fullscreen'
)

/**
 * Preset wechseln. Vollbild braucht einen Klick (User-Gesture) – der
 * Menüpunkt selbst liefert ihn. Beim Verlassen des Presets wird das
 * Browser-Vollbild wieder beendet.
 */
async function selectDesign(value) {
  storeConfig.settings.musicPageDesign = value
  // Presets sind komplette Layouts: `default`/`no-header` zeigen die Karte,
  // `fullscreen` ist immer randlos. Der Toggle darunter bleibt Override.
  storeConfig.settings.musicPageCard = value !== 'fullscreen'

  if (value === 'fullscreen') {
    // Gemeinsamer Pfad: blendet den Header schon vor dem Browser-Wechsel aus
    // und setzt den Config-Merker (F11-kompatibel).
    await toggleWebsiteFullscreen()

    return
  }

  if (storeConfig.fullscreen || AppFullscreen.isActive) {
    await toggleWebsiteFullscreen()
  }
}

/**
 * Verlässt der Nutzer das Vollbild (ESC/F11), fällt das Preset auf
 * `no-header` zurück – sonst stünde „Fullscreen" im Menü, ohne Vollbild.
 */
function handleFullscreenChange() {
  if (design.value !== 'fullscreen' || document.fullscreenElement) {
    return
  }

  storeConfig.settings.musicPageDesign = 'no-header'
}

// F11 feuert kein `fullscreenchange` – der gemeinsame Merker schon.
watch(
  () => storeConfig.fullscreen,
  active => {
    if (!active && design.value === 'fullscreen') {
      storeConfig.settings.musicPageDesign = 'no-header'
    }
  }
)

onMounted(async () => {
  document.addEventListener('fullscreenchange', handleFullscreenChange)

  // Nach einem Neustart ist kein Vollbild aktiv – dann auch kein Preset.
  if (design.value === 'fullscreen' && !storeConfig.fullscreen) {
    storeConfig.settings.musicPageDesign = 'no-header'
  }

  await restoreLastPlaylist()

  // Mini-Player mit laufendem Musik-Track → Stage übernimmt nahtlos.
  adoptMusicMiniPlayer()
  await scrollToCurrentQueueTrack()
})

watch(queueFocusRequest, () => {
  void scrollToCurrentQueueTrack()
})

/*
 * Letzte Playlist pro Gerät: beim Öffnen von /music ohne laufenden Track
 * die Queue füllen, ohne Autoplay. Play lädt die Datei beim ersten Klick.
 */
async function restoreLastPlaylist() {
  await musicStore.loadStore()

  if (currentTrack.value || queue.value.length) {
    return
  }

  const playlistId = storeConfig.settings.musicLastPlaylistId

  if (!playlistId) {
    return
  }

  const playlist = musicStore.playlists.find(item => item.id === playlistId)

  if (!playlist) {
    return
  }

  const tracks = musicStore.getPlaylistTracks(playlist)
  .filter(track => !track.missing)

  if (tracks.length) {
    loadQueue(tracks, playlist.name, 'playlists')
  }
}

onUnmounted(() => {
  document.removeEventListener('fullscreenchange', handleFullscreenChange)
  // Offene Übergabe nicht in andere Seiten tragen.
  clearVideoHandoff()
})

const coverAspect = computed({
  get: () => musicCoverAspectValues.includes(storeConfig.settings.musicCoverAspect)
    ? storeConfig.settings.musicCoverAspect
    : DEFAULT_MUSIC_COVER_ASPECT,
  set: value => {
    if (musicCoverAspectValues.includes(value)) {
      storeConfig.settings.musicCoverAspect = value
    }
  }
})

/*
 * Cover-Größe (Design A–C), gerätespezifisch in `hgc-config`.
 * A = fast randfüllend, B = bisherige 380 px, C = dazwischen.
 * Die Auswahl liegt im Format-Menü auf dem Cover (MusicCover).
 */
const coverSize = computed({
  get: () => ['a', 'b', 'c'].includes(storeConfig.settings.musicCoverSize)
    ? storeConfig.settings.musicCoverSize
    : 'b',
  set: value => {
    if (['a', 'b', 'c'].includes(value)) {
      storeConfig.settings.musicCoverSize = value
    }
  }
})
</script>

<style scoped lang="scss">
/*
 * `/music` nutzt den globalen Overlay-Player. `WrapperCard` hält unten
 * automatisch dessen Höhe frei (`overlaySpace`), die Seite braucht kein
 * eigenes Player-Layout mehr.
 */

/*
 * Zwei Panels: links Cover (mittig), rechts Playlist.
 * Ab 900 px nebeneinander (Spotify-Prinzip: feste Bühne + Liste),
 * darunter gestapelt. Der Wrapper bleibt randlos/transparent.
 */
.music-page__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 16px;
  padding: 16px;

  /* Beide Panels gleich hoch: die Playlist zieht sich auf die Höhe der
     Bühne (auch leer), die Bühne auf eine lange Liste. */
  align-items: stretch;
}

.music-panel {
  border-radius: 18px;
  background: color-mix(in srgb, var(--q-primary) 6%, transparent);
}

.music-panel--now {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 320px;
  padding: 20px;
}

/* Zurück-Pfeil oben links auf der Bühnen-Karte.
 * Halbtransparent dunkel wie der Cover-Format-Button – so bleibt er sowohl
 * über dem Cover als auch über der getönten Panel-Fläche lesbar. */
.music-page__back {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 2;

  color: #fff;
  background: rgba(0, 0, 0, 0.45);
  backdrop-filter: blur(6px);
}

.music-page__back:hover {
  background: rgba(0, 0, 0, 0.62);
}

/* Cover/Video-Umschalter über dem Cover: klein, zentriert, nah am Bild.
   Kein Rahmen, kein Schatten; der aktive Tab ist primary eingefärbt. */
.music-page__media-toggle {
  align-self: center;
  margin-bottom: 10px;
}

.music-page__media-toggle :deep(.q-btn-group) {
  border: 0;
  box-shadow: none;
}

.music-page__media-toggle :deep(.q-btn) {
  border: 0;
  box-shadow: none;
}

.music-page__media-toggle :deep(.q-btn.bg-primary) {
  color: var(--q-primary) !important;
  background: color-mix(in srgb, var(--q-primary) 14%, transparent) !important;
}

.music-page__media-toggle :deep(.q-btn) {
  min-height: 24px;
  padding: 0 10px;
  font-size: 11px;
  letter-spacing: 0.02em;
}

.music-panel--list {
  display: flex;
  flex-direction: column;
  min-height: 320px;
  padding: 8px 8px 12px;
}

@media (max-width: 899px) {
  .music-page__grid {
    grid-template-columns: minmax(0, 1fr);
    padding: 8px;
  }

  .music-panel--now {
    min-height: 0;
  }

  /* Cover-Größen relativ zur Panelbreite (Pixel-Cap greift hier selten). */
  .music-page__cover--a {
    max-width: 96%;
  }

  .music-page__cover--c {
    max-width: 78%;
  }

  .music-page__cover--b {
    max-width: 58%;
  }
}

.music-page__cover {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  margin: 0 auto 8px;
}

/* Video-Fallback: YouTube-iframe statt Cover. */
.music-page__video {
  width: 100%;
  aspect-ratio: 16 / 9;
  margin: 0 auto 8px;
  overflow: hidden;
  border-radius: 12px;
  background: #000;
}

.music-page__video iframe {
  display: block;
  width: 100%;
  height: 100%;
  border: 0;
}

/* Cover-Größen A–C (Default B = bisherige 380 px) */
.music-page__cover--a {
  max-width: min(100%, 620px);
}

.music-page__cover--b {
  max-width: min(100%, 380px);
}

.music-page__cover--c {
  max-width: min(100%, 480px);
}

.music-page__title {
  width: 100%;
  max-width: 100%;
  margin-top: 2px;

  /* Eine Zeile: lange Titel werden sauber abgeschnitten (Tooltip = voller Titel). */
  overflow: hidden;
  font-size: clamp(1.15rem, 2vw, 1.55rem);
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: -0.01em;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.music-page__artist {
  width: 100%;
  max-width: 100%;
  margin-top: 2px;

  overflow: hidden;
  font-size: 0.95rem;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0.7;
}

.music-page__filename {
  width: 100%;
  max-width: 100%;
  margin-top: 2px;

  overflow: hidden;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.music-page__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 32px 8px;
}

/* Playlist-Kopf: Eyebrow + Name + Anzahl, rechts das Design-Menü */
.music-list__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 8px 12px 12px;
}

.music-list__head-main {
  min-width: 0;
}

.music-list__eyebrow {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  opacity: 0.55;
}

.music-list__title-row {
  display: flex;
  align-items: baseline;
  gap: 6px;
  flex-wrap: wrap;
}

.music-list__title {
  font-size: 1.15rem;
  font-weight: 700;
  line-height: 1.2;
  word-break: break-word;
}

.music-list__count {
  font-size: 0.9rem;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.music-list__count-number {
  font-weight: 600;
}

.music-list__actions {
  display: flex;
  align-items: center;
  gap: 2px;
  flex: none;
  margin-top: -4px;
}

.music-list__design-active {
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
}

/* Scrollt unabhängig vom Cover, damit die Bühne stehen bleibt. */
.music-list__body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  max-height: min(72vh, 760px);
}

@media (max-width: 899px) {
  .music-list__body {
    max-height: none;
  }
}

.music-list__item {
  border-radius: 10px;
}

.music-list__item:hover {
  background: color-mix(in srgb, var(--q-primary) 10%, transparent);
}

.music-list__item--active {
  background: color-mix(in srgb, var(--q-primary) 14%, transparent);
}

.music-list__index {
  min-width: 36px;
  max-width: 36px;
  align-items: center;
  text-align: center;
  opacity: 0.7;
}

.music-list__index-icon {
  color: var(--q-primary);
  opacity: 1;
}

.music-list__index-number {
  font-size: 0.85rem;
  font-variant-numeric: tabular-nums;
}

.music-list__row-title {
  font-weight: 500;
}

.music-list__row-title--active {
  color: var(--q-primary);
  font-weight: 600;
}

.music-list__play-btn {
  opacity: 0.35;
  transition: opacity 0.15s ease;
}

.music-list__item:hover .music-list__play-btn,
.music-list__item--active .music-list__play-btn {
  opacity: 1;
}

/* 3-Punkte-Menü pro Eintrag: dezent, erst bei Hover/Aktiv voll sichtbar. */
.music-list__row-menu-btn {
  opacity: 0.35;
  transition: opacity 0.15s ease;
}

.music-list__item:hover .music-list__row-menu-btn,
.music-list__item--active .music-list__row-menu-btn {
  opacity: 1;
}

.music-list__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  flex: 1;
  padding: 40px 16px;
  text-align: center;
}
</style>
