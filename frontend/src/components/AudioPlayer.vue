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
    :style="{'--audio-lift': `${narratorPeekLift}px`}"
  >
    <transition name="audio-player-fade" appear>
      <q-card
        v-if="showPlayer"
        ref="playerCard"
        flat
        class="wrapper"
        :class="{
          'wrapper--compact-bar': compactBar,
          'wrapper--full-view': !isInline && view === 'full'
        }"
        tabindex="0"
        :style="isInline || docked ? undefined : 'max-width: 900px; margin: auto'"
        @keydown="handlePlayerKeydown"
        @focusin="setActiveMedia('audio')"
        @pointerdown="setActiveMedia('audio')"
      >
        <!-- MINI / DOCKED: nur Chevron (auf-/einklappen) und X -->
        <q-card-section
          v-if="compactBar"
          class="q-pa-none container"
        >
          <div class="audio-player__compact-bar">
          <q-btn
            v-if="docked"
            dense
            round
            flat
            :ripple="false"
            class="btn--no-hover toolbar-btn audio-player__btn-dim audio-player__dock-btn"
            icon="mdi-chevron-left"
            :aria-label="$t('audioPlayer.showPlayer')"
            @click="toggleDocked"
          >
            <q-tooltip>{{ $t('audioPlayer.showPlayer') }}</q-tooltip>
          </q-btn>

          <q-btn
            v-else
            dense
            round
            flat
            :ripple="false"
            class="btn--no-hover toolbar-btn audio-player__btn-dim audio-player__collapse-btn"
            icon="mdi-chevron-up"
            :aria-label="$t('audioPlayer.expandPlayer')"
            @click="expandFromMini"
          >
            <q-tooltip>{{ $t('audioPlayer.expandPlayer') }}</q-tooltip>
          </q-btn>

          <AudioPlayerCloseButton class="audio-player__btn-dim" />
          </div>
        </q-card-section>

        <q-card-section
          v-else
          class="q-pa-none container"
        >
          <div
            class="audio-player__toolbar"
            :class="isInline || view !== 'small'
              ? 'container--full'
              : 'container--small'"
          >
          <!-- Groß: Zeile 1 (Bühne · Titel · Rechts-Gruppe); Klein: per display:contents aufgelöst -->
          <div class="audio-player__row audio-player__row--main">
          <div class="audio-player__group audio-player__group--transport-left">
            <BtnTabs
              v-if="view !== 'small'"
              v-model="stageSelection"
              :options="stageOptions"
              class="audio-player__stage-switch"
            />
          </div>

          <div class="audio-player__group audio-player__group--transport-center">
            <!-- Titel: Groß zentriert + Overflow hidden; Klein max. 60 px Laufschrift -->
            <div
              v-if="currentTrack"
              ref="playerTitleBox"
              class="music-track-title ellipsis audio-player__title"
              :class="view === 'small'
                ? 'audio-player__title--small'
                : 'audio-player__title--full'"
            >
              <div
                v-if="view === 'small'"
                class="audio-player__title-flow"
                :class="{'audio-player__title-flow--active': titleFlows}"
                :style="{'--title-flow-duration': titleFlowDuration}"
              >
                <span
                  ref="playerTitleText"
                  class="audio-player__title-chunk"
                >
                  {{ playerTitle }}
                </span>
                <span
                  v-if="titleFlows"
                  class="audio-player__title-chunk"
                  aria-hidden="true"
                >
                  {{ playerTitle }}
                </span>
              </div>
              <template v-else>
                {{ playerTitle }}
              </template>
            </div>
          </div>

          <div class="audio-player__group audio-player__group--main-right">
          <!-- Music Library (in der Klein-Ansicht ausgeblendet) -->
          <q-btn
            v-if="view !== 'small'"
            dense
            round
            flat
            :ripple="false"
            class="btn--no-hover toolbar-btn"
            :class="{
              'audio-player__btn-dim': !onMusicLibraryPage && queue.length > 0
            }"
            icon="mdi-bookshelf"
            :to="libraryTarget"
          >
            <q-tooltip>{{ $t('audioPlayer.musicLibrary') }}</q-tooltip>
          </q-btn>

          <!-- Current playlist + music library -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="btn--no-hover toolbar-btn"
            :class="{'audio-player__btn-menu-open': playlistMenuOpen}"
            :color="queue.length ? 'primary' : undefined"
            icon="mdi-playlist-music"
          >
            <q-menu
              v-model="playlistMenuOpen"
              anchor="top right"
              self="bottom right"
            >
              <div class="audio-player__queue-menu">
                <div class="audio-player__library-row">
                  <q-btn
                    flat
                    dense
                    no-caps
                    size="sm"
                    class="audio-player__library-btn"
                    :color="onMusicLibraryTracks ? undefined : 'primary'"
                    icon="mdi-bookshelf"
                    :label="$t('audioPlayer.musicLibrary')"
                    :to="libraryTarget"
                    v-close-popup
                  />

                  <q-separator
                    vertical
                    class="audio-player__library-sep"
                  />

                  <q-btn
                    flat
                    dense
                    no-caps
                    size="sm"
                    class="audio-player__library-btn"
                    :color="onMusicLibraryPlaylists ? undefined : 'primary'"
                    icon="mdi-playlist-music"
                    :label="$t('audioPlayer.playlists')"
                    :to="{ path: '/music-library', query: { tab: 'playlists' } }"
                    v-close-popup
                  />
                </div>

                <q-separator/>

                <q-input
                  v-model="playlistSearch"
                  dense
                  borderless
                  hide-bottom-space
                  clearable
                  debounce="100"
                  :placeholder="$t('audioPlayer.searchPlaylist')"
                  class="audio-player__playlist-search"
                  @keyup.enter="playFirstPlaylistMatch"
                >
                  <template #prepend>
                    <q-icon name="mdi-magnify"/>
                  </template>
                </q-input>

                <q-separator/>

                <div
                  v-if="playlistSearch.trim()"
                  class="audio-player__playlist-results"
                >
                  <q-item-label header>
                    {{ $t('audioPlayer.playlists') }}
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
                        {{ $t('audioPlayer.trackCount', {count: playlistTrackCount(playlist)}) }}
                      </q-item-label>
                    </q-item-section>
                  </q-item>

                  <q-item v-if="!playlistMatches.length">
                    <q-item-section class="text-grey-6">
                      {{ $t('audioPlayer.noPlaylist') }}
                    </q-item-section>
                  </q-item>

                  <q-separator/>
                </div>

                <div
                  class="audio-player__queue-title"
                  role="button"
                  tabindex="0"
                  :aria-label="$t('audioPlayer.openMusicPage')"
                  v-close-popup
                  @click="goToMusicPage"
                  @keydown.enter.prevent="goToMusicPage"
                  @keydown.space.prevent="goToMusicPage"
                >
                  <q-icon
                    name="mdi-playlist-music"
                    size="16px"
                  />
                  <span>{{ $t('audioPlayer.playlist') }}</span>
                  <span
                    v-if="queue.length"
                    class="audio-player__queue-count"
                  >
                    {{ queue.length }}
                  </span>
                </div>

                <q-separator/>

                <q-list
                  ref="queueList"
                  dense
                  class="audio-player__queue-list"
                >
                <q-item
                  v-for="(track, index) in queue"
                  :key="track.id"
                  clickable
                  :active="index === queueIndex"
                  :class="{ 'audio-player__queue-current': index === queueIndex }"
                  active-class="text-primary"
                  v-close-popup
                  @click="selectQueueTrack(index)"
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

                  <q-item-section side>
                    <q-btn
                      dense
                      round
                      flat
                      :ripple="false"
                      icon="mdi-dots-vertical"
                      class="btn--no-hover toolbar-btn audio-player__queue-more"
                      :aria-label="$t('audioPlayer.queueTrackActions')"
                      @click.stop="toggleQueueTrackMenu(track, index)"
                    >
                      <QMenuWrapper
                        :model-value="openQueueTrackMenuKey === queueTrackMenuKey(track, index)"
                        no-parent-event
                        :show-header="false"
                        anchor="bottom right"
                        self="top right"
                        @update:model-value="value => setQueueTrackMenuOpen(track, index, value)"
                      >
                        <q-list dense style="min-width: 220px">
                          <q-item-label header>{{ $t('musicLibrary.toPlaylist') }}</q-item-label>

                          <template v-if="localQueueTrack(track)">
                            <q-item
                              v-for="playlist in recentPlaylists"
                              :key="playlist.id"
                              clickable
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
                              @click.stop="addQueueTrackToNewPlaylist(track)"
                            >
                              <q-item-section avatar>
                                <q-icon name="mdi-plus" />
                              </q-item-section>
                              <q-item-section>
                                <q-item-label>{{ $t('musicLibrary.newPlaylistDots') }}</q-item-label>
                              </q-item-section>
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
                            @click.stop="openQueueTrackInLibrary(track)"
                          >
                            <q-item-section avatar>
                              <q-icon name="mdi-folder-open-outline" />
                            </q-item-section>
                            <q-item-section>
                              <q-item-label>{{ $t('audioPlayer.openInLibrary') }}</q-item-label>
                            </q-item-section>
                          </q-item>
                        </q-list>
                      </QMenuWrapper>
                    </q-btn>
                  </q-item-section>
                </q-item>

                <q-item v-if="!queue.length">
                  <q-item-section class="text-grey-6">
                    {{ $t('audioPlayer.noTracks') }}
                  </q-item-section>
                </q-item>
                </q-list>
              </div>
            </q-menu>

            <q-tooltip>{{ $t('audioPlayer.playlist') }}</q-tooltip>
          </q-btn>

          <!-- Music page (CD), in der Klein-Ansicht ausgeblendet -->
          <q-btn
            v-if="view !== 'small'"
            dense
            round
            flat
            :ripple="false"
            class="btn--no-hover toolbar-btn"
            :class="{'audio-player__btn-dim': !onMusicPage}"
            icon="mdi-album"
            @click="openMusicPage"
          >
            <q-tooltip>{{ musicViewTooltip }}</q-tooltip>
          </q-btn>
          </div>
          </div>

          <!-- Groß: Zeile 2 (Transport · Timeline · Volume · Steuerung); Klein: per display:contents aufgelöst -->
          <div class="audio-player__row audio-player__row--secondary">
          <div class="audio-player__group audio-player__group--transport">
            <!-- Previous -->
            <q-btn
              dense
              round
              flat
              :ripple="false"
              class="btn--no-hover toolbar-btn audio-player__btn-dim audio-player__btn-prev"
              color="primary"
              icon="mdi-skip-previous"
              :disable="!hasPrevious"
              @click="previous"
            >
              <q-tooltip>{{ $t('audioPlayer.previousTrack') }}</q-tooltip>
            </q-btn>

            <!-- Play / Pause -->
            <q-btn
              dense
              round
              flat
              :ripple="false"
              class="btn--no-hover toolbar-btn audio-player__btn-play"
              color="primary"
              :icon="isPlaying ? 'mdi-pause' : 'mdi-play'"
              :disable="queue.length > 0 && !hasTrack"
              @click="handlePlayClick"
            >
              <q-tooltip>
                {{ queue.length
                  ? $t('audioPlayer.playPauseKey', {
                    action: isPlaying ? $t('audioPlayer.pause') : $t('audioPlayer.play')
                  })
                  : $t('audioPlayer.openMusicLibrary') }}
              </q-tooltip>
            </q-btn>

            <!-- Next -->
            <q-btn
              dense
              round
              flat
              :ripple="false"
              class="btn--no-hover toolbar-btn audio-player__btn-dim audio-player__btn-next"
              color="primary"
              icon="mdi-skip-next"
              :disable="!hasNext"
              @click="next"
            >
              <q-tooltip>{{ $t('audioPlayer.nextTrack') }}</q-tooltip>
            </q-btn>
          </div>

          <div
            class="audio-player__group audio-player__group--volume"
            :class="{'audio-player__volume-group--dim': !hasTrack && !volumeMenuOpen && volume > 0}"
          >
            <!-- Volume: Groß-Ansicht Desktop = Direkt-Mute + Inline-Slider,
                 sonst Quer-Popover (Mute · Slider · %).
                 Volume 0 % = Default-Farbe, voll; Song aktiv (hasTrack) und
                 Volume > 0 % = Primary, voll; ohne Song = gedimmt (Gruppe). -->
            <template v-if="volumeMenuMode">
              <q-btn
                dense
                round
                flat
                :ripple="false"
                class="btn--no-hover toolbar-btn audio-player__volume-btn"
                :class="{'audio-player__btn-menu-open': volumeMenuOpen}"
                :color="volume > 0 ? 'primary' : undefined"
                :icon="volume > 0 ? 'mdi-volume-high' : 'mdi-volume-off'"
              >
                <q-tooltip>{{ $t('audioPlayer.audioToggle') }}</q-tooltip>

                <q-menu
                  v-model="volumeMenuOpen"
                  anchor="top middle"
                  self="bottom middle"
                  :offset="[0, 8]"
                  class="audio-volume-menu"
                >
                  <div class="audio-volume-menu__body">
                    <q-btn
                      dense
                      round
                      flat
                      :ripple="false"
                      class="toolbar-btn audio-volume-menu__mute"
                      :class="{'audio-volume-menu__mute--muted': volume <= 0}"
                      color="primary"
                      icon="mdi-volume-off"
                      :aria-label="volume > 0 ? $t('audioPlayer.audioOff') : $t('audioPlayer.audioOn')"
                      @click="toggleMute"
                    >
                      <q-tooltip>{{ $t('audioPlayer.audioToggleAction', {
                        action: volume > 0 ? $t('audioPlayer.audioOff') : $t('audioPlayer.audioOn')
                      }) }}</q-tooltip>
                    </q-btn>

                    <QSliderWrapper
                      v-model="volume"
                      class="audio-volume-menu__slider"
                      :class="{'audio-player__volume-slider--muted': volume <= 0}"
                      :width="120"
                      :min="0"
                      :max="1"
                      :step="0.01"
                      :format-value="formatVolume"
                      :aria-label="$t('audioPlayer.volume')"
                    />

                    <span class="audio-volume-menu__value">{{ formatVolume(volume) }}</span>
                  </div>
                </q-menu>
              </q-btn>
            </template>

            <template v-else>
              <q-btn
                dense
                round
                flat
                :ripple="false"
                class="btn--no-hover toolbar-btn audio-player__volume-btn"
                :color="volume > 0 ? 'primary' : undefined"
                :icon="volume > 0 ? 'mdi-volume-high' : 'mdi-volume-off'"
                @click="toggleMute"
              >
                <q-tooltip>{{ $t('audioPlayer.audioToggle') }}</q-tooltip>
              </q-btn>

              <!-- Volume Slider nur in der Groß-Ansicht auf Desktop -->
              <QSliderWrapper
                v-if="$q.screen.gt.sm && view === 'full'"
                v-model="volume"
                class="audio-player__volume-slider"
                :class="{'audio-player__volume-slider--muted': volume <= 0}"
                :min="0"
                :max="1"
                :step="0.01"
                :format-value="formatVolume"
              />
            </template>
          </div>

          <!-- Playback Timeline (eigene Section, mittig) -->
          <div
            class="audio-player__group audio-player__group--timeline"
            :class="{'audio-player__control-dim': !queue.length}"
          >
            <div
              v-if="$q.screen.gt.sm && view === 'full'"
              class="audio-player__time"
            >
              {{ elapsed }}
            </div>

            <QSliderWrapper
              v-model="time"
              class="audio-player__timeline"
              :min="0"
              :max="duration"
              :step="1"
              :format-value="formatTime"
              @pan="onPan"
              @change="onChange"
            />
          </div>

          <!-- Loop direkt rechts der Timeline, links vom Volume (nur Groß-Ansicht) -->
          <div
            v-if="view !== 'small'"
            class="audio-player__group audio-player__group--loop"
          >
            <q-btn
              dense
              round
              flat
              :ripple="false"
              class="btn--no-hover toolbar-btn audio-player__btn-sm-icon"
              :color="isLooping ? undefined : 'grey-6'"
              :icon="isLooping ? 'mdi-repeat' : 'mdi-repeat-off'"
              :aria-label="isLooping ? $t('audioPlayer.loopOff') : $t('audioPlayer.loopOn')"
              @click="toggleLoop"
            >
              <q-tooltip>{{ $t('audioPlayer.loopToggle', {
                action: isLooping ? $t('audioPlayer.loopOff') : $t('audioPlayer.loopOn')
              }) }}</q-tooltip>
            </q-btn>
          </div>

          <div class="audio-player__group audio-player__group--controls">

          <!-- Playback error -->
          <q-icon
            v-if="error"
            name="mdi-alert-circle"
            color="negative"
          >
            <q-tooltip>{{ error }}</q-tooltip>
          </q-icon>

          <!-- Settings / Folder / File Picker -->
          <q-btn
            dense
            round
            flat
            :ripple="false"
            class="btn--no-hover toolbar-btn audio-player__btn-dim audio-player__btn-sm-icon"
            :class="{'audio-player__btn-menu-open': settingsMenuOpen}"
            icon="mdi-cog-outline"
          >
            <q-menu
              v-model="settingsMenuOpen"
              anchor="top right"
              self="bottom right"
            >
              <div class="q-pa-md" style="min-width: 280px">
                <div class="row items-center no-wrap q-gutter-sm">
                  <q-icon name="mdi-folder-music-outline" size="22px" />

                  <div class="col" style="min-width: 0">
                    <div class="text-caption text-grey-6">{{ $t('audioPlayer.musicFolder') }}</div>
                    <div class="text-body2 ellipsis">
                      {{ musicStore.directoryName || $t('audioPlayer.notConnected') }}
                    </div>
                  </div>

                  <OfflineFilesButton />
                </div>

                <div
                  v-if="musicStore.directoryName"
                  class="text-caption text-grey-6 q-mt-xs"
                >
                  {{ $t('audioPlayer.trackCount', {count: musicStore.availableCount}) }}
                  <span v-if="musicStore.missingCount">
                    · {{ $t('audioPlayer.missingCount', {count: musicStore.missingCount}) }}
                  </span>
                </div>

                <!-- Ansicht + Rand-Design (nur Overlay-Leiste) -->
                <template v-if="!isInline">
                  <q-separator class="q-my-sm" />

                  <QSelectWrapper
                    v-model="view"
                    :options="viewOptions"
                    emit-value
                    map-options
                    :label="$t('audioPlayer.view')"
                    class="q-mb-sm"
                  />

                  <QSelectWrapper
                    v-model="edgeModel"
                    :options="edgeOptions"
                    emit-value
                    map-options
                    :label="$t('audioPlayer.edgeDesign')"
                  />

                  <QSelectWrapper
                    v-model="animationModel"
                    :options="animationOptions"
                    emit-value
                    map-options
                    :label="$t('audioPlayer.animation')"
                    class="q-mt-sm"
                  />
                </template>

                <q-separator class="q-my-sm" />

                <!-- Fallback: einzelne Datei ohne Ordner spielen -->
                <q-file
                  :label="$t('audioPlayer.chooseAudioFile')"
                  accept="audio/*"
                  outlined
                  dense
                  @update:model-value="onFilePicked"
                />
              </div>
            </q-menu>
            <q-tooltip>{{ $t('global.label.settings') }}</q-tooltip>
          </q-btn>

          <!-- Groß/Klein umschalten (Chevron zeigt die Aufklapp-Richtung) -->
          <q-btn
            v-if="!isInline"
            dense
            round
            flat
            :ripple="false"
            class="btn--no-hover toolbar-btn audio-player__btn-dim audio-player__collapse-btn"
            :icon="view === 'small' ? 'mdi-chevron-up' : 'mdi-chevron-down'"
            :aria-label="view === 'small' ? $t('audioPlayer.largeView') : $t('audioPlayer.smallView')"
            @click="toggleExpandedView"
          >
            <q-tooltip>{{ view === 'small' ? $t('audioPlayer.largeView') : $t('audioPlayer.smallView') }}</q-tooltip>
          </q-btn>

          <!-- An den Rand schieben (nur Overlay) -->
          <q-btn
            v-if="!isInline"
            dense
            round
            flat
            :ripple="false"
            class="btn--no-hover toolbar-btn audio-player__btn-dim audio-player__dock-btn"
            icon="mdi-chevron-right"
            :aria-label="$t('audioPlayer.dockPlayerAria')"
            @click="toggleDocked"
          >
            <q-tooltip>{{ $t('audioPlayer.dockPlayer') }}</q-tooltip>
          </q-btn>

          <!-- Close: nur Leiste ausblenden oder Player stoppen -->
          <AudioPlayerCloseButton class="audio-player__btn-dim" />
          </div>
          </div>
          </div>
        </q-card-section>
      </q-card>
    </transition>
  </OverlayWrapper>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'
import {useRoute, useRouter} from 'vue-router'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useMediaFocus} from '@/composables/useMediaFocus'
import {useMusicDisplay} from '@/composables/useMusicDisplay'
import {useMusicSeek} from '@/composables/useMusicSeek'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import OfflineFilesButton from '@/components/localFiles/OfflineFilesButton.vue'
import OverlayWrapper from '@/components/overlay/OverlayWrapper.vue'
import {useStoreNarratorUi} from '@/stores/storeNarratorUi'
import {useStoreQuestlineRunner} from '@/stores/questlines/storeQuestlineRunner'
import {useMusicStage} from '@/composables/useMusicStage'
import BtnTabs from '@/components/button/BtnTabs.vue'
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import QSliderWrapper from '@/components/general/QSliderWrapper.vue'
import {formatTimestamp} from '@/utils/timeUtils'
import AudioPlayerCloseButton from '@/components/music/AudioPlayerCloseButton.vue'
import {
  MUSIC_LIBRARY_PATH,
  MUSIC_PAGE_PATH,
  useMusicNavigation
} from '@/composables/useMusicNavigation'
import {useMusicPlaylistActions} from '@/composables/useMusicPlaylistActions'

const $q = useQuasar()
const {t} = useI18n()
const route = useRoute()
const router = useRouter()
const narratorUi = useStoreNarratorUi()
const questlineRunner = useStoreQuestlineRunner()

/*
 * Peek-Leiste des Questline-Narrators sichtbar? Dann rückt die
 * Player-Leiste um deren Höhe + Luft nach oben, damit Peek frei bleibt.
 * Große Narrator-Ansicht ist bewusst noch nicht berücksichtigt.
 */
const narratorPeekLift = computed(() => (
  route.path !== '/storyline' &&
  questlineRunner.visible &&
  narratorUi.peek
    ? 44
    : 0
))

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
 * Kleine Screens/Android: Der Toolbar-Button öffnet das Quer-Popover
 * (Mute + Slider + %). Desktop-Großansicht behält Direkt-Mute + Inline-Slider.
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
  seek,
  currentTime,
  playFile,
  playQueue,
  queueOrigin,
  openPlayer,
  focusPlayerRequest,
  requestQueueFocus,
  isCurrentQueueIndex
} = useMusicPlayer()

const {
  time,
  duration,
  onPan,
  onChange,
  elapsed
} = useMusicSeek()

const musicStore = useStoreMusicLibrary()

// Tooltip-Formatierung der beiden Slider (QSliderWrapper).
const formatTime = value => formatTimestamp(Number(value) || 0)
const formatVolume = value => `${Math.round((Number(value) || 0) * 100)} %`

const playlistSearch = ref('')
const playlistMenuOpen = ref(false)
const openQueueTrackMenuKey = ref('')
const settingsMenuOpen = ref(false)
const volumeMenuOpen = ref(false)
const queueList = ref(null)
const playerCard = ref(null)

const {activeMedia, setActiveMedia} = useMediaFocus()

// Läuft Audio, ist es der aktive Player – auch ohne Tastaturfokus.
watch(isPlaying, playing => {
  if (playing) {
    setActiveMedia('audio')
  }
})

/*
 * Globale Tasten: steuern den zuletzt benutzten Player (Audio/Video),
 * auch nach einem Klick irgendwo auf die Seite. Läuft in der Capture-Phase,
 * weil Header-Buttons (Quasar) das Event sonst konsumieren.
 * Innerhalb der Player-Karte übernimmt der lokale Handler.
 */
function handleGlobalMediaKeys(event) {
  if (!showPlayer.value) {
    return
  }

  if (event.altKey || event.metaKey || event.ctrlKey) {
    return
  }

  const key = event.key
  const isSpace = event.code === 'Space' || key === ' '
  const isArrow = [
    'ArrowLeft',
    'ArrowRight',
    'ArrowUp',
    'ArrowDown'
  ].includes(key)
  // Buchstaben-Kürzel wie im lokalen Handler der Karte (M = Mute, L = Loop).
  const letterKey = key.toLowerCase()
  const isLetter = letterKey === 'm' || letterKey === 'l'
  // 0–9 = Sprungmarken im Track (0 %, 10 %, … 90 %).
  const isDigit = /^[0-9]$/.test(key)

  if (!isSpace && !isArrow && !isLetter && !isDigit) {
    return
  }

  if (activeMedia.value !== 'audio') {
    return
  }

  const target = event.target
  const cardElement = playerCard.value?.$el

  if (cardElement && target instanceof Node && cardElement.contains(target)) {
    return
  }

  const tag = target?.tagName?.toLowerCase()

  if (
    tag === 'input' || tag === 'textarea' || tag === 'select' ||
    target?.isContentEditable
  ) {
    return
  }

  // Pfeile in offenen Menüs bleiben der Menü-Navigation vorbehalten.
  if (isArrow && target instanceof Element && target.closest('[role="menu"]')) {
    return
  }

  if (isSpace) {
    event.preventDefault()
    event.stopPropagation()
    togglePlay()
    return
  }

  if (isLetter) {
    event.preventDefault()
    event.stopPropagation()

    if (letterKey === 'm') {
      toggleMute()
      return
    }

    toggleLoop()
    return
  }

  if (isDigit) {
    event.preventDefault()
    event.stopPropagation()
    seekFraction(Number(key) / 10)
    return
  }

  const step = event.shiftKey ? SEEK_STEP_LARGE : SEEK_STEP

  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    event.preventDefault()
    event.stopPropagation()
    seekByStep(key === 'ArrowRight' ? step : -step)
    return
  }

  event.preventDefault()
  event.stopPropagation()
  volume.value = clampVolume(
    (Number(volume.value) || 0) + (key === 'ArrowUp' ? VOLUME_STEP : -VOLUME_STEP)
  )
}

onMounted(() => {
  window.addEventListener('keydown', handleGlobalMediaKeys, true)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleGlobalMediaKeys, true)
})

/*
 * Start aus Bibliothek/Playlists: Die Karte bekommt den Tastaturfokus, damit
 * Space/Pfeile/M/L direkt greifen.
 */
watch(focusPlayerRequest, async () => {
  await nextTick()

  const element = playerCard.value?.$el

  element?.focus?.({preventScroll: true})
})

/*
 * Drei Ansichten der Overlay-Leiste (gerätespezifisch in `hgc-config`,
 * `audioPlayerView`):
 *   'full'  = Groß, zwei Zeilen (Volume-Slider direkt im UI)
 *   'small' = Klein, eine Zeile, Volume nur per Menü-Button
 *   'mini'  = Minimiert, nur Aufklapp-Chevron + X
 * `docked` schiebt die minimierte Leiste an den rechten Rand (Session).
 */
const docked = ref(false)

/*
 * Rand-Design der Overlay-Leiste (gerätespezifisch in `hgc-config`).
 * Betrifft nur das Overlay, nicht die Inline-Karte auf `/music`.
 */
const configStore = useStoreConfig()

const VIEW_VALUES = ['full', 'small', 'mini']

const viewOptions = computed(() => [
  {value: 'full', label: t('audioPlayer.viewFull')},
  {value: 'small', label: t('audioPlayer.viewSmall')},
  {value: 'mini', label: t('audioPlayer.viewMini')}
])

const view = computed({
  get: () => {
    if (isInline.value) {
      return 'full'
    }

    const stored = configStore.settings.audioPlayerView

    return VIEW_VALUES.includes(stored) ? stored : 'full'
  },
  set: value => {
    if (isInline.value || !VIEW_VALUES.includes(value)) {
      return
    }

    configStore.settings.audioPlayerView = value
    configStore.saveStore()

    if (value === 'mini') {
      docked.value = false
    }
  }
})

// Letzte offene Ansicht (Groß/Klein): Aufklappen springt dorthin zurück.
const lastExpandedView = ref('full')

watch(view, value => {
  if (value !== 'mini') {
    lastExpandedView.value = value
  }
}, {immediate: true})

// Minimierte Leiste (Minimiert-Ansicht oder an den Rand geschoben).
const compactBar = computed(
  () => !isInline.value && (docked.value || view.value === 'mini')
)

// Aufklappen aus der minimierten Leiste: zurück in die letzte offene Ansicht.
function expandFromMini() {
  view.value = lastExpandedView.value
}

// Chevron up/down in den offenen Ansichten: Klein (C) ↔ Groß (A).
function toggleExpandedView() {
  view.value = view.value === 'small' ? 'full' : 'small'
}

// Dockt die kompakte Leiste an den rechten Rand an / wieder ab.
function toggleDocked() {
  docked.value = !docked.value
}

// Animation: 'a' = Karte skaliert per FLIP inkl. Inhalt; 'b' = nur die
// Section-Hülle/der Rahmen morphe, die Toolbar schaltet sofort um;
// 'c' = Kartenfenster (Width/Height/Radius) wächst/schrumpft, Toolbar bleibt
// unskaliert im Zielmaß zentriert (Clipping-Window).
const ANIMATION_VALUES = ['a', 'b', 'c']

const animationMode = computed(() => {
  const stored = configStore.settings.audioPlayerAnimation

  return ANIMATION_VALUES.includes(stored) ? stored : 'a'
})

const animationOptions = computed(() => [
  {value: 'a', label: t('audioPlayer.animationA')},
  {value: 'b', label: t('audioPlayer.animationB')},
  {value: 'c', label: t('audioPlayer.animationC')}
])

const animationModel = computed({
  get: () => animationMode.value,
  set: value => {
    if (!ANIMATION_VALUES.includes(value)) {
      return
    }

    configStore.settings.audioPlayerAnimation = value
    configStore.saveStore()
  }
})

/*
 * Ansichtswechsel:
 * - Animation A: FLIP-Morph der gesamten Karte (transform translate/scale +
 *   Content-Fade); die Toolbar skaliert mit der Karte.
 * - Animation B: Nur die Section-Hülle (Rahmen, Fläche, Radius, Schatten)
 *   morphe per FLIP; die Toolbar schaltet sofort um und blendet auf, ohne
 *   mitzuskalieren. Die Hülle liegt als Overlay über der Seite, solange die
 *   echte Karte ihre Fläche/Rahmen versteckt (`wrapper--shell-ghost`).
 * Beide: GPU-Transform, kein Width/Height-Layout pro Frame, `prefers-reduced-motion`
 * schaltet die Animation komplett ab.
 */
let viewMorph = null
let viewMorphRequest = 0

function clearViewMorph() {
  const morph = viewMorph
  viewMorph = null

  if (!morph) {
    return
  }

  morph.animation.onfinish = null
  morph.animation.cancel()

  for (const animation of morph.animations) {
    animation.cancel()
  }

  morph.cleanup()
}

function captureShellStyle(card, section) {
  const cardStyle = getComputedStyle(card)
  const sectionStyle = getComputedStyle(section)

  return {
    padding: cardStyle.padding,
    backgroundColor: cardStyle.backgroundColor,
    backgroundImage: cardStyle.backgroundImage,
    boxShadow: cardStyle.boxShadow,
    filter: cardStyle.filter,
    backdropFilter: cardStyle.backdropFilter,
    webkitBackdropFilter: cardStyle.webkitBackdropFilter,
    maskImage: cardStyle.maskImage,
    webkitMaskImage: cardStyle.webkitMaskImage,
    innerBackgroundColor: sectionStyle.backgroundColor,
    innerBackgroundImage: sectionStyle.backgroundImage
  }
}

function createMorphShell({
  shellStyle,
  oldRadius,
  newRadius,
  newRect,
  dx,
  dy,
  sx,
  sy,
  duration,
  easing
}) {
  const shell = document.createElement('div')
  shell.className = 'audio-player__morph-shell'
  shell.setAttribute('aria-hidden', 'true')

  const style = shell.style

  style.position = 'fixed'
  style.left = `${newRect.left}px`
  style.top = `${newRect.top}px`
  style.width = `${newRect.width}px`
  style.height = `${newRect.height}px`
  style.boxSizing = 'border-box'
  style.overflow = 'hidden'
  style.pointerEvents = 'none'
  style.zIndex = '3499'
  style.padding = shellStyle.padding
  style.backgroundImage = shellStyle.backgroundImage
  style.backgroundColor = shellStyle.backgroundColor
  style.boxShadow = shellStyle.boxShadow
  style.filter = shellStyle.filter
  style.backdropFilter = shellStyle.backdropFilter
  style.webkitBackdropFilter = shellStyle.webkitBackdropFilter
  style.maskImage = shellStyle.maskImage
  style.webkitMaskImage = shellStyle.webkitMaskImage
  style.borderRadius = `${oldRadius}px`
  style.transformOrigin = 'center'
  style.willChange = 'transform'

  const inner = document.createElement('div')

  inner.style.width = '100%'
  inner.style.height = '100%'
  inner.style.backgroundColor = shellStyle.innerBackgroundColor
  inner.style.backgroundImage = shellStyle.innerBackgroundImage
  shell.appendChild(inner)
  document.body.appendChild(shell)

  // Sichtbarer Eckenradius = CSS-Radius × Scale: Start elliptisch vorkompensieren.
  const safeSx = Math.max(Math.abs(sx), 0.05)
  const safeSy = Math.max(Math.abs(sy), 0.05)
  const startRadius = `${oldRadius / safeSx}px / ${oldRadius / safeSy}px`
  const endRadius = `${newRadius}px / ${newRadius}px`

  const animation = shell.animate(
    [
      {
        transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
        borderRadius: startRadius
      },
      {
        transform: 'translate(0px, 0px) scale(1, 1)',
        borderRadius: endRadius
      }
    ],
    {duration, easing}
  )

  return {shell, animation}
}

async function animateViewChange() {
  if (isInline.value || typeof window === 'undefined') {
    return
  }

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    return
  }

  const request = ++viewMorphRequest
  const card = playerCard.value?.$el

  if (!card) {
    return
  }

  const mode = animationMode.value
  const oldRect = card.getBoundingClientRect()
  const oldRadius = Number.parseFloat(getComputedStyle(card).borderRadius) || 24
  const oldSection = card.firstElementChild
  const wasCompactBar = card.classList.contains('wrapper--compact-bar')
  const shellStyle = (
    mode === 'b' && oldSection
      ? captureShellStyle(card, oldSection)
      : null
  )

  clearViewMorph()

  await nextTick()

  if (request !== viewMorphRequest) {
    return
  }

  const nextCard = playerCard.value?.$el

  if (!nextCard || typeof nextCard.animate !== 'function') {
    return
  }

  const newRect = nextCard.getBoundingClientRect()
  const widthDelta = Math.abs(newRect.width - oldRect.width)
  const heightDelta = Math.abs(newRect.height - oldRect.height)

  if (widthDelta <= 1 && heightDelta <= 1) {
    return
  }

  const section = nextCard.firstElementChild

  if (!section) {
    return
  }

  const expanding = (
    newRect.width * newRect.height >= oldRect.width * oldRect.height
  )
  // Einheitliche Animationsdauer für alle Designs (A/B/C) und alle Wechsel
  // (Groß/Klein/Mini, auf/zu).
  const duration = 280
  const easing = expanding
    ? 'cubic-bezier(0.16, 1, 0.3, 1)'
    : 'cubic-bezier(0.32, 0.72, 0, 1)'

  const sx = newRect.width > 0 ? oldRect.width / newRect.width : 1
  const sy = newRect.height > 0 ? oldRect.height / newRect.height : 1
  const dx = (
    oldRect.left + oldRect.width / 2
  ) - (
    newRect.left + newRect.width / 2
  )
  const dy = (
    oldRect.top + oldRect.height / 2
  ) - (
    newRect.top + newRect.height / 2
  )

  const newRadius = (
    Number.parseFloat(getComputedStyle(nextCard).borderRadius) || oldRadius
  )

  const contentFadeDuration = Math.min(
    240,
    Math.max(160, Math.round(duration * 0.65))
  )

  if (mode === 'c') {
    const toolbar = nextCard.querySelector(
      '.audio-player__toolbar, .audio-player__compact-bar'
    )

    if (!toolbar) {
      return
    }

    const toolbarRect = toolbar.getBoundingClientRect()
    const nextStyle = getComputedStyle(nextCard)
    const toolbarBoxSizing = getComputedStyle(toolbar).boxSizing

    // Kartenfenster startet exakt an der alten Box (Layout mit animierter
    // Breite/Höhe wächst vom selben Rand/Topf wie die neue Box).
    const layoutCenterX = docked.value && !isInline.value
      ? newRect.right - oldRect.width / 2
      : newRect.left + newRect.width / 2
    const layoutCenterY = newRect.bottom - oldRect.height / 2
    const dxC = (
      oldRect.left + oldRect.width / 2
    ) - layoutCenterX
    const dyC = (
      oldRect.top + oldRect.height / 2
    ) - layoutCenterY

    nextCard.classList.add('wrapper--morph-c')

    // Section füllt die Karte durchgängig (Fläche + Rahmen bleiben stabil);
    // die Toolbar bleibt im Zielmaß zentriert und wird nur beschnitten.
    section.style.position = 'absolute'
    section.style.left = nextStyle.paddingLeft
    section.style.right = nextStyle.paddingRight
    section.style.top = nextStyle.paddingTop
    section.style.bottom = nextStyle.paddingBottom
    section.style.width = 'auto'
    section.style.height = 'auto'

    toolbar.style.width = `${toolbarRect.width}px`
    toolbar.style.height = `${toolbarRect.height}px`
    toolbar.style.boxSizing = toolbarBoxSizing

    let contentAnimation = null

    const cleanup = () => {
      contentAnimation?.cancel()
      nextCard.classList.remove('wrapper--morph-c')
      section.style.position = ''
      section.style.left = ''
      section.style.right = ''
      section.style.top = ''
      section.style.bottom = ''
      section.style.width = ''
      section.style.height = ''
      toolbar.style.width = ''
      toolbar.style.height = ''
      toolbar.style.boxSizing = ''
    }

    // Transform nur anwenden, wenn die Karte ihre Position/Layout-Mitte
    // wirklich wechselt (z. B. Dock → Mitte). Reine Größenwechsel bleiben
    // ohne Transform-Layer, damit backdrop-filter/Glow exakt wie im
    // Ruhezustand rendern (kein dunkleres Compositing).
    const needsTranslate = Math.abs(dxC) > 0.5 || Math.abs(dyC) > 0.5
    const startFrame = {
      width: `${oldRect.width}px`,
      height: `${oldRect.height}px`,
      borderRadius: `${oldRadius}px`
    }
    const endFrame = {
      width: `${newRect.width}px`,
      height: `${newRect.height}px`,
      borderRadius: `${newRadius}px`
    }

    if (needsTranslate) {
      startFrame.transform = `translate(${dxC}px, ${dyC}px)`
      endFrame.transform = 'translate(0px, 0px)'
    }

    const cardAnimation = nextCard.animate(
      [startFrame, endFrame],
      {duration, easing}
    )

    contentAnimation = toolbar.animate(
      [
        {opacity: 0},
        {opacity: 1}
      ],
      {
        duration: Math.min(300, Math.max(180, Math.round(duration * 0.75))),
        delay: Math.round(duration * 0.12),
        easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
        fill: 'both'
      }
    )

    viewMorph = {
      animation: cardAnimation,
      animations: [contentAnimation],
      cleanup
    }

    cardAnimation.onfinish = () => {
      if (viewMorph?.animation !== cardAnimation) {
        return
      }

      viewMorph = null
      cleanup()
    }

    return
  }

  if (mode === 'b' && shellStyle) {
    const {shell, animation: shellAnimation} = createMorphShell({
      shellStyle,
      oldRadius,
      newRadius,
      newRect,
      dx,
      dy,
      sx,
      sy,
      duration,
      easing
    })

    nextCard.classList.add('wrapper--shell-ghost')

    let contentAnimation = null

    const cleanup = () => {
      contentAnimation?.cancel()
      shell.remove()
      nextCard.classList.remove('wrapper--shell-ghost')
    }

    contentAnimation = section.animate(
      [
        {opacity: 0},
        {opacity: 1}
      ],
      {
        duration: Math.min(280, Math.max(180, contentFadeDuration)),
        delay: Math.round(duration * 0.15),
        easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
        fill: 'both'
      }
    )

    viewMorph = {
      animation: shellAnimation,
      animations: [contentAnimation],
      cleanup
    }

    shellAnimation.onfinish = () => {
      if (viewMorph?.animation !== shellAnimation) {
        return
      }

      viewMorph = null
      cleanup()
    }

    return
  }

  // Animation A: Karte per FLIP (Box skaliert), Inhalt bleibt unskaliert
  // (Gegen-Scale passend zum jeweils aktuellen Karten-Scale) – Buttons werden
  // nicht mehr mitgezogen/verzerrt, sondern nur vom Kartenfenster beschnitten.
  const safeSx = Math.max(Math.abs(sx), 0.05)
  const safeSy = Math.max(Math.abs(sy), 0.05)
  const startRadius = `${oldRadius / safeSx}px / ${oldRadius / safeSy}px`
  const endRadius = `${newRadius}px / ${newRadius}px`
  const contentEl = nextCard.querySelector(
    '.audio-player__toolbar, .audio-player__compact-bar'
  ) || section

  nextCard.classList.add('wrapper--morphing')

  let contentAnimation = null
  let inverseFrame = 0
  let morphActive = true

  const stopInverseScale = () => {
    morphActive = false

    if (inverseFrame) {
      cancelAnimationFrame(inverseFrame)
      inverseFrame = 0
    }

    contentEl.style.transform = ''
  }

  const cleanup = () => {
    stopInverseScale()
    contentAnimation?.cancel()
    nextCard.classList.remove('wrapper--morphing')
  }

  const cardAnimation = nextCard.animate(
    [
      {
        transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})`,
        borderRadius: startRadius
      },
      {
        transform: 'translate(0px, 0px) scale(1, 1)',
        borderRadius: endRadius
      }
    ],
    {duration, easing}
  )

  const updateInverseScale = () => {
    inverseFrame = 0

    if (!morphActive) {
      return
    }

    const matrix = getComputedStyle(nextCard).transform
    const match = matrix && matrix.match(/matrix\(([^)]+)\)/)

    if (match) {
      const parts = match[1].split(',').map(Number)
      const scaleX = Math.abs(parts[0]) || 1
      const scaleY = Math.abs(parts[3]) || 1

      contentEl.style.transform = `scale(${1 / scaleX}, ${1 / scaleY})`
    }

    inverseFrame = requestAnimationFrame(updateInverseScale)
  }

  // Startwert exakt zum ersten Frame setzen (kein verzerrter erster Frame).
  contentEl.style.transform = `scale(${
    1 / Math.max(Math.abs(sx), 0.0001)
  }, ${
    1 / Math.max(Math.abs(sy), 0.0001)
  })`
  inverseFrame = requestAnimationFrame(updateInverseScale)

  const miniMorph = (
    wasCompactBar || nextCard.classList.contains('wrapper--compact-bar')
  )
  const miniContentDelay = miniMorph ? Math.round(duration * 0.58) : 0
  const miniContentDuration = miniMorph
    ? Math.max(120, duration - miniContentDelay)
    : contentFadeDuration

  /*
   * Mini-Morph (starkes nicht-uniformes Scaling): Toolbar-Inhalt bleibt bis
   * kurz vor Ende komplett versteckt und blendet erst im Zielmaß mit leichtem
   * Blur auf – kein langgezogener Inhalt während des Schrumpfens/Wachsens.
   */
  contentAnimation = contentEl.animate(
    miniMorph
      ? [
        {opacity: 0, filter: 'blur(8px)'},
        {opacity: 1, filter: 'blur(0px)'}
      ]
      : [
        {opacity: 0},
        {opacity: 1}
      ],
    {
      duration: miniContentDuration,
      delay: miniContentDelay,
      easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)',
      fill: 'both'
    }
  )

  viewMorph = {
    animation: cardAnimation,
    animations: [contentAnimation],
    cleanup
  }

  cardAnimation.onfinish = () => {
    if (viewMorph?.animation !== cardAnimation) {
      return
    }

    viewMorph = null
    cleanup()
  }
}

watch([view, docked], () => {
  animateViewChange()
})

onBeforeUnmount(clearViewMorph)

const edge = computed(
  () => configStore.settings.audioPlayerEdge ?? 'fade'
)

// Rand-Design als Select-Modell (speichert wie die Ansicht in `hgc-config`).
const edgeModel = computed({
  get: () => edge.value,
  set: value => {
    if (!edgeOptions.value.some(option => option.value === value)) {
      return
    }

    configStore.settings.audioPlayerEdge = value
    configStore.saveStore()
  }
})

const edgeClass = computed(
  () => isInline.value ? null : `audio-player-overlay--edge-${edge.value}`
)

// Volume-Verhalten: Popover in der Klein-Ansicht und auf kompakten Displays.
const volumeMenuMode = computed(
  () => view.value !== 'full' || isCompactVolume.value
)

// Popover-Status nicht hängen lassen, wenn Menü/Player unmountet oder in die
// Groß-Ansicht gewechselt wird (sonst blockiert der Zustand die Dim-Logik).
watch([isPlayerVisible, volumeMenuMode], ([visible, menuMode]) => {
  if (!visible || !menuMode) {
    volumeMenuOpen.value = false
  }
})

const edgeOptions = computed(() => [
  {value: 'fade', label: t('audioPlayer.edgeFade')},
  {value: 'soft', label: t('audioPlayer.edgeSoft')},
  {value: 'classic', label: t('audioPlayer.edgeClassic')},
  {value: 'hard', label: t('audioPlayer.edgeHard')}
])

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
  void playQueue(tracks, 0, playlist.name, 'playlists')
}

function playFirstPlaylistMatch() {
  const first = playlistMatches.value.find(
    playlist => playlistTrackCount(playlist) > 0
  )

  if (first) {
    playSelectedPlaylist(first)
  }
}

const {
  recentPlaylists,
  localTrack: localQueueTrack,
  addTrackToPlaylist,
  addTrackToNewPlaylist,
  libraryLocationForTrack
} = useMusicPlaylistActions()

function queueTrackMenuKey(track, index) {
  return String(track?.id || track?.path || `queue-${index}`)
}

function toggleQueueTrackMenu(track, index) {
  const key = queueTrackMenuKey(track, index)

  openQueueTrackMenuKey.value = openQueueTrackMenuKey.value === key
    ? ''
    : key
}

function setQueueTrackMenuOpen(track, index, open) {
  const key = queueTrackMenuKey(track, index)

  if (open) {
    openQueueTrackMenuKey.value = key
    return
  }

  if (openQueueTrackMenuKey.value === key) {
    openQueueTrackMenuKey.value = ''
  }
}

/*
 * „In Bibliothek öffnen“: Playlist-Herkunft → Playlist-Detail; sonst den
 * Ordner/Online-Bereich des Titels in der Bibliothek auswählen. Die Library
 * verarbeitet `playlist`/`track` als einmalige Query-Ziele.
 */
function openQueueTrackInLibrary(track) {
  openQueueTrackMenuKey.value = ''
  playlistMenuOpen.value = false
  void router.push(libraryLocationForTrack(track, {
    origin: queueOrigin.value,
    label: queueLabel.value
  }))
}

function addQueueTrackToPlaylist(track, playlist) {
  openQueueTrackMenuKey.value = ''
  addTrackToPlaylist(track, playlist)
}

function addQueueTrackToNewPlaylist(track) {
  openQueueTrackMenuKey.value = ''
  addTrackToNewPlaylist(track)
}

const {remember, getReturnPath} = useMusicNavigation()

const onMusicPage = computed(() => route.path === MUSIC_PAGE_PATH)
const onMusicLibraryPage = computed(
  () => route.path.startsWith('/music-library') ||
    route.path.startsWith('/musiclibrary')
)
const onMusicLibraryTracks = computed(
  () => onMusicLibraryPage.value && route.query.tab !== 'playlists'
)
const onMusicLibraryPlaylists = computed(
  () => onMusicLibraryPage.value && route.query.tab === 'playlists'
)

/*
 * Bibliotheks-Ziel: Herkunft der Wiedergabeliste hat Vorrang (Playlist →
 * Playlists-Tab, Titel → Titel-Tab). Ohne Herkunft bleibt der gespeicherte
 * Tab (hgc-config.musicLibraryTab) die Vorgabe – kein `tab`-Query.
 */
const libraryTarget = computed(() => {
  if (queueOrigin.value === 'playlists') {
    const query = {tab: 'playlists'}
    const label = String(queueLabel.value || '').trim()
    const current = currentTrack.value
    const candidates = (musicStore.playlists || []).filter(
      playlist => !label || playlist.name === label
    )
    const playlist = candidates.find(item => {
      if (!current) {
        return false
      }

      if (item.type === 'manual') {
        return (item.trackIds || []).includes(current.id)
      }

      return musicStore.getPlaylistTracks(item)
        .some(track => track.id === current.id)
    }) || candidates[0] || null

    if (playlist) {
      query.playlist = playlist.id
    }

    return {path: MUSIC_LIBRARY_PATH, query}
  }

  if (queueOrigin.value === 'tracks') {
    const query = {tab: 'tracks'}
    const current = currentTrack.value
    const rawId = current?.id || current?.sourceId || current?.youtubeId

    if (rawId && !String(rawId).startsWith('file:')) {
      query.track = rawId
    }

    return {path: MUSIC_LIBRARY_PATH, query}
  }

  return MUSIC_LIBRARY_PATH
})

// Button-Ziel hängt am Zustand: auf /music minimiert er zurück.
const musicViewTooltip = computed(() => {
  if (onMusicPage.value) {
    return t('audioPlayer.minimizePlayer')
  }

  return t('audioPlayer.backToMusicPage')
})

/*
 * Auf jeder Seite derselbe Overlay-Player – auch auf `/music`. Den
 * Freiraum am Seitenende hält `WrapperCard` über `overlaySpace` frei.
 */
const showPlayer = computed(
  () => isInline.value || isPlayerVisible.value
)

/*
 * Titel-Laufschrift in der Klein-Ansicht: Nur wenn der Text breiter als
 * die 40-px-Box ist, wird der Titel als Endlos-Marquee (zwei Chunks,
 * 16-px-Lücke) animiert; die Dauer richtet sich nach der Textlänge
 * (~30 px/s, min. 5 s). Groß-Ansicht nutzt stattdessen Overflow hidden.
 */
const playerTitle = computed(() => (
  currentTrack.value ? trackTitle(currentTrack.value) : ''
))

const playerTitleBox = ref(null)
const playerTitleText = ref(null)
const titleFlows = ref(false)
const titleFlowDuration = ref('8s')

function updateTitleFlow() {
  if (view.value !== 'small') {
    titleFlows.value = false
    return
  }

  const box = playerTitleBox.value
  const text = playerTitleText.value

  if (!box || !text) {
    titleFlows.value = false
    return
  }

  const textWidth = text.scrollWidth
  const available = box.clientWidth

  titleFlows.value = textWidth > available + 1
  const seconds = Math.max(5, (textWidth + 16) / 30)
  titleFlowDuration.value = `${seconds.toFixed(1)}s`
}

async function refreshTitleFlow() {
  await nextTick()
  updateTitleFlow()
}

watch([playerTitle, view, showPlayer], refreshTitleFlow, {immediate: true})

onMounted(() => {
  window.addEventListener('resize', updateTitleFlow)
  refreshTitleFlow()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', updateTitleFlow)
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

function onFilePicked(file) {
  if (file) {
    playFile(file)
  }
}

/*
 * Beim Öffnen der Wiedergabeliste den aktuellen Titel an den oberen Rand
 * des sichtbaren Bereichs scrollen, damit alle folgenden Titel darunter stehen.
 */
async function scrollQueueToCurrent() {
  await nextTick()
  await new Promise(resolve => requestAnimationFrame(resolve))

  const list = queueList.value?.$el

  if (!list) {
    return
  }

  const active = list.querySelector('.audio-player__queue-current')

  if (!active) {
    return
  }

  const listRect = list.getBoundingClientRect()
  const itemRect = active.getBoundingClientRect()
  const top = list.scrollTop + itemRect.top - listRect.top

  list.scrollTo({
    top: Math.max(0, top),
    behavior: 'smooth'
  })

  active.setAttribute('tabindex', '-1')
  active.focus({preventScroll: true})
}

watch(playlistMenuOpen, open => {
  if (open) {
    void scrollQueueToCurrent()
    return
  }

  openQueueTrackMenuKey.value = ''
})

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

// Klick auf die Titelzeile im Wiedergabelisten-Menü → Music-Page.
function goToMusicPage() {
  if (!onMusicPage.value) {
    router.push(MUSIC_PAGE_PATH)
  }
}

/*
 * Queue-Eintrag anklicken: Der laufende Titel wird nicht neu gestartet.
 * Stattdessen öffnet sich die Music-Page (Wiedergabeliste rechts) und
 * scrollt zum aktuellen Eintrag; andere Titel wechseln normal.
 */
function selectQueueTrack(index) {
  if (isCurrentQueueIndex(index)) {
    requestQueueFocus()

    if (!onMusicPage.value) {
      router.push(MUSIC_PAGE_PATH)
    }

    return
  }

  void playQueue(queue.value, index, queueLabel.value)
}

// Leerer Player: Play-Button wird zum Direktzugang zur Musikbibliothek.
function handlePlayClick() {
  if (!queue.value.length) {
    router.push(libraryTarget.value)
    return
  }

  togglePlay()
}

/*
 * Mini-Schalter (Cover ↔ Video): steuert die Bühne der Music-Page.
 * 'continue' = an derselben Sekunde weiter, 'restart' = beide von vorn.
 */
const {stageSelection: stageModel, switchStage} = useMusicStage()

const hasVideoStage = computed(
  () => Boolean(currentTrack.value?.video?.youtubeId)
)

const stageOptions = computed(() => [
  {value: 'cover', icon: 'mdi-music-note'},
  {value: 'video', icon: 'mdi-video-outline', disable: !hasVideoStage.value}
])

const stageSelection = computed({
  get: () => stageModel.value,
  set: value => {
    const switched = switchStage(value)

    if (switched && value === 'video' && !onMusicPage.value) {
      router.push(MUSIC_PAGE_PATH)
    }
  }
})

/*
 * Tastaturkürzel – greifen nur, wenn die Player-Karte (oder ein Button darin)
 * den Fokus hat. Eingabefelder sind ausgenommen.
 */
const SEEK_STEP = 5
const SEEK_STEP_LARGE = 30
const VOLUME_STEP = 0.05

function clampVolume(value) {
  return Math.min(1, Math.max(0, value))
}

/** Sprungmarke 0–9: Anteil der Track-Länge (0 = Anfang). */
function seekFraction(fraction) {
  const length = Number(duration.value) || 0

  if (length <= 0) {
    return
  }

  seek(Math.max(0, Math.min(length - 0.25, length * fraction)))
}

/**
 * Pfeiltasten-Sprung: am Anfang führt „zurück“ zum vorherigen Titel, am Ende
 * „vor“ zum nächsten (wie zweimal zurück). Sonst normal um ±step.
 */
function seekByStep(step) {
  const time = Number(currentTime.value) || 0
  const length = Number(duration.value) || 0

  if (step < 0 && time <= 0.5) {
    previous()
    return
  }

  if (step > 0 && length > 0 && time + step >= length) {
    next()
    return
  }

  seek(time + step)
}

function handlePlayerKeydown(event) {
  if (event.altKey || event.metaKey) {
    return
  }

  const target = event.target
  const tag = target?.tagName?.toLowerCase()

  if (
    tag === 'input' || tag === 'textarea' || tag === 'select' ||
    target?.isContentEditable
  ) {
    return
  }

  const step = event.shiftKey ? SEEK_STEP_LARGE : SEEK_STEP

  // 0–9 = Sprungmarken im Track (0 %, 10 %, … 90 %).
  if (/^[0-9]$/.test(event.key)) {
    event.preventDefault()
    seekFraction(Number(event.key) / 10)
    return
  }

  switch (event.key) {
    case ' ':
    case 'Spacebar':
      event.preventDefault()
      togglePlay()
      return

    case 'ArrowLeft':
      event.preventDefault()

      if (event.ctrlKey) {
        previous()
        return
      }

      seekByStep(-step)
      return

    case 'ArrowRight':
      event.preventDefault()

      if (event.ctrlKey) {
        next()
        return
      }

      seekByStep(step)
      return

    case 'ArrowUp':
      event.preventDefault()

      if (event.ctrlKey) {
        goToMusicPage()
        return
      }

      volume.value = clampVolume((Number(volume.value) || 0) + VOLUME_STEP)
      return

    case 'ArrowDown':
      event.preventDefault()
      volume.value = clampVolume((Number(volume.value) || 0) - VOLUME_STEP)
      return

    case 'm':
    case 'M':
      event.preventDefault()
      toggleMute()
      return

    case 'l':
    case 'L':
      event.preventDefault()
      toggleLoop()
      return

    default:
  }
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

  /* Peek-Leiste des Narrators freihalten (`--audio-lift`). */
  padding: 0 16px calc(16px + var(--audio-lift, 0px));

  // Die Leiste selbst ist nicht klickbar, nur die sichtbare Karte.
  pointer-events: none;
}

/* Tastaturfokus: dezenter Primary-Ring, damit klar ist, wo die Kürzel greifen. */
.audio-player-overlay .wrapper:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: 2px;
}

/* Über dem Video-Fullscreen: Platz für dessen Bottom-Controls lassen. */
body.video-fullscreen .audio-player-overlay {
  bottom: 88px;
}

/* Android / schmale Displays: alle Controls deutlich kompakter. */
.audio-player-overlay--compact {
  padding: 0 8px calc(8px + var(--audio-lift, 0px));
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

/* Ansichts-Morph: reiner Transform-Layer + kurzer Primär-Sheen über dem Wechsel. */
.audio-player-overlay .wrapper.wrapper--morphing {
  will-change: transform;
  transition: none !important;
}

.audio-player-overlay .wrapper.wrapper--morphing .audio-player__toolbar,
.audio-player-overlay .wrapper.wrapper--morphing .audio-player__compact-bar {
  will-change: transform, opacity;
  transform-origin: center;
}

/*
 * Animation C: Kartenfenster animiert Breite/Höhe/Radius; Section füllt die
 * Karte durchgehend (Fläche/Rahmen/Edge-Design bleiben wie im Ruhezustand),
 * die Toolbar bleibt unskaliert im Zielmaß zentriert und wird vom Fenster
 * weich beschnitten.
 */
.audio-player-overlay .wrapper.wrapper--morph-c {
  position: relative;
  overflow: hidden;
  transition: none !important;
}

.audio-player-overlay .wrapper.wrapper--morph-c .audio-player__toolbar,
.audio-player-overlay .wrapper.wrapper--morph-c .audio-player__compact-bar {
  position: absolute;
  left: 50%;
  top: 50%;
  transform: translate(-50%, -50%);
  margin: 0;
  flex: none;
  max-width: none;
}

/*
 * Animation B: Die echte Karte zeigt während des Hüllen-Morphs nur den Inhalt
 * (Toolbar); Fläche, Rahmen, Radius und Schatten liefert das Shell-Overlay.
 */
.audio-player-overlay .wrapper.wrapper--shell-ghost {
  background: transparent !important;
  box-shadow: none !important;
  filter: none !important;
  backdrop-filter: none !important;
  -webkit-backdrop-filter: none !important;
  mask-image: none !important;
  -webkit-mask-image: none !important;
  transition: none !important;
}

.audio-player-overlay .wrapper.wrapper--shell-ghost .container {
  background: transparent !important;
}

.audio-player-overlay .wrapper.wrapper--morphing::after {
  content: '';

  position: absolute;
  inset: 0;
  z-index: 4;

  border-radius: inherit;
  pointer-events: none;

  background: radial-gradient(
    130% 170% at 50% 35%,
    color-mix(in srgb, var(--q-primary) 26%, transparent),
    transparent 62%
  );

  animation: audio-player-morph-sheen 460ms cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

@keyframes audio-player-morph-sheen {
  0% {
    opacity: 0;
  }

  35% {
    opacity: 0.55;
  }

  100% {
    opacity: 0;
  }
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

/* Aktueller Titel in der Wiedergabeliste: Text primary + dezenter Tint. */
.audio-player__queue-current {
  border-radius: 6px;
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
}

/* Suchfeld im Wiedergabelisten-Menü: kompakter als Quasars 40-px-Dense;
   unfokussiert 50 % Opacity, fokussiert volle Default-Farbe. */
.audio-player__playlist-search {
  opacity: 0.5;
  transition: opacity 0.15s ease;
}

.audio-player__playlist-search:focus-within {
  opacity: 1;
}

.audio-player__playlist-search :deep(.q-field__control),
.audio-player__playlist-search :deep(.q-field__marginal) {
  height: 32px;
  min-height: 32px;
}

/* Innenabstand der Suchzeile: Icon/Text nicht direkt am Menürand. */
.audio-player__playlist-search :deep(.q-field__control) {
  padding-left: 8px;
  padding-right: 8px;
}

/* Zwei Bibliotheks-Buttons: 50:50 in einer Zeile, dünner Primary-Trenner. */
.audio-player__library-row {
  display: flex;
  align-items: stretch;
  width: 100%;
  height: 32px;
  padding: 0;
}

/*
 * Wiedergabelisten-Menü: Kopf (Buttons, Suche, Trenner, Titel) fest,
 * nur die Queue-Liste scrollt in sich.
 */
.audio-player__queue-menu {
  display: flex;
  flex-direction: column;
  min-width: 280px;
  max-width: 360px;
  max-height: 60vh;
}

.audio-player__queue-menu > * {
  flex: none;
}

/* Alle Trenner im Wiedergabelisten-Menü: Default-Farbe, 30 % Opacity. */
.audio-player__queue-menu :deep(.q-separator) {
  opacity: 0.3;
}

/*
 * Titelzeile „Wiedergabeliste": Primary-Verlauf wie der Profil-Hero,
 * damit der Abschnitt über der Queue hervorsteht.
 */
.audio-player__queue-title {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 12px;
  color: var(--q-primary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background-color 0.15s ease;
  background:
    radial-gradient(
      circle at 12% 18%,
      color-mix(in srgb, var(--q-primary) 22%, transparent),
      transparent 55%
    ),
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--q-primary) 12%, transparent),
      transparent 80%
    );
}

.audio-player__queue-title:hover,
.audio-player__queue-title:focus-visible {
  outline: none;
  background-color: color-mix(in srgb, var(--q-primary) 10%, transparent);
}

.audio-player__queue-count {
  margin-left: auto;
  padding: 1px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0;
  background: color-mix(in srgb, var(--q-primary) 18%, transparent);
}

.audio-player__queue-list {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
}

.audio-player__queue-more {
  width: 28px;
  height: 28px;
  min-width: 28px;
  min-height: 28px;
  opacity: 0.6;
}

.audio-player__queue-more:hover,
.audio-player__queue-more:focus-visible,
.audio-player__queue-more.q-btn--active {
  opacity: 1;
}

.audio-player__playlist-results {
  flex: 0 1 auto;
  min-height: 0;
  max-height: 30vh;
  overflow-y: auto;
}

.audio-player__library-btn {
  flex: 1 1 0;
  min-width: 0;
  height: 100%;
  border-radius: 0;
}

.audio-player__library-sep {
  flex: none;
  align-self: stretch;
  height: auto;
  margin: 0;
}

/*
 * Eingeklappte Leiste (Mini-Ansicht / an den Rand geschoben): nur
 * Aufklapp-Chevron + X. Kein Transform-/Masken-Hack mehr – die Karte ist
 * so breit wie ihre zwei Buttons; angedockt sitzt sie rechts außen.
 */
.audio-player-overlay--docked {
  justify-content: flex-end;
}

.audio-player-overlay .wrapper.wrapper--compact-bar {
  width: auto;
  max-width: none;
  margin: 0;

  /* Rand-Designs mit weichem Verlauf würden die kleine Pille anschneiden. */
  mask-image: none !important;
  -webkit-mask-image: none !important;
}

/*
 * Groß-Ansicht: deutlich kleinerer Radius als die 100-px-Pille, sonst
 * schneidet die Rundung die Buttons in den zwei Zeilen an.
 */
.audio-player-overlay .wrapper.wrapper--full-view {
  border-radius: 24px;
}

.audio-player__compact-bar {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 4px;
  padding: 2px 4px !important;
}

/* Gemeinsame Basis für alle Gruppen (Flex-Zeile, 4-px-Gap). */
.audio-player__group {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.audio-player__group--transport-left {
  justify-content: flex-start;
}

.audio-player__group--transport-center {
  justify-content: center;
  gap: 4px;
}

.audio-player__group--transport {
  justify-content: flex-start;
}

.audio-player__group--main-right {
  justify-content: flex-end;
}

.audio-player__group--volume {
  justify-content: flex-start;
  min-width: 0;
}

.audio-player__group--timeline {
  justify-content: center;
  gap: 8px;
  width: 100%;
  min-width: 0;
}

.audio-player__group--controls {
  justify-content: flex-end;
}

.audio-player__title {
  min-width: 0;
}

/* Groß: zentriert zwischen den Außengruppen, Overflow hidden. */
.container--full .audio-player__title {
  max-width: min(50cqw, calc(100cqw - 260px));
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

/*
 * Klein: max. 60 px breite Laufschrift zwischen Transport und Timeline.
 * Läuft nur bei Overflow (Klasse `--active`) als nahtloses Marquee.
 */
.container--small .audio-player__title {
  order: 4;
  flex: 0 1 auto;
  width: auto;
  max-width: 60px;
  overflow: hidden;
  white-space: nowrap;
}

.audio-player__title-flow {
  display: inline-flex;
  align-items: center;
  gap: 16px;
  white-space: nowrap;
  will-change: transform;
}

.audio-player__title-flow--active {
  animation: audio-player-title-flow var(--title-flow-duration, 8s) linear infinite;
}

.audio-player__title-chunk {
  flex: none;
}

@keyframes audio-player-title-flow {
  from {
    transform: translateX(0);
  }

  to {
    transform: translateX(calc(-50% - 8px));
  }
}

@media (prefers-reduced-motion: reduce) {
  .audio-player__title-flow--active {
    animation: none;
  }
}

.audio-player__timeline {
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
  margin: 0 auto;
}

.audio-player__time {
  flex: 0 0 auto;
  font-size: 12px;
  font-variant-numeric: tabular-nums;
}

/*
 * Gedimmte Sekundär-Buttons (Prev/Next, Settings, Chevrons, X):
 * standardmäßig 50 %; volle Farbe nur bei Hover, Klick/Tap (active) oder
 * Tastaturfokus. Disabled bleibt gedimmt.
 */
.audio-player__btn-dim,
.audio-player__btn-dim.disabled,
.audio-player__btn-dim.q-btn--disabled {
  /* Gegen Quasars `.q-btn.disabled { opacity: 0.7 !important }`:
     auch deaktivierte Prev/Next bleiben auf 50 % wie die rechte Gruppe. */
  opacity: 0.5 !important;
  transition: opacity 0.16s ease, filter 0.18s ease;
}

/* Trigger-Button eines offenen q-menus leuchtet, bis das Menü schließt. */
.audio-player__btn-menu-open,
.audio-player__btn-dim.audio-player__btn-menu-open {
  opacity: 1 !important;
  filter: drop-shadow(
    0 0 6px color-mix(in srgb, var(--q-primary) 55%, transparent)
  );
  transition: opacity 0.16s ease, filter 0.18s ease;
}

/* Volume-Trigger: bei offenem Popover Glow; Deckkraft/Farbe laufen über
   Gruppen-Dim (kein Song) und `:color` (Primary nur über 0 %). */
.audio-player__volume-btn {
  transition: opacity 0.16s ease, filter 0.18s ease, color 0.16s ease;
}

.audio-player__volume-btn.audio-player__btn-menu-open {
  opacity: 1 !important;
}

/* Stumm (0 %): Volume-Slider auf 50 % Deckkraft gedimmt. */
.audio-player__volume-slider--muted {
  opacity: 0.5;
  transition: opacity 0.16s ease;
}

.audio-player__btn-dim:not(.disabled):not(.q-btn--disabled):hover,
.audio-player__btn-dim:not(.disabled):not(.q-btn--disabled):active,
.audio-player__btn-dim:not(.disabled):not(.q-btn--disabled):focus-visible {
  opacity: 1 !important;
}

/* Prev/Next übernehmen wie Volume Primary; Dimmen/Undimmen regelt `audio-player__btn-dim`. */

/*
 * Volume-Gruppe ohne ausgewählten Song: dauerhaft 50 % gedimmt, unabhängig
 * von Hover/Fokus (die Dimmung soll nach Menü-Schließen/Abwählen sofort und
 * sauber zurückkommen). Nur bei offenem Popover, 0 % oder aktivem Song voll.
 */
.audio-player__volume-group--dim {
  opacity: 0.5;
  transition: opacity 0.16s ease;
}

/* Leerer Player: Timeline-Gruppe 50 % gedimmt, Hover/Fokus/Aktiv voll. */
.audio-player__control-dim {
  opacity: 0.5;
  transition: opacity 0.16s ease;
}

.audio-player__control-dim:hover,
.audio-player__control-dim:active,
.audio-player__control-dim:focus-within {
  opacity: 1;
}

/* Kleine Icons (Settings, Loop): Button-Größe/Fläche bleibt unverändert. */
.audio-player__btn-sm-icon :deep(.q-icon) {
  font-size: 18px;
}

.audio-player-overlay--compact .container .audio-player__btn-sm-icon :deep(.q-icon) {
  font-size: 16px;
}

/* Mini-Bühnen-Schalter: bewusst kleiner als Standard-BtnTabs. */
.audio-player__stage-switch {
  opacity: 0.75;
}

.audio-player__stage-switch :deep(.q-btn) {
  min-height: 20px;
  height: 20px;
  padding: 0 4px;
  border-radius: 5px;
  font-size: 10px;
}

.audio-player__stage-switch :deep(.q-icon) {
  font-size: 13px;
}

.audio-player-overlay--compact .audio-player__group {
  gap: 4px;
}

/* Volume-Slider: kompakt und schrumpffähig, damit er nie die Timeline trifft. */
.audio-player__volume-slider {
  flex: 0 1 165px;
  width: 165px;
  min-width: 0;
  max-width: 165px;
}

.audio-player-overlay--compact .audio-player__volume-slider {
  flex-basis: 108px;
  width: 108px;
  min-width: 0;
}

/*
 * Ansicht Groß: 2 Zeilen.
 *   Zeile 1: Bühnen-Schalter links · Titel-Mitte (50 cqw) · Rechts-Gruppe
 *   Zeile 2: Prev/Play/Next · Timeline (flexibel) · Loop · Volume · Steuerung
 * Äußere Spalten sind mindestens max-content, damit Buttons nie in die
 * Timeline laufen; die Mitte gibt zuerst nach.
 */
.audio-player-overlay .audio-player__toolbar.container--full {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr);
  grid-template-areas: 'tl tc mr';
  align-items: center;
  column-gap: 8px;
  row-gap: 4px;
  padding-inline: 10px !important;
}

.container--full .audio-player__row--main {
  display: contents;
}

.container--full .audio-player__group--transport-left {
  grid-area: tl;
}

.container--full .audio-player__group--transport-center {
  grid-area: tc;
}

.container--full .audio-player__group--main-right {
  grid-area: mr;
}

.container--full .audio-player__row--secondary {
  grid-column: 1 / -1;

  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto auto auto;
  align-items: center;
  column-gap: 8px;
  min-width: 0;
}

.container--full .audio-player__group--transport {
  order: 1;
}

.container--full .audio-player__group--timeline {
  order: 2;
}

.container--full .audio-player__group--loop {
  order: 3;
  justify-content: flex-start;
}

.container--full .audio-player__group--volume {
  order: 4;
}

.container--full .audio-player__group--controls {
  order: 5;
}

/*
 * Ansicht Klein: eine Zeile, Reihenfolge:
 * zurück · Play/Pause · weiter · Titel (max. 60 px, Laufschrift bei Overflow) ·
 * Timeline · Volume · Wiedergabeliste · Steuerung (Settings · Chevrons · X).
 * Zeilen und Transport-Gruppen werden per `display: contents` aufgelöst,
 * die Reihenfolge setzt `order` auf die direkten Flex-Kinder.
 */
.audio-player-overlay .audio-player__toolbar.container--small {
  display: flex;
  align-items: center;
  column-gap: 8px;
  padding-inline: 10px !important;
}

.container--small .audio-player__row,
.container--small .audio-player__group--transport,
.container--small .audio-player__group--transport-left,
.container--small .audio-player__group--transport-center {
  display: contents;
}

.container--small .audio-player__btn-prev {
  order: 1;
}

.container--small .audio-player__btn-play {
  order: 2;
}

.container--small .audio-player__btn-next {
  order: 3;
}

.container--small .audio-player__group--timeline {
  order: 5;
  flex: 1 1 0;
  width: auto;
  min-width: 40px;
  gap: 0;
}

.container--small .audio-player__group--volume {
  order: 6;
}

.container--small .audio-player__group--main-right {
  order: 7;
}

.container--small .audio-player__group--controls {
  order: 8;
}

.audio-player-overlay--compact .audio-player__toolbar.container--full,
.audio-player-overlay--compact .audio-player__toolbar.container--small {
  column-gap: 4px;
  padding-inline: 6px !important;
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
  display: flex;
  min-height: 112px;
  padding: 14px 12px !important;
}

.audio-player-overlay--inline .audio-player__toolbar {
  width: 100%;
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

/* Volume-Menü: flache Quer-Pille (Mute · Slider · Prozentwert). */
.audio-volume-menu__body {
  display: flex;
  align-items: center;
  gap: 8px;

  padding: 6px 10px 6px 8px;
}

.audio-volume-menu__mute {
  flex: none;
  width: 28px;
  height: 28px;
  min-width: 28px;
  min-height: 28px;
  padding: 0;
  opacity: 0.5 !important;
  transition: opacity 0.16s ease;
}

/* Stumm (0 %): Volume-off-Icon bleibt, Button voll + Primary. */
.audio-volume-menu__mute--muted {
  opacity: 1 !important;
}

.audio-volume-menu__slider {
  flex: none;
  margin: 0;
}

.audio-volume-menu__value {
  flex: none;
  min-width: 38px;

  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-align: right;
  opacity: 0.85;
}
</style>

<!-- Bewusst unscoped: Das QMenu wird in ein Portal (`body`) gerendert und
     trägt dort kein Scope-Attribut. Die Klasse ist nur hier vergeben. -->
<style lang="scss">
/*
 * Volume-Menü im Audio-Player-Karten-Design: Glas-Fläche mit Primär-Tönung,
 * Blur, feiner Primär-Rand + Glow. Öffnet mit Abstand über dem Button.
 */
.q-menu.audio-volume-menu {
  padding: 0 !important;

  border: 1px solid color-mix(in srgb, var(--q-primary) 28%, transparent);
  border-radius: 14px;

  background: color-mix(in srgb, var(--q-primary) 8%, rgba(255, 255, 255, 0.86));
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);

  box-shadow:
    0 16px 38px rgba(0, 0, 0, 0.28),
    0 0 24px color-mix(in srgb, var(--q-primary) 26%, transparent);
}

body.body--dark .q-menu.audio-volume-menu {
  border-color: color-mix(in srgb, var(--q-primary) 34%, transparent);

  background: color-mix(in srgb, var(--q-primary) 10%, rgba(18, 17, 22, 0.86));

  box-shadow:
    0 18px 42px rgba(0, 0, 0, 0.55),
    0 0 28px color-mix(in srgb, var(--q-primary) 32%, transparent);
}
</style>
