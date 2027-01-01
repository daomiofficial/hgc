<template>
  <!-- Audio Player Container -->
  <OverlayWrapper
    class="audio-player-overlay"
    :class="[
      {
        'audio-player-overlay--compact': !isInline && ($q.platform.is.android || $q.screen.lt.sm),
        'audio-player-overlay--inline': isInline,
        'audio-player-overlay--docked': docked && !isInline,
        'audio-player-overlay--stacked': stacked,
        'audio-player-overlay--multi-accent': showMultiAccent,
        'audio-player-overlay--mini-mode': compactBar
      },
      edgeClass
    ]"
    :active="showPlayer && !isInline && !stacked"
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
          'wrapper--full-view': !isInline && view === 'full',
          'wrapper--mini-idle': miniIdle
        }"
        tabindex="0"
        :style="isInline || docked ? undefined : 'max-width: 900px; margin: auto'"
        @keydown="handlePlayerKeydown"
        @pointerenter="noteMiniInteraction"
        @pointermove="noteMiniInteraction"
        @focusin="onPlayerFocusIn"
        @pointerdown="onPlayerPointerDown"
        @touchstart="noteMiniInteraction"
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

          <AudioPlayerCloseButton
            class="audio-player__btn-dim"
            :player="closePlayerApi"
          />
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
                      @dblclick="resetVolume"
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
                @dblclick="resetVolume"
              />
            </template>
          </div>

          <!-- Playback Timeline (eigene Section, mittig) -->
          <div
            class="audio-player__group audio-player__group--timeline"
            :class="{'audio-player__control-dim': !queue.length}"
          >
            <!-- Audio-Capture on/off (nur in der Capture-Ansicht sichtbar) -->
            <q-btn
              v-if="isVideoAudioCapturing"
              dense
              round
              flat
              :ripple="false"
              class="btn--no-hover toolbar-btn audio-player__btn-capture"
              :class="{'audio-player__btn-menu-open': audioCaptureEnabled}"
              color="primary"
              icon="mdi-record-circle-outline"
              :aria-label="$t('audioPlayer.captureToggle')"
              @click.stop="audioCaptureEnabled = !audioCaptureEnabled"
            >
              <q-tooltip>{{ $t('audioPlayer.captureToggle') }}</q-tooltip>
            </q-btn>

            <!-- DJ-Button: nur im DJ-Mode, links der Timeline (rechts vom Next-Button) -->
            <q-btn
              v-if="djMode"
              dense
              round
              flat
              :ripple="false"
              class="btn--no-hover toolbar-btn audio-player__btn-dim audio-player__btn-dj"
              :class="{'audio-player__btn-dj--active': timelineTuneOpen}"
              :color="timelineTuneOpen ? 'primary' : undefined"
              :disable="!canTimelineTune"
              icon="mdi-disc-player"
              :aria-label="$t('audioPlayer.djPanelToggle')"
              @click="toggleTimelineTunePinned"
            >
              <q-tooltip>{{ timelineTuneOpen ? $t('audioPlayer.djPanelHide') : $t('audioPlayer.djPanelShow') }}</q-tooltip>
            </q-btn>

            <div
              v-if="$q.screen.gt.sm && view === 'full'"
              class="audio-player__time"
            >
              {{ elapsed }}
            </div>

            <div
              ref="timelineHostEl"
              class="audio-player__timeline-host"
              @pointermove="positionTimelineTune"
              @pointerdown="resumeWaveform"
              @keydown="handleTimelineSurferKeydown"
            >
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
          </div>

          <Teleport to="body">
            <DjOverlay
              v-if="timelineTuneOpen && canTimelineTune && $q.screen.gt.sm"
              ref="timelineTuneEl"
              class="audio-player__timeline-tune"
              :class="{
                'audio-player__timeline-tune--edge': Boolean(overlayResizeCursor),
                'audio-player__timeline-tune--resizing': overlayResizing,
                'audio-player__timeline-tune--dragging': overlayDragging
              }"
              :style="timelineTuneStyle"
              role="group"
              :aria-label="$t('audioPlayer.timelineTune')"
              @pointerdown="resumeWaveform"
              @pointerdown.capture="onTimelineTunePointerDown"
              @pointermove="onTimelineTunePointerMove"
              @pointerup="finishTimelineTuneGesture"
              @pointercancel="finishTimelineTuneGesture"
              @pointerleave="onTimelineTunePointerLeave"
              @dblclick="onTimelineTuneDoubleClick"
            >
              <!-- Zeile 1: Live / Verlauf / 3D-Perspektive (Klick wechselt) -->
              <div
                ref="waveformStageEl"
                class="audio-player__timeline-stage"
              >
                <canvas
                  ref="waveformCanvasEl"
                  class="audio-player__timeline-waveform"
                  width="280"
                  height="48"
                  role="button"
                  tabindex="0"
                  :title="waveformCanvasHint"
                  :aria-label="waveformCanvasHint"
                  @click="cycleWaveformViewMode"
                  @keydown.enter.prevent="cycleWaveformViewMode"
                  @keydown.space.prevent="cycleWaveformViewMode"
                />
                <!-- Surfer/Saucer am Fokuspunkt (vordere Slice) des Spektrums -->
                <WaveSurferV1 ref="waveSurferEl" />
              </div>

              <!-- Zeile 2: Modell-Tabs je Ansichtsmodus -->
              <BtnTabs
                v-if="waveformViewMode === 'live'"
                v-model="waveformModel"
                class="audio-player__timeline-waveform-tabs"
                :options="waveformModelOptions"
                design="b"
              />
              <div
                v-else-if="waveformViewMode === 'history'"
                class="audio-player__timeline-history-row"
              >
                <BtnTabs
                  v-model="waveformHistoryModel"
                  class="audio-player__timeline-waveform-tabs"
                  :options="waveformHistoryOptions"
                  design="b"
                />
                <q-btn
                  dense
                  round
                  flat
                  :ripple="false"
                  class="btn--no-hover toolbar-btn audio-player__timeline-resolution-btn"
                  :class="{'audio-player__btn-menu-open': resolutionMenuOpen}"
                  icon="mdi-tune-vertical"
                  :aria-label="$t('audioPlayer.waveformResolutionSettings')"
                  @click.stop="resolutionMenuOpen = !resolutionMenuOpen"
                >
                  <QMenuWrapper
                    :model-value="resolutionMenuOpen"
                    no-parent-event
                    :show-header="false"
                    anchor="bottom right"
                    self="top right"
                    @update:model-value="value => resolutionMenuOpen = value"
                  >
                    <q-list dense style="min-width: 170px">
                      <q-item-label header>{{ $t('audioPlayer.waveformResolution') }}</q-item-label>
                      <q-item
                        v-for="option in historyResolutionOptions"
                        :key="option.value"
                        clickable
                        :active="historyResolution === option.value"
                        active-class="text-primary"
                        @click.stop="selectHistoryResolution(option.value)"
                      >
                        <q-item-section side>
                          <q-icon
                            :name="historyResolution === option.value ? 'mdi-check' : 'mdi-circle-outline'"
                            size="18px"
                          />
                        </q-item-section>
                        <q-item-section>
                          <q-item-label>{{ option.label }}</q-item-label>
                        </q-item-section>
                      </q-item>
                    </q-list>
                  </QMenuWrapper>
                  <q-tooltip>{{ $t('audioPlayer.waveformResolutionSettings') }}</q-tooltip>
                </q-btn>
              </div>
              <div
                v-else
                class="audio-player__timeline-perspective-row"
              >
                <BtnTabs
                  v-model="perspectiveModel"
                  class="audio-player__timeline-waveform-tabs"
                  :options="perspectiveModelOptions"
                  design="b"
                />
                <BtnTabs
                  v-model="perspectiveColor"
                  class="audio-player__timeline-waveform-tabs"
                  :options="perspectiveColorOptions"
                  design="b"
                />
              </div>

              <!-- Zeile 3: Fine-Tuner (±-Nudge-Buttons + Pitch-Bend-Slider) -->
              <div class="audio-player__timeline-tune-row">
                <q-btn
                  dense
                  round
                  flat
                  :ripple="false"
                  class="toolbar-btn audio-player__timeline-tune-btn"
                  icon="mdi-minus"
                  :aria-label="$t('audioPlayer.timelineNudgeBack')"
                  @click.stop="nudgeTimeline(-1)"
                >
                  <q-tooltip :delay="300">{{ $t('audioPlayer.timelineNudgeBack') }}</q-tooltip>
                </q-btn>

                <div
                  class="audio-player__timeline-pitch"
                  @pointerdown="beginPitchDrag"
                >
                  <span
                    class="audio-player__timeline-pitch-mark"
                    aria-hidden="true"
                  />
                  <QSliderWrapper
                    :model-value="pitchBend"
                    class="audio-player__timeline-pitch-slider"
                    :min="-1"
                    :max="1"
                    :step="0.01"
                    :format-value="formatPitchBend"
                    :aria-label="$t('audioPlayer.timelinePitch')"
                    @update:model-value="onPitchBendChange"
                    @pan="onPitchPan"
                    @change="onPitchChange"
                  />
                </div>

                <q-btn
                  dense
                  round
                  flat
                  :ripple="false"
                  class="toolbar-btn audio-player__timeline-tune-btn"
                  icon="mdi-plus"
                  :aria-label="$t('audioPlayer.timelineNudgeForward')"
                  @click.stop="nudgeTimeline(1)"
                >
                  <q-tooltip :delay="300">{{ $t('audioPlayer.timelineNudgeForward') }}</q-tooltip>
                </q-btn>
              </div>

              <!-- Aktuelle Anzeigerate (Frames/s) des Canvas/Spektrographen -->
              <div
                v-if="showOverlaySettings && waveformRate > 0"
                class="audio-player__timeline-rate"
                :class="{'audio-player__timeline-rate--with-surfer': waveformViewMode === 'surfer'}"
                :title="$t('audioPlayer.waveformRate')"
              >
                {{ waveformRate }} fps
              </div>

              <q-btn
                v-if="showOverlaySettings && waveformViewMode === 'surfer'"
                dense
                round
                flat
                :ripple="false"
                class="btn--no-hover toolbar-btn audio-player__timeline-overlay-settings audio-player__timeline-surfer-settings"
                :class="{'audio-player__btn-menu-open': surferSettingsMenuOpen}"
                icon="mdi-surfing"
                :aria-label="$t('audioPlayer.waveformSurferSettings')"
                @click.stop="surferSettingsMenuOpen = !surferSettingsMenuOpen; overlaySettingsMenuOpen = false; surferLayerMenuOpen = false"
              >
                <QMenuWrapper
                  class="audio-player__dj-menu"
                  :model-value="surferSettingsMenuOpen"
                  no-parent-event
                  anchor="bottom right"
                  self="top right"
                  @update:model-value="value => surferSettingsMenuOpen = value"
                >
                  <div class="audio-player__dj-settings">
                    <div class="audio-player__spectro-panel">
                      <div
                        class="audio-player__live-mode audio-player__live-mode--surfer"
                        :class="{'audio-player__live-mode--active': liveMode}"
                      >
                        <div class="audio-player__live-mode-main">
                          <div class="audio-player__live-mode-title">
                            <q-icon name="mdi-lightning-bolt" size="16px" />
                            <span>{{ $t('audioPlayer.liveMode') }}</span>
                          </div>
                          <q-toggle
                            v-model="liveMode"
                            dense
                            color="primary"
                            class="audio-player__live-mode-toggle"
                            :aria-label="$t('audioPlayer.liveMode')"
                          />
                        </div>
                      </div>

<q-expansion-item
                      dense
                      default-opened
                      icon="mdi-gamepad-variant-outline"
                      :label="$t('audioPlayer.waveformSurferSectionMode')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <div class="audio-player__spectro-section">
                          <BtnTabs
                            v-model="surferGameMode"
                            class="audio-player__spectro-tabs"
                            :options="surferGameModeOptions"
                            design="b"
                          />
                        </div>

                        <q-toggle
                          v-model="surferShow"
                          :label="$t('audioPlayer.waveformSurferShow')"
                          dense
                          color="primary"
                          class="audio-player__spectro-toggle"
                        />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      default-opened
                      icon="mdi-tune-vertical"
                      :label="$t('audioPlayer.waveformSurferSectionBand')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <div class="audio-player__spectro-grid">
                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferJumpWidth') }}</span>
                            <QSliderWrapper
                              v-model="surferJumpWidth"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferJumpWidth')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="3"
                              :max="50"
                              :step="1"
                              :format-value="formatSmoothPercent"
                              :aria-label="$t('audioPlayer.waveformSurferJumpWidth')"
                            />
                            <span class="audio-player__speed-value">{{ formatSmoothPercent(surferJumpWidth) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferJumpStrength') }}</span>
                            <QSliderWrapper
                              v-model="surferJumpStrength"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferJumpStrength')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="20"
                              :max="300"
                              :step="5"
                              :format-value="formatSmoothPercent"
                              :aria-label="$t('audioPlayer.waveformSurferJumpStrength')"
                            />
                            <span class="audio-player__speed-value">{{ formatSmoothPercent(surferJumpStrength) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferHoldStrength') }}</span>
                            <QSliderWrapper
                              v-model="surferHoldStrength"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferHoldStrength')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0"
                              :max="300"
                              :step="5"
                              :format-value="formatSmoothPercent"
                              :aria-label="$t('audioPlayer.waveformSurferHoldStrength')"
                            />
                            <span class="audio-player__speed-value">{{ formatSmoothPercent(surferHoldStrength) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferHoldDelay') }}</span>
                            <QSliderWrapper
                              v-model="surferHoldDelay"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferHoldDelay')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0"
                              :max="12000"
                              :step="50"
                              :format-value="formatHoldDelay"
                              :aria-label="$t('audioPlayer.waveformSurferHoldDelay')"
                            />
                            <span class="audio-player__speed-value">{{ formatHoldDelay(surferHoldDelay) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferHoldFade') }}</span>
                            <QSliderWrapper
                              v-model="surferHoldFade"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferHoldFade')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="50"
                              :max="12000"
                              :step="50"
                              :format-value="formatHoldFade"
                              :aria-label="$t('audioPlayer.waveformSurferHoldFade')"
                            />
                            <span class="audio-player__speed-value">{{ formatHoldFade(surferHoldFade) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferBounceBack') }}</span>
                            <QSliderWrapper
                              v-model="surferBounceBack"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferBounceBack')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0.1"
                              :max="8"
                              :step="0.05"
                              :format-value="formatBounceBack"
                              :aria-label="$t('audioPlayer.waveformSurferBounceBack')"
                            />
                            <span class="audio-player__speed-value">{{ formatBounceBack(surferBounceBack) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferHoldPull') }}</span>
                            <QSliderWrapper
                              v-model="surferHoldPull"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferHoldPull')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="10"
                              :max="300"
                              :step="5"
                              :format-value="formatSmoothPercent"
                              :aria-label="$t('audioPlayer.waveformSurferHoldPull')"
                            />
                            <span class="audio-player__speed-value">{{ formatSmoothPercent(surferHoldPull) }}</span>
                          </div>
                        </div>

                        <q-toggle
                          v-model="surferJumpRing"
                          :label="$t('audioPlayer.waveformSurferJumpRing')"
                          dense
                          color="primary"
                          class="audio-player__spectro-toggle"
                        />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-waveform"
                      :label="$t('audioPlayer.waveformSurferReverbSection')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <q-toggle
                          v-model="reverbMode"
                          :label="$t('audioPlayer.waveformSurferReverbMode')"
                          dense
                          color="primary"
                          class="audio-player__spectro-toggle"
                        />
                        <div class="audio-player__spectro-grid">
                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferReverbMix') }}</span>
                            <QSliderWrapper
                              v-model="surferReverbMix"
                              @dblclick="resetVisualSetting('audioPlayerDjReverbMix')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0"
                              :max="100"
                              :step="5"
                              :format-value="formatSmoothPercent"
                              :aria-label="$t('audioPlayer.waveformSurferReverbMix')"
                            />
                            <span class="audio-player__speed-value">{{ formatSmoothPercent(surferReverbMix) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferReverbRoom') }}</span>
                            <QSliderWrapper
                              v-model="surferReverbRoom"
                              @dblclick="resetVisualSetting('audioPlayerDjReverbRoom')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0"
                              :max="100"
                              :step="1"
                              :format-value="formatSmoothPercent"
                              :aria-label="$t('audioPlayer.waveformSurferReverbRoom')"
                            />
                            <span class="audio-player__speed-value">{{ formatSmoothPercent(surferReverbRoom) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferReverbDelay') }}</span>
                            <QSliderWrapper
                              v-model="surferReverbDelay"
                              @dblclick="resetVisualSetting('audioPlayerDjReverbDelay')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0"
                              :max="250"
                              :step="5"
                              :format-value="formatReverbDelay"
                              :aria-label="$t('audioPlayer.waveformSurferReverbDelay')"
                            />
                            <span class="audio-player__speed-value">{{ formatReverbDelay(surferReverbDelay) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferReverbDecay') }}</span>
                            <QSliderWrapper
                              v-model="surferReverbDecay"
                              @dblclick="resetVisualSetting('audioPlayerDjReverbDecay')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0.2"
                              :max="12"
                              :step="0.1"
                              :format-value="formatReverbDecay"
                              :aria-label="$t('audioPlayer.waveformSurferReverbDecay')"
                            />
                            <span class="audio-player__speed-value">{{ formatReverbDecay(surferReverbDecay) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferReverbDamping') }}</span>
                            <QSliderWrapper
                              v-model="surferReverbDamping"
                              @dblclick="resetVisualSetting('audioPlayerDjReverbDamping')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0"
                              :max="100"
                              :step="5"
                              :format-value="formatSmoothPercent"
                              :aria-label="$t('audioPlayer.waveformSurferReverbDamping')"
                            />
                            <span class="audio-player__speed-value">{{ formatSmoothPercent(surferReverbDamping) }}</span>
                          </div>
                        </div>
                        <q-toggle
                          v-model="reverbBandOnly"
                          :label="$t('audioPlayer.waveformSurferReverbBandOnly')"
                          dense
                          color="primary"
                          class="audio-player__spectro-toggle"
                        />
                        <div class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferReverbHint') }}</div>
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-arrow-up-bold-outline"
                      :label="$t('audioPlayer.waveformSurferSectionJump')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <div class="audio-player__spectro-section">
                          <div class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferJumpForm') }}</div>
                          <BtnTabs
                            v-model="surferJumpForm"
                            class="audio-player__spectro-tabs"
                            :options="surferJumpFormOptions"
                            design="b"
                          />
                        </div>

                        <div class="audio-player__spectro-grid">
                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferJumpAttack') }}</span>
                            <QSliderWrapper
                              v-model="surferJumpAttack"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferJumpAttack')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="10"
                              :max="1000"
                              :step="5"
                              :format-value="formatJumpMs"
                              :aria-label="$t('audioPlayer.waveformSurferJumpAttack')"
                            />
                            <span class="audio-player__speed-value">{{ formatJumpMs(surferJumpAttack) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferJumpDuration') }}</span>
                            <QSliderWrapper
                              v-model="surferJumpDuration"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferJumpDuration')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="400"
                              :max="12000"
                              :step="50"
                              :format-value="formatJumpDuration"
                              :aria-label="$t('audioPlayer.waveformSurferJumpDuration')"
                            />
                            <span class="audio-player__speed-value">{{ formatJumpDuration(surferJumpDuration) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferJumpFalloff') }}</span>
                            <QSliderWrapper
                              v-model="surferJumpFalloff"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferJumpFalloff')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0.5"
                              :max="6"
                              :step="0.05"
                              :format-value="formatJumpFalloff"
                              :aria-label="$t('audioPlayer.waveformSurferJumpFalloff')"
                            />
                            <span class="audio-player__speed-value">{{ formatJumpFalloff(surferJumpFalloff) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferJumpStacks') }}</span>
                            <QSliderWrapper
                              v-model="surferJumpStacks"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferJumpStacks')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="1"
                              :max="8"
                              :step="1"
                              :format-value="formatJumpStacks"
                              :aria-label="$t('audioPlayer.waveformSurferJumpStacks')"
                            />
                            <span class="audio-player__speed-value">{{ formatJumpStacks(surferJumpStacks) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferJumpHop') }}</span>
                            <QSliderWrapper
                              v-model="surferJumpHop"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferJumpHop')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0"
                              :max="200"
                              :step="5"
                              :format-value="formatSmoothPercent"
                              :aria-label="$t('audioPlayer.waveformSurferJumpHop')"
                            />
                            <span class="audio-player__speed-value">{{ formatSmoothPercent(surferJumpHop) }}</span>
                          </div>
                        </div>
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-eye-outline"
                      :label="$t('audioPlayer.waveformSurferSectionLook')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <div class="audio-player__spectro-section">
                          <div class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferDesign') }}</div>
                          <BtnTabs
                            v-model="surferStyle"
                            class="audio-player__spectro-tabs"
                            :options="surferStyleOptions"
                            design="b"
                          />
                        </div>

                        <div class="audio-player__spectro-section">
                          <div class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferPosition') }}</div>
                          <BtnTabs
                            v-model="surferPosition"
                            class="audio-player__spectro-tabs"
                            :options="surferPositionOptions"
                            design="b"
                          />
                        </div>

                        <div class="audio-player__spectro-grid">
                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferSmoothing') }}</span>
                            <QSliderWrapper
                              v-model="surferSmoothing"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferSmoothing')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0"
                              :max="100"
                              :step="5"
                              :format-value="formatSmoothPercent"
                              :aria-label="$t('audioPlayer.waveformSurferSmoothing')"
                            />
                            <span class="audio-player__speed-value">{{ formatSmoothPercent(surferSmoothing) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferSize') }}</span>
                            <QSliderWrapper
                              v-model="surferSize"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferSize')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0.6"
                              :max="1.6"
                              :step="0.05"
                              :format-value="formatSurferSize"
                              :aria-label="$t('audioPlayer.waveformSurferSize')"
                            />
                            <span class="audio-player__speed-value">{{ formatSurferSize(surferSize) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferTrail') }}</span>
                            <QSliderWrapper
                              v-model="surferTrail"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferTrail')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0"
                              :max="100"
                              :step="5"
                              :format-value="formatSmoothPercent"
                              :aria-label="$t('audioPlayer.waveformSurferTrail')"
                            />
                            <span class="audio-player__speed-value">{{ formatSmoothPercent(surferTrail) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferFade') }}</span>
                            <QSliderWrapper
                              v-model="surferFade"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferFade')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0.2"
                              :max="2.5"
                              :step="0.05"
                              :format-value="formatPerspectiveFade"
                              :aria-label="$t('audioPlayer.waveformSurferFade')"
                            />
                            <span class="audio-player__speed-value">{{ formatPerspectiveFade(surferFade) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferTerrainX') }}</span>
                            <QSliderWrapper
                              v-model="surferTerrainSmoothX"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferTerrainSmoothX')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0"
                              :max="100"
                              :step="5"
                              :format-value="formatSmoothPercent"
                              :aria-label="$t('audioPlayer.waveformSurferTerrainX')"
                            />
                            <span class="audio-player__speed-value">{{ formatSmoothPercent(surferTerrainSmoothX) }}</span>
                          </div>

                          <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                            <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferTerrainY') }}</span>
                            <QSliderWrapper
                              v-model="surferTerrainSmoothY"
                              @dblclick="resetVisualSetting('audioPlayerDjSurferTerrainSmoothY')"
                              compact
                              class="audio-player__spectro-slider"
                              :min="0"
                              :max="100"
                              :step="5"
                              :format-value="formatSmoothPercent"
                              :aria-label="$t('audioPlayer.waveformSurferTerrainY')"
                            />
                            <span class="audio-player__speed-value">{{ formatSmoothPercent(surferTerrainSmoothY) }}</span>
                          </div>
                        </div>
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-keyboard-outline"
                      :label="$t('audioPlayer.waveformSurferKeybinds')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
<div class="audio-player__keybind-list">
                        <div class="audio-player__keybind-row">
                          <q-toggle
                            v-model="surferKeybindFocus"
                            :label="$t('audioPlayer.waveformSurferKeybindFocus')"
                            dense
                            color="primary"
                            class="audio-player__spectro-toggle"
                          />
                          <q-tooltip>{{ $t('audioPlayer.keybindFocusHint') }}</q-tooltip>
                        </div>

                        <template v-if="surferGameMode === 'surfer'">
                          <div class="audio-player__keybind-row">
                            <q-checkbox
                              v-model="keybindTempoUp"
                              :label="$t('audioPlayer.keybindTempoUp')"
                              dense
                              color="primary"
                            />
                            <q-tooltip>{{ $t('audioPlayer.keybindTempoUpHint') }}</q-tooltip>
                          </div>

                          <div class="audio-player__keybind-row">
                            <q-checkbox
                              v-model="keybindTempoDown"
                              :label="$t('audioPlayer.keybindTempoDown')"
                              dense
                              color="primary"
                            />
                            <q-tooltip>{{ $t('audioPlayer.keybindTempoDownHint') }}</q-tooltip>
                          </div>

                          <div class="audio-player__keybind-row">
                            <q-checkbox
                              v-model="keybindSurferLeft"
                              :label="$t('audioPlayer.keybindSurferLeft')"
                              dense
                              color="primary"
                            />
                            <q-tooltip>{{ $t('audioPlayer.keybindSurferLeftHint') }}</q-tooltip>
                          </div>

                          <div class="audio-player__keybind-row">
                            <q-checkbox
                              v-model="keybindSurferRight"
                              :label="$t('audioPlayer.keybindSurferRight')"
                              dense
                              color="primary"
                            />
                            <q-tooltip>{{ $t('audioPlayer.keybindSurferRightHint') }}</q-tooltip>
                          </div>

                          <div class="audio-player__keybind-row">
                            <q-checkbox
                              v-model="keybindJump"
                              :label="$t('audioPlayer.keybindJump')"
                              dense
                              color="primary"
                            />
                            <q-tooltip>{{ $t('audioPlayer.keybindJumpHint') }}</q-tooltip>
                          </div>

                          <div class="audio-player__keybind-row">
                            <q-checkbox
                              v-model="keybindReverb"
                              :label="$t('audioPlayer.keybindReverb')"
                              dense
                              color="primary"
                            />
                            <q-tooltip>{{ $t('audioPlayer.keybindReverbHint') }}</q-tooltip>
                          </div>
                        </template>

                        <template v-else>
                          <div class="audio-player__keybind-row">
                            <q-checkbox
                              v-model="keybindEqLowUp"
                              :label="$t('audioPlayer.keybindEqLowUp')"
                              dense
                              color="primary"
                            />
                            <q-tooltip>{{ $t('audioPlayer.keybindEqLowUpHint') }}</q-tooltip>
                          </div>

                          <div class="audio-player__keybind-row">
                            <q-checkbox
                              v-model="keybindEqLowDown"
                              :label="$t('audioPlayer.keybindEqLowDown')"
                              dense
                              color="primary"
                            />
                            <q-tooltip>{{ $t('audioPlayer.keybindEqLowDownHint') }}</q-tooltip>
                          </div>

                          <div class="audio-player__keybind-row">
                            <q-checkbox
                              v-model="keybindEqMidUp"
                              :label="$t('audioPlayer.keybindEqMidUp')"
                              dense
                              color="primary"
                            />
                            <q-tooltip>{{ $t('audioPlayer.keybindEqMidUpHint') }}</q-tooltip>
                          </div>

                          <div class="audio-player__keybind-row">
                            <q-checkbox
                              v-model="keybindEqMidDown"
                              :label="$t('audioPlayer.keybindEqMidDown')"
                              dense
                              color="primary"
                            />
                            <q-tooltip>{{ $t('audioPlayer.keybindEqMidDownHint') }}</q-tooltip>
                          </div>

                          <div class="audio-player__keybind-row">
                            <q-checkbox
                              v-model="keybindEqHighUp"
                              :label="$t('audioPlayer.keybindEqHighUp')"
                              dense
                              color="primary"
                            />
                            <q-tooltip>{{ $t('audioPlayer.keybindEqHighUpHint') }}</q-tooltip>
                          </div>

                          <div class="audio-player__keybind-row">
                            <q-checkbox
                              v-model="keybindEqHighDown"
                              :label="$t('audioPlayer.keybindEqHighDown')"
                              dense
                              color="primary"
                            />
                            <q-tooltip>{{ $t('audioPlayer.keybindEqHighDownHint') }}</q-tooltip>
                          </div>
                        </template>

                        <div class="audio-player__keybind-row">
                          <q-checkbox
                            v-model="keybindFullscreen"
                            :label="$t('audioPlayer.keybindFullscreen')"
                            dense
                            color="primary"
                          />
                          <q-tooltip>{{ $t('audioPlayer.keybindFullscreenHint') }}</q-tooltip>
                        </div>

                        <div class="audio-player__keybind-row">
                          <q-checkbox
                            v-model="keybindReset"
                            :label="$t('audioPlayer.keybindReset')"
                            dense
                            color="primary"
                          />
                          <q-tooltip>{{ $t('audioPlayer.keybindResetHint') }}</q-tooltip>
                        </div>
                        </div>
                      </div>
                    </q-expansion-item>

                    </div>
                  </div>
                </QMenuWrapper>
                <q-tooltip>{{ $t('audioPlayer.waveformSurferSettings') }}</q-tooltip>
              </q-btn>

              <q-btn
                v-if="showOverlaySettings && waveformViewMode === 'surfer'"
                dense
                round
                flat
                :ripple="false"
                class="btn--no-hover toolbar-btn audio-player__timeline-overlay-settings audio-player__timeline-layers-settings"
                :class="{'audio-player__btn-menu-open': surferLayerMenuOpen}"
                icon="mdi-layers-outline"
                :aria-label="$t('audioPlayer.waveformSurferLayers')"
                @click.stop="surferLayerMenuOpen = !surferLayerMenuOpen; overlaySettingsMenuOpen = false; surferSettingsMenuOpen = false"
              >
                <QMenuWrapper
                  class="audio-player__surfer-layers-menu"
                  :model-value="surferLayerMenuOpen"
                  no-parent-event
                  anchor="bottom right"
                  self="top right"
                  @update:model-value="value => surferLayerMenuOpen = value"
                >
                  <template #header>
                    <div class="audio-player__layers-header">
                      <div class="audio-player__layers-header-title">
                        <q-icon name="mdi-layers-outline" size="16px" />
                        <span>{{ $t('audioPlayer.waveformSurferLayers') }}</span>
                      </div>
                      <span class="audio-player__layers-count">{{ activeSurferLayerCount }}/3</span>
                    </div>
                  </template>

                  <q-list dense class="audio-player__layer-list">
                    <q-item
                      clickable
                      class="audio-player__layer-item"
                      :active="surferLayerLive"
                      active-class="audio-player__layer-item--active"
                      @click.stop="surferLayerLive = !surferLayerLive"
                    >
                      <q-item-section avatar>
                        <span class="audio-player__layer-icon audio-player__layer-icon--live">
                          <q-icon name="mdi-chart-line" size="18px" />
                        </span>
                      </q-item-section>
                      <q-item-section>
                        <q-item-label>{{ $t('audioPlayer.waveformSurferLayerLive') }}</q-item-label>
                        <q-item-label caption>{{ $t('audioPlayer.waveformSurferLayerLiveHint') }}</q-item-label>
                      </q-item-section>
                      <q-item-section side>
                        <q-icon
                          :name="surferLayerLive ? 'mdi-check-circle' : 'mdi-circle-outline'"
                          class="audio-player__layer-check"
                        />
                      </q-item-section>
                    </q-item>

                    <q-item
                      clickable
                      class="audio-player__layer-item"
                      :active="surferLayerBase"
                      active-class="audio-player__layer-item--active"
                      @click.stop="surferLayerBase = !surferLayerBase"
                    >
                      <q-item-section avatar>
                        <span class="audio-player__layer-icon audio-player__layer-icon--base">
                          <q-icon name="mdi-chart-areaspline" size="18px" />
                        </span>
                      </q-item-section>
                      <q-item-section>
                        <q-item-label>{{ $t('audioPlayer.waveformSurferLayerBase') }}</q-item-label>
                        <q-item-label caption>{{ $t('audioPlayer.waveformSurferLayerBaseHint') }}</q-item-label>
                      </q-item-section>
                      <q-item-section side>
                        <q-icon
                          :name="surferLayerBase ? 'mdi-check-circle' : 'mdi-circle-outline'"
                          class="audio-player__layer-check"
                        />
                      </q-item-section>
                    </q-item>

                    <q-item
                      clickable
                      class="audio-player__layer-item"
                      :active="surferLayerDifference"
                      active-class="audio-player__layer-item--active"
                      @click.stop="surferLayerDifference = !surferLayerDifference"
                    >
                      <q-item-section avatar>
                        <span class="audio-player__layer-icon audio-player__layer-icon--difference">
                          <q-icon name="mdi-chart-histogram" size="18px" />
                        </span>
                      </q-item-section>
                      <q-item-section>
                        <q-item-label>{{ $t('audioPlayer.waveformSurferLayerDifference') }}</q-item-label>
                        <q-item-label caption>{{ $t('audioPlayer.waveformSurferLayerDifferenceHint') }}</q-item-label>
                      </q-item-section>
                      <q-item-section side>
                        <q-icon
                          :name="surferLayerDifference ? 'mdi-check-circle' : 'mdi-circle-outline'"
                          class="audio-player__layer-check"
                        />
                      </q-item-section>
                    </q-item>
                  </q-list>

                  <q-separator />

                  <div class="audio-player__layer-opacity audio-player__spectro-section--slider">
                    <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSurferLayerOpacity') }}</span>
                    <QSliderWrapper
                      v-model="surferLayerOpacity"
                      @dblclick="resetVisualSetting('audioPlayerDjSurferLayerOpacity')"
                      compact
                      class="audio-player__spectro-slider"
                      :min="10"
                      :max="100"
                      :step="5"
                      :format-value="formatSmoothPercent"
                      :aria-label="$t('audioPlayer.waveformSurferLayerOpacity')"
                    />
                    <span class="audio-player__speed-value">{{ formatSmoothPercent(surferLayerOpacity) }}</span>
                  </div>
                </QMenuWrapper>
                <q-tooltip>{{ $t('audioPlayer.waveformSurferLayers') }}</q-tooltip>
              </q-btn>

              <!-- Full Demo Refresh (Spektrum/Surfer/Handles neu starten) -->
              <q-btn
                v-if="showOverlaySettings"
                dense
                round
                flat
                :ripple="false"
                class="btn--no-hover toolbar-btn audio-player__timeline-overlay-settings audio-player__timeline-refresh-settings"
                :class="{'audio-player__timeline-refresh-settings--surfer': waveformViewMode === 'surfer'}"
                icon="mdi-refresh"
                :aria-label="$t('audioPlayer.waveformFullRefresh')"
                @click.stop="performFullDemoRefresh"
              >
                <q-tooltip>{{ $t('audioPlayer.waveformFullRefresh') }}</q-tooltip>
              </q-btn>

              <!-- Zusatz-Einstellungen unten rechts (erst ab Statistik-Größe) -->
              <q-btn
                v-if="showOverlaySettings"
                dense
                round
                flat
                :ripple="false"
                class="btn--no-hover toolbar-btn audio-player__timeline-overlay-settings"
                :class="{'audio-player__btn-menu-open': overlaySettingsMenuOpen}"
                icon="mdi-cog-outline"
                :aria-label="$t('audioPlayer.waveformSettings')"
                @click.stop="overlaySettingsMenuOpen = !overlaySettingsMenuOpen; surferSettingsMenuOpen = false; surferLayerMenuOpen = false"
              >
                <QMenuWrapper
                  class="audio-player__dj-menu"
                  :model-value="overlaySettingsMenuOpen"
                  no-parent-event
                  anchor="bottom right"
                  self="top right"
                  @update:model-value="value => overlaySettingsMenuOpen = value"
                >
                  <template #header>
                    <div class="audio-player__dj-view-header">
                      <BtnTabs
                        v-model="waveformViewSelection"
                        class="audio-player__dj-view-tabs"
                        :options="waveformViewOptions"
                        design="b"
                      />
                    </div>
                  </template>

                  <div class="audio-player__dj-settings">
                    <div
                      class="audio-player__live-mode"
                      :class="{'audio-player__live-mode--active': liveMode}"
                    >
                    <div class="audio-player__live-mode-main">
                      <div class="audio-player__live-mode-title">
                        <q-icon name="mdi-lightning-bolt" size="18px" />
                        <span>{{ $t('audioPlayer.liveMode') }}</span>
                      </div>
                      <q-toggle
                        v-model="liveMode"
                        dense
                        color="primary"
                        class="audio-player__live-mode-toggle"
                        :aria-label="$t('audioPlayer.liveMode')"
                      />
                    </div>
                    <div class="audio-player__live-mode-hint">
                      {{ $t('audioPlayer.liveModeHint') }}
                    </div>

                    <div class="audio-player__capture-row">
                      <div class="audio-player__live-mode-title">
                        <q-icon name="mdi-record-circle-outline" size="16px" />
                        <span>{{ $t('audioPlayer.audioCapture') }}</span>
                      </div>
                      <q-toggle
                        v-model="audioCaptureEnabled"
                        dense
                        color="primary"
                        :aria-label="$t('audioPlayer.audioCapture')"
                      />
                    </div>

                    <q-expansion-item
                      v-if="liveMode"
                      dense
                      icon="mdi-tune-vertical"
                      :label="$t('audioPlayer.liveModeControls')"
                      class="audio-player__live-mode-expander"
                    >
                      <div class="audio-player__expander-body audio-player__live-mode-controls">
                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.liveClipLimit') }}</span>
                          <QSliderWrapper
                            v-model="liveClipLimit"
                            @dblclick="resetVisualSetting('audioPlayerDjLiveClipLimit')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0"
                            :max="100"
                            :step="5"
                            :format-value="formatSmoothPercent"
                            :aria-label="$t('audioPlayer.liveClipLimit')"
                          />
                          <span class="audio-player__speed-value">{{ formatSmoothPercent(liveClipLimit) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.liveOverdrive') }}</span>
                          <QSliderWrapper
                            v-model="liveOverdrive"
                            @dblclick="resetVisualSetting('audioPlayerDjLiveOverdrive')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0"
                            :max="100"
                            :step="5"
                            :format-value="formatSmoothPercent"
                            :aria-label="$t('audioPlayer.liveOverdrive')"
                          />
                          <span class="audio-player__speed-value">{{ formatSmoothPercent(liveOverdrive) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.liveOutput') }}</span>
                          <QSliderWrapper
                            v-model="liveOutput"
                            @dblclick="resetVisualSetting('audioPlayerDjLiveOutput')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="50"
                            :max="150"
                            :step="5"
                            :format-value="formatSmoothPercent"
                            :aria-label="$t('audioPlayer.liveOutput')"
                          />
                          <span class="audio-player__speed-value">{{ formatSmoothPercent(liveOutput) }}</span>
                        </div>
                      </div>
                    </q-expansion-item>
                    </div>

                  <div
                    v-if="waveformViewMode === 'history'"
                    class="audio-player__spectro-panel"
                  >
                    <q-expansion-item
                      dense
                      default-opened
                      icon="mdi-chart-areaspline"
                      :label="$t('audioPlayer.waveformSectionGraph')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <div class="audio-player__spectro-section">
                          <div class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformScale') }}</div>
                          <BtnTabs
                            v-model="historyScale"
                            class="audio-player__spectro-tabs"
                            :options="historyScaleOptions"
                            design="b"
                          />
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformGain') }}</span>
                          <QSliderWrapper
                            v-model="historyGain"
                            @dblclick="resetVisualSetting('audioPlayerDjHistoryGain')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0.5"
                            :max="2"
                            :step="0.05"
                            :format-value="formatHistoryGain"
                            :aria-label="$t('audioPlayer.waveformGain')"
                          />
                          <span class="audio-player__speed-value">{{ formatHistoryGain(historyGain) }}</span>
                        </div>

                        <q-toggle
                          v-model="historyHud"
                          :label="$t('audioPlayer.waveformHud')"
                          dense
                          color="primary"
                          class="audio-player__spectro-toggle"
                        />
                        <q-toggle
                          v-model="historySmoothing"
                          :label="$t('audioPlayer.waveformSmoothing')"
                          dense
                          color="primary"
                          class="audio-player__spectro-toggle"
                        />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-tune-vertical"
                      :label="$t('audioPlayer.waveformSectionQuality')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <div class="audio-player__spectro-section">
                          <div class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformResolution') }}</div>
                          <BtnTabs
                            v-model="historyResolution"
                            class="audio-player__spectro-tabs"
                            :options="historyResolutionOptions"
                            design="b"
                          />
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSmoothX') }}</span>
                          <QSliderWrapper
                            v-model="historySmoothX"
                            @dblclick="resetVisualSetting('audioPlayerDjHistorySmoothX')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0"
                            :max="100"
                            :step="5"
                            :format-value="formatSmoothPercent"
                            :aria-label="$t('audioPlayer.waveformSmoothX')"
                          />
                          <span class="audio-player__speed-value">{{ formatSmoothPercent(historySmoothX) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSmoothY') }}</span>
                          <QSliderWrapper
                            v-model="historySmoothY"
                            @dblclick="resetVisualSetting('audioPlayerDjHistorySmoothY')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0"
                            :max="100"
                            :step="5"
                            :format-value="formatSmoothPercent"
                            :aria-label="$t('audioPlayer.waveformSmoothY')"
                          />
                          <span class="audio-player__speed-value">{{ formatSmoothPercent(historySmoothY) }}</span>
                        </div>
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-palette"
                      :label="$t('audioPlayer.waveformSectionColors')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <AudioDjColorSettings />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-blur"
                      :label="$t('audioPlayer.waveformSectionFilter')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <AudioDjFilterSettings />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-auto-fix"
                      :label="$t('audioPlayer.waveformSectionEffects')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <AudioDjEffectsSettings />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-bookmark-multiple-outline"
                      :label="$t('audioPlayer.waveformSectionTemplates')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <AudioDjTemplatesSettings
                          :view-mode="waveformViewMode"
                          @apply-view="setWaveformViewMode"
                        />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-speedometer"
                      :label="$t('audioPlayer.waveformSectionMotion')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSpeed') }}</span>
                          <div class="audio-player__speed-row">
                            <q-btn
                              dense
                              round
                              flat
                              :ripple="false"
                              class="toolbar-btn audio-player__speed-btn"
                              icon="mdi-minus"
                              :aria-label="$t('audioPlayer.waveformSpeedDecrease')"
                              @click.stop="stepHistorySpeed(-1)"
                            />
                            <QSliderWrapper
                              v-model="historySpeed"
                              @dblclick="resetVisualSetting('audioPlayerDjHistorySpeed')"
                              compact
                              class="audio-player__speed-slider"
                              :min="0.5"
                              :max="3"
                              :step="0.05"
                              :format-value="formatHistorySpeed"
                              :aria-label="$t('audioPlayer.waveformSpeed')"
                            />
                            <q-btn
                              dense
                              round
                              flat
                              :ripple="false"
                              class="toolbar-btn audio-player__speed-btn"
                              icon="mdi-plus"
                              :aria-label="$t('audioPlayer.waveformSpeedIncrease')"
                              @click.stop="stepHistorySpeed(1)"
                            />
                          </div>
                          <span class="audio-player__speed-value">{{ formatHistorySpeed(historySpeed) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformFps') }}</span>
                          <QSliderWrapper
                            v-model="canvasFps"
                            @dblclick="resetVisualSetting('audioPlayerDjCanvasFps')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="1"
                            :max="120"
                            :step="1"
                            :format-value="formatCanvasFps"
                            :aria-label="$t('audioPlayer.waveformFps')"
                          />
                          <span class="audio-player__speed-value">{{ formatCanvasFps(canvasFps) }}</span>
                        </div>
                      </div>
                    </q-expansion-item>

                    <q-separator class="q-my-sm" />

                    <q-btn
                      dense
                      flat
                      no-caps
                      color="primary"
                      icon="mdi-restore"
                      class="full-width audio-player__spectro-reset"
                      :label="$t('audioPlayer.waveformReset')"
                      @click.stop="resetSpectroSettings"
                    />
                  </div>

                  <div
                    v-else-if="waveformViewMode === 'perspective' || waveformViewMode === 'surfer'"
                    class="audio-player__spectro-panel"
                  >
                    

                    <q-expansion-item
                      dense
                      icon="mdi-image-filter-hdr"
                      :label="$t('audioPlayer.waveformSectionLandscape')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformLandscapeSampling') }}</span>
                          <QSliderWrapper
                            v-model="landscapeFftExp"
                            @dblclick="resetVisualSetting('audioPlayerDjLandscapeFftExp')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="7"
                            :max="11"
                            :step="1"
                            :format-value="formatLandscapeFft"
                            :aria-label="$t('audioPlayer.waveformLandscapeSampling')"
                          />
                          <span class="audio-player__speed-value">{{ formatLandscapeFft(landscapeFftExp) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformLandscapePaintRate') }}</span>
                          <QSliderWrapper
                            v-model="landscapePaintRate"
                            @dblclick="resetVisualSetting('audioPlayerDjLandscapePaintRate')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="1"
                            :max="60"
                            :step="1"
                            :format-value="formatCanvasFps"
                            :aria-label="$t('audioPlayer.waveformLandscapePaintRate')"
                          />
                          <span class="audio-player__speed-value">{{ formatCanvasFps(landscapePaintRate) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformLandscapeBlur') }}</span>
                          <QSliderWrapper
                            v-model="landscapeBlur"
                            @dblclick="resetVisualSetting('audioPlayerDjLandscapeBlur')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0"
                            :max="12"
                            :step="0.5"
                            :format-value="formatLandscapeBlur"
                            :aria-label="$t('audioPlayer.waveformLandscapeBlur')"
                          />
                          <span class="audio-player__speed-value">{{ formatLandscapeBlur(landscapeBlur) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformLandscapeOverlap') }}</span>
                          <QSliderWrapper
                            v-model="landscapeOverlap"
                            @dblclick="resetVisualSetting('audioPlayerDjLandscapeOverlap')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0"
                            :max="100"
                            :step="5"
                            :format-value="formatSmoothPercent"
                            :aria-label="$t('audioPlayer.waveformLandscapeOverlap')"
                          />
                          <span class="audio-player__speed-value">{{ formatSmoothPercent(landscapeOverlap) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformLandscapeOverlay') }}</span>
                          <QSliderWrapper
                            v-model="landscapeOverlay"
                            @dblclick="resetVisualSetting('audioPlayerDjLandscapeOverlay')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0"
                            :max="200"
                            :step="5"
                            :format-value="formatSmoothPercent"
                            :aria-label="$t('audioPlayer.waveformLandscapeOverlay')"
                          />
                          <span class="audio-player__speed-value">{{ formatSmoothPercent(landscapeOverlay) }}</span>
                        </div>
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      :default-opened="waveformViewMode === 'perspective'"
                      icon="mdi-cube-outline"
                      :label="$t('audioPlayer.waveformSectionGraph')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformGain') }}</span>
                          <QSliderWrapper
                            v-model="perspectiveGain"
                            @dblclick="resetVisualSetting('audioPlayerDjPerspectiveGain')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0.5"
                            :max="2"
                            :step="0.05"
                            :format-value="formatHistoryGain"
                            :aria-label="$t('audioPlayer.waveformGain')"
                          />
                          <span class="audio-player__speed-value">{{ formatHistoryGain(perspectiveGain) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformDepth') }}</span>
                          <QSliderWrapper
                            v-model="perspectiveDepth"
                            @dblclick="resetVisualSetting('audioPlayerDjPerspectiveDepth')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="24"
                            :max="96"
                            :step="4"
                            :format-value="formatPerspectiveDepth"
                            :aria-label="$t('audioPlayer.waveformDepth')"
                          />
                          <span class="audio-player__speed-value">{{ formatPerspectiveDepth(perspectiveDepth) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformPerspectiveSpread') }}</span>
                          <QSliderWrapper
                            v-model="perspectiveSpread"
                            @dblclick="resetVisualSetting('audioPlayerDjPerspectiveSpread')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0.15"
                            :max="0.8"
                            :step="0.01"
                            :format-value="formatPerspectiveSpread"
                            :aria-label="$t('audioPlayer.waveformPerspectiveSpread')"
                          />
                          <span class="audio-player__speed-value">{{ formatPerspectiveSpread(perspectiveSpread) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformPerspectiveHeight') }}</span>
                          <QSliderWrapper
                            v-model="perspectiveHeight"
                            @dblclick="resetVisualSetting('audioPlayerDjPerspectiveHeight')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0.15"
                            :max="0.9"
                            :step="0.01"
                            :format-value="formatPerspectiveSpread"
                            :aria-label="$t('audioPlayer.waveformPerspectiveHeight')"
                          />
                          <span class="audio-player__speed-value">{{ formatPerspectiveSpread(perspectiveHeight) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformPerspectiveArc') }}</span>
                          <QSliderWrapper
                            v-model="perspectiveArc"
                            @dblclick="resetVisualSetting('audioPlayerDjPerspectiveArc')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="-1"
                            :max="1"
                            :step="0.05"
                            :format-value="formatPerspectiveArc"
                            :aria-label="$t('audioPlayer.waveformPerspectiveArc')"
                          />
                          <span class="audio-player__speed-value">{{ formatPerspectiveArc(perspectiveArc) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformPerspectiveAngle') }}</span>
                          <QSliderWrapper
                            v-model="perspectiveAngle"
                            @dblclick="resetVisualSetting('audioPlayerDjPerspectiveAngle')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="-45"
                            :max="45"
                            :step="1"
                            :format-value="formatPerspectiveAngle"
                            :aria-label="$t('audioPlayer.waveformPerspectiveAngle')"
                          />
                          <span class="audio-player__speed-value">{{ formatPerspectiveAngle(perspectiveAngle) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformPerspectiveFade') }}</span>
                          <QSliderWrapper
                            v-model="perspectiveFade"
                            @dblclick="resetVisualSetting('audioPlayerDjPerspectiveFade')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0.2"
                            :max="2.5"
                            :step="0.05"
                            :format-value="formatPerspectiveFade"
                            :aria-label="$t('audioPlayer.waveformPerspectiveFade')"
                          />
                          <span class="audio-player__speed-value">{{ formatPerspectiveFade(perspectiveFade) }}</span>
                        </div>

                        <q-toggle
                          v-model="perspectiveFill"
                          :label="$t('audioPlayer.waveformPerspectiveFill')"
                          dense
                          color="primary"
                          class="audio-player__spectro-toggle"
                        />
                        <q-toggle
                          v-model="perspectiveSmoothing"
                          :label="$t('audioPlayer.waveformSmoothing')"
                          dense
                          color="primary"
                          class="audio-player__spectro-toggle"
                        />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-palette"
                      :label="$t('audioPlayer.waveformSectionColors')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <AudioDjColorSettings />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-blur"
                      :label="$t('audioPlayer.waveformSectionFilter')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <AudioDjFilterSettings />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-auto-fix"
                      :label="$t('audioPlayer.waveformSectionEffects')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <AudioDjEffectsSettings />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-bookmark-multiple-outline"
                      :label="$t('audioPlayer.waveformSectionTemplates')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <AudioDjTemplatesSettings
                          :view-mode="waveformViewMode"
                          @apply-view="setWaveformViewMode"
                        />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-speedometer"
                      :label="$t('audioPlayer.waveformSectionMotion')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformSpeed') }}</span>
                          <div class="audio-player__speed-row">
                            <q-btn
                              dense
                              round
                              flat
                              :ripple="false"
                              class="toolbar-btn audio-player__speed-btn"
                              icon="mdi-minus"
                              :aria-label="$t('audioPlayer.waveformSpeedDecrease')"
                              @click.stop="stepHistorySpeed(-1)"
                            />
                            <QSliderWrapper
                              v-model="historySpeed"
                              @dblclick="resetVisualSetting('audioPlayerDjHistorySpeed')"
                              compact
                              class="audio-player__speed-slider"
                              :min="0.5"
                              :max="3"
                              :step="0.05"
                              :format-value="formatHistorySpeed"
                              :aria-label="$t('audioPlayer.waveformSpeed')"
                            />
                            <q-btn
                              dense
                              round
                              flat
                              :ripple="false"
                              class="toolbar-btn audio-player__speed-btn"
                              icon="mdi-plus"
                              :aria-label="$t('audioPlayer.waveformSpeedIncrease')"
                              @click.stop="stepHistorySpeed(1)"
                            />
                          </div>
                          <span class="audio-player__speed-value">{{ formatHistorySpeed(historySpeed) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformFps') }}</span>
                          <QSliderWrapper
                            v-model="canvasFps"
                            @dblclick="resetVisualSetting('audioPlayerDjCanvasFps')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="1"
                            :max="120"
                            :step="1"
                            :format-value="formatCanvasFps"
                            :aria-label="$t('audioPlayer.waveformFps')"
                          />
                          <span class="audio-player__speed-value">{{ formatCanvasFps(canvasFps) }}</span>
                        </div>
                      </div>
                    </q-expansion-item>

                    <q-separator class="q-my-sm" />

                    <q-btn
                      dense
                      flat
                      no-caps
                      color="primary"
                      icon="mdi-restore"
                      class="full-width audio-player__spectro-reset"
                      :label="$t('audioPlayer.waveformResetPerspective')"
                      @click.stop="resetPerspectiveSettings"
                    />
                  </div>

                  <div
                    v-else
                    class="audio-player__spectro-panel"
                  >
                    <q-expansion-item
                      dense
                      default-opened
                      icon="mdi-chart-line"
                      :label="$t('audioPlayer.waveformSectionGraph')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformGain') }}</span>
                          <QSliderWrapper
                            v-model="liveGain"
                            @dblclick="resetVisualSetting('audioPlayerDjLiveGain')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0.5"
                            :max="2"
                            :step="0.05"
                            :format-value="formatHistoryGain"
                            :aria-label="$t('audioPlayer.waveformGain')"
                          />
                          <span class="audio-player__speed-value">{{ formatHistoryGain(liveGain) }}</span>
                        </div>

                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformLineWidth') }}</span>
                          <QSliderWrapper
                            v-model="liveLineWidth"
                            @dblclick="resetVisualSetting('audioPlayerDjLiveLineWidth')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="0.8"
                            :max="3"
                            :step="0.1"
                            :format-value="formatLiveLineWidth"
                            :aria-label="$t('audioPlayer.waveformLineWidth')"
                          />
                          <span class="audio-player__speed-value">{{ formatLiveLineWidth(liveLineWidth) }}</span>
                        </div>

                        <q-toggle
                          v-model="liveGlow"
                          :label="$t('audioPlayer.waveformGlow')"
                          dense
                          color="primary"
                          class="audio-player__spectro-toggle"
                        />
                        <q-toggle
                          v-model="liveSmoothing"
                          :label="$t('audioPlayer.waveformSmoothing')"
                          dense
                          color="primary"
                          class="audio-player__spectro-toggle"
                        />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-palette"
                      :label="$t('audioPlayer.waveformSectionColors')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <AudioDjColorSettings />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-blur"
                      :label="$t('audioPlayer.waveformSectionFilter')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <AudioDjFilterSettings />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-auto-fix"
                      :label="$t('audioPlayer.waveformSectionEffects')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <AudioDjEffectsSettings />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-bookmark-multiple-outline"
                      :label="$t('audioPlayer.waveformSectionTemplates')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <AudioDjTemplatesSettings
                          :view-mode="waveformViewMode"
                          @apply-view="setWaveformViewMode"
                        />
                      </div>
                    </q-expansion-item>

                    <q-expansion-item
                      dense
                      icon="mdi-speedometer"
                      :label="$t('audioPlayer.waveformSectionMotion')"
                      class="audio-player__expander"
                    >
                      <div class="audio-player__expander-body">
                        <div class="audio-player__spectro-section audio-player__spectro-section--slider">
                          <span class="audio-player__spectro-heading">{{ $t('audioPlayer.waveformFps') }}</span>
                          <QSliderWrapper
                            v-model="canvasFps"
                            @dblclick="resetVisualSetting('audioPlayerDjCanvasFps')"
                            compact
                            class="audio-player__spectro-slider"
                            :min="1"
                            :max="120"
                            :step="1"
                            :format-value="formatCanvasFps"
                            :aria-label="$t('audioPlayer.waveformFps')"
                          />
                          <span class="audio-player__speed-value">{{ formatCanvasFps(canvasFps) }}</span>
                        </div>
                      </div>
                    </q-expansion-item>

                    <q-separator class="q-my-sm" />

                    <q-btn
                      dense
                      flat
                      no-caps
                      color="primary"
                      icon="mdi-restore"
                      class="full-width audio-player__spectro-reset"
                      :label="$t('audioPlayer.waveformResetLive')"
                      @click.stop="resetLiveSettings"
                    />
                  </div>
                  </div>
                </QMenuWrapper>
                <q-tooltip>{{ $t('audioPlayer.waveformSettings') }}</q-tooltip>
              </q-btn>
            </DjOverlay>
          </Teleport>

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

                  <!-- DJ-Mode: schaltet Fine-Tune-Overlay + Live-Waveform frei -->
                  <div class="row items-center justify-between no-wrap q-mb-sm">
                    <div class="row items-center no-wrap q-gutter-sm">
                      <q-icon name="mdi-disc-player" size="22px" />
                      <span class="text-body2">{{ $t('audioPlayer.djMode') }}</span>
                    </div>
                    <q-toggle
                      v-model="djMode"
                      dense
                      color="primary"
                    />
                  </div>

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
          <AudioPlayerCloseButton
            class="audio-player__btn-dim"
            :player="closePlayerApi"
          />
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
import {
  registerVideoCaptureKeyForwarder,
  requestVideoCaptureToggle,
  setVideoAudioCaptureLive,
  useVideoAudioCapture
} from '@/composables/useVideoAudioCapture'
import {
  isMediaShortcutBlockedTarget,
  useMediaFocus
} from '@/composables/useMediaFocus'
import {useMusicDisplay} from '@/composables/useMusicDisplay'
import {useMusicSeek} from '@/composables/useMusicSeek'
import {useAudioPlayerLayers} from '@/composables/useAudioPlayerLayers'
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
import AudioDjColorSettings from '@/components/music/AudioDjColorSettings.vue'
import AudioDjFilterSettings from '@/components/music/AudioDjFilterSettings.vue'
import AudioDjEffectsSettings from '@/components/music/AudioDjEffectsSettings.vue'
import AudioDjTemplatesSettings from '@/components/music/AudioDjTemplatesSettings.vue'
import {formatTimestamp} from '@/utils/timeUtils'
import AudioPlayerCloseButton from '@/components/music/AudioPlayerCloseButton.vue'
import DjOverlay from '@/components/music/DjOverlay.vue'
import WaveSurferV1 from '@/components/music/WaveSurferV1.vue'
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
  },

  // Optionaler eigener Player-Controller (Layer-Instanzen aus
  // `useAudioPlayerLayers`); ohne Angabe läuft der globale Haupt-Player.
  player: {
    type: Object,
    default: null
  },

  // true = in einem gestapelten Layer-Container statt eigenem Fixed-Overlay.
  stacked: {
    type: Boolean,
    default: false
  }
})

const isInline = computed(() => props.variant === 'inline')
const isLayerPlayer = computed(() => Boolean(props.player))

/*
 * Kleine Screens/Android: Der Toolbar-Button öffnet das Quer-Popover
 * (Mute + Slider + %). Desktop-Großansicht behält Direkt-Mute + Inline-Slider.
 */
const isCompactVolume = computed(
  () => $q.platform.is.android || $q.screen.width <= 600
)

const {trackTitle, trackMetaLine, trackThirdLine} = useMusicDisplay()

const primaryPlayerApi = isLayerPlayer.value ? null : useMusicPlayer()
const playerApi = props.player ?? primaryPlayerApi

// Gekoppelter Video-Live-Audio-Modus: der Audio-Player wird zur
// Steueroberfläche des YouTube-/Video-Players (Play/Pause, Seek, Titel,
// Fortschritt, Lautstärke, DJ-Visualizer); Audio bleibt die Capture-Quelle.
const {
  isCapturing: isVideoAudioCapturing,
  captureTitle: linkedVideoCaptureTitle,
  linkedTime,
  linkedDuration,
  linkedPlaying,
  linkedVolume,
  stopCapture: stopLinkedVideoCapture,
  toggleLinkedPlayback,
  seekLinkedPlayback,
  setLinkedVolume,
  toggleLinkedMute,
  getAnalyser: getLinkedAnalyser,
  getLeftAnalyser: getLinkedLeftAnalyser,
  getRightAnalyser: getLinkedRightAnalyser,
  resumeCapture: resumeLinkedCapture,
  isLiveOutputCapable: isLinkedLiveOutputCapable
} = useVideoAudioCapture()

const {
  isPlayerVisible: localIsPlayerVisible,
  isPlaying: localIsPlaying,
  currentTrack: localCurrentTrack,
  queue: localQueue,
  queueIndex: localQueueIndex,
  queueLabel: localQueueLabel,
  volume: localVolume,
  error: localError,
  isLooping: localIsLooping,
  playbackRate: localPlaybackRate,
  hasTrack: localHasTrack,
  hasNext: localHasNext,
  hasPrevious: localHasPrevious,
  togglePlay: localTogglePlay,
  next: localNext,
  previous: localPrevious,
  toggleMute: localToggleMute,
  toggleLoop: localToggleLoop,
  seek: localSeek,
  currentTime: localCurrentTime,
  duration: localDuration,
  playFile: localPlayFile,
  playQueue: localPlayQueue,
  preloadCurrentTrack: localPreloadCurrentTrack,
  queueOrigin: localQueueOrigin,
  openPlayer,
  focusPlayerRequest,
  requestQueueFocus,
  isCurrentQueueIndex: localIsCurrentQueueIndex,
  getAudioElement
} = playerApi

const isPlayerVisible = localIsPlayerVisible

const linkedVideoActive = computed(
  () => !isLayerPlayer.value &&
    !isInline.value &&
    isVideoAudioCapturing.value
)

// Audio-Capture on/off (Default aus = kein Capture aktiv). Einschalten lädt
// die Capture über den VideoMiniPlayer-Handler immer frisch (stop + start).
const audioCaptureEnabled = computed({
  get: () => isVideoAudioCapturing.value,
  set: value => {
    requestVideoCaptureToggle(value === true)
  }
})

const linkedVirtualTrack = computed(() => ({
  id: '__linked_video__',
  title: linkedVideoCaptureTitle.value || t('audioPlayer.linkedVideo.label'),
  fileName: '',
  artist: '',
  video: null
}))

const isPlaying = computed(
  () => linkedVideoActive.value ? linkedPlaying.value : localIsPlaying.value
)

const currentTrack = computed(
  () => linkedVideoActive.value
    ? linkedVirtualTrack.value
    : localCurrentTrack.value
)

const queue = computed(
  () => linkedVideoActive.value
    ? [linkedVirtualTrack.value]
    : localQueue.value
)

const queueIndex = computed(
  () => linkedVideoActive.value ? 0 : localQueueIndex.value
)

const queueLabel = computed(
  () => linkedVideoActive.value
    ? t('audioPlayer.linkedVideo.label')
    : localQueueLabel.value
)

const queueOrigin = computed(
  () => linkedVideoActive.value ? 'linked' : localQueueOrigin.value
)

const error = computed(
  () => linkedVideoActive.value ? '' : localError.value
)

const isLooping = computed(
  () => linkedVideoActive.value ? false : localIsLooping.value
)

const hasTrack = computed(
  () => linkedVideoActive.value ? true : localHasTrack.value
)

const hasNext = computed(
  () => linkedVideoActive.value ? false : localHasNext.value
)

const hasPrevious = computed(
  () => linkedVideoActive.value ? false : localHasPrevious.value
)

const playbackRate = computed({
  get: () => linkedVideoActive.value ? 1 : localPlaybackRate.value,
  set: value => {
    if (!linkedVideoActive.value) {
      localPlaybackRate.value = value
    }
  }
})

const volume = computed({
  get: () => linkedVideoActive.value ? linkedVolume.value : localVolume.value,
  set: value => {
    if (linkedVideoActive.value) {
      setLinkedVolume(value)
    } else {
      localVolume.value = value
    }
  }
})

const currentTime = computed(
  () => linkedVideoActive.value ? linkedTime.value : localCurrentTime.value
)

function togglePlay() {
  return linkedVideoActive.value ? toggleLinkedPlayback() : localTogglePlay()
}

async function next() {
  if (linkedVideoActive.value) {
    return false
  }

  return localNext()
}

async function previous() {
  if (linkedVideoActive.value) {
    return false
  }

  return localPrevious()
}

function toggleMute() {
  if (linkedVideoActive.value) {
    toggleLinkedMute()
    return
  }

  localToggleMute()
}

function toggleLoop() {
  if (linkedVideoActive.value) {
    return
  }

  localToggleLoop()
}

function seek(seconds) {
  if (linkedVideoActive.value) {
    seekLinkedPlayback(seconds)
    return
  }

  localSeek(seconds)
}

function playFile(file) {
  if (linkedVideoActive.value) {
    return Promise.resolve(false)
  }

  return localPlayFile(file)
}

function playQueue(...args) {
  if (linkedVideoActive.value) {
    return Promise.resolve(false)
  }

  return localPlayQueue(...args)
}

function preloadCurrentTrack(...args) {
  if (linkedVideoActive.value) {
    return undefined
  }

  return localPreloadCurrentTrack?.(...args)
}

function isCurrentQueueIndex(index, tracks) {
  if (linkedVideoActive.value) {
    return Number(index) === 0
  }

  return localIsCurrentQueueIndex(index, tracks)
}

const seekSource = {
  currentTime,
  duration: computed(
    () => linkedVideoActive.value ? linkedDuration.value : localDuration.value
  ),
  seek
}

const {
  time,
  duration,
  onPan,
  onChange,
  elapsed
} = useMusicSeek(seekSource)

const showPlayer = computed(
  () => isInline.value ||
    isPlayerVisible.value ||
    linkedVideoActive.value
)

const linkedClosePlayer = {
  stopPlayer: () => stopLinkedVideoCapture()
}
const closePlayerApi = computed(
  () => linkedVideoActive.value ? linkedClosePlayer : playerApi
)

// Verknüpfung startet/endet: DJ-Canvas-Analyser entsprechend umschalten.
watch(linkedVideoActive, active => {
  stopWaveformDrawing()

  if (active) {
    updateLiveAudioEffects(performance.now())
  }

  if (timelineTuneOpen.value) {
    nextTick(() => startWaveform())
  }
})

const musicStore = useStoreMusicLibrary()

// Tooltip-Formatierung der beiden Slider (QSliderWrapper).
const formatTime = value => formatTimestamp(Number(value) || 0)
const formatVolume = value => `${Math.round((Number(value) || 0) * 100)} %`

/** Doppelklick auf den Volume-Slider: auf Default 50 % zurücksetzen. */
function resetVolume() {
  volume.value = 0.5
}

/*
 * Timeline-Fine-Tune: Hover-/Fokus-Overlay über der Timeline mit ±-Buttons
 * (Seek-Nudge, 50 ms) und Pitch-Bend-Slider (±5 %, mittig 0, federt zurück).
 */
const TIMELINE_NUDGE_SECONDS = 0.05
const PITCH_BEND_RANGE = 0.05
const timelineHostEl = ref(null)
const timelineTuneEl = ref(null)
const timelineTuneOpen = ref(false)
// Im DJ-Mode bleibt das Overlay dauerhaft eingeblendet (DJ-Button toggelt es).
const timelineTunePinned = ref(false)
const timelineTunePosition = ref({left: 0, top: 0})
const pitchBend = ref(0)
const waveformCanvasEl = ref(null)
const waveformStageEl = ref(null)
const waveSurferEl = ref(null)
const WAVEFORM_VIEW_MODES = ['live', 'history', 'perspective', 'surfer']
const waveformViewMode = ref('live')
const waveformViewOptions = computed(() => [
  {value: 'live', label: t('audioPlayer.waveformViewA')},
  {value: 'history', label: t('audioPlayer.waveformViewB')},
  {value: 'perspective', label: t('audioPlayer.waveformViewC')},
  {value: 'surfer', label: t('audioPlayer.waveformViewD')}
])
const waveformViewSelection = computed({
  get: () => waveformViewMode.value,
  set: value => setWaveformViewMode(value)
})
const resolutionMenuOpen = ref(false)
const overlaySettingsMenuOpen = ref(false)
const surferSettingsMenuOpen = ref(false)
const surferLayerMenuOpen = ref(false)
const waveformCanvasLarge = ref(false)
const waveformRate = ref(0)
const showOverlaySettings = computed(
  () => waveformCanvasLarge.value && timelineTuneOpen.value
)
let waveformRateWindowStart = 0
let waveformRateMode = ''
let waveformRateBatches = []

function resetWaveformRate() {
  waveformRate.value = 0
  waveformRateWindowStart = 0
  waveformRateMode = ''
  waveformRateBatches = []
}

function recordWaveformRate(count, mode) {
  if (!count || count <= 0) {
    return
  }

  const now = performance.now()

  if (waveformRateWindowStart === 0 || waveformRateMode !== mode) {
    waveformRateWindowStart = now
    waveformRateMode = mode
    waveformRateBatches = []
  }

  waveformRateBatches.push({time: now, count})
}

/**
 * Gleitendes 2-s-Fenster über tatsächlich ausgesendete Etappen (Spalten/
 * Slices/Snapshots), damit die Anzeigerate auch bei sehr niedrigen oder
 * hohen Raten den echten Durchsatz zeigt.
 */
function updateWaveformRateDisplay(now, mode) {
  if (waveformRateWindowStart === 0 || waveformRateMode !== mode) {
    waveformRateWindowStart = now
    waveformRateMode = mode
    waveformRateBatches = []
    return
  }

  const cutoff = now - 2000

  while (
    waveformRateBatches.length &&
    waveformRateBatches[0].time < cutoff
  ) {
    waveformRateBatches.shift()
  }

  const elapsed = now - waveformRateWindowStart

  if (elapsed < 400) {
    return
  }

  let total = 0

  for (const batch of waveformRateBatches) {
    total += batch.count
  }

  const rate = Math.round(
    (total * 1000) / Math.max(400, Math.min(elapsed, 2000))
  )

  if (waveformRate.value !== rate) {
    waveformRate.value = rate
  }
}
let timelineTuneCloseTimer = null
let pitchReturnFrame = null
let pitchDragging = false
let positionRefreshTimer = null

// Live-Waveform: eigenes AnalyserNode-Paar pro Player-Instanz. Der
// MediaElementSource darf pro <audio> nur einmal erzeugt werden und wird
// erst verbunden, wenn der AudioContext wirklich läuft (sonst würde das
// Element stummgeschaltet).
let waveformAudioContext = null
let waveformSource = null
let waveformAnalyser = null
let waveformSourceAudio = null
let waveformFrame = null
let waveformLastPaintAt = 0
let waveformColor = ''
let liveTimeSnapshot = null
let liveFrequencySnapshot = null
let liveSnapshotAt = 0
let effectCopyCanvas = null
let effectCopyCtx = null
let sparkleParticles = []
let sparkleLastUpdate = 0
let sparkleLastSpawn = 0

// Spektrogramm-Verlauf (nur solange der Verlauf angezeigt wird im RAM):
// Offscreen-Puffer in Display-Auflösung (wächst beim Resize mit), pro
// Intervall rutscht eine Frequenzspalte hinein.
const WAVEFORM_HISTORY_MIN_WIDTH = 64
const WAVEFORM_HISTORY_MIN_HEIGHT = 32
const WAVEFORM_AXIS_MIN_WIDTH = 380
const WAVEFORM_AXIS_MIN_HEIGHT = 150

// Auflösungsstufen für Wasserfall/Spektrogramm (Default = bisheriges Low).
const WAVEFORM_RESOLUTIONS = {
  low: {
    scale: 1,
    maxWidth: 1000,
    maxHeight: 500,
    fftSize: 256,
    smoothing: true
  },
  high: {
    scale: 2,
    maxWidth: 1400,
    maxHeight: 700,
    fftSize: 1024,
    smoothing: false
  },
  ultra: {
    scale: 3,
    maxWidth: 1600,
    maxHeight: 800,
    fftSize: 2048,
    smoothing: false
  }
}
let waveformHistoryCanvas = null
let waveformHistoryCtx = null
let waveformHistoryImage = null
let waveformHistoryFrequency = null
let waveformHistoryLastSample = 0

// Scratch-Puffer für X/Y-Glättung (Größe folgt der Pufferhöhe).
let historyScratchHeight = 0
let historyRawValues = null
let historyTemporalValues = null
let historySmoothedValues = null
let historyPrefix = null
let historyColumnColors = null
let historyTemporalInitialized = false

function ensureHistoryScratch(height) {
  if (
    historyScratchHeight === height &&
    historyRawValues &&
    historyTemporalValues &&
    historySmoothedValues &&
    historyPrefix &&
    historyColumnColors
  ) {
    return
  }

  historyScratchHeight = height
  historyRawValues = new Float32Array(height)
  historyTemporalValues = new Float32Array(height)
  historySmoothedValues = new Float32Array(height)
  historyPrefix = new Float32Array(height + 1)
  historyColumnColors = new Uint8Array(height * 4)
  historyTemporalInitialized = false
}

function releaseHistoryScratch() {
  historyScratchHeight = 0
  historyRawValues = null
  historyTemporalValues = null
  historySmoothedValues = null
  historyPrefix = null
  historyColumnColors = null
  historyTemporalInitialized = false
}

// 3D-Perspektive (dritter Canvas-Ansichtsmodus): Frequenzslices wandern von
// vorne nach hinten, der neueste bleibt vorne fixiert.
const WAVEFORM_PERSPECTIVE_BANDS = 48
let perspectiveSlices = []
let surferState = null
let surferEqStates = [null, null, null]
let surferTerrainState = null
let surferKeyState = createSurferKeyState()
let surferTempo = 1
let surferEqLevels = [0, 0, 0]
let surferLastInputAt = 0
let surferBandRatio = 0.5
let surferActiveRatio = 0.5
let surferJumpPulses = []
let surferHoldLevel = 0
let surferHoldLastAt = 0
let surferHoldDelayRemaining = 0
let surferReverbDelayHeld = false
let surferReverbDelayLevel = 0
let surferReverbDelayLastAt = 0
let surferReverbDelayRemaining = 0
let reverbIrTimer = null
let reverbIrKey = ''

function createSurferKeyState() {
  return {
    up: false,
    down: false,
    left: false,
    right: false,
    jump: false,
    lowUp: false,
    lowDown: false,
    midUp: false,
    midDown: false,
    highUp: false,
    highDown: false
  }
}
let perspectiveLastSample = 0
let perspectiveFrequency = null
let perspectiveLeftFrequency = null
let perspectiveRightFrequency = null
let waveformLeftAnalyser = null
let waveformRightAnalyser = null
let waveformStereoGain = null
let liveAudioGraph = null
let liveOverdriveApplied = -1
const liveAudioParamTargets = new Map()

const waveformCanvasHint = computed(() => {
  if (waveformViewMode.value === 'history') {
    return t('audioPlayer.waveformCanvasPerspectiveHint')
  }

  if (
    waveformViewMode.value === 'perspective' ||
    waveformViewMode.value === 'surfer'
  ) {
    return t('audioPlayer.waveformCanvasLiveHint')
  }

  return t('audioPlayer.waveformCanvasHistoryHint')
})

// Fine-Tune-Overlay nur im DJ-Mode (Default aus).
const canTimelineTune = computed(
  () => djMode.value &&
    hasTrack.value &&
    Number(duration.value) > 0
)

/*
 * Overlay-Resize: unsichtbare Zonen an Kanten/Ecken (keine Handles),
 * Doppelklick auf Kante/Ecke setzt auf Default-Größe/Position zurück.
 */
const RESIZE_CURSORS = {
  n: 'ns-resize',
  s: 'ns-resize',
  e: 'ew-resize',
  w: 'ew-resize',
  ne: 'nesw-resize',
  sw: 'nesw-resize',
  nw: 'nwse-resize',
  se: 'nwse-resize'
}
const OVERLAY_MIN_WIDTH = 220
const OVERLAY_MIN_HEIGHT = 128
const OVERLAY_DRAG_IGNORE_SELECTOR = [
  'canvas',
  'button',
  'a',
  'input',
  'textarea',
  'select',
  '[role="button"]',
  '[role="slider"]',
  '[contenteditable="true"]',
  '.q-btn',
  '.q-slider',
  '.q-menu',
  '.q-item',
  '.q-checkbox',
  '.q-toggle',
  '.audio-player__timeline-pitch'
].join(',')
const overlayResizeHover = ref('')
const overlayResizeDirection = ref('')
const overlayResizing = ref(false)
const overlayDragging = ref(false)
let overlayResize = null
let overlayDrag = null
let lastOverlayEdgeTap = null

const overlayResizeCursor = computed(
  () => RESIZE_CURSORS[overlayResizeDirection.value || overlayResizeHover.value] || ''
)

const timelineTuneStyle = computed(() => {
  const settings = configStore.settings
  const offsetX = Number(settings.audioPlayerDjOverlayOffsetX) || 0
  const offsetY = Number(settings.audioPlayerDjOverlayOffsetY) || 0
  const width = Number(settings.audioPlayerDjOverlayWidth) || 0
  const height = Number(settings.audioPlayerDjOverlayHeight) || 0
  const style = {
    left: `${timelineTunePosition.value.left + offsetX}px`,
    top: `${timelineTunePosition.value.top + offsetY}px`
  }

  if (width > 0) {
    style.width = `${width}px`
  }

  if (height > 0) {
    style.height = `${height}px`
  }

  if (overlayResizeCursor.value) {
    style['--dj-overlay-cursor'] = overlayResizeCursor.value
  }

  return style
})

function resolveTimelineTuneEdge(event) {
  const el = getTimelineTuneElement()

  if (!el) {
    return ''
  }

  const rect = el.getBoundingClientRect()

  if (rect.width <= 0 || rect.height <= 0) {
    return ''
  }

  const threshold = 8
  const x = event.clientX - rect.left
  const y = event.clientY - rect.top
  const nearLeft = x <= threshold
  const nearRight = x >= rect.width - threshold
  const nearTop = y <= threshold
  const nearBottom = y >= rect.height - threshold

  let direction = ''

  if (nearTop) {
    direction += 'n'
  } else if (nearBottom) {
    direction += 's'
  }

  if (nearLeft) {
    direction += 'w'
  } else if (nearRight) {
    direction += 'e'
  }

  return direction
}

function resetTimelineTuneGeometry() {
  const settings = configStore.settings

  settings.audioPlayerDjOverlayWidth = 0
  settings.audioPlayerDjOverlayHeight = 0
  settings.audioPlayerDjOverlayOffsetX = 0
  settings.audioPlayerDjOverlayOffsetY = 0
  overlayResizeHover.value = ''
  configStore.saveStore()
  nextTick(positionTimelineTune)
}

function isTimelineTuneDragTarget(target) {
  if (!(target instanceof Element)) {
    return false
  }

  const el = getTimelineTuneElement()

  if (!el || !el.contains(target)) {
    return false
  }

  return !target.closest(OVERLAY_DRAG_IGNORE_SELECTOR)
}

function startTimelineTuneDrag(event) {
  const el = getTimelineTuneElement()

  if (!el) {
    return
  }

  const rect = el.getBoundingClientRect()

  if (rect.width <= 0 || rect.height <= 0) {
    return
  }

  const settings = configStore.settings

  event.preventDefault()

  overlayDrag = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    startOffsetX: Number(settings.audioPlayerDjOverlayOffsetX) || 0,
    startOffsetY: Number(settings.audioPlayerDjOverlayOffsetY) || 0,
    width: rect.width,
    height: rect.height,
    moved: false,
    el
  }
  overlayDragging.value = true

  try {
    el.setPointerCapture(event.pointerId)
  } catch {
    // Pointer-Capture nicht verfügbar: Events kommen trotzdem am Element an.
  }
}

function onTimelineTunePointerDown(event) {
  if (event.pointerType === 'mouse' && event.button !== 0) {
    return
  }

  const direction = resolveTimelineTuneEdge(event)

  if (!direction) {
    lastOverlayEdgeTap = null

    if (isTimelineTuneDragTarget(event.target)) {
      startTimelineTuneDrag(event)
    }

    return
  }

  event.preventDefault()
  event.stopPropagation()

  const now = performance.now()

  // Doppelklick auf Kante/Ecke → zurücksetzen (eigene Erkennung, da
  // pointerdown der Resize-Geste sonst den nativen dblclick schluckt).
  if (
    lastOverlayEdgeTap &&
    now - lastOverlayEdgeTap.time < 360 &&
    lastOverlayEdgeTap.direction === direction &&
    Math.abs(lastOverlayEdgeTap.x - event.clientX) <= 6 &&
    Math.abs(lastOverlayEdgeTap.y - event.clientY) <= 6
  ) {
    lastOverlayEdgeTap = null
    resetTimelineTuneGeometry()
    return
  }

  lastOverlayEdgeTap = {
    time: now,
    x: event.clientX,
    y: event.clientY,
    direction
  }

  const el = getTimelineTuneElement()
  const rect = el.getBoundingClientRect()

  overlayResize = {
    pointerId: event.pointerId,
    direction,
    startX: event.clientX,
    startY: event.clientY,
    startLeft: rect.left,
    startTop: rect.top,
    startWidth: rect.width,
    startHeight: rect.height,
    el
  }
  overlayResizeDirection.value = direction
  overlayResizeHover.value = direction
  overlayResizing.value = true

  try {
    el.setPointerCapture(event.pointerId)
  } catch {
    // Pointer-Capture nicht verfügbar: Events kommen trotzdem am Element an.
  }
}

function updateTimelineTuneResize(event) {
  const resize = overlayResize

  if (!resize) {
    return
  }

  const dx = event.clientX - resize.startX
  const dy = event.clientY - resize.startY
  const {direction} = resize

  if (!resize.moved && (Math.abs(dx) > 2 || Math.abs(dy) > 2)) {
    resize.moved = true
    // Echter Drag, kein Doppelklick-Kandidat mehr.
    lastOverlayEdgeTap = null
  }

  let left = resize.startLeft
  let top = resize.startTop
  let width = resize.startWidth
  let height = resize.startHeight

  if (direction.includes('e')) {
    width = resize.startWidth + dx
  }

  if (direction.includes('w')) {
    width = resize.startWidth - dx
  }

  if (direction.includes('s')) {
    height = resize.startHeight + dy
  }

  if (direction.includes('n')) {
    height = resize.startHeight - dy
  }

  const margin = 8
  const viewportWidth = window.innerWidth || document.documentElement?.clientWidth || 0
  const viewportHeight = window.innerHeight || document.documentElement?.clientHeight || 0

  width = Math.max(OVERLAY_MIN_WIDTH, width)
  height = Math.max(OVERLAY_MIN_HEIGHT, height)

  if (viewportWidth > 0) {
    const rightEdge = resize.startLeft + resize.startWidth
    const maxWidth = direction.includes('w')
      ? Math.max(OVERLAY_MIN_WIDTH, rightEdge - margin)
      : Math.max(OVERLAY_MIN_WIDTH, viewportWidth - margin - resize.startLeft)
    width = Math.min(width, maxWidth)
  }

  if (viewportHeight > 0) {
    const bottomEdge = resize.startTop + resize.startHeight
    const maxHeight = direction.includes('n')
      ? Math.max(OVERLAY_MIN_HEIGHT, bottomEdge - margin)
      : Math.max(OVERLAY_MIN_HEIGHT, viewportHeight - margin - resize.startTop)
    height = Math.min(height, maxHeight)
  }

  if (direction.includes('w')) {
    left = resize.startLeft + (resize.startWidth - width)
  }

  if (direction.includes('n')) {
    top = resize.startTop + (resize.startHeight - height)
  }

  // Karte im Viewport halten (wie beim Drag).
  left = Math.min(
    Math.max(margin, left),
    Math.max(margin, (viewportWidth || left + width + margin) - width - margin)
  )
  top = Math.min(
    Math.max(margin, top),
    Math.max(margin, (viewportHeight || top + height + margin) - height - margin)
  )

  const anchor = timelineTunePosition.value
  const settings = configStore.settings

  settings.audioPlayerDjOverlayWidth = Math.round(width)
  settings.audioPlayerDjOverlayHeight = Math.round(height)
  settings.audioPlayerDjOverlayOffsetX = Math.round(
    left + width / 2 - anchor.left
  )
  settings.audioPlayerDjOverlayOffsetY = Math.round(
    top + height - anchor.top
  )
}

function updateTimelineTuneDrag(event) {
  const drag = overlayDrag

  if (!drag) {
    return
  }

  const dx = event.clientX - drag.startX
  const dy = event.clientY - drag.startY

  if (!drag.moved && (Math.abs(dx) > 2 || Math.abs(dy) > 2)) {
    drag.moved = true
  }

  const anchor = timelineTunePosition.value
  const settings = configStore.settings
  const margin = 8
  const viewportWidth = window.innerWidth || document.documentElement?.clientWidth || 0
  const viewportHeight = window.innerHeight || document.documentElement?.clientHeight || 0
  const rawLeft = (
    anchor.left + drag.startOffsetX + dx - drag.width / 2
  )
  const rawTop = anchor.top + drag.startOffsetY + dy - drag.height
  const maxLeft = Math.max(margin, viewportWidth - drag.width - margin)
  const maxTop = Math.max(margin, viewportHeight - drag.height - margin)
  const left = Math.min(maxLeft, Math.max(margin, rawLeft))
  const top = Math.min(maxTop, Math.max(margin, rawTop))

  settings.audioPlayerDjOverlayOffsetX = Math.round(
    left + drag.width / 2 - anchor.left
  )
  settings.audioPlayerDjOverlayOffsetY = Math.round(
    top + drag.height - anchor.top
  )
}

function onTimelineTunePointerMove(event) {
  if (overlayResize) {
    if (event.pointerId !== overlayResize.pointerId) {
      return
    }

    event.preventDefault()
    updateTimelineTuneResize(event)
    return
  }

  if (overlayDrag) {
    if (event.pointerId !== overlayDrag.pointerId) {
      return
    }

    event.preventDefault()
    updateTimelineTuneDrag(event)
    return
  }

  if (!overlayDragging.value) {
    overlayResizeHover.value = resolveTimelineTuneEdge(event)
  }
}

function finishTimelineTuneGesture(event) {
  const gesture = overlayResize || overlayDrag

  if (!gesture) {
    return
  }

  if (event && event.pointerId !== gesture.pointerId) {
    return
  }

  const {pointerId, el} = gesture

  try {
    el.releasePointerCapture(pointerId)
  } catch {
    // Pointer war bereits freigegeben.
  }

  overlayResize = null
  overlayDrag = null
  overlayResizeDirection.value = ''
  overlayResizeHover.value = ''
  overlayResizing.value = false
  overlayDragging.value = false
  configStore.saveStore()
  positionTimelineTune()
}

function onTimelineTunePointerLeave() {
  if (!overlayResize && !overlayDrag) {
    overlayResizeHover.value = ''
  }
}

function onTimelineTuneDoubleClick(event) {
  if (!resolveTimelineTuneEdge(event)) {
    return
  }

  event.preventDefault()
  event.stopPropagation()
  resetTimelineTuneGeometry()
}

function formatPitchBend(value) {
  const percent = Math.round((Number(value) || 0) * PITCH_BEND_RANGE * 100)
  return `${percent > 0 ? '+' : ''}${percent} %`
}

function getTimelineTuneElement() {
  const instance = timelineTuneEl.value

  return instance?.$el || instance || null
}

function positionTimelineTune() {
  const host = timelineHostEl.value

  if (!host) {
    return
  }

  const rect = host.getBoundingClientRect()

  if (rect.width <= 0 || rect.height <= 0) {
    return
  }

  const left = Math.round(rect.left + rect.width / 2)
  const top = Math.round(rect.top - 10)
  const current = timelineTunePosition.value

  // Nur bei echter Änderung schreiben (wird im rAF-Takt aufgerufen).
  if (current.left === left && current.top === top) {
    return
  }

  timelineTunePosition.value = {left, top}
}

function toggleTimelineTunePinned() {
  timelineTunePinned.value = !timelineTunePinned.value
}

function cancelCloseTimelineTune() {
  if (timelineTuneCloseTimer !== null) {
    clearTimeout(timelineTuneCloseTimer)
    timelineTuneCloseTimer = null
  }
}

function scheduleCloseTimelineTune() {
  cancelCloseTimelineTune()

  // Im DJ-Mode ist das Overlay dauerhaft eingeblendet; nur der DJ-Button
  // blendet es aus.
  if (timelineTunePinned.value || djMode.value) {
    return
  }

  // Während des Pitch-Drags (Pointer kann den Slider verlassen) bleibt das
  // Overlay offen.
  if (pitchDragging) {
    return
  }

  timelineTuneCloseTimer = setTimeout(() => {
    timelineTuneCloseTimer = null
    timelineTuneOpen.value = false
    resetPitchImmediate()
  }, 160)
}

function timelinePointerInside() {
  return Boolean(
    timelineHostEl.value?.matches(':hover') ||
    getTimelineTuneElement()?.matches(':hover')
  )
}

function beginPitchDrag() {
  pitchDragging = true
  cancelCloseTimelineTune()
}

function nudgeTimeline(direction) {
  const max = Number(duration.value) || 0

  if (max <= 0) {
    return
  }

  const current = Number(currentTime.value) || 0
  const next = Math.min(
    max,
    Math.max(0, current + direction * TIMELINE_NUDGE_SECONDS)
  )

  seek(next)
  positionTimelineTune()
}

function applyPitchBend(value) {
  const bend = Math.min(1, Math.max(-1, Number(value) || 0))
  pitchBend.value = bend

  playbackRate.value = Math.min(
    4,
    Math.max(0.25, 1 + bend * PITCH_BEND_RANGE)
  )
}

function stopPitchReturn() {
  if (pitchReturnFrame !== null) {
    cancelAnimationFrame(pitchReturnFrame)
    pitchReturnFrame = null
  }
}

function onPitchBendChange(value) {
  stopPitchReturn()
  applyPitchBend(value)
}

function springBackPitch() {
  stopPitchReturn()

  const start = pitchBend.value

  if (Math.abs(start) < 0.001) {
    applyPitchBend(0)
    return
  }

  const startedAt = performance.now()
  const duration = 420

  const tick = now => {
    const progress = Math.min(1, (now - startedAt) / duration)
    const decay = 1 - progress
    // Gedämpfte Feder: schwingt kurz über die Mitte und rastet bei 0 ein.
    const value = start * decay * Math.cos(progress * Math.PI * 1.5)

    applyPitchBend(value)

    if (progress < 1) {
      pitchReturnFrame = requestAnimationFrame(tick)
    } else {
      pitchReturnFrame = null
      applyPitchBend(0)
    }
  }

  pitchReturnFrame = requestAnimationFrame(tick)
}

function onPitchChange() {
  pitchDragging = false
  springBackPitch()

  if (!timelinePointerInside()) {
    scheduleCloseTimelineTune()
  }
}

function onPitchPan(phase) {
  if (phase === 'start') {
    beginPitchDrag()
    return
  }

  if (phase === 'end') {
    pitchDragging = false
    springBackPitch()

    if (!timelinePointerInside()) {
      scheduleCloseTimelineTune()
    }
  }
}

function resetPitchImmediate() {
  stopPitchReturn()
  applyPitchBend(0)
}

function stopWaveformDrawing() {
  if (waveformFrame !== null) {
    cancelAnimationFrame(waveformFrame)
    waveformFrame = null
  }

  waveformLastPaintAt = 0
  liveTimeSnapshot = null
  liveFrequencySnapshot = null
  liveSnapshotAt = 0

  // Verlaufspuffer nur vorhalten, solange das Overlay sichtbar ist.
  releaseWaveformHistory()
  releasePerspectiveHistory()
  releaseVisualEffects()
  resetWaveformRate()
}

function releaseVisualEffects() {
  sparkleParticles = []
  sparkleLastUpdate = 0
  sparkleLastSpawn = 0
  effectCopyCanvas = null
  effectCopyCtx = null
}

function getHistoryResolutionConfig() {
  return WAVEFORM_RESOLUTIONS[historyResolution.value] || WAVEFORM_RESOLUTIONS.low
}

function releaseWaveformHistory() {
  waveformHistoryCanvas = null
  waveformHistoryCtx = null
  waveformHistoryImage = null
  waveformHistoryFrequency = null
  waveformHistoryLastSample = 0
  releaseHistoryScratch()
}

function releasePerspectiveHistory() {
  perspectiveSlices = []
  surferState = null
  surferTerrainState = null
  persistSurferSpeed()
  resetSurferInput({keepSpeed: true})
  perspectiveLastSample = 0
  perspectiveFrequency = null
  perspectiveLeftFrequency = null
  perspectiveRightFrequency = null
}

function resetSurferInput({keepSpeed = false} = {}) {
  surferKeyState = createSurferKeyState()

  if (!keepSpeed) {
    surferTempo = 1
  }

  surferEqLevels = [0, 0, 0]
  surferLastInputAt = 0
  surferBandRatio = 0.5
  surferActiveRatio = 0.5
  surferJumpPulses = []
  surferHoldLevel = 0
  surferHoldLastAt = 0
  surferHoldDelayRemaining = 0
  surferReverbDelayHeld = false
  surferReverbDelayLevel = 0
  surferReverbDelayLastAt = 0
  surferReverbDelayRemaining = 0
  surferEqStates = [null, null, null]
}

function getSurferHoldTuning() {
  const strength = Math.min(
    3,
    Math.max(0, Number(surferHoldStrength.value) || 0) / 100
  )
  const bounceBack = Math.min(
    8,
    Math.max(0.1, Number(surferBounceBack.value) || 1)
  )
  const delaySeconds = Math.min(
    12,
    Math.max(0, Number(surferHoldDelay.value) || 0) / 1000
  )
  const fadeSeconds = Math.min(
    12,
    Math.max(0.05, Number(surferHoldFade.value) || 450) / 1000
  )
  const pullStrength = Math.min(
    3,
    Math.max(0.1, Number(surferHoldPull.value) || 100) / 100
  )

  return {
    strength,
    delaySeconds,
    // Abklingrate (Level pro Sekunde): Bounce-Back-Multiplikator ×
    // Pull-Stärke geteilt durch die Basis-Fadezeit (100 % → 0 bei 1×).
    decayRate: (bounceBack * pullStrength) / fadeSeconds
  }
}

function advanceHoldEnvelope(level, delayRemaining, held, dt, tuning) {
  if (held) {
    const nextRemaining = tuning.delaySeconds

    if (tuning.strength > level) {
      return [
        Math.min(tuning.strength, level + dt * 3.5),
        nextRemaining
      ]
    }

    if (tuning.strength < level) {
      return [
        Math.max(tuning.strength, level - dt * tuning.decayRate),
        nextRemaining
      ]
    }

    return [level, nextRemaining]
  }

  if (level <= 0) {
    return [0, 0]
  }

  // Nach dem Loslassen bleibt der Boost erst für die Hold-Delay stehen,
  // danach baut er mit der effektiven Rate ab.
  if (delayRemaining > 0) {
    const waited = Math.min(dt, delayRemaining)
    const fadeDt = dt - waited
    const nextLevel = fadeDt > 0
      ? Math.max(0, level - fadeDt * tuning.decayRate)
      : level

    return [nextLevel, delayRemaining - waited]
  }

  return [Math.max(0, level - dt * tuning.decayRate), 0]
}

function updateSurferHeldBoost(now) {
  if (!surferHoldLastAt) {
    surferHoldLastAt = now
  }

  const dt = Math.min(100, Math.max(0, now - surferHoldLastAt)) / 1000

  surferHoldLastAt = now

  const held = !reverbMode.value &&
    surferGameMode.value === 'surfer' &&
    keybindJump.value &&
    surferKeyState.jump
  const tuning = getSurferHoldTuning()

  ;[surferHoldLevel, surferHoldDelayRemaining] = advanceHoldEnvelope(
    surferHoldLevel,
    surferHoldDelayRemaining,
    held,
    dt,
    tuning
  )
}

function updateSurferReverbDelay(now) {
  if (!reverbMode.value) {
    surferReverbDelayHeld = false
    surferReverbDelayLevel = 0
    surferReverbDelayLastAt = 0
    surferReverbDelayRemaining = 0
    return
  }

  if (!surferReverbDelayLastAt) {
    surferReverbDelayLastAt = now
  }

  const dt = Math.min(100, Math.max(0, now - surferReverbDelayLastAt)) / 1000

  surferReverbDelayLastAt = now

  const held = keybindJump.value && surferReverbDelayHeld
  const tuning = getSurferHoldTuning()

  ;[surferReverbDelayLevel, surferReverbDelayRemaining] = advanceHoldEnvelope(
    surferReverbDelayLevel,
    surferReverbDelayRemaining,
    held,
    dt,
    tuning
  )
}

function onSurferWindowBlur() {
  persistSurferSpeed()
  resetSurferInput({keepSpeed: true})
}

function resetPerspectiveHistory() {
  perspectiveSlices = []
  surferState = null
  surferTerrainState = null
  persistSurferSpeed()
  resetSurferInput({keepSpeed: true})
  perspectiveLastSample = 0
}

function normalizeSurferSpeed(value) {
  const numeric = Number(value)

  return Number.isFinite(numeric)
    ? Math.min(4, Math.max(0.2, numeric))
    : 1
}

function persistSurferSpeed(value = surferTempo) {
  const speed = Math.round(normalizeSurferSpeed(value) * 100) / 100

  if (Number(configStore.settings.audioPlayerDjSurferSpeed) === speed) {
    return
  }

  configStore.settings.audioPlayerDjSurferSpeed = speed
  configStore.saveStore()
}

function updateSurferInput(now) {
  if (!surferLastInputAt) {
    surferLastInputAt = now
  }

  const dt = Math.min(100, Math.max(0, now - surferLastInputAt)) / 1000

  surferLastInputAt = now

  if (surferGameMode.value !== 'surfer') {
    const isFixed = surferGameMode.value === 'eq-fixed'
    const attackRate = dt * 2.4
    const releaseFactor = Math.exp(-dt * 5.5)
    const stepLevel = (index, upActive, downActive) => {
      const current = surferEqLevels[index]

      if (upActive && !downActive) {
        surferEqLevels[index] = Math.min(1, current + attackRate)
      } else if (downActive && !upActive) {
        surferEqLevels[index] = Math.max(-1, current - attackRate)
      } else if (!isFixed) {
        const next = Math.abs(current) * releaseFactor * Math.sign(current)

        surferEqLevels[index] = Math.abs(next) < 0.002 ? 0 : next
      }
    }

    stepLevel(
      0,
      keybindEqLowUp.value && surferKeyState.lowUp,
      keybindEqLowDown.value && surferKeyState.lowDown
    )
    stepLevel(
      1,
      keybindEqMidUp.value && surferKeyState.midUp,
      keybindEqMidDown.value && surferKeyState.midDown
    )
    stepLevel(
      2,
      keybindEqHighUp.value && surferKeyState.highUp,
      keybindEqHighDown.value && surferKeyState.highDown
    )
    return
  }

  const tempoUpActive = keybindTempoUp.value && surferKeyState.up
  const tempoDownActive = keybindTempoDown.value && surferKeyState.down
  const leftActive = keybindSurferLeft.value && surferKeyState.left
  const rightActive = keybindSurferRight.value && surferKeyState.right

  if (tempoUpActive) {
    surferTempo = Math.min(4, surferTempo + dt * 2.2)
  } else if (tempoDownActive) {
    surferTempo = Math.max(0.2, surferTempo - dt * 2.2)
  }

  if (leftActive && !rightActive) {
    surferBandRatio = Math.max(0.05, surferBandRatio - dt * 0.55)
  } else if (rightActive && !leftActive) {
    surferBandRatio = Math.min(0.95, surferBandRatio + dt * 0.55)
  }
}

function applySurferEq(values) {
  if (!['eq', 'eq-fixed'].includes(surferGameMode.value)) {
    return
  }

  const [lowLevel, midLevel, highLevel] = surferEqLevels

  if (
    Math.abs(lowLevel) <= 0.001 &&
    Math.abs(midLevel) <= 0.001 &&
    Math.abs(highLevel) <= 0.001
  ) {
    return
  }

  const bands = values.length

  for (let i = 0; i < bands; i++) {
    const t = i / (bands - 1)
    const lowWeight = Math.max(0, Math.min(1, (0.5 - t) / 0.33))
    const midWeight = Math.max(0, 1 - Math.abs(t - 0.5) / 0.33)
    const highWeight = Math.max(0, Math.min(1, (t - 0.5) / 0.33))
    const combined = (
      lowLevel * lowWeight +
      midLevel * midWeight +
      highLevel * highWeight
    )
    const factor = Math.max(0.15, 1 + combined * 1.5)

    values[i] = Math.min(255, Math.round(values[i] * factor))
  }
}

function applySurferJumpPulses(values, now) {
  const heldLevel = Math.max(0, surferHoldLevel)

  if (!surferJumpPulses.length && heldLevel <= 0.001) {
    return
  }

  const bands = values.length
  const duration = Math.max(100, surferJumpDuration.value)
  const attackMs = Math.max(5, surferJumpAttack.value)
  const falloff = Math.max(0.1, surferJumpFalloff.value)
  const strengthScale = surferJumpStrength.value / 100
  const width = Math.max(1, bands * (surferJumpWidth.value / 100))
  const form = surferJumpForm.value
  const active = []
  const bumpAt = distance => {
    if (form === 'ripple') {
      return (
        0.62 * Math.exp(-Math.pow(distance - 0.72, 2) / 0.26) +
        0.62 * Math.exp(-Math.pow(distance + 0.72, 2) / 0.26) +
        0.22 * Math.exp(-(distance * distance) / 0.12)
      )
    }

    if (form === 'comb') {
      return (
        Math.abs(Math.cos(distance * Math.PI * 1.5)) *
        Math.exp(-distance * distance * 0.3)
      )
    }

    return Math.exp(-distance * distance)
  }

  for (const pulse of surferJumpPulses) {
    const age = now - pulse.startedAt

    if (age >= duration) {
      continue
    }

    active.push(pulse)

    const progress = Math.max(0, age) / duration
    const attack = 1 - Math.exp(-Math.max(0, age) / attackMs)
    const decay = Math.pow(1 - progress, falloff)
    const strength = pulse.strength * attack * decay * strengthScale
    const pulseCenter = pulse.ratio * (bands - 1)

    for (let i = 0; i < bands; i++) {
      const distance = (i - pulseCenter) / width
      const bump = bumpAt(distance)

      values[i] = Math.min(
        255,
        Math.round(values[i] + bump * strength * 190)
      )
    }
  }

  if (heldLevel > 0.001) {
    const heldCenter = surferActiveRatio * (bands - 1)

    for (let i = 0; i < bands; i++) {
      const distance = (i - heldCenter) / width
      const bump = bumpAt(distance)

      values[i] = Math.min(
        255,
        Math.round(values[i] + bump * heldLevel * 190)
      )
    }
  }

  surferJumpPulses = active
}

function toggleSurferFullscreen() {
  if (typeof document === 'undefined') {
    return
  }

  const stage = waveformStageEl.value

  if (!stage) {
    return
  }

  if (document.fullscreenElement === stage) {
    const exit = document.exitFullscreen?.()
    exit?.catch?.(() => {})
    return
  }

  const request = stage.requestFullscreen?.()
  request?.catch?.(() => {})
}

function triggerSurferJump() {
  surferJumpPulses.push({
    ratio: surferActiveRatio,
    startedAt: performance.now(),
    strength: 1
  })

  while (surferJumpPulses.length > surferJumpStacks.value) {
    surferJumpPulses.shift()
  }
}

function mapSurferKey(event) {
  const code = event.code || ''
  const key = String(event.key || '').toLowerCase()

  if (surferGameMode.value !== 'surfer') {
    if (code === 'KeyQ' || key === 'q') {
      return 'lowUp'
    }

    if (code === 'KeyA' || key === 'a') {
      return 'lowDown'
    }

    if (code === 'KeyW' || key === 'w') {
      return 'midUp'
    }

    if (code === 'KeyS' || key === 's') {
      return 'midDown'
    }

    if (code === 'KeyE' || key === 'e') {
      return 'highUp'
    }

    if (code === 'KeyD' || key === 'd') {
      return 'highDown'
    }

    return ''
  }

  if (code === 'KeyW' || code === 'ArrowUp' || key === 'w' || key === 'arrowup') {
    return 'up'
  }

  if (code === 'KeyS' || code === 'ArrowDown' || key === 's' || key === 'arrowdown') {
    return 'down'
  }

  if (code === 'KeyA' || code === 'ArrowLeft' || key === 'a' || key === 'arrowleft') {
    return 'left'
  }

  if (code === 'KeyD' || code === 'ArrowRight' || key === 'd' || key === 'arrowright') {
    return 'right'
  }

  return ''
}

function isSurferKeyTargetBlocked(target) {
  const tag = target?.tagName?.toLowerCase()

  // Inputs/Textfelder/Dialoge schützen; das offene Settings-Menü (Slider)
  // darf aber offen bleiben, damit man beim Justieren sofort testen kann.
  return Boolean(
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    target?.isContentEditable ||
    (target instanceof Element && target.closest(
      '[role="dialog"], .q-dialog, dialog'
    ))
  )
}

function isSurferKeybindEnabled(action) {
  if (action === 'up') {
    return keybindTempoUp.value
  }

  if (action === 'down') {
    return keybindTempoDown.value
  }

  if (action === 'left') {
    return keybindSurferLeft.value
  }

  if (action === 'right') {
    return keybindSurferRight.value
  }

  if (action === 'lowUp') {
    return keybindEqLowUp.value
  }

  if (action === 'lowDown') {
    return keybindEqLowDown.value
  }

  if (action === 'midUp') {
    return keybindEqMidUp.value
  }

  if (action === 'midDown') {
    return keybindEqMidDown.value
  }

  if (action === 'highUp') {
    return keybindEqHighUp.value
  }

  if (action === 'highDown') {
    return keybindEqHighDown.value
  }

  return false
}

function handleSurferKeyDown(event) {
  if (event.altKey || event.ctrlKey || event.metaKey) {
    return false
  }

  if (isSurferKeyTargetBlocked(event.target)) {
    return false
  }

  if (event.key === 'Escape') {
    if (!keybindReset.value) {
      return false
    }

    resetSurferInput()
    persistSurferSpeed(1)
    return true
  }

  if (event.code === 'KeyR' || String(event.key || '').toLowerCase() === 'r') {
    if (!keybindReverb.value) {
      return false
    }

    if (!event.repeat) {
      reverbMode.value = !reverbMode.value
    }

    return true
  }

  if (event.code === 'KeyF' || String(event.key || '').toLowerCase() === 'f') {
    if (!keybindFullscreen.value) {
      return false
    }

    if (!event.repeat) {
      toggleSurferFullscreen()
    }

    return true
  }

  if (event.code === 'Space' || event.key === ' ') {
    if (reverbMode.value) {
      if (!keybindJump.value) {
        return false
      }

      surferReverbDelayHeld = true
      return true
    }

    if (surferGameMode.value !== 'surfer' || !keybindJump.value) {
      return false
    }

    surferKeyState.jump = true

    if (!event.repeat) {
      triggerSurferJump()
    }

    return true
  }

  const action = mapSurferKey(event)

  if (!action || !isSurferKeybindEnabled(action)) {
    return false
  }

  surferKeyState[action] = true
  return true
}

// Fallback direkt am Timeline-Slider: Space soll auch bei fokussierter
// Timeline (Seek-Slider) immer Surfer-Jump/Hold-Boost auslösen.
function handleTimelineSurferKeydown(event) {
  if (!surferControlsActive.value) {
    return
  }

  if (event.code !== 'Space' && event.key !== ' ') {
    return
  }

  if (handleSurferKeyDown(event)) {
    event.preventDefault()
    event.stopPropagation()
  }
}

function handleSurferKeyUp(event) {
  if (event.code === 'Space' || event.key === ' ') {
    surferKeyState.jump = false
    surferReverbDelayHeld = false
    return
  }

  if (event.key === 'Escape') {
    if (keybindReset.value) {
      resetSurferInput()
      persistSurferSpeed(1)
    }

    return
  }

  const action = mapSurferKey(event)

  if (action) {
    surferKeyState[action] = false

    if (action === 'up' || action === 'down') {
      persistSurferSpeed()
    }
  }
}

function smoothSurferTerrainValues(values, channel) {
  const bands = values.length
  const yAmount = surferTerrainSmoothY.value / 100

  // Y: vertikale Glättung über die Frequenzbänder.
  if (yAmount > 0.001) {
    const radius = Math.round(
      yAmount * Math.max(1, Math.min(8, Math.floor(bands * 0.2)))
    )

    if (radius > 0) {
      const source = values.slice()

      for (let i = 0; i < bands; i++) {
        const from = Math.max(0, i - radius)
        const to = Math.min(bands - 1, i + radius)
        let sum = 0

        for (let j = from; j <= to; j++) {
          sum += source[j]
        }

        values[i] = Math.round(sum / (to - from + 1))
      }
    }
  }

  // X: zeitliche Glättung zwischen den Slices (Terrain-Farbe/Struktur).
  const xAmount = surferTerrainSmoothX.value / 100

  if (xAmount > 0.001) {
    if (!surferTerrainState) {
      surferTerrainState = {}
    }

    let state = surferTerrainState[channel]

    if (!state || state.values.length !== bands) {
      state = {values: new Float32Array(bands), initialized: false}
      surferTerrainState[channel] = state
    }

    if (!state.initialized) {
      state.values.set(values)
      state.initialized = true
    } else {
      const weight = 1 - xAmount * 0.95

      for (let i = 0; i < bands; i++) {
        state.values[i] = (
          state.values[i] * (1 - weight) +
          values[i] * weight
        )
        values[i] = Math.round(state.values[i])
      }
    }
  }
}

function resetWaveformHistory() {
  if (waveformHistoryImage) {
    waveformHistoryImage.data.fill(0)
  }

  if (waveformHistoryCanvas && waveformHistoryCtx) {
    waveformHistoryCtx.clearRect(
      0,
      0,
      waveformHistoryCanvas.width,
      waveformHistoryCanvas.height
    )
  }

  waveformHistoryLastSample = 0
  releaseHistoryScratch()
}

function ensureWaveformHistory(targetWidth, targetHeight, resolutionConfig) {
  if (typeof document === 'undefined') {
    return false
  }

  const config = resolutionConfig || getHistoryResolutionConfig()

  // Auflösung folgt der Anzeigegröße (inkl. DPR und Auflösungsstufe), auf
  // 4 px gerundet gegen ständiges Neuallokieren während des Resize-Drags.
  const width = Math.min(
    config.maxWidth,
    Math.max(
      WAVEFORM_HISTORY_MIN_WIDTH,
      Math.round(targetWidth / 4) * 4
    )
  )
  const height = Math.min(
    config.maxHeight,
    Math.max(
      WAVEFORM_HISTORY_MIN_HEIGHT,
      Math.round(targetHeight / 4) * 4
    )
  )

  if (
    waveformHistoryCanvas &&
    waveformHistoryImage &&
    Math.abs(waveformHistoryCanvas.width - width) < 8 &&
    Math.abs(waveformHistoryCanvas.height - height) < 8
  ) {
    return true
  }

  const previousCanvas = waveformHistoryCanvas
  const canvas = document.createElement('canvas')

  canvas.width = width
  canvas.height = height

  const ctx = canvas.getContext('2d')

  if (!ctx) {
    return false
  }

  // Beim Resize den bisherigen Verlauf in den neuen Puffer skalieren statt
  // ihn zu verwerfen – das Diagramm läuft ohne Unterbrechung weiter.
  if (previousCanvas && previousCanvas.width > 0 && previousCanvas.height > 0) {
    ctx.imageSmoothingEnabled = true
    ctx.drawImage(previousCanvas, 0, 0, width, height)
  }

  let imageData = null

  if (previousCanvas) {
    try {
      imageData = ctx.getImageData(0, 0, width, height)
    } catch {
      imageData = null
    }
  }

  if (!imageData) {
    imageData = ctx.createImageData(width, height)
  }

  waveformHistoryCanvas = canvas
  waveformHistoryCtx = ctx
  waveformHistoryImage = imageData
  // Sampling-Takt beibehalten, damit die laufende Historie lückenlos bleibt.
  waveformHistoryLastSample = 0
  releaseHistoryScratch()

  return true
}

// Farbverlauf für das gespiegelte Spektrogramm (ähnlich DAW-Heatmap).
const WAVEFORM_HEAT_STOPS = [
  {at: 0, color: [12, 18, 48]},
  {at: 0.22, color: [24, 88, 180]},
  {at: 0.45, color: [130, 60, 190]},
  {at: 0.68, color: [240, 96, 54]},
  {at: 0.86, color: [250, 200, 70]},
  {at: 1, color: [255, 250, 225]}
]

function resolveHeatColor(level) {
  const t = Math.min(1, Math.max(0, level))

  for (let i = 1; i < WAVEFORM_HEAT_STOPS.length; i++) {
    const from = WAVEFORM_HEAT_STOPS[i - 1]
    const to = WAVEFORM_HEAT_STOPS[i]

    if (t <= to.at) {
      const span = to.at - from.at || 1
      const mix = (t - from.at) / span

      return [
        Math.round(from.color[0] + (to.color[0] - from.color[0]) * mix),
        Math.round(from.color[1] + (to.color[1] - from.color[1]) * mix),
        Math.round(from.color[2] + (to.color[2] - from.color[2]) * mix)
      ]
    }
  }

  return WAVEFORM_HEAT_STOPS[WAVEFORM_HEAT_STOPS.length - 1].color
}

function getHistoryLayout(model, width, height, hud, showDbLegend) {
  const spectrogram = model !== 'waterfall'
  const labels = Boolean(
    hud ||
    width >= WAVEFORM_AXIS_MIN_WIDTH ||
    height >= WAVEFORM_AXIS_MIN_HEIGHT
  )

  if (!labels) {
    return {
      labels: false,
      hud: false,
      spectrogram,
      showDbLegend: Boolean(showDbLegend),
      plotLeft: 0,
      plotTop: 0,
      plotWidth: width,
      plotHeight: height
    }
  }

  const left = 34
  const right = showDbLegend ? 40 : 4
  const top = 8
  const bottom = 16

  return {
    labels: true,
    hud: Boolean(hud),
    spectrogram,
    showDbLegend: Boolean(showDbLegend),
    plotLeft: left,
    plotTop: top,
    plotWidth: Math.max(16, width - left - right),
    plotHeight: Math.max(16, height - top - bottom)
  }
}

function formatFrequencyLabel(hz) {
  if (hz <= 0) {
    return '0'
  }

  if (hz >= 1000) {
    const kilo = hz / 1000
    const rounded = Math.round(kilo * 10) / 10

    return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}k`
  }

  return `${Math.round(hz)}`
}

function historyFrequencyToPosition(normalized) {
  return historyScale.value === 'linear'
    ? normalized
    : Math.pow(normalized, 1 / 1.8)
}

function historyPositionToBand(position) {
  return historyScale.value === 'linear'
    ? position
    : Math.pow(position, 1.8)
}

function drawHistoryAxes(ctx, layout, spanSeconds) {
  const {
    spectrogram,
    plotLeft,
    plotTop,
    plotWidth,
    plotHeight
  } = layout
  const nyquist = (waveformAudioContext?.sampleRate || 48000) / 2
  const candidates = [0, 1000, 2000, 4000, 8000, 12000, 16000, 20000, 24000]
    .filter(freq => freq < nyquist * 0.97)

  candidates.push(nyquist)

  const centerY = plotTop + plotHeight / 2
  const labelColor = 'rgba(255, 255, 255, 0.55)'
  const gridColor = 'rgba(255, 255, 255, 0.08)'
  const axisColor = 'rgba(255, 255, 255, 0.22)'

  ctx.save()
  ctx.font = '500 9px system-ui, -apple-system, "Segoe UI", sans-serif'
  ctx.lineWidth = 1

  // Achsen (links + unten).
  ctx.strokeStyle = axisColor
  ctx.beginPath()
  ctx.moveTo(plotLeft + 0.5, plotTop)
  ctx.lineTo(plotLeft + 0.5, plotTop + plotHeight)
  ctx.lineTo(plotLeft + plotWidth, plotTop + plotHeight + 0.5)
  ctx.stroke()

  // Frequenz-Ticks (Hz/kHz).
  const drawnPositions = []

  for (const freq of candidates) {
    const normalized = Math.min(1, freq / nyquist)
    const position = historyFrequencyToPosition(normalized)

    if (spectrogram) {
      const offset = position * (plotHeight / 2)
      const yTop = centerY - offset
      const yBottom = centerY + offset
      const samePoint = offset < 1

      if (
        !samePoint &&
        drawnPositions.some(y => Math.abs(y - yTop) < 12)
      ) {
        continue
      }

      drawnPositions.push(yTop)

      ctx.strokeStyle = gridColor
      ctx.beginPath()
      ctx.moveTo(plotLeft, yTop)
      ctx.lineTo(plotLeft + plotWidth, yTop)

      if (!samePoint) {
        ctx.moveTo(plotLeft, yBottom)
        ctx.lineTo(plotLeft + plotWidth, yBottom)
      }

      ctx.stroke()

      const label = formatFrequencyLabel(freq)

      ctx.strokeStyle = axisColor
      ctx.fillStyle = labelColor
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'

      ctx.beginPath()
      ctx.moveTo(plotLeft - 3, yTop)
      ctx.lineTo(plotLeft, yTop)

      if (!samePoint) {
        ctx.moveTo(plotLeft - 3, yBottom)
        ctx.lineTo(plotLeft, yBottom)
      }

      ctx.stroke()

      ctx.fillText(label, plotLeft - 5, yTop)

      if (!samePoint) {
        ctx.fillText(label, plotLeft - 5, yBottom)
      }
    } else {
      const y = plotTop + plotHeight * (1 - position)

      if (drawnPositions.some(previousY => Math.abs(previousY - y) < 12)) {
        continue
      }

      drawnPositions.push(y)

      ctx.strokeStyle = gridColor
      ctx.beginPath()
      ctx.moveTo(plotLeft, y)
      ctx.lineTo(plotLeft + plotWidth, y)
      ctx.stroke()

      ctx.strokeStyle = axisColor
      ctx.fillStyle = labelColor
      ctx.textAlign = 'right'
      ctx.textBaseline = 'middle'
      ctx.beginPath()
      ctx.moveTo(plotLeft - 3, y)
      ctx.lineTo(plotLeft, y)
      ctx.stroke()
      ctx.fillText(formatFrequencyLabel(freq), plotLeft - 5, y)
    }
  }

  // Zeit-Ticks (links älter, rechts jetzt).
  const timeTicks = 4

  ctx.strokeStyle = axisColor
  ctx.fillStyle = labelColor
  ctx.textBaseline = 'top'

  for (let i = 0; i <= timeTicks; i++) {
    const fraction = i / timeTicks
    const x = plotLeft + fraction * plotWidth
    const secondsAgo = Math.max(0, Math.round(spanSeconds * (1 - fraction)))
    const label = i === timeTicks ? '0 s' : `-${secondsAgo} s`

    if (layout.hud) {
      // Vertikale Grid-Linie im HUD-Modus.
      ctx.strokeStyle = gridColor
      ctx.beginPath()
      ctx.moveTo(x + 0.5, plotTop)
      ctx.lineTo(x + 0.5, plotTop + plotHeight)
      ctx.stroke()
      ctx.strokeStyle = axisColor
    }

    ctx.beginPath()
    ctx.moveTo(x + 0.5, plotTop + plotHeight)
    ctx.lineTo(x + 0.5, plotTop + plotHeight + 3)
    ctx.stroke()

    ctx.textAlign = i === 0 ? 'left' : i === timeTicks ? 'right' : 'center'
    ctx.fillText(label, x, plotTop + plotHeight + 4)
  }

  // dB-Farblegende rechts (nur Spektrogramm mit Default-Farben).
  if (layout.showDbLegend) {
    const legendX = plotLeft + plotWidth + 6
    const legendWidth = 5
    const legendHeight = Math.max(20, plotHeight * 0.72)
    const legendY = plotTop + (plotHeight - legendHeight) / 2
    const gradient = ctx.createLinearGradient(0, legendY, 0, legendY + legendHeight)

    for (const stop of WAVEFORM_HEAT_STOPS) {
      const [red, green, blue] = stop.color

      gradient.addColorStop(
        1 - stop.at,
        `rgb(${red}, ${green}, ${blue})`
      )
    }

    ctx.fillStyle = gradient
    ctx.fillRect(legendX, legendY, legendWidth, legendHeight)
    ctx.strokeStyle = axisColor
    ctx.strokeRect(legendX + 0.5, legendY + 0.5, legendWidth - 1, legendHeight - 1)

    const textX = legendX + legendWidth + 4

    ctx.fillStyle = labelColor
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText('0 dB', textX, legendY - 1)
    ctx.textBaseline = 'middle'
    ctx.fillText('-30', textX, legendY + legendHeight / 2)
    ctx.textBaseline = 'bottom'
    ctx.fillText('-60', textX, legendY + legendHeight + 1)
  }

  ctx.restore()
}

const colorRgbCache = new Map()

function parseHexRgb(value) {
  const match = /^#([0-9a-f]{6})$/i.exec((value || '').trim())

  if (!match) {
    return null
  }

  const numeric = Number.parseInt(match[1], 16)

  return [(numeric >> 16) & 255, (numeric >> 8) & 255, numeric & 255]
}

function parseRgbColor(value) {
  const match = /rgba?\(([^)]+)\)/i.exec(value || '')

  if (!match) {
    return null
  }

  const parts = match[1]
    .split(/[,\s/]+/)
    .filter(Boolean)
    .map(Number)

  if (
    parts.length < 3 ||
    !parts.slice(0, 3).every(number => Number.isFinite(number))
  ) {
    return null
  }

  return parts.slice(0, 3).map(number => (
    Math.min(255, Math.max(0, Math.round(number)))
  ))
}

function parseColorSrgb(value) {
  const match = /color\(srgb\s+([^)]+)\)/i.exec(value || '')

  if (!match) {
    return null
  }

  const parts = match[1]
    .split(/\s+/)
    .filter(Boolean)
    .map(Number)

  if (
    parts.length < 3 ||
    !parts.slice(0, 3).every(number => Number.isFinite(number))
  ) {
    return null
  }

  return parts.slice(0, 3).map(number => (
    Math.min(255, Math.max(0, Math.round(number * 255)))
  ))
}

function resolveColorRgb(raw, fallback = [255, 255, 255]) {
  if (!raw) {
    return fallback
  }

  const key = String(raw)
  const cacheable = !key.includes('var(') && !key.includes('color-mix')

  if (cacheable && colorRgbCache.has(key)) {
    return colorRgbCache.get(key)
  }

  let rgb = parseHexRgb(key) || parseRgbColor(key)

  if (!rgb && typeof document !== 'undefined' && document.body) {
    const probe = document.createElement('span')

    probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none'
    probe.style.color = key
    document.body.appendChild(probe)

    const computed = getComputedStyle(probe).color

    probe.remove()
    rgb = parseRgbColor(computed) || parseColorSrgb(computed)
  }

  if (!rgb) {
    rgb = fallback
  }

  if (cacheable) {
    colorRgbCache.set(key, rgb)
  }

  return rgb
}

const cssVariableColorCache = new Map()

function resolveCssVariableRgb(variable, fallback) {
  if (typeof document === 'undefined' || !document.body) {
    return fallback
  }

  try {
    const bodyStyle = getComputedStyle(document.body)
    const raw = bodyStyle.getPropertyValue(variable).trim()
    const primaryRaw = bodyStyle.getPropertyValue('--q-primary').trim()
    const cacheKey = `${variable}|${raw}|${primaryRaw}`

    if (cssVariableColorCache.has(cacheKey)) {
      return cssVariableColorCache.get(cacheKey)
    }

    let rgb = raw
      ? (parseRgbColor(raw) || parseHexRgb(raw) || resolveColorRgb(raw, fallback))
      : fallback

    if (!raw) {
      rgb = fallback
    }

    cssVariableColorCache.set(cacheKey, rgb)
    return rgb
  } catch {
    return fallback
  }
}

function mixRgb(from, to, mix) {
  const t = Math.min(1, Math.max(0, mix))

  return [
    Math.round(from[0] + (to[0] - from[0]) * t),
    Math.round(from[1] + (to[1] - from[1]) * t),
    Math.round(from[2] + (to[2] - from[2]) * t)
  ]
}

function rgbCss(rgb, alpha = 1) {
  if (alpha >= 1) {
    return `rgb(${rgb[0]}, ${rgb[1]}, ${rgb[2]})`
  }

  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`
}

function resolveGraphPalette(defaultMode, canvasColor) {
  const selected = colorMode.value
  const mode = selected === 'default' ? defaultMode : selected
  const primaryRgb = resolveColorRgb(canvasColor)
  const secondaryRgb = resolveCssVariableRgb('--q-secondary', primaryRgb)
  const customStartRgb = parseHexRgb(colorStart.value) || [124, 58, 237]
  const customEndRgb = parseHexRgb(colorEnd.value) || [236, 72, 153]
  let gradientEnds = null

  if (mode === 'primary-secondary') {
    gradientEnds = [primaryRgb, secondaryRgb]
  } else if (mode === 'custom') {
    gradientEnds = [customStartRgb, customEndRgb]
  }

  const accentRgb = mode === 'secondary'
    ? secondaryRgb
    : gradientEnds
      ? gradientEnds[0]
      : primaryRgb

  return {
    mode,
    primaryRgb,
    secondaryRgb,
    gradientEnds,
    accentRgb
  }
}

function createVerticalGradient(ctx, topY, bottomY, stops) {
  const gradient = ctx.createLinearGradient(0, bottomY, 0, topY)

  for (const [position, rgb] of stops) {
    gradient.addColorStop(position, rgbCss(rgb))
  }

  return gradient
}

function drawHistoryWaveform(ctx, analyser, width, height, color) {
  const model = waveformHistoryModel.value
  const spectrogram = model !== 'waterfall'
  const palette = resolveGraphPalette(
    spectrogram && model !== 'spectrogram-primary' ? 'spectro' : 'primary',
    color
  )
  const layout = getHistoryLayout(
    model,
    width,
    height,
    historyHud.value,
    palette.mode === 'spectro'
  )
  const dpr = window.devicePixelRatio || 1
  const resolutionConfig = getHistoryResolutionConfig()
  const desiredFftSize = resolutionConfig.fftSize

  if (analyser.fftSize !== desiredFftSize) {
    try {
      analyser.fftSize = desiredFftSize
    } catch {
      // Nicht unterstützte FFT-Größe ignorieren.
    }
  }

  const desiredSmoothing = historySmoothing.value ? 0.75 : 0

  if (analyser.smoothingTimeConstant !== desiredSmoothing) {
    analyser.smoothingTimeConstant = desiredSmoothing
  }

  if (
    !ensureWaveformHistory(
      layout.plotWidth * dpr * resolutionConfig.scale,
      layout.plotHeight * dpr * resolutionConfig.scale,
      resolutionConfig
    )
  ) {
    return
  }

  const bufferWidth = waveformHistoryCanvas.width
  const bufferHeight = waveformHistoryCanvas.height
  const now = performance.now()
  const speedFactor = getHistorySpeedFactor()
  const emissionRate = Math.max(0.1, canvasFps.value * speedFactor)
  const effectiveInterval = 1000 / emissionRate
  let steps = 0

  if (waveformHistoryLastSample === 0) {
    waveformHistoryLastSample = now
    steps = 1
  } else {
    const elapsed = now - waveformHistoryLastSample

    if (elapsed >= effectiveInterval) {
      steps = Math.min(24, Math.floor(elapsed / effectiveInterval))

      if (steps >= 24) {
        waveformHistoryLastSample = now
      } else {
        waveformHistoryLastSample += steps * effectiveInterval
      }
    }
  }

  if (steps > 0) {
    const shift = Math.min(bufferWidth - 1, steps)

    recordWaveformRate(shift, 'history')

    if (
      !waveformHistoryFrequency ||
      waveformHistoryFrequency.length !== analyser.frequencyBinCount
    ) {
      waveformHistoryFrequency = new Uint8Array(analyser.frequencyBinCount)
    }

    analyser.getByteFrequencyData(waveformHistoryFrequency)

    const data = waveformHistoryImage.data
    const bins = waveformHistoryFrequency.length
    const center = (bufferHeight - 1) / 2
    const gain = historyGain.value
    const solidRgb = palette.mode === 'secondary'
      ? palette.secondaryRgb
      : palette.primaryRgb
    const smoothX = historySmoothX.value / 100
    const smoothY = historySmoothY.value / 100

    ensureHistoryScratch(bufferHeight)

    // 1) Frequenzwerte je Zeile bilinear zwischen den FFT-Bins abtasten.
    for (let row = 0; row < bufferHeight; row++) {
      // Wasserfall: tiefe Frequenzen unten, hohe oben.
      // Spektrogramm: tiefe Frequenzen mittig, hohe nach oben/unten gespiegelt.
      const position = spectrogram
        ? Math.abs(row - center) / center
        : (bufferHeight - 1 - row) / (bufferHeight - 1)
      const exactBin = historyPositionToBand(position) * (bins - 1)
      const low = Math.floor(exactBin)
      const high = Math.min(bins - 1, low + 1)
      const fraction = exactBin - low
      const interpolated = (
        waveformHistoryFrequency[low] * (1 - fraction) +
        waveformHistoryFrequency[high] * fraction
      )

      historyRawValues[row] = Math.min(255, interpolated * gain)
    }

    // 2) X-Glättung: zeitliche Exponential-Hüllkurve zwischen Frames.
    let values = historyRawValues

    if (smoothX > 0.001) {
      if (!historyTemporalInitialized) {
        historyTemporalValues.set(historyRawValues)
        historyTemporalInitialized = true
      } else {
        const weight = 1 - smoothX * 0.95

        for (let row = 0; row < bufferHeight; row++) {
          historyTemporalValues[row] = (
            historyTemporalValues[row] * (1 - weight) +
            historyRawValues[row] * weight
          )
        }
      }

      values = historyTemporalValues
    } else {
      historyTemporalInitialized = false
    }

    // 3) Y-Glättung: gleitender Mittelwert über Frequenzzeilen (Box-Blur).
    if (smoothY > 0.001) {
      const maxRadius = Math.max(1, Math.floor(bufferHeight * 0.08))
      const radius = Math.round(smoothY * maxRadius)

      if (radius > 0) {
        historyPrefix[0] = 0

        for (let row = 0; row < bufferHeight; row++) {
          historyPrefix[row + 1] = historyPrefix[row] + values[row]
        }

        for (let row = 0; row < bufferHeight; row++) {
          const start = Math.max(0, row - radius)
          const end = Math.min(bufferHeight, row + radius + 1)

          historySmoothedValues[row] = (
            historyPrefix[end] - historyPrefix[start]
          ) / (end - start)
        }

        values = historySmoothedValues
      }
    }

    // 4) Farbwerte der neuen Spalte einmal berechnen.
    const columnColors = historyColumnColors

    for (let row = 0; row < bufferHeight; row++) {
      const value = values[row]
      const offset = row * 4

      if (palette.mode === 'spectro') {
        const normalized = Math.pow(value / 255, 0.8)
        const [heatRed, heatGreen, heatBlue] = resolveHeatColor(normalized)

        columnColors[offset] = heatRed
        columnColors[offset + 1] = heatGreen
        columnColors[offset + 2] = heatBlue
        columnColors[offset + 3] = Math.min(255, Math.round(normalized * 300))
      } else if (palette.gradientEnds) {
        const normalized = Math.pow(value / 255, 0.9)
        const mixed = mixRgb(
          palette.gradientEnds[0],
          palette.gradientEnds[1],
          normalized
        )

        columnColors[offset] = mixed[0]
        columnColors[offset + 1] = mixed[1]
        columnColors[offset + 2] = mixed[2]
        columnColors[offset + 3] = Math.min(255, Math.round(normalized * 255))
      } else {
        columnColors[offset] = solidRgb[0]
        columnColors[offset + 1] = solidRgb[1]
        columnColors[offset + 2] = solidRgb[2]
        columnColors[offset + 3] = Math.min(
          255,
          Math.round(Math.pow(value / 255, 0.9) * 255)
        )
      }
    }

    // Alle neuen Spalten in einem Rutsch links herausschieben und rechts mit
    // der berechneten Spalte füllen (schnell auch bei hohen Raten > 60/s).
    data.copyWithin(0, shift * 4)

    for (let column = bufferWidth - shift; column < bufferWidth; column++) {
      for (let row = 0; row < bufferHeight; row++) {
        const source = row * 4
        const index = (row * bufferWidth + column) * 4

        data[index] = columnColors[source]
        data[index + 1] = columnColors[source + 1]
        data[index + 2] = columnColors[source + 2]
        data[index + 3] = columnColors[source + 3]
      }
    }

    waveformHistoryCtx.putImageData(waveformHistoryImage, 0, 0)
  }

  updateWaveformRateDisplay(now, 'history')

  const {
    plotLeft,
    plotTop,
    plotWidth,
    plotHeight
  } = layout

  ctx.save()
  ctx.imageSmoothingEnabled = resolutionConfig.smoothing
  ctx.filter = graphFilterCss.value
  ctx.drawImage(
    waveformHistoryCanvas,
    plotLeft,
    plotTop,
    plotWidth,
    plotHeight
  )
  ctx.restore()

  if (spectrogram) {
    // Mittellinie als Frequenz-Faltung (Audacity-/DAW-Look).
    const centerY = Math.round(plotTop + plotHeight / 2) + 0.5

    ctx.save()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(plotLeft, centerY)
    ctx.lineTo(plotLeft + plotWidth, centerY)
    ctx.stroke()
    ctx.restore()
  }

  drawVisualEffects(
    ctx,
    waveformCanvasEl.value,
    width,
    height,
    now
  )

  if (layout.labels) {
    const spanSeconds = (bufferWidth * effectiveInterval) / 1000

    drawHistoryAxes(ctx, layout, spanSeconds)
  }
}

// Full Demo Refresh: setzt Spektrum-Historie, Live-Snapshots, Surfer-Terrain/
// Zustand, Key-Handles und Audio-Envelopes zurück und zeichnet sofort neu –
// ohne den laufenden Track oder die Wiedergabe zu unterbrechen.
function performFullDemoRefresh() {
  if (typeof window === 'undefined') {
    return
  }

  const now = performance.now()

  resetWaveformRate()
  resetWaveformHistory()
  resetPerspectiveHistory()
  releaseVisualEffects()

  surferEqStates = [null, null, null]
  surferEqLevels = [0, 0, 0]
  surferHoldLevel = 0
  surferHoldLastAt = 0
  surferHoldDelayRemaining = 0
  surferReverbDelayHeld = false
  surferReverbDelayLevel = 0
  surferReverbDelayLastAt = 0
  surferReverbDelayRemaining = 0
  surferKeyState = createSurferKeyState()
  liveTimeSnapshot = null
  liveFrequencySnapshot = null
  liveSnapshotAt = 0
  waveformLastPaintAt = 0
  waveformColor = ''

  clearWaveformCanvas()
  updateSurferHeldBoost(now)
  updateSurferReverbDelay(now)
  updateLiveAudioEffects(now)

  if (timelineTuneOpen.value && djMode.value) {
    startWaveformDrawing()
  }
}

function clearWaveformCanvas() {
  waveSurferEl.value?.clear?.()

  const canvas = waveformCanvasEl.value
  const ctx = canvas?.getContext('2d')

  if (!canvas || !ctx) {
    return
  }

  // Alten Frame verwerfen; der rAF-Loop zeichnet sofort neu.
  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.clearRect(0, 0, canvas.width, canvas.height)
  ctx.restore()
}

function setWaveformViewMode(mode, {closeMenu = false} = {}) {
  if (!WAVEFORM_VIEW_MODES.includes(mode)) {
    return
  }

  if (
    typeof document !== 'undefined' &&
    mode !== 'surfer' &&
    document.fullscreenElement === waveformStageEl.value
  ) {
    const exit = document.exitFullscreen?.()
    exit?.catch?.(() => {})
  }

  waveformViewMode.value = mode
  waveformLastPaintAt = 0
  resolutionMenuOpen.value = false
  if (mode !== 'surfer') {
    surferSettingsMenuOpen.value = false
    surferLayerMenuOpen.value = false
  }
  resetWaveformRate()
  resetWaveformHistory()
  resetPerspectiveHistory()
  clearWaveformCanvas()

  if (closeMenu) {
    overlaySettingsMenuOpen.value = false
  }
}

function cycleWaveformViewMode() {
  const index = WAVEFORM_VIEW_MODES.indexOf(waveformViewMode.value)
  const next = WAVEFORM_VIEW_MODES[(index + 1) % WAVEFORM_VIEW_MODES.length]

  setWaveformViewMode(next, {closeMenu: true})
}

function aggregatePerspectiveBands(frequency, target) {
  const bins = frequency.length
  let previousBin = 0

  for (let i = 0; i < target.length; i++) {
    const nextBin = Math.max(
      previousBin + 1,
      Math.floor(Math.pow((i + 1) / target.length, 1.8) * bins)
    )
    let peak = 0

    for (let bin = previousBin; bin < nextBin && bin < bins; bin++) {
      if (frequency[bin] > peak) {
        peak = frequency[bin]
      }
    }

    previousBin = Math.min(bins, nextBin)
    target[i] = peak
  }

  return target
}

function drawPerspectiveWaveform(ctx, analyser, width, height, color) {
  const leftAnalyser = linkedVideoActive.value
    ? getLinkedLeftAnalyser()
    : waveformLeftAnalyser
  const rightAnalyser = linkedVideoActive.value
    ? getLinkedRightAnalyser()
    : waveformRightAnalyser
  const stereo = (
    perspectiveModel.value === 'stereo' &&
    Boolean(leftAnalyser) &&
    Boolean(rightAnalyser)
  )
  const maxSlices = perspectiveDepth.value
  const smoothingValue = perspectiveSmoothing.value ? 0.72 : 0
  const gain = perspectiveGain.value
  const spread = perspectiveSpread.value
  const rise = perspectiveHeight.value
  const arc = perspectiveArc.value
  const angle = perspectiveAngle.value
  const isSurferView = waveformViewMode.value === 'surfer'
  const fadeStrength = isSurferView
    ? surferFade.value
    : perspectiveFade.value
  const fillRidges = perspectiveFill.value
  const now = performance.now()

  if (isSurferView) {
    updateSurferInput(now)
  }

  const perspectiveEmissionRate = Math.max(
    0.1,
    canvasFps.value * getHistorySpeedFactor() * (isSurferView ? surferTempo : 1)
  )
  const perspectiveInterval = 1000 / perspectiveEmissionRate
  let perspectiveSteps = 0

  if (analyser.smoothingTimeConstant !== smoothingValue) {
    analyser.smoothingTimeConstant = smoothingValue
  }

  if (stereo) {
    if (leftAnalyser.smoothingTimeConstant !== smoothingValue) {
      leftAnalyser.smoothingTimeConstant = smoothingValue
      rightAnalyser.smoothingTimeConstant = smoothingValue
    }

    if (rightAnalyser.smoothingTimeConstant !== smoothingValue) {
      rightAnalyser.smoothingTimeConstant = smoothingValue
    }
  }

  // Test-Landschaft: Abtastrate (FFT-Größe) für den Landschafts-Analyser.
  const landscapeFftSize = 2 ** landscapeFftExp.value
  const applyLandscapeFft = node => {
    if (node && node.fftSize !== landscapeFftSize) {
      try {
        node.fftSize = landscapeFftSize
      } catch {
        // Nicht unterstützte FFT-Größe ignorieren.
      }
    }
  }

  applyLandscapeFft(analyser)

  if (stereo) {
    applyLandscapeFft(leftAnalyser)
    applyLandscapeFft(rightAnalyser)
  }

  if (perspectiveLastSample === 0) {
    perspectiveLastSample = now
    perspectiveSteps = 1
  } else {
    const elapsed = now - perspectiveLastSample

    if (elapsed >= perspectiveInterval) {
      perspectiveSteps = Math.min(
        24,
        Math.floor(elapsed / perspectiveInterval)
      )

      if (perspectiveSteps >= 24) {
        perspectiveLastSample = now
      } else {
        perspectiveLastSample += perspectiveSteps * perspectiveInterval
      }
    }
  }

  updateWaveformRateDisplay(now, 'perspective')

  if (perspectiveSteps > 0) {
    recordWaveformRate(
      Math.min(perspectiveSteps, maxSlices),
      'perspective'
    )

    if (stereo) {
      const left = leftAnalyser
      const right = rightAnalyser

      if (
        !perspectiveLeftFrequency ||
        perspectiveLeftFrequency.length !== left.frequencyBinCount
      ) {
        perspectiveLeftFrequency = new Uint8Array(left.frequencyBinCount)
      }

      if (
        !perspectiveRightFrequency ||
        perspectiveRightFrequency.length !== right.frequencyBinCount
      ) {
        perspectiveRightFrequency = new Uint8Array(right.frequencyBinCount)
      }

      left.getByteFrequencyData(perspectiveLeftFrequency)
      right.getByteFrequencyData(perspectiveRightFrequency)

      const leftBands = new Uint8Array(WAVEFORM_PERSPECTIVE_BANDS)
      const rightBands = new Uint8Array(WAVEFORM_PERSPECTIVE_BANDS)

      aggregatePerspectiveBands(perspectiveLeftFrequency, leftBands)
      aggregatePerspectiveBands(perspectiveRightFrequency, rightBands)

      if (isSurferView) {
        smoothSurferTerrainValues(leftBands, 'left')
        smoothSurferTerrainValues(rightBands, 'right')
      }

      const baseLeft = isSurferView ? leftBands.slice() : null
      const baseRight = isSurferView ? rightBands.slice() : null

      if (isSurferView) {
        applySurferEq(leftBands)
        applySurferEq(rightBands)
        applySurferJumpPulses(leftBands, now)
        applySurferJumpPulses(rightBands, now)
      }

      const slice = {
        left: leftBands,
        right: rightBands,
        baseLeft,
        baseRight
      }

      for (let step = 0; step < perspectiveSteps; step++) {
        perspectiveSlices.unshift(slice)
      }
    } else {
      if (
        !perspectiveFrequency ||
        perspectiveFrequency.length !== analyser.frequencyBinCount
      ) {
        perspectiveFrequency = new Uint8Array(analyser.frequencyBinCount)
      }

      analyser.getByteFrequencyData(perspectiveFrequency)

      const bands = aggregatePerspectiveBands(
        perspectiveFrequency,
        new Uint8Array(WAVEFORM_PERSPECTIVE_BANDS)
      )

      if (isSurferView) {
        smoothSurferTerrainValues(bands, 'mono')
      }

      if (isSurferView) {
        bands.baseBands = bands.slice()
        applySurferEq(bands)
        applySurferJumpPulses(bands, now)
      }

      for (let step = 0; step < perspectiveSteps; step++) {
        perspectiveSlices.unshift(bands)
      }
    }

    if (perspectiveSlices.length > maxSlices) {
      perspectiveSlices.length = maxSlices
    }
  }

  const perspectivePalette = resolveGraphPalette(
    perspectiveColor.value === 'spectrogram' ? 'spectro' : 'primary',
    color
  )
  const [accentRed, accentGreen, accentBlue] = perspectivePalette.accentRgb
  const rgb = `${accentRed}, ${accentGreen}, ${accentBlue}`
  const heatColors = perspectivePalette.mode === 'spectro'
  const gradientEnds = perspectivePalette.gradientEnds
  const solidStyle = rgbCss(perspectivePalette.accentRgb)
  const centerX = width / 2
  const frontHalf = Math.max(20, width / 2 - Math.min(24, width * 0.05))
  const backHalf = frontHalf * spread
  const frontY = height * 0.86
  const backY = Math.max(height * 0.03, frontY - height * rise)
  const amplitudeFront = height * 0.62
  // Winkel kippt die Auslaufachse seitlich (Projektion in 2D).
  const backShift = frontHalf * Math.tan((angle * Math.PI) / 180) * 0.5

  // Overlap staucht/streckt die Tiefenverteilung (50 % = linear).
  const overlapPower = 1 + (0.5 - landscapeOverlap.value / 100)

  // Bogen krümmt den Tiefenverlauf (0 = linear, ± = nach vorn/hinten gewölbt).
  const projectDepth = depth => {
    const spaced = Math.pow(
      Math.min(1, Math.max(0, depth)),
      overlapPower
    )
    const curved = spaced + arc * Math.sin(Math.PI * spaced) * 0.3

    return Math.min(1, Math.max(0, curved))
  }

  const depthPoint = depth => {
    const projected = projectDepth(depth)

    return {
      x: centerX + backShift * projected,
      y: frontY + (backY - frontY) * projected,
      half: frontHalf + (backHalf - frontHalf) * projected,
      projected
    }
  }

  const createRidgeStyle = (baseY, amplitude) => {
    if (!heatColors && !gradientEnds) {
      return solidStyle
    }

    const gradient = ctx.createLinearGradient(
      0,
      baseY,
      0,
      baseY - amplitude
    )

    if (heatColors) {
      for (const stop of WAVEFORM_HEAT_STOPS) {
        const [stopRed, stopGreen, stopBlue] = stop.color

        gradient.addColorStop(
          stop.at,
          `rgb(${stopRed}, ${stopGreen}, ${stopBlue})`
        )
      }
    } else {
      gradient.addColorStop(0, rgbCss(gradientEnds[0]))
      gradient.addColorStop(1, rgbCss(gradientEnds[1]))
    }

    return gradient
  }

  const baseFilter = graphFilterCss.value
  const landscapeBlurValue = landscapeBlur.value

  ctx.save()
  ctx.filter = landscapeBlurValue > 0.01
    ? (
      baseFilter === 'none'
        ? `blur(${landscapeBlurValue}px)`
        : `${baseFilter} blur(${landscapeBlurValue}px)`
    )
    : baseFilter

  // Dezente Perspektiv-Fläche (Seitenlinien + Tiefenlinien).
  ctx.strokeStyle = `rgba(${rgb}, 0.14)`
  ctx.lineWidth = 1
  ctx.beginPath()

  // Seitenlinien folgen Bogen/Winkel als Polygon.
  const gridSteps = 12

  for (const side of [-1, 1]) {
    for (let step = 0; step <= gridSteps; step++) {
      const point = depthPoint(step / gridSteps)
      const x = point.x + side * point.half

      if (step === 0) {
        ctx.moveTo(x, point.y)
      } else {
        ctx.lineTo(x, point.y)
      }
    }
  }

  if (stereo) {
    // Zwei Innenlinien lassen eine sichtbare Mittel-Gasse zwischen L und R.
    for (const side of [-1, 1]) {
      for (let step = 0; step <= gridSteps; step++) {
        const point = depthPoint(step / gridSteps)
        const x = point.x + side * point.half * 0.07

        if (step === 0) {
          ctx.moveTo(x, point.y)
        } else {
          ctx.lineTo(x, point.y)
        }
      }
    }
  }

  for (let line = 1; line <= 3; line++) {
    const point = depthPoint(line / 4)

    if (stereo) {
      const innerGap = point.half * 0.07

      ctx.moveTo(point.x - point.half, point.y)
      ctx.lineTo(point.x - innerGap, point.y)
      ctx.moveTo(point.x + innerGap, point.y)
      ctx.lineTo(point.x + point.half, point.y)
    } else {
      ctx.moveTo(point.x - point.half, point.y)
      ctx.lineTo(point.x + point.half, point.y)
    }
  }

  ctx.stroke()

  const paintRidge = (
    bands,
    startX,
    endX,
    baseY,
    amplitude,
    style,
    alphaFill,
    alphaStroke,
    lineWidth,
    glow
  ) => {
    const last = bands.length - 1

    if (fillRidges) {
      ctx.beginPath()
      ctx.moveTo(startX, baseY)

      for (let i = 0; i < bands.length; i++) {
        const x = startX + (endX - startX) * (i / last)
        const boosted = Math.min(255, bands[i] * gain)
        const value = Math.pow(boosted / 255, 1.15)
        const y = baseY - value * amplitude

        ctx.lineTo(x, y)
      }

      ctx.lineTo(endX, baseY)
      ctx.closePath()
      ctx.fillStyle = style
      ctx.globalAlpha = alphaFill
      ctx.fill()
    }

    ctx.beginPath()

    for (let i = 0; i < bands.length; i++) {
      const x = startX + (endX - startX) * (i / last)
      const boosted = Math.min(255, bands[i] * gain)
      const value = Math.pow(boosted / 255, 1.15)
      const y = baseY - value * amplitude

      if (i === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }

    ctx.strokeStyle = style
    ctx.globalAlpha = alphaStroke
    ctx.lineWidth = lineWidth

    if (glow) {
      ctx.shadowColor = `rgba(${rgb}, 0.55)`
      ctx.shadowBlur = 8
    } else {
      ctx.shadowBlur = 0
    }

    ctx.stroke()
    ctx.globalAlpha = 1
  }

  const overlayStrength = landscapeOverlay.value / 100

  // Von hinten nach vorne zeichnen (neueste Schicht liegt vorne fest).
  for (let index = perspectiveSlices.length - 1; index >= 0; index--) {
    const slice = perspectiveSlices[index]
    const depth = index / Math.max(1, maxSlices - 1)
    const point = depthPoint(depth)
    const baseY = point.y
    const half = point.half
    const sliceCenterX = point.x
    const amplitude = amplitudeFront * (1 - 0.45 * point.projected)
    const fade = Math.pow(
      Math.max(0, 1 - depth * 0.92),
      1.35 * fadeStrength
    )
    const alphaStroke = Math.min(1, fade * 0.95 * overlayStrength)
    const alphaFill = Math.min(1, fade * 0.26 * overlayStrength)
    const glow = index === 0

    if (alphaStroke < 0.02) {
      continue
    }

    const style = createRidgeStyle(baseY, amplitude)

    if (stereo && slice && slice.left && slice.right) {
      // Links/rechts = linker/rechter Kanal, getrennt durch eine Mittel-Gasse;
      // tiefe Frequenzen liegen innen und spiegeln nach außen.
      const innerGap = half * 0.07

      paintRidge(
        slice.left,
        sliceCenterX - innerGap,
        sliceCenterX - half,
        baseY,
        amplitude,
        style,
        alphaFill,
        alphaStroke,
        glow ? 1.8 : 1.1,
        glow
      )
      paintRidge(
        slice.right,
        sliceCenterX + innerGap,
        sliceCenterX + half,
        baseY,
        amplitude,
        style,
        alphaFill,
        alphaStroke,
        glow ? 1.8 : 1.1,
        glow
      )
    } else {
      paintRidge(
        slice,
        sliceCenterX - half,
        sliceCenterX + half,
        baseY,
        amplitude,
        style,
        alphaFill,
        alphaStroke,
        glow ? 1.8 : 1.1,
        glow
      )
    }
  }

  ctx.restore()

  drawVisualEffects(
    ctx,
    waveformCanvasEl.value,
    width,
    height,
    now
  )

  if (waveformViewMode.value === 'surfer') {
    drawSurferAudioLayers(ctx, {
      width,
      height,
      slice: perspectiveSlices[0],
      stereo,
      gain,
      centerX,
      frontY,
      frontHalf,
      amplitudeFront
    })

    drawWaveSurfer(ctx, {
      width,
      height,
      now,
      palette: perspectivePalette,
      slice: perspectiveSlices[0],
      stereo,
      gain,
      centerX,
      frontY,
      frontHalf,
      amplitudeFront
    })
  }
}

function drawSurferAudioLayers(ctx, {
  width,
  height,
  slice,
  stereo,
  gain,
  centerX,
  frontY,
  frontHalf,
  amplitudeFront
}) {
  if (!slice || width <= 0 || height <= 0) {
    return
  }

  const showLive = surferLayerLive.value
  const showBase = surferLayerBase.value
  const showDifference = surferLayerDifference.value

  if (!showLive && !showBase && !showDifference) {
    return
  }

  const bands = WAVEFORM_PERSPECTIVE_BANDS
  const stereoSlice = stereo && slice.left && slice.right
  const hasBase = stereoSlice
    ? Boolean(slice.baseLeft && slice.baseRight)
    : Boolean(slice.baseBands)
  const liveValues = new Float32Array(bands)
  const baseValues = new Float32Array(bands)
  const differenceValues = new Float32Array(bands)

  for (let i = 0; i < bands; i++) {
    const live = stereoSlice
      ? ((slice.left[i] || 0) + (slice.right[i] || 0)) / 2
      : (slice[i] || 0)
    const base = stereoSlice && hasBase
      ? ((slice.baseLeft[i] || 0) + (slice.baseRight[i] || 0)) / 2
      : (!stereoSlice && hasBase ? (slice.baseBands[i] || 0) : live)

    liveValues[i] = live
    baseValues[i] = base
    differenceValues[i] = Math.min(255, Math.abs(live - base) * 1.5)
  }

  const xFor = index => (
    centerX - frontHalf + (index / (bands - 1)) * frontHalf * 2
  )
  const yFor = value => {
    const boosted = Math.min(255, value * gain)
    const normalized = Math.pow(boosted / 255, 1.15)

    return frontY - normalized * amplitudeFront
  }
  const traceCurve = values => {
    ctx.beginPath()

    for (let i = 0; i < bands; i++) {
      const x = xFor(i)
      const y = yFor(values[i])

      if (i === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }
  }

  ctx.save()
  ctx.globalAlpha = Math.min(
    1,
    Math.max(0.1, Number(surferLayerOpacity.value) / 100)
  )
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'

  if (showDifference) {
    ctx.save()
    ctx.beginPath()
    ctx.moveTo(xFor(0), frontY)

    for (let i = 0; i < bands; i++) {
      ctx.lineTo(xFor(i), yFor(differenceValues[i]))
    }

    ctx.lineTo(xFor(bands - 1), frontY)
    ctx.closePath()
    ctx.fillStyle = 'rgba(255, 180, 60, 0.16)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 190, 80, 0.95)'
    ctx.lineWidth = 1.6
    ctx.shadowColor = 'rgba(255, 170, 40, 0.6)'
    ctx.shadowBlur = 6
    traceCurve(differenceValues)
    ctx.stroke()
    ctx.restore()
  }

  if (showBase) {
    ctx.save()
    ctx.setLineDash([4, 3])
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)'
    ctx.lineWidth = 1.2
    traceCurve(baseValues)
    ctx.stroke()
    ctx.restore()
  }

  if (showLive) {
    ctx.save()
    ctx.strokeStyle = 'rgba(120, 235, 255, 0.95)'
    ctx.lineWidth = 1.9
    ctx.shadowColor = 'rgba(90, 200, 255, 0.55)'
    ctx.shadowBlur = 6
    traceCurve(liveValues)
    ctx.stroke()
    ctx.restore()
  }

  ctx.restore()
}

function drawSurferHud(ctx, width, height) {
  if (width < 180 || height < 36) {
    return
  }

  const mode = surferGameMode.value
  let line1
  let line2

  if (mode !== 'surfer') {
    const formatLevel = value => {
      const percent = Math.round((Number(value) || 0) * 100)

      return `${percent >= 0 ? '+' : ''}${percent}%`
    }
    const label = mode === 'eq-fixed' ? 'EQ FIX' : 'EQ'

    line1 = (
      `${label}  L ${formatLevel(surferEqLevels[0])} · ` +
      `M ${formatLevel(surferEqLevels[1])} · ` +
      `H ${formatLevel(surferEqLevels[2])}`
    )
    line2 = 'Q/A Low · W/S Mid · E/D High · F Full'
  } else if (reverbMode.value) {
    const delayMs = Math.round(
      (Number(surferReverbDelay.value) || 0) +
      Math.max(0, surferReverbDelayLevel) * 250
    )

    line1 = (
      `Reverb ON  Delay ${delayMs} ms  R Mode Off`
    )
    line2 = (
      `Space Delay Boost  Bounce ${Number(surferBounceBack.value).toFixed(2)}×  F Full`
    )
  } else {
    const targetRate = Math.round(
      canvasFps.value * getHistorySpeedFactor() * surferTempo
    )

    line1 = (
      `W/↑ S/↓  Tempo ${surferTempo.toFixed(2)}×  (${targetRate}/s)`
    )
    line2 = (
      `A/← D/→ Freq ${Math.round(surferActiveRatio * 100)}% · ` +
      `Space Jump · F Full`
    )
  }

  ctx.save()
  ctx.font = '600 9px system-ui, -apple-system, "Segoe UI", sans-serif'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'

  const boxWidth = Math.min(
    width - 12,
    Math.max(ctx.measureText(line1).width, ctx.measureText(line2).width) + 12
  )

  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)'
  ctx.fillRect(6, 6, boxWidth, 24)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)'
  ctx.fillText(line1, 12, 9)
  ctx.fillText(line2, 12, 19)
  ctx.restore()
}

function animateSurferSprite(state, target, targetAngle, now, smoothing, trailAmount) {
  const previousAt = state?.lastAt ?? now
  const dt = Math.min(50, Math.max(0, now - previousAt))
  const tau = 4 + Math.pow(smoothing, 2) * 600
  const blend = 1 - Math.exp(-dt / tau)

  if (!state) {
    state = {
      x: target.x,
      y: target.y,
      angle: targetAngle,
      trail: [],
      lastAt: now
    }
  }

  state.lastAt = now
  state.x += (target.x - state.x) * blend
  state.y += (target.y - state.y) * blend
  state.angle += (targetAngle - state.angle) * blend

  const maxTrail = Math.max(2, Math.round(3 + trailAmount * 13))

  state.trail.push({x: state.x, y: state.y})

  while (state.trail.length > maxTrail) {
    state.trail.shift()
  }

  return state
}

function renderWaveSurfer(payload) {
  const component = waveSurferEl.value

  if (!component?.render) {
    return
  }

  component.render({
    ...payload,
    dpr: (typeof window !== 'undefined' && window.devicePixelRatio) || 1
  })
}

function drawWaveSurfer(ctx, {
  width,
  height,
  now,
  palette,
  slice,
  stereo,
  gain,
  centerX,
  frontY,
  frontHalf,
  amplitudeFront
}) {
  if (!surferShow.value) {
    surferState = null
    surferEqStates = [null, null, null]
    waveSurferEl.value?.clear?.()
    return
  }

  if (!slice) {
    waveSurferEl.value?.clear?.()
    return
  }

  const bands = WAVEFORM_PERSPECTIVE_BANDS
  const stereoSlice = stereo && slice.left && slice.right
  const gameMode = surferGameMode.value
  const smoothing = surferSmoothing.value / 100
  const trailAmount = surferTrail.value / 100
  const style = surferStyle.value
  const sizeScale = surferSize.value
  const baseRgb = palette.mode === 'spectro'
    ? resolveHeatColor(0.86)
    : palette.gradientEnds
      ? palette.gradientEnds[1]
      : palette.accentRgb
  const colors = {
    glow: palette.accentRgb,
    board: mixRgb(baseRgb, [255, 255, 255], 0.45),
    trail: mixRgb(baseRgb, [255, 255, 255], 0.2)
  }
  const jumpHopScale = surferJumpHop.value / 100
  const valueForBand = index => {
    const safeIndex = Math.max(0, Math.min(bands - 1, index))

    if (stereoSlice) {
      return (
        ((slice.left[safeIndex] || 0) + (slice.right[safeIndex] || 0)) / 2
      )
    }

    return slice[safeIndex] || 0
  }
  const yFromValue = value => {
    const boosted = Math.min(255, value * gain)
    const normalized = Math.pow(boosted / 255, 1.15)

    return frontY - normalized * amplitudeFront
  }
  const pointForIndex = index => {
    const safeIndex = Math.max(0, Math.min(bands - 1, index))
    const ratio = safeIndex / (bands - 1)

    return {
      x: centerX - frontHalf + ratio * frontHalf * 2,
      y: yFromValue(valueForBand(safeIndex))
    }
  }
  const angleForIndex = index => {
    const previous = pointForIndex(index - 1)
    const next = pointForIndex(index + 1)

    return Math.max(
      -0.9,
      Math.min(0.9, Math.atan2(next.y - previous.y, next.x - previous.x) || 0)
    )
  }

  if (gameMode !== 'surfer') {
    const ratios = [0.2, 0.5, 0.8]
    const sprites = []

    for (let index = 0; index < ratios.length; index++) {
      const bandIndex = Math.round(ratios[index] * (bands - 1))
      const target = pointForIndex(bandIndex)
      const targetAngle = angleForIndex(bandIndex)

      surferEqStates[index] = animateSurferSprite(
        surferEqStates[index],
        target,
        targetAngle,
        now,
        smoothing,
        trailAmount
      )

      sprites.push({
        state: surferEqStates[index],
        jumpEnvelope: 0,
        jumpProgress: 1,
        showJumpRing: false
      })
    }

    renderWaveSurfer({
      width,
      height,
      style,
      trailAmount,
      sizeScale,
      jumpHopScale,
      colors,
      sprites
    })
    drawSurferHud(ctx, width, height)
    return
  }

  const positionMode = surferPosition.value
  const positionOffset = positionMode === 'left'
    ? -0.25
    : positionMode === 'right'
      ? 0.25
      : 0
  const effectiveRatio = Math.max(
    0.05,
    Math.min(0.95, surferBandRatio + positionOffset)
  )

  surferActiveRatio = effectiveRatio

  const bandIndex = Math.round(effectiveRatio * (bands - 1))
  let target
  let targetAngle

  if (stereoSlice) {
    if (positionMode === 'left' || positionMode === 'right') {
      const side = positionMode === 'left' ? -1 : 1
      const channel = side < 0 ? slice.left : slice.right
      const laneRatio = 0.56
      const x = centerX + side * laneRatio * frontHalf
      const channelValue = index => (
        channel[Math.max(0, Math.min(bands - 1, index))] || 0
      )
      const previousIndex = Math.max(0, bandIndex - 1)
      const nextIndex = Math.min(bands - 1, bandIndex + 1)
      const previousX = centerX + side * (previousIndex / (bands - 1)) * frontHalf
      const nextX = centerX + side * (nextIndex / (bands - 1)) * frontHalf

      target = {
        x,
        y: yFromValue(channelValue(bandIndex))
      }
      targetAngle = Math.max(
        -0.9,
        Math.min(
          0.9,
          Math.atan2(
            channelValue(nextIndex) - channelValue(previousIndex),
            nextX - previousX
          ) || 0
        )
      )
    } else {
      // Auto/Center im L/R-Modus: Surfer surft exakt mittig zwischen L und R.
      target = {
        x: centerX,
        y: yFromValue(valueForBand(bandIndex))
      }
      targetAngle = 0
    }
  } else {
    target = pointForIndex(bandIndex)
    targetAngle = angleForIndex(bandIndex)
  }

  surferState = animateSurferSprite(
    surferState,
    target,
    targetAngle,
    now,
    smoothing,
    trailAmount
  )

  const jumpDuration = Math.max(100, surferJumpDuration.value)
  const jumpAttackMs = Math.max(5, surferJumpAttack.value)
  const jumpFalloff = Math.max(0.1, surferJumpFalloff.value)
  const jumpStrengthScale = Math.min(2, surferJumpStrength.value / 100)
  let jumpAge = Infinity

  for (const pulse of surferJumpPulses) {
    const age = now - pulse.startedAt

    if (age >= 0 && age < jumpDuration && age < jumpAge) {
      jumpAge = age
    }
  }

  const jumpActive = Number.isFinite(jumpAge)
  const jumpProgress = jumpActive
    ? Math.min(1, jumpAge / jumpDuration)
    : 1
  const jumpEnvelope = jumpActive
    ? (1 - Math.exp(-jumpAge / jumpAttackMs)) *
      Math.pow(1 - jumpProgress, jumpFalloff) *
      jumpStrengthScale
    : 0

  renderWaveSurfer({
    width,
    height,
    style,
    trailAmount,
    sizeScale,
    jumpHopScale,
    colors,
    sprites: [{
      state: surferState,
      jumpEnvelope,
      jumpProgress,
      showJumpRing: surferJumpRing.value
    }]
  })
  drawSurferHud(ctx, width, height)
}

function applyGlowEffect(ctx, canvas, intensity) {
  if (!canvas || typeof document === 'undefined' || intensity <= 0) {
    return
  }

  if (!effectCopyCanvas) {
    effectCopyCanvas = document.createElement('canvas')
    effectCopyCtx = effectCopyCanvas.getContext('2d')
  }

  if (!effectCopyCtx) {
    return
  }

  if (
    effectCopyCanvas.width !== canvas.width ||
    effectCopyCanvas.height !== canvas.height
  ) {
    effectCopyCanvas.width = canvas.width
    effectCopyCanvas.height = canvas.height
  }

  effectCopyCtx.setTransform(1, 0, 0, 1, 0, 0)
  effectCopyCtx.clearRect(0, 0, effectCopyCanvas.width, effectCopyCanvas.height)
  effectCopyCtx.drawImage(canvas, 0, 0)

  const ratio = Math.min(1, Math.max(0, intensity / 100))

  ctx.save()
  ctx.setTransform(1, 0, 0, 1, 0, 0)
  ctx.globalCompositeOperation = 'lighter'
  ctx.globalAlpha = 0.25 + ratio * 0.35
  ctx.filter = `blur(${(2 + ratio * 6).toFixed(1)}px)`
  ctx.drawImage(effectCopyCanvas, 0, 0)
  ctx.restore()
}

function drawSparkleParticles(ctx, width, height, now, intensity) {
  if (intensity <= 0 || width <= 0 || height <= 0) {
    return
  }

  if (!sparkleLastUpdate) {
    sparkleLastUpdate = now
  }

  const delta = Math.min(50, Math.max(0, now - sparkleLastUpdate))

  sparkleLastUpdate = now

  const ratio = Math.min(1, Math.max(0, intensity / 100))
  const maxParticles = Math.round(18 + ratio * 70)
  const spawnEvery = Math.max(24, 140 - ratio * 100)

  if (now - sparkleLastSpawn >= spawnEvery) {
    sparkleLastSpawn = now

    const count = 1 + (Math.random() < ratio * 0.6 ? 1 : 0)

    for (
      let i = 0;
      i < count && sparkleParticles.length < maxParticles;
      i++
    ) {
      sparkleParticles.push({
        x: Math.random() * width,
        y: height * (0.2 + Math.random() * 0.8),
        vx: (Math.random() - 0.5) * 14 * ratio,
        vy: -(8 + Math.random() * 22) * ratio,
        age: 0,
        life: 500 + Math.random() * 900,
        size: 0.8 + Math.random() * 1.8,
        angle: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 2.4,
        fragment: Math.random() < 0.45
      })
    }
  }

  const dt = delta / 1000

  for (let i = sparkleParticles.length - 1; i >= 0; i--) {
    const particle = sparkleParticles[i]

    particle.age += delta

    if (particle.age >= particle.life) {
      sparkleParticles.splice(i, 1)
      continue
    }

    particle.x += particle.vx * dt
    particle.y += particle.vy * dt
    particle.angle += particle.spin * dt
  }

  const palette = resolveGraphPalette('primary', waveformColor)
  let sparkleRgb = palette.mode === 'spectro'
    ? resolveHeatColor(0.78)
    : palette.accentRgb

  sparkleRgb = mixRgb(sparkleRgb, [255, 255, 255], 0.35)

  const color = rgbCss(sparkleRgb)

  ctx.save()

  for (const particle of sparkleParticles) {
    const progress = Math.min(1, particle.age / particle.life)
    const fade = Math.sin(Math.PI * progress)

    ctx.globalAlpha = fade * (0.45 + ratio * 0.45)

    if (particle.fragment) {
      const halfLength = particle.size * 2.4
      const dx = Math.cos(particle.angle) * halfLength
      const dy = Math.sin(particle.angle) * halfLength

      ctx.strokeStyle = color
      ctx.lineWidth = Math.max(0.7, particle.size * 0.7)
      ctx.beginPath()
      ctx.moveTo(particle.x - dx, particle.y - dy)
      ctx.lineTo(particle.x + dx, particle.y + dy)
      ctx.stroke()
    } else {
      ctx.fillStyle = color
      ctx.beginPath()
      ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2)
      ctx.fill()
    }
  }

  ctx.restore()
}

function drawVisualEffects(ctx, canvas, width, height, now) {
  const intensity = effectIntensity.value
  const glow = effectGlow.value
  const sparkles = effectSparkles.value

  if (!glow && !sparkles) {
    if (sparkleParticles.length) {
      sparkleParticles = []
    }

    sparkleLastUpdate = 0
    sparkleLastSpawn = 0
    return
  }

  if (glow && intensity > 0) {
    applyGlowEffect(ctx, canvas, intensity)
  }

  if (sparkles && intensity > 0) {
    drawSparkleParticles(ctx, width, height, now, intensity)
  } else if (sparkleParticles.length) {
    sparkleParticles = []
    sparkleLastUpdate = 0
    sparkleLastSpawn = 0
  }
}

function buildLivePalette(ctx, height, canvasColor) {
  const palette = resolveGraphPalette('primary', canvasColor)
  let style = rgbCss(palette.accentRgb)

  if (palette.mode === 'spectro') {
    style = createVerticalGradient(
      ctx,
      0,
      height,
      WAVEFORM_HEAT_STOPS.map(stop => [stop.at, stop.color])
    )
  } else if (palette.gradientEnds) {
    style = createVerticalGradient(
      ctx,
      0,
      height,
      [
        [0, palette.gradientEnds[0]],
        [1, palette.gradientEnds[1]]
      ]
    )
  }

  return {
    ...palette,
    style,
    accentCss: rgbCss(palette.accentRgb)
  }
}

function liveBarColor(palette, normalized) {
  if (palette.mode === 'spectro') {
    return rgbCss(resolveHeatColor(Math.pow(normalized, 0.8)))
  }

  if (palette.gradientEnds) {
    return rgbCss(
      mixRgb(palette.gradientEnds[0], palette.gradientEnds[1], normalized)
    )
  }

  return rgbCss(palette.accentRgb)
}

function drawLineWaveform(
  ctx,
  buffer,
  width,
  height,
  palette,
  gain = 1,
  lineWidth = 1.6,
  glow = true
) {
  const half = height / 2

  ctx.save()
  ctx.lineWidth = lineWidth
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.strokeStyle = palette.style
  ctx.shadowColor = palette.accentCss
  ctx.shadowBlur = glow ? 6 : 0
  ctx.beginPath()

  for (let i = 0; i < buffer.length; i++) {
    const x = (i / (buffer.length - 1)) * width
    const amplitude = Math.max(
      -1,
      Math.min(1, ((buffer[i] - 128) / 128) * gain)
    )
    const y = half - amplitude * half * 0.88

    if (i === 0) {
      ctx.moveTo(x, y)
    } else {
      ctx.lineTo(x, y)
    }
  }

  ctx.stroke()
  ctx.restore()
}

function drawMirrorWaveform(
  ctx,
  buffer,
  width,
  height,
  palette,
  gain = 1,
  lineWidth = 1.2,
  glow = true
) {
  const half = height / 2
  const amplitude = i => Math.max(
    -1,
    Math.min(1, ((buffer[i] - 128) / 128) * gain)
  ) * half * 0.9

  ctx.save()
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.lineWidth = lineWidth * 0.85

  // Gefüllte, um die Mittellinie gespiegelte Fläche.
  ctx.fillStyle = palette.style
  ctx.globalAlpha = 0.22
  ctx.beginPath()

  for (let i = 0; i < buffer.length; i++) {
    const x = (i / (buffer.length - 1)) * width
    const y = half - amplitude(i)

    if (i === 0) {
      ctx.moveTo(x, y)
    } else {
      ctx.lineTo(x, y)
    }
  }

  for (let i = buffer.length - 1; i >= 0; i--) {
    const x = (i / (buffer.length - 1)) * width
    ctx.lineTo(x, half + amplitude(i))
  }

  ctx.closePath()
  ctx.fill()

  // Ober- und Unterkante als klare Linien.
  ctx.globalAlpha = 0.9
  ctx.strokeStyle = palette.style
  ctx.shadowColor = palette.accentCss
  ctx.shadowBlur = glow ? 4 : 0

  for (const direction of [-1, 1]) {
    ctx.beginPath()

    for (let i = 0; i < buffer.length; i++) {
      const x = (i / (buffer.length - 1)) * width
      const y = half + direction * amplitude(i)

      if (i === 0) {
        ctx.moveTo(x, y)
      } else {
        ctx.lineTo(x, y)
      }
    }

    ctx.stroke()
  }

  ctx.restore()
}

function drawBarsWaveform(
  ctx,
  data,
  width,
  height,
  palette,
  gain = 1,
  glow = true
) {
  const bars = 32
  const gap = 2
  const barWidth = Math.max(1, (width - gap * (bars - 1)) / bars)

  ctx.save()
  ctx.shadowBlur = glow ? 4 : 0
  ctx.globalAlpha = 0.9

  let previousBin = 0

  for (let i = 0; i < bars; i++) {
    const nextBin = Math.max(
      previousBin + 1,
      Math.floor(Math.pow((i + 1) / bars, 1.8) * data.length)
    )
    let peak = 0

    for (let bin = previousBin; bin < nextBin && bin < data.length; bin++) {
      if (data[bin] > peak) {
        peak = data[bin]
      }
    }

    previousBin = Math.min(data.length, nextBin)

    const normalized = Math.min(255, peak * gain) / 255
    const ratio = Math.pow(normalized, 1.2)
    const barHeight = Math.max(2, ratio * (height - 4))
    const x = i * (barWidth + gap)
    const y = height - barHeight
    const barColor = liveBarColor(palette, normalized)

    ctx.fillStyle = barColor
    ctx.shadowColor = barColor
    ctx.beginPath()
    ctx.moveTo(x, height)
    ctx.lineTo(x, y + 2)
    ctx.quadraticCurveTo(x, y, x + 2, y)
    ctx.lineTo(x + barWidth - 2, y)
    ctx.quadraticCurveTo(x + barWidth, y, x + barWidth, y + 2)
    ctx.lineTo(x + barWidth, height)
    ctx.closePath()
    ctx.fill()
  }

  ctx.restore()
}

function drawPulseWaveform(
  ctx,
  buffer,
  width,
  height,
  palette,
  gain = 1,
  lineWidth = 1,
  glow = true
) {
  const half = height / 2
  const step = Math.max(1, Math.floor(buffer.length / 64))

  ctx.save()
  ctx.strokeStyle = palette.style
  ctx.fillStyle = palette.style
  ctx.lineWidth = lineWidth
  ctx.globalAlpha = 0.28
  ctx.beginPath()

  for (let i = 0; i < buffer.length; i += step) {
    const x = (i / (buffer.length - 1)) * width
    const amplitude = Math.max(
      -1,
      Math.min(1, ((buffer[i] - 128) / 128) * gain)
    )
    const y = half - amplitude * half * 0.85

    if (i === 0) {
      ctx.moveTo(x, y)
    } else {
      ctx.lineTo(x, y)
    }
  }

  ctx.stroke()

  ctx.globalAlpha = 0.95
  ctx.shadowColor = palette.accentCss
  ctx.shadowBlur = glow ? 4 : 0

  for (let i = 0; i < buffer.length; i += step) {
    const x = (i / (buffer.length - 1)) * width
    const amplitude = Math.max(
      -1,
      Math.min(1, ((buffer[i] - 128) / 128) * gain)
    )
    const y = half - amplitude * half * 0.85
    const radius = 1 + Math.abs(amplitude) * 2.2

    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
  }

  ctx.restore()
}

function drawWaveformFrame() {
  const canvas = waveformCanvasEl.value
  const analyser = linkedVideoActive.value
    ? getLinkedAnalyser()
    : waveformAnalyser

  if (!canvas || !analyser) {
    return
  }

  const ctx = canvas.getContext('2d')

  if (!ctx) {
    return
  }

  const dpr = window.devicePixelRatio || 1
  const width = canvas.clientWidth || 280
  const height = canvas.clientHeight || 48
  const pixelWidth = Math.max(1, Math.round(width * dpr))
  const pixelHeight = Math.max(1, Math.round(height * dpr))

  if (canvas.width !== pixelWidth) {
    canvas.width = pixelWidth
  }

  if (canvas.height !== pixelHeight) {
    canvas.height = pixelHeight
  }

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, width, height)

  if (waveformViewMode.value === 'live') {
    const smoothing = liveSmoothing.value ? 0.75 : 0

    if (analyser.smoothingTimeConstant !== smoothing) {
      analyser.smoothingTimeConstant = smoothing
    }
  }

  const largeCanvas = (
    width >= WAVEFORM_AXIS_MIN_WIDTH ||
    height >= WAVEFORM_AXIS_MIN_HEIGHT
  )

  if (waveformCanvasLarge.value !== largeCanvas) {
    waveformCanvasLarge.value = largeCanvas
  }

  if (!waveformColor) {
    waveformColor = getComputedStyle(canvas).color || '#ffffff'
  }

  if (waveformViewMode.value === 'history') {
    drawHistoryWaveform(ctx, analyser, width, height, waveformColor)
    return
  }

  if (
    waveformViewMode.value === 'perspective' ||
    waveformViewMode.value === 'surfer'
  ) {
    drawPerspectiveWaveform(ctx, analyser, width, height, waveformColor)
    return
  }

  const now = performance.now()
  const liveInterval = 1000 / Math.max(1, canvasFps.value)
  const timeSize = analyser.fftSize
  const frequencySize = analyser.frequencyBinCount

  if (!liveTimeSnapshot || liveTimeSnapshot.length !== timeSize) {
    liveTimeSnapshot = new Uint8Array(timeSize)
  }

  if (
    !liveFrequencySnapshot ||
    liveFrequencySnapshot.length !== frequencySize
  ) {
    liveFrequencySnapshot = new Uint8Array(frequencySize)
  }

  if (liveSnapshotAt === 0) {
    liveSnapshotAt = now - liveInterval
  }

  if (now - liveSnapshotAt >= liveInterval - 2) {
    liveSnapshotAt = now
    analyser.getByteTimeDomainData(liveTimeSnapshot)
    analyser.getByteFrequencyData(liveFrequencySnapshot)
    recordWaveformRate(1, 'live')
  }

  updateWaveformRateDisplay(now, 'live')

  const gain = liveGain.value
  const lineWidth = liveLineWidth.value
  const glow = liveGlow.value
  const livePalette = buildLivePalette(ctx, height, waveformColor)

  ctx.filter = graphFilterCss.value

  switch (waveformModel.value) {
    case 'mirror':
      drawMirrorWaveform(
        ctx,
        liveTimeSnapshot,
        width,
        height,
        livePalette,
        gain,
        lineWidth,
        glow
      )
      break
    case 'bars':
      drawBarsWaveform(
        ctx,
        liveFrequencySnapshot,
        width,
        height,
        livePalette,
        gain,
        glow
      )
      break
    case 'pulse':
      drawPulseWaveform(
        ctx,
        liveTimeSnapshot,
        width,
        height,
        livePalette,
        gain,
        lineWidth,
        glow
      )
      break
    default:
      drawLineWaveform(
        ctx,
        liveTimeSnapshot,
        width,
        height,
        livePalette,
        gain,
        lineWidth,
        glow
      )
  }

  ctx.filter = 'none'

  drawVisualEffects(
    ctx,
    canvas,
    width,
    height,
    performance.now()
  )
}

function startWaveformDrawing() {
  if (waveformFrame !== null || !timelineTuneOpen.value || !djMode.value) {
    return
  }

  const tick = () => {
    waveformFrame = null

    if (!timelineTuneOpen.value || !djMode.value) {
      return
    }

    positionTimelineTune()
    const frameNow = performance.now()

    // Audio-Fehler dürfen die Zeichen-Schleife nicht beenden (sonst bleibt
    // auch das Spektrum/Surfer-Canvas stehen).
    try {
      updateSurferHeldBoost(frameNow)
      updateSurferReverbDelay(frameNow)
      updateLiveAudioEffects(frameNow)
    } catch {
      // Audio-Update überspringen; Canvas zeichnet weiter.
    }

    // Canvas zeichnet in rAF (flüssige Oberfläche); die FPS-Einstellung steuert
    // die ausgesendeten Etappen. Nur die Landschafts-Ansichten C/D können
    // optional über die Paint-Rate gedrosselt werden (Emission holt per
    // Multi-Step nach). Im Surfer skaliert W/S zusätzlich die Paint-Rate:
    // niedriger Speed = weniger Frames/Etappen, hoher Speed = feinere Abtastung.
    const isLandscape = (
      waveformViewMode.value === 'perspective' ||
      waveformViewMode.value === 'surfer'
    )
    const isSurfer = waveformViewMode.value === 'surfer'
    const paintRate = isLandscape
      ? landscapePaintRate.value * (isSurfer ? surferTempo : 1)
      : 60
    const paintInterval = paintRate >= 60 ? 0 : 1000 / Math.max(1, paintRate)
    const timestamp = performance.now()

    if (
      paintInterval === 0 ||
      waveformLastPaintAt === 0 ||
      timestamp - waveformLastPaintAt >= paintInterval - 2
    ) {
      waveformLastPaintAt = timestamp
      drawWaveformFrame()
    }

    waveformFrame = requestAnimationFrame(tick)
  }

  waveformFrame = requestAnimationFrame(tick)
}

function ensureWaveformAnalyser() {
  if (!timelineTuneOpen.value || !djMode.value) {
    return false
  }

  const audio = getAudioElement?.()

  if (!audio) {
    return false
  }

  if (waveformAnalyser && waveformSourceAudio === audio) {
    if (!waveformLeftAnalyser || !waveformRightAnalyser) {
      try {
        createWaveformStereoBranch()
      } catch {
        // Stereo-Zweig optional; Mono-Visualizer bleibt nutzbar.
      }
    }

    if (waveformAudioContext?.state === 'running') {
      return true
    }

    waveformAudioContext?.resume?.().catch(() => {})
    return false
  }

  const AudioContextCtor = window.AudioContext || window.webkitAudioContext

  if (!AudioContextCtor) {
    return false
  }

  if (!waveformAudioContext) {
    try {
      waveformAudioContext = new AudioContextCtor()
      waveformAudioContext.addEventListener(
        'statechange',
        handleWaveformContextStateChange
      )
    } catch {
      waveformAudioContext = null
      return false
    }
  }

  if (waveformAudioContext.state !== 'running') {
    waveformAudioContext.resume?.().catch(() => {})
    return false
  }

  try {
    waveformSource = waveformAudioContext.createMediaElementSource(audio)
    waveformAnalyser = waveformAudioContext.createAnalyser()
    waveformAnalyser.fftSize = 256
    waveformAnalyser.smoothingTimeConstant = 0.75

    let graph = null

    try {
      graph = connectLiveAudioGraph(
        waveformAudioContext,
        waveformSource,
        waveformAnalyser
      )
    } catch {
      graph = null
    }

    if (!graph) {
      waveformSource.connect(waveformAnalyser)
      waveformAnalyser.connect(waveformAudioContext.destination)
    }

    liveAudioGraph = graph
    createWaveformStereoBranch()
    waveformSourceAudio = audio
    updateLiveAudioEffects(performance.now())
  } catch {
    // Element bereits anderweitig verbunden oder API-Fehler: Waveform
    // bleibt aus, Audio läuft unverändert weiter.
    waveformSource = null
    waveformAnalyser = null
    waveformLeftAnalyser = null
    waveformRightAnalyser = null
    waveformStereoGain = null
    waveformSourceAudio = null
    liveAudioGraph = null
    liveAudioParamTargets.clear()
    clearReverbImpulseSchedule()
    return false
  }

  return true
}

function createOverdriveCurve(amount) {
  const samples = 1024
  const curve = new Float32Array(samples)
  const normalized = Math.min(1, Math.max(0, Number(amount) || 0))

  for (let i = 0; i < samples; i++) {
    const x = (i / (samples - 1)) * 2 - 1

    if (normalized <= 0.001) {
      curve[i] = x
      continue
    }

    const drive = 1 + normalized * 18
    const shaped = Math.tanh(x * drive) / Math.tanh(drive)

    curve[i] = x * (1 - normalized) + shaped * normalized
  }

  return curve
}

function createLiveAudioGraph(context) {
  if (
    !context?.createBiquadFilter ||
    !context.createGain ||
    !context.createDynamicsCompressor ||
    !context.createWaveShaper
  ) {
    return null
  }

  const lowShelf = context.createBiquadFilter()
  const midPeak = context.createBiquadFilter()
  const highShelf = context.createBiquadFilter()
  const surferPeak = context.createBiquadFilter()
  const shaper = context.createWaveShaper()
  const limiter = context.createDynamicsCompressor()
  const outputGain = context.createGain()
  const dryGain = context.createGain()
  const wetGain = context.createGain()
  const mixBus = context.createGain()
  const reverbSendGain = context.createGain()
  const reverbBand = context.createBiquadFilter()
  const reverbPreDelay = context.createDelay(1.5)
  const reverbConvolver = context.createConvolver()
  const reverbDamping = context.createBiquadFilter()
  const reverbReturnGain = context.createGain()

  lowShelf.type = 'lowshelf'
  lowShelf.frequency.value = 250
  lowShelf.gain.value = 0

  midPeak.type = 'peaking'
  midPeak.frequency.value = 1000
  midPeak.Q.value = 1
  midPeak.gain.value = 0

  highShelf.type = 'highshelf'
  highShelf.frequency.value = 4000
  highShelf.gain.value = 0

  surferPeak.type = 'peaking'
  surferPeak.frequency.value = 1000
  surferPeak.Q.value = 2
  surferPeak.gain.value = 0

  shaper.oversample = 'none'
  shaper.curve = createOverdriveCurve(0)

  limiter.threshold.value = -1
  limiter.knee.value = 0
  limiter.ratio.value = 20
  limiter.attack.value = 0.003
  limiter.release.value = 0.15

  outputGain.gain.value = 1
  dryGain.gain.value = 1
  wetGain.gain.value = 0
  mixBus.gain.value = 1

  reverbSendGain.gain.value = 0
  reverbBand.type = 'bandpass'
  reverbBand.frequency.value = 1000
  reverbBand.Q.value = 2
  reverbBand.gain.value = 0
  reverbPreDelay.delayTime.value = 0.04
  reverbConvolver.normalize = true
  reverbDamping.type = 'lowpass'
  reverbDamping.frequency.value = 6000
  reverbDamping.Q.value = 0.7
  reverbReturnGain.gain.value = 0

  return {
    lowShelf,
    midPeak,
    highShelf,
    surferPeak,
    shaper,
    limiter,
    outputGain,
    dryGain,
    wetGain,
    mixBus,
    reverbSendGain,
    reverbBand,
    reverbPreDelay,
    reverbConvolver,
    reverbDamping,
    reverbReturnGain
  }
}

function connectLiveAudioGraph(context, source, analyser) {
  const graph = createLiveAudioGraph(context)

  if (!graph) {
    return null
  }

  source.connect(graph.dryGain)
  graph.dryGain.connect(graph.mixBus)
  source.connect(graph.lowShelf)
  graph.lowShelf.connect(graph.midPeak)
  graph.midPeak.connect(graph.highShelf)
  graph.highShelf.connect(graph.surferPeak)
  graph.surferPeak.connect(graph.shaper)
  graph.shaper.connect(graph.limiter)
  graph.limiter.connect(graph.outputGain)
  graph.outputGain.connect(graph.wetGain)
  graph.wetGain.connect(graph.mixBus)
  // Paralleler Reverb-Bus (bandbegrenzt aufs Surfer-Band), nur bei aktivem
  // Reverb-Modus per Send/Return-Gain geöffnet.
  graph.outputGain.connect(graph.reverbSendGain)
  graph.reverbSendGain.connect(graph.reverbBand)
  graph.reverbBand.connect(graph.reverbPreDelay)
  graph.reverbPreDelay.connect(graph.reverbConvolver)
  graph.reverbConvolver.connect(graph.reverbDamping)
  graph.reverbDamping.connect(graph.reverbReturnGain)
  graph.reverbReturnGain.connect(graph.mixBus)
  graph.mixBus.connect(analyser)
  analyser.connect(context.destination)
  liveAudioParamTargets.clear()
  liveOverdriveApplied = -1

  return graph
}

function setLiveAudioParam(
  param,
  key,
  value,
  audioTime,
  timeConstant = 0.035,
  epsilon = 0.001
) {
  if (!param) {
    return
  }

  const previous = liveAudioParamTargets.get(key)

  if (previous !== undefined && Math.abs(previous - value) <= epsilon) {
    return
  }

  liveAudioParamTargets.set(key, value)

  try {
    param.setTargetAtTime(value, audioTime, timeConstant)
  } catch {
    try {
      param.value = value
    } catch {
      // AudioParam nicht beschreibbar/Context bereits geschlossen.
    }
  }
}

function createReverbImpulse(context, room, decay, damping) {
  const sampleRate = context.sampleRate || 48000
  const roomNorm = Math.min(1, Math.max(0, Number(room) / 100))
  const decaySeconds = Math.min(12, Math.max(0.2, Number(decay) || 2.5))
  const dampingNorm = Math.min(1, Math.max(0, Number(damping) / 100))
  const duration = Math.min(
    18,
    Math.max(0.25, decaySeconds * (0.45 + roomNorm * 1.55))
  )
  const length = Math.max(1, Math.floor(sampleRate * duration))
  const buffer = context.createBuffer(2, length, sampleRate)
  const smoothing = Math.min(0.97, 0.12 + dampingNorm * 0.85)
  const earlySpan = duration * (0.35 + roomNorm * 1.3)
  const earlyTaps = [0.013, 0.029, 0.047, 0.071]

  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let filtered = 0

    for (let i = 0; i < length; i++) {
      const t = i / length
      const envelope = (
        Math.pow(1 - t, 1.6 + roomNorm * 1.8) *
        Math.exp(-t * 1.8)
      )
      const noise = Math.random() * 2 - 1

      filtered = filtered * smoothing + noise * (1 - smoothing)
      data[i] = filtered * envelope
    }

    for (let index = 0; index < earlyTaps.length; index++) {
      const delay = earlySpan * earlyTaps[index] * (1 + channel * 0.11)
      const position = Math.min(
        length - 1,
        Math.max(0, Math.floor(delay * sampleRate))
      )

      data[position] += (
        (index % 2 === 0 ? 1 : -1) *
        (0.55 / (index + 1))
      )
    }
  }

  return buffer
}

function scheduleReverbImpulse(context, graph) {
  if (!context || !graph) {
    return
  }

  const room = Math.round(Number(surferReverbRoom.value) || 50)
  const decay = Math.round((Number(surferReverbDecay.value) || 2.5) * 10) / 10
  const damping = Math.round(Number(surferReverbDamping.value) || 50)
  const key = `${room}|${decay}|${damping}`

  if (key === reverbIrKey && graph.reverbConvolver.buffer) {
    return
  }

  if (reverbIrTimer !== null) {
    clearTimeout(reverbIrTimer)
  }

  reverbIrTimer = setTimeout(() => {
    reverbIrTimer = null

    if (liveAudioGraph !== graph || waveformAudioContext !== context) {
      return
    }

    try {
      graph.reverbConvolver.buffer = createReverbImpulse(
        context,
        room,
        decay,
        damping
      )
      reverbIrKey = key
    } catch {
      graph.reverbConvolver.buffer = null
    }
  }, 140)
}

function clearReverbImpulseSchedule() {
  if (reverbIrTimer !== null) {
    clearTimeout(reverbIrTimer)
    reverbIrTimer = null
  }

  reverbIrKey = ''
}

function currentSurferJumpEnvelope(now) {
  const duration = Math.max(100, surferJumpDuration.value)
  const attackMs = Math.max(5, surferJumpAttack.value)
  const falloff = Math.max(0.1, surferJumpFalloff.value)
  const strengthScale = Math.min(2, surferJumpStrength.value / 100)
  let total = Math.max(0, surferHoldLevel)

  for (const pulse of surferJumpPulses) {
    const age = now - pulse.startedAt

    if (age < 0 || age >= duration) {
      continue
    }

    const progress = age / duration

    total += (
      (1 - Math.exp(-age / attackMs)) *
      Math.pow(1 - progress, falloff) *
      (pulse.strength || 1) *
      strengthScale
    )
  }

  return Math.min(1.5, total)
}

function updateLiveAudioEffects(now = performance.now()) {
  const graph = liveAudioGraph
  const context = waveformAudioContext

  const mode = surferGameMode.value
  const active = liveMode.value &&
    djMode.value &&
    timelineTuneOpen.value &&
    waveformViewMode.value === 'surfer'
  const clipScale = Math.min(1, Math.max(0, Number(liveClipLimit.value) / 100))
  // Außerhalb des Live-Modus bleibt der Wet-Pfad neutral (kein Sound-Tuning);
  // erst bei aktivem Toggle wirken Ausgang/Overdrive.
  const outputScale = active
    ? Math.min(1.5, Math.max(0.5, Number(liveOutput.value) / 100))
    : 1
  const overdrive = active
    ? Math.min(1, Math.max(0, Number(liveOverdrive.value) / 100))
    : 0
  let lowDb = 0
  let midDb = 0
  let highDb = 0
  let surferDb = 0
  let surferFreq = 1000
  let surferQ = 2

  if (active && mode === 'surfer') {
    const ratio = Math.min(1, Math.max(0, surferActiveRatio))
    const width = Math.min(30, Math.max(3, Number(surferJumpWidth.value) || 11))

    surferFreq = 40 * Math.pow(16000 / 40, ratio)
    surferQ = Math.max(0.7, Math.min(4, 0.7 + (30 - width) * 0.11))
    // Grundband am Surfer bleibt hörbar aktiv (Equalizer-Sweep über A/D);
    // Jump/Hold adds on top, Clip-Schutz skaliert den gesamten Boost.
    surferDb = Math.min(
      12,
      (currentSurferJumpEnvelope(now) * 9 + 3) * clipScale
    )
  } else if (active) {
    lowDb = (Number(surferEqLevels[0]) || 0) * 9 * clipScale
    midDb = (Number(surferEqLevels[1]) || 0) * 9 * clipScale
    highDb = (Number(surferEqLevels[2]) || 0) * 9 * clipScale
  }

  // YouTube-/Online-Capture (C-28/C-29): Nur mit verifizierter Popup-Ausgabe
  // (eigener AudioContext + suppressLocalAudioPlayback, kein Tab-Feedback)
  // werden die Live-Parameter auf den Capture-Graph angewendet; sonst bleibt
  // der Capture-Pfad strikt visuell (Originalton unverändert).
  if (linkedVideoActive.value) {
    const captureBandWidth = Math.min(
      50,
      Math.max(3, Number(surferJumpWidth.value) || 11)
    )

    setVideoAudioCaptureLive({
      active,
      lowDb,
      midDb,
      highDb,
      surferDb,
      surferFreq,
      surferQ,
      outputScale,
      overdrive,
      reverbMode: reverbMode.value,
      reverbMix: Number(surferReverbMix.value),
      reverbRoom: Number(surferReverbRoom.value),
      reverbDecay: Number(surferReverbDecay.value),
      reverbDamping: Number(surferReverbDamping.value),
      reverbBandOnly: reverbBandOnly.value !== false,
      reverbBandFreq: (
        40 *
        Math.pow(16000 / 40, Math.min(1, Math.max(0, surferActiveRatio)))
      ),
      reverbBandQ: Math.min(
        6,
        Math.max(0.7, 0.7 + (50 - captureBandWidth) * 0.14)
      ),
      reverbDelayMs: (
        Math.min(250, Math.max(0, Number(surferReverbDelay.value) || 0)) +
        Math.max(0, surferReverbDelayLevel) * 250
      )
    })
  }

  if (!graph || !context) {
    return
  }

  const audioTime = context.currentTime
  const overdriveApplied = Math.round(overdrive * 100)

  if (liveOverdriveApplied !== overdriveApplied) {
    liveOverdriveApplied = overdriveApplied
    graph.shaper.curve = createOverdriveCurve(overdrive)
    graph.shaper.oversample = overdrive > 0.001 ? '2x' : 'none'
  }

  setLiveAudioParam(
    graph.outputGain.gain,
    'outputGain',
    outputScale,
    audioTime,
    0.035,
    0.001
  )

  setLiveAudioParam(
    graph.dryGain.gain,
    'dry',
    active ? 0 : 1,
    audioTime,
    0.025,
    0.001
  )
  setLiveAudioParam(
    graph.wetGain.gain,
    'wet',
    active ? 1 : 0,
    audioTime,
    0.025,
    0.001
  )
  setLiveAudioParam(
    graph.lowShelf.gain,
    'lowDb',
    lowDb,
    audioTime,
    0.04,
    0.01
  )
  setLiveAudioParam(
    graph.midPeak.gain,
    'midDb',
    midDb,
    audioTime,
    0.04,
    0.01
  )
  setLiveAudioParam(
    graph.highShelf.gain,
    'highDb',
    highDb,
    audioTime,
    0.04,
    0.01
  )
  setLiveAudioParam(
    graph.surferPeak.frequency,
    'surferFreq',
    surferFreq,
    audioTime,
    0.04,
    0.5
  )
  setLiveAudioParam(
    graph.surferPeak.Q,
    'surferQ',
    surferQ,
    audioTime,
    0.05,
    0.01
  )
  setLiveAudioParam(
    graph.surferPeak.gain,
    'surferDb',
    surferDb,
    audioTime,
    0.025,
    0.01
  )

  // Reverb-Bus: bandbegrenzt ums Surfer-Band, Space boostet im Reverb-Modus
  // den Pre-Delay zusätzlich (+ bis zu 250 ms × Hold-Stärke).
  if (graph.reverbSendGain && graph.reverbConvolver) {
    const reverbActive = active && reverbMode.value
    const mixScale = Math.min(
      1,
      Math.max(0, Number(surferReverbMix.value) / 100)
    )
    const bandRatio = Math.min(1, Math.max(0, surferActiveRatio))
    const bandFreq = 40 * Math.pow(16000 / 40, bandRatio)
    const bandWidth = Math.min(
      50,
      Math.max(3, Number(surferJumpWidth.value) || 11)
    )
    const bandQ = Math.min(6, Math.max(0.7, 0.7 + (50 - bandWidth) * 0.14))
    const bandOnly = reverbBandOnly.value !== false
    const desiredBandType = bandOnly ? 'bandpass' : 'peaking'

    if (graph.reverbBand.type !== desiredBandType) {
      graph.reverbBand.type = desiredBandType
    }

    const baseDelay = Math.min(
      0.25,
      Math.max(0, Number(surferReverbDelay.value) / 1000)
    )
    const delayTime = Math.min(
      1.5,
      baseDelay + Math.max(0, surferReverbDelayLevel) * 0.25
    )
    const dampingNorm = Math.min(
      1,
      Math.max(0, Number(surferReverbDamping.value) / 100)
    )
    const dampingFreq = 20000 * Math.pow(0.045, dampingNorm)

    setLiveAudioParam(
      graph.reverbPreDelay.delayTime,
      'reverbDelay',
      delayTime,
      audioTime,
      0.05,
      0.001
    )
    setLiveAudioParam(
      graph.reverbBand.frequency,
      'reverbBandFreq',
      bandOnly ? bandFreq : 1000,
      audioTime,
      0.04,
      0.5
    )
    setLiveAudioParam(
      graph.reverbBand.Q,
      'reverbBandQ',
      bandOnly ? bandQ : 0.7,
      audioTime,
      0.05,
      0.01
    )
    setLiveAudioParam(
      graph.reverbBand.gain,
      'reverbBandGain',
      0,
      audioTime,
      0.05,
      0.01
    )
    setLiveAudioParam(
      graph.reverbDamping.frequency,
      'reverbDampingFreq',
      dampingFreq,
      audioTime,
      0.05,
      10
    )
    setLiveAudioParam(
      graph.reverbSendGain.gain,
      'reverbSend',
      reverbActive ? 1 : 0,
      audioTime,
      0.03,
      0.001
    )
    setLiveAudioParam(
      graph.reverbReturnGain.gain,
      'reverbReturn',
      reverbActive ? mixScale : 0,
      audioTime,
      0.04,
      0.001
    )

    if (reverbActive) {
      scheduleReverbImpulse(context, graph)
    }
  }
}

// Zusätzlicher Stereo-Zweig (L/R getrennt) für Perspektive/Surfer.
// Über einen Null-Gain-Knoten an den Destination gehängt, damit der Graph
// verarbeitet wird, ohne das Signal hörbar zu verdoppeln.
function createWaveformStereoBranch() {
  if (
    !waveformAudioContext ||
    !waveformSource ||
    (waveformLeftAnalyser && waveformRightAnalyser)
  ) {
    return
  }

  const splitter = waveformAudioContext.createChannelSplitter(2)

  waveformLeftAnalyser = waveformAudioContext.createAnalyser()
  waveformRightAnalyser = waveformAudioContext.createAnalyser()
  waveformStereoGain = waveformAudioContext.createGain()
  waveformStereoGain.gain.value = 0

  for (const analyser of [waveformLeftAnalyser, waveformRightAnalyser]) {
    analyser.fftSize = 512
    analyser.smoothingTimeConstant = 0.72
  }

  waveformSource.connect(splitter)
  splitter.connect(waveformLeftAnalyser, 0)
  splitter.connect(waveformRightAnalyser, 1)
  waveformLeftAnalyser.connect(waveformStereoGain)
  waveformRightAnalyser.connect(waveformStereoGain)
  waveformStereoGain.connect(waveformAudioContext.destination)
}

function handleWaveformContextStateChange() {
  const context = waveformAudioContext

  if (!context) {
    return
  }

  if (context.state !== 'running') {
    // Hängt der <audio> bereits am Kontext, darf er nicht stumm bleiben.
    if (waveformSourceAudio && !waveformSourceAudio.paused) {
      context.resume?.().catch(() => {})
    }

    return
  }

  if (!timelineTuneOpen.value || !djMode.value) {
    return
  }

  if (ensureWaveformAnalyser()) {
    startWaveformDrawing()
  }
}

function startWaveform() {
  waveformColor = ''

  if (linkedVideoActive.value) {
    resumeLinkedCapture()

    if (getLinkedAnalyser()) {
      startWaveformDrawing()
    }

    return
  }

  if (ensureWaveformAnalyser()) {
    startWaveformDrawing()
  }
}

function resumeWaveform() {
  if (!timelineTuneOpen.value || !djMode.value) {
    return
  }

  if (linkedVideoActive.value) {
    resumeLinkedCapture()

    if (getLinkedAnalyser()) {
      startWaveformDrawing()
    }

    return
  }

  if (waveformAudioContext?.state === 'running') {
    startWaveformDrawing()
    return
  }

  startWaveform()
}

function destroyWaveform() {
  stopWaveformDrawing()

  if (waveformAudioContext) {
    waveformAudioContext.removeEventListener(
      'statechange',
      handleWaveformContextStateChange
    )

    try {
      waveformAudioContext.close?.()
    } catch {
      // Kontext bereits geschlossen.
    }
  }

  waveformAudioContext = null
  waveformSource = null
  waveformAnalyser = null
  waveformLeftAnalyser = null
  waveformRightAnalyser = null
  waveformStereoGain = null
  waveformSourceAudio = null
  liveAudioGraph = null
  liveOverdriveApplied = -1
  liveAudioParamTargets.clear()
  clearReverbImpulseSchedule()
  waveformColor = ''
  releaseWaveformHistory()
  releasePerspectiveHistory()
}

watch(currentTrack, () => {
  resetPitchImmediate()
  resetWaveformHistory()
  resetPerspectiveHistory()
})

watch(timelineTuneOpen, open => {
  if (open) {
    window.addEventListener('resize', positionTimelineTune)
    window.addEventListener('scroll', positionTimelineTune, true)
  } else {
    window.removeEventListener('resize', positionTimelineTune)
    window.removeEventListener('scroll', positionTimelineTune, true)
    resolutionMenuOpen.value = false
    overlaySettingsMenuOpen.value = false
    surferSettingsMenuOpen.value = false
    surferLayerMenuOpen.value = false
    stopWaveformDrawing()
  }
})

onBeforeUnmount(() => {
  cancelCloseTimelineTune()
  pitchDragging = false
  resetPitchImmediate()
  destroyWaveform()
  window.removeEventListener('resize', positionTimelineTune)
  window.removeEventListener('scroll', positionTimelineTune, true)

  if (positionRefreshTimer !== null) {
    clearTimeout(positionRefreshTimer)
    positionRefreshTimer = null
  }
})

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
 * Audio-Tastaturkürzel (global + Fokus auf der Karte), nur wenn der
 * Audio-Player sichtbar ist (`showPlayer`) und das aktive Medium ist
 * (`activeMedia === 'audio'`). Bei gleichzeitigem Video gewinnt immer der
 * zuletzt benutzte Player; ausgeblendet (nur geschlossen) = keine Kürzel.
 *
 *   ←/→, A/D             ±5 s
 *   Shift/Strg + ←/→,A/D ±10 % der Track-Länge (an den Grenzen geklemmt)
 *   ↑/↓, W/S             Lautstärke ±5 %
 *   Space Play/Pause · M Mute · L Loop · 0–9 Sprungmarken
 *
 * Eingabefelder, Menüs und Dialoge bleiben unangetastet.
 */
const SEEK_STEP = 5
const SEEK_FRACTION_STEP = 0.1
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

/** 10-%-Sprung (Shift/Strg): bleibt innerhalb des Tracks, kein Titelwechsel. */
function seekByFraction(fraction) {
  const length = Number(duration.value) || 0

  if (length <= 0) {
    return
  }

  const time = Number(currentTime.value) || 0
  const max = Math.max(0, length - 0.25)

  seek(Math.max(0, Math.min(time + length * fraction, max)))
}

function handleAudioShortcut(event) {
  if (
    linkedVideoActive.value ||
    surferControlsActive.value ||
    !showPlayer.value ||
    activeMedia.value !== 'audio'
  ) {
    return false
  }

  if (event.altKey || event.metaKey) {
    return false
  }

  if (isMediaShortcutBlockedTarget(event.target)) {
    return false
  }

  const key = event.key
  const code = event.code
  const lowerKey = key.toLowerCase()
  const isSpace = code === 'Space' || key === ' '
  const isSeekBackward = key === 'ArrowLeft' || code === 'KeyA'
  const isSeekForward = key === 'ArrowRight' || code === 'KeyD'
  const isSeek = isSeekBackward || isSeekForward
  const isVolumeUp = key === 'ArrowUp' || code === 'KeyW'
  const isVolumeDown = key === 'ArrowDown' || code === 'KeyS'
  const isVolume = isVolumeUp || isVolumeDown
  const isMute = code === 'KeyM' || lowerKey === 'm'
  const isLoop = code === 'KeyL' || lowerKey === 'l'
  const isDigit = /^[0-9]$/.test(key)

  if (!isSpace && !isSeek && !isVolume && !isMute && !isLoop && !isDigit) {
    return false
  }

  // Strg ist nur für den 10-%-Sprung reserviert; andere Strg-Kürzel nicht kapern.
  if (!isSeek && event.ctrlKey) {
    return false
  }

  if (isSpace) {
    togglePlay()
    return true
  }

  if (isDigit) {
    seekFraction(Number(key) / 10)
    return true
  }

  if (isMute) {
    toggleMute()
    return true
  }

  if (isLoop) {
    toggleLoop()
    return true
  }

  if (isSeek) {
    const direction = isSeekForward ? 1 : -1

    if (event.shiftKey || event.ctrlKey) {
      seekByFraction(direction * SEEK_FRACTION_STEP)
    } else {
      seekByStep(direction * SEEK_STEP)
    }

    return true
  }

  volume.value = clampVolume(
    (Number(volume.value) || 0) + (isVolumeUp ? VOLUME_STEP : -VOLUME_STEP)
  )

  return true
}

/*
 * Globale Tasten: steuern den zuletzt benutzten Player (Audio/Video),
 * auch nach einem Klick irgendwo auf die Seite. Läuft in der Capture-Phase,
 * weil Header-Buttons (Quasar) das Event sonst konsumieren.
 * Innerhalb der Player-Karte übernimmt der lokale Handler.
 */
function isSurferKeybindFocusCapture(event) {
  return surferControlsActive.value &&
    surferKeybindFocus.value &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.altKey &&
    event.key !== 'Tab' &&
    !/^F[0-9]+$/.test(event.key) &&
    !isSurferKeyTargetBlocked(event.target)
}

function handleGlobalSurferKeyUp(event) {
  const isSurferKey = (
    event.code === 'Space' ||
    event.key === ' ' ||
    event.key === 'Escape' ||
    event.code === 'KeyR' ||
    event.code === 'KeyF' ||
    Boolean(mapSurferKey(event))
  )

  handleSurferKeyUp(event)

  if (surferControlsActive.value && isSurferKey) {
    event.preventDefault()
    event.stopPropagation()
    event.stopImmediatePropagation()
  }
}

/*
 * DJ-Overlay schließen, wenn außerhalb von Audio-Player und Overlay geklickt
 * wird (Menüs/Dialoge des Overlays zählen als „innen“).
 */
function handleDjOverlayOutsidePointerDown(event) {
  if (!timelineTuneOpen.value || !timelineTunePinned.value) {
    return
  }

  const target = event.target

  if (!(target instanceof Element)) {
    return
  }

  if (playerCard.value?.$el?.contains(target)) {
    return
  }

  if (getTimelineTuneElement()?.contains(target)) {
    return
  }

  if (target.closest('.q-menu, .q-dialog, .q-dialog__inner, .q-menu-wrapper')) {
    return
  }

  timelineTunePinned.value = false
}

function handleGlobalMediaKeys(event) {
  if (surferControlsActive.value) {
    if (handleSurferKeyDown(event)) {
      event.preventDefault()
      event.stopPropagation()
      event.stopImmediatePropagation()
      return
    }

    // Keybind-Fokus: alle übrigen normalen Tasten gehören dem Visualizer,
    // andere Media-Kürzel (M/L/0–9 …) werden im Surfer-Modus geschluckt.
    if (isSurferKeybindFocusCapture(event)) {
      event.preventDefault()
      event.stopPropagation()
      event.stopImmediatePropagation()
      return
    }
  }

  const target = event.target
  const cardElement = playerCard.value?.$el

  if (cardElement && target instanceof Node && cardElement.contains(target)) {
    return
  }

  if (!handleAudioShortcut(event)) {
    return
  }

  event.preventDefault()
  event.stopPropagation()
  event.stopImmediatePropagation()
}

function handleForwardedCaptureKey(type, payload) {
  if (!surferControlsActive.value || !payload) {
    return false
  }

  const event = {
    ...payload,
    target: document.body,
    defaultPrevented: false,
    preventDefault() {
      this.defaultPrevented = true
    },
    stopPropagation() {},
    stopImmediatePropagation() {}
  }

  if (type === 'keydown') {
    if (handleSurferKeyDown(event)) {
      return true
    }

    return isSurferKeybindFocusCapture(event)
  }

  if (type === 'keyup') {
    handleSurferKeyUp(event)
    return true
  }

  return false
}

onMounted(() => {
  if (isLayerPlayer.value) {
    return
  }

  registerVideoCaptureKeyForwarder(handleForwardedCaptureKey)
  window.addEventListener('keydown', handleGlobalMediaKeys, true)
  window.addEventListener('keyup', handleGlobalSurferKeyUp, true)
  window.addEventListener('blur', onSurferWindowBlur)
  document.addEventListener('pointerdown', handleDjOverlayOutsidePointerDown, true)
})

onBeforeUnmount(() => {
  if (typeof document !== 'undefined') {
    delete document.documentElement.dataset.hgcSurferControls
  }
  registerVideoCaptureKeyForwarder(null)
  window.removeEventListener('keydown', handleGlobalMediaKeys, true)
  window.removeEventListener('keyup', handleGlobalSurferKeyUp, true)
  window.removeEventListener('blur', onSurferWindowBlur)
  document.removeEventListener('pointerdown', handleDjOverlayOutsidePointerDown, true)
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

// Surfer-Speed (per W/S gewählt) beim Start aus den Settings übernehmen und
// bei externen Änderungen (Reset/Vorlage) synchron halten.
surferTempo = normalizeSurferSpeed(configStore.settings.audioPlayerDjSurferSpeed)

watch(
  () => configStore.settings.audioPlayerDjSurferSpeed,
  value => {
    surferTempo = normalizeSurferSpeed(value)
  }
)

// Live-Mode: koppelt Surfer-/EQ-Bewegungen an den lokalen Audio-Output.
const liveMode = computed({
  get: () => configStore.settings.audioPlayerDjLiveMode === true,
  set: value => {
    const enabled = value === true

    configStore.settings.audioPlayerDjLiveMode = enabled
    configStore.saveStore()

    if (enabled) {
      if (linkedVideoActive.value) {
        resumeLinkedCapture()

        if (!isLinkedLiveOutputCapable()) {
          $q.notify({
            type: 'warning',
            message: t('audioPlayer.liveCaptureRestart'),
            timeout: 5000
          })
        }
      } else {
        waveformAudioContext?.resume?.().catch(() => {})
        if (ensureWaveformAnalyser() || waveformAnalyser) {
          startWaveformDrawing()
        }
      }
    }

    updateLiveAudioEffects(performance.now())
  }
})

// DJ-Mode (gerätespezifisch in `hgc-config`): schaltet das Fine-Tune-Overlay
// über der Timeline inkl. Live-Waveform frei. Default aus.
const djMode = computed({
  get: () => configStore.settings.audioPlayerDjMode === true,
  set: value => {
    configStore.settings.audioPlayerDjMode = value === true
    configStore.saveStore()
  }
})

// Canvas-Modell im DJ-Overlay (gerätespezifisch in `hgc-config`).
const WAVEFORM_MODELS = ['line', 'mirror', 'bars', 'pulse']

const waveformModelOptions = computed(() => [
  {value: 'line', label: t('audioPlayer.waveformLine')},
  {value: 'mirror', label: t('audioPlayer.waveformMirror')},
  {value: 'bars', label: t('audioPlayer.waveformBars')},
  {value: 'pulse', label: t('audioPlayer.waveformPulse')}
])

const waveformModel = computed({
  get: () => {
    const stored = configStore.settings.audioPlayerDjCanvas

    return WAVEFORM_MODELS.includes(stored) ? stored : 'line'
  },
  set: value => {
    if (!WAVEFORM_MODELS.includes(value)) {
      return
    }

    configStore.settings.audioPlayerDjCanvas = value
    configStore.saveStore()
  }
})

// Verlaufs-Modell (nur im Canvas-Verlauf-Modus, gerätespezifisch).
const WAVEFORM_HISTORY_MODELS = ['waterfall', 'spectrogram', 'spectrogram-primary']

const waveformHistoryOptions = computed(() => [
  {value: 'waterfall', label: t('audioPlayer.waveformWaterfall')},
  {value: 'spectrogram', label: t('audioPlayer.waveformSpectrogram')},
  {value: 'spectrogram-primary', label: t('audioPlayer.waveformSpectrogramPrimary')}
])

const waveformHistoryModel = computed({
  get: () => {
    const stored = configStore.settings.audioPlayerDjHistoryModel

    return WAVEFORM_HISTORY_MODELS.includes(stored) ? stored : 'waterfall'
  },
  set: value => {
    if (!WAVEFORM_HISTORY_MODELS.includes(value)) {
      return
    }

    configStore.settings.audioPlayerDjHistoryModel = value
    configStore.saveStore()
  }
})

watch(waveformHistoryModel, () => {
  resetWaveformHistory()
  clearWaveformCanvas()
})

// Auflösungsstufe für Wasserfall/Spektrogramm (Default 'low' = bisherig).
const historyResolutionOptions = computed(() => [
  {value: 'low', label: t('audioPlayer.waveformResLow')},
  {value: 'high', label: t('audioPlayer.waveformResHigh')},
  {value: 'ultra', label: t('audioPlayer.waveformResUltra')}
])

const historyResolution = computed({
  get: () => {
    const stored = configStore.settings.audioPlayerDjHistoryResolution

    return ['low', 'high', 'ultra'].includes(stored) ? stored : 'low'
  },
  set: value => {
    if (!['low', 'high', 'ultra'].includes(value)) {
      return
    }

    configStore.settings.audioPlayerDjHistoryResolution = value
    configStore.saveStore()
  }
})

function selectHistoryResolution(value) {
  historyResolution.value = value
  resolutionMenuOpen.value = false
}

// Verlaufsgeschwindigkeit (Wasserfall/Spektrogramm + Perspektive):
// numerischer Faktor 0,5–3,0, per Slider / ± / Wert einstellbar.
const historySpeed = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjHistorySpeed)

    if (!Number.isFinite(stored)) {
      return 1
    }

    return Math.round(Math.min(3, Math.max(0.5, stored)) * 100) / 100
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjHistorySpeed = Math.round(
      Math.min(3, Math.max(0.5, numeric)) * 100
    ) / 100
    configStore.saveStore()
  }
})

function formatHistorySpeed(value) {
  const numeric = Number(value)

  return `${(Number.isFinite(numeric) ? numeric : 1).toFixed(2)}×`
}

function stepHistorySpeed(direction) {
  historySpeed.value = Math.round(
    Math.min(3, Math.max(0.5, historySpeed.value + direction * 0.1)) * 100
  ) / 100
}

function getHistorySpeedFactor() {
  return historySpeed.value || 1
}

// HUD-Modus: blendet Grid-Linien samt Achsen-Zahlen/Labels auch unterhalb
// der Statistik-Größe ein (Default aus).
const historyHud = computed({
  get: () => configStore.settings.audioPlayerDjHud === true,
  set: value => {
    configStore.settings.audioPlayerDjHud = value === true
    configStore.saveStore()
  }
})

// Frequenzskala: logarithmisch (Default) oder linear.
const historyScaleOptions = computed(() => [
  {value: 'log', label: t('audioPlayer.waveformScaleLog')},
  {value: 'linear', label: t('audioPlayer.waveformScaleLinear')}
])

const historyScale = computed({
  get: () => (
    configStore.settings.audioPlayerDjHistoryScale === 'linear'
      ? 'linear'
      : 'log'
  ),
  set: value => {
    if (!['log', 'linear'].includes(value)) {
      return
    }

    configStore.settings.audioPlayerDjHistoryScale = value
    configStore.saveStore()
  }
})

watch(historyScale, () => {
  resetWaveformHistory()
  clearWaveformCanvas()
})

// Verstärkung 0,5–2,0 für die Frequenzwerte.
const historyGain = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjHistoryGain)

    if (!Number.isFinite(stored)) {
      return 1
    }

    return Math.round(Math.min(2, Math.max(0.5, stored)) * 100) / 100
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjHistoryGain = Math.round(
      Math.min(2, Math.max(0.5, numeric)) * 100
    ) / 100
    configStore.saveStore()
  }
})

function formatHistoryGain(value) {
  const numeric = Number(value)

  return `${(Number.isFinite(numeric) ? numeric : 1).toFixed(2)}×`
}

// Glättung X (zeitlich zwischen Frames) / Y (vertikal über Frequenzbänder).
const historySmoothX = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjHistorySmoothX)

    if (!Number.isFinite(stored)) {
      return 30
    }

    return Math.round(Math.min(100, Math.max(0, stored)))
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjHistorySmoothX = Math.round(
      Math.min(100, Math.max(0, numeric))
    )
    configStore.saveStore()
  }
})

const historySmoothY = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjHistorySmoothY)

    if (!Number.isFinite(stored)) {
      return 40
    }

    return Math.round(Math.min(100, Math.max(0, stored)))
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjHistorySmoothY = Math.round(
      Math.min(100, Math.max(0, numeric))
    )
    configStore.saveStore()
  }
})

function formatSmoothPercent(value) {
  const numeric = Number(value)

  return `${Math.round(Number.isFinite(numeric) ? numeric : 0)} %`
}

// Zeitliche Glättung der Frequenzdaten (AnalyserNode.smoothingTimeConstant).
const historySmoothing = computed({
  get: () => configStore.settings.audioPlayerDjHistorySmoothing !== false,
  set: value => {
    configStore.settings.audioPlayerDjHistorySmoothing = value === true
    configStore.saveStore()
  }
})

// Default-Werte für Doppelklick-Reset auf einzelnen Settings-Slidern.
const VISUAL_SETTING_DEFAULTS = {
  audioPlayerDjHistoryGain: 1,
  audioPlayerDjHistorySmoothX: 30,
  audioPlayerDjHistorySmoothY: 40,
  audioPlayerDjHistorySpeed: 1,
  audioPlayerDjCanvasFps: 60,
  audioPlayerDjSurferSmoothing: 65,
  audioPlayerDjSurferSize: 1,
  audioPlayerDjSurferTrail: 60,
  audioPlayerDjSurferTerrainSmoothX: 35,
  audioPlayerDjSurferTerrainSmoothY: 45,
  audioPlayerDjSurferFade: 1,
  audioPlayerDjSurferJumpStrength: 100,
  audioPlayerDjSurferJumpWidth: 11,
  audioPlayerDjSurferJumpAttack: 55,
  audioPlayerDjSurferJumpDuration: 1500,
  audioPlayerDjSurferJumpFalloff: 1.7,
  audioPlayerDjSurferJumpStacks: 4,
  audioPlayerDjSurferJumpHop: 100,
  audioPlayerDjSurferHoldStrength: 35,
  audioPlayerDjSurferHoldDelay: 0,
  audioPlayerDjSurferHoldFade: 450,
  audioPlayerDjSurferHoldPull: 100,
  audioPlayerDjSurferBounceBack: 1,
  audioPlayerDjReverbMix: 30,
  audioPlayerDjReverbRoom: 50,
  audioPlayerDjReverbDelay: 40,
  audioPlayerDjReverbDecay: 2.5,
  audioPlayerDjReverbDamping: 50,
  audioPlayerDjSurferLayerOpacity: 100,
  audioPlayerDjLiveClipLimit: 50,
  audioPlayerDjLiveOverdrive: 0,
  audioPlayerDjLiveOutput: 100,
  audioPlayerDjLandscapeFftExp: 8,
  audioPlayerDjLandscapePaintRate: 60,
  audioPlayerDjLandscapeBlur: 0,
  audioPlayerDjLandscapeOverlap: 50,
  audioPlayerDjLandscapeOverlay: 100,
  audioPlayerDjPerspectiveGain: 1,
  audioPlayerDjPerspectiveDepth: 64,
  audioPlayerDjPerspectiveSpread: 0.34,
  audioPlayerDjPerspectiveHeight: 0.66,
  audioPlayerDjPerspectiveArc: 0,
  audioPlayerDjPerspectiveAngle: 0,
  audioPlayerDjPerspectiveFade: 1,
  audioPlayerDjLiveGain: 1,
  audioPlayerDjLiveLineWidth: 1.6
}

function resetVisualSetting(key) {
  if (!Object.prototype.hasOwnProperty.call(VISUAL_SETTING_DEFAULTS, key)) {
    return
  }

  configStore.settings[key] = VISUAL_SETTING_DEFAULTS[key]
  configStore.saveStore()
}

function resetSpectroSettings() {
  const settings = configStore.settings

  settings.audioPlayerDjHistoryResolution = 'low'
  settings.audioPlayerDjHistorySpeed = 1
  settings.audioPlayerDjSurferSpeed = 1
  settings.audioPlayerDjLiveClipLimit = 50
  settings.audioPlayerDjLiveOverdrive = 0
  settings.audioPlayerDjLiveOutput = 100
  settings.audioPlayerDjHistoryGain = 1
  settings.audioPlayerDjHistorySmoothX = 30
  settings.audioPlayerDjHistorySmoothY = 40
  settings.audioPlayerDjHistoryScale = 'log'
  settings.audioPlayerDjHistorySmoothing = true
  settings.audioPlayerDjHud = false
  settings.audioPlayerDjCanvasFps = 60
  settings.audioPlayerDjColorMode = 'default'
  settings.audioPlayerDjColorStart = '#7c3aed'
  settings.audioPlayerDjColorEnd = '#ec4899'
  settings.audioPlayerDjFilterBlur = 0
  settings.audioPlayerDjFilterContrast = 1
  settings.audioPlayerDjFilterSaturation = 1
  settings.audioPlayerDjEffectGlow = false
  settings.audioPlayerDjEffectSparkles = false
  settings.audioPlayerDjEffectIntensity = 50
  configStore.saveStore()
}

// Abbildungen/Etappen pro Sekunde (1–120), gemeinsam für alle DJ-Graphen.
const canvasFps = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjCanvasFps)

    if (!Number.isFinite(stored)) {
      return 60
    }

    return Math.round(Math.min(120, Math.max(1, stored)))
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjCanvasFps = Math.round(
      Math.min(120, Math.max(1, numeric))
    )
    configStore.saveStore()
  }
})

function formatCanvasFps(value) {
  const numeric = Number(value)

  return `${Math.round(Number.isFinite(numeric) ? numeric : 60)} fps`
}

const GRAPH_COLOR_MODES = [
  'default',
  'spectro',
  'primary',
  'secondary',
  'primary-secondary',
  'custom'
]

const colorMode = computed({
  get: () => {
    const stored = configStore.settings.audioPlayerDjColorMode

    return GRAPH_COLOR_MODES.includes(stored) ? stored : 'default'
  },
  set: value => {
    if (!GRAPH_COLOR_MODES.includes(value)) {
      return
    }

    configStore.settings.audioPlayerDjColorMode = value
    configStore.saveStore()
  }
})

const colorStart = computed({
  get: () => (
    /^#[0-9a-f]{6}$/i.test(configStore.settings.audioPlayerDjColorStart || '')
      ? configStore.settings.audioPlayerDjColorStart
      : '#7c3aed'
  ),
  set: value => {
    if (!/^#[0-9a-f]{6}$/i.test(value || '')) {
      return
    }

    configStore.settings.audioPlayerDjColorStart = value
    configStore.saveStore()
  }
})

const colorEnd = computed({
  get: () => (
    /^#[0-9a-f]{6}$/i.test(configStore.settings.audioPlayerDjColorEnd || '')
      ? configStore.settings.audioPlayerDjColorEnd
      : '#ec4899'
  ),
  set: value => {
    if (!/^#[0-9a-f]{6}$/i.test(value || '')) {
      return
    }

    configStore.settings.audioPlayerDjColorEnd = value
    configStore.saveStore()
  }
})

watch(colorMode, () => {
  resetWaveformHistory()
  clearWaveformCanvas()
})

watch([colorStart, colorEnd], () => {
  if (colorMode.value === 'custom') {
    resetWaveformHistory()
    clearWaveformCanvas()
  }
})

// Rein visuelle Effekte (Glow, Sparkles) für die Graphen.
const effectGlow = computed({
  get: () => configStore.settings.audioPlayerDjEffectGlow === true,
  set: value => {
    configStore.settings.audioPlayerDjEffectGlow = value === true
    configStore.saveStore()
  }
})

const effectSparkles = computed({
  get: () => configStore.settings.audioPlayerDjEffectSparkles === true,
  set: value => {
    configStore.settings.audioPlayerDjEffectSparkles = value === true
    configStore.saveStore()
  }
})

const effectIntensity = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjEffectIntensity)

    if (!Number.isFinite(stored)) {
      return 50
    }

    return Math.round(Math.min(100, Math.max(0, stored)))
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjEffectIntensity = Math.round(
      Math.min(100, Math.max(0, numeric))
    )
    configStore.saveStore()
  }
})

// Canvas-Filter (Blur/Kontrast/Sättigung) für alle DJ-Graphen.
const graphFilterCss = computed(() => {
  const settings = configStore.settings
  const blurStored = Number(settings.audioPlayerDjFilterBlur)
  const contrastStored = Number(settings.audioPlayerDjFilterContrast)
  const saturationStored = Number(settings.audioPlayerDjFilterSaturation)
  const blur = Number.isFinite(blurStored)
    ? Math.min(16, Math.max(0, blurStored))
    : 0
  const contrast = Number.isFinite(contrastStored)
    ? Math.min(1.5, Math.max(0.5, contrastStored))
    : 1
  const saturation = Number.isFinite(saturationStored)
    ? Math.min(2, Math.max(0, saturationStored))
    : 1
  const parts = []

  if (blur > 0.01) {
    parts.push(`blur(${blur}px)`)
  }

  if (Math.abs(contrast - 1) > 0.001) {
    parts.push(`contrast(${contrast})`)
  }

  if (Math.abs(saturation - 1) > 0.001) {
    parts.push(`saturate(${saturation})`)
  }

  return parts.length ? parts.join(' ') : 'none'
})

function clampGainValue(value) {
  const numeric = Number(value)

  if (!Number.isFinite(numeric)) {
    return 1
  }

  return Math.round(Math.min(2, Math.max(0.5, numeric)) * 100) / 100
}

// Live-Charts (Linie/Spiegel/Balken/Punkte): Verstärkung + Glättung.
const liveGain = computed({
  get: () => clampGainValue(configStore.settings.audioPlayerDjLiveGain),
  set: value => {
    configStore.settings.audioPlayerDjLiveGain = clampGainValue(value)
    configStore.saveStore()
  }
})

const liveSmoothing = computed({
  get: () => configStore.settings.audioPlayerDjLiveSmoothing !== false,
  set: value => {
    configStore.settings.audioPlayerDjLiveSmoothing = value === true
    configStore.saveStore()
  }
})

const liveLineWidth = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjLiveLineWidth)

    if (!Number.isFinite(stored)) {
      return 1.6
    }

    return Math.round(Math.min(3, Math.max(0.8, stored)) * 10) / 10
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjLiveLineWidth = Math.round(
      Math.min(3, Math.max(0.8, numeric)) * 10
    ) / 10
    configStore.saveStore()
  }
})

function formatLiveLineWidth(value) {
  const numeric = Number(value)

  return `${(Number.isFinite(numeric) ? numeric : 1.6).toFixed(1)} px`
}

const liveGlow = computed({
  get: () => configStore.settings.audioPlayerDjLiveGlow !== false,
  set: value => {
    configStore.settings.audioPlayerDjLiveGlow = value === true
    configStore.saveStore()
  }
})

function resetLiveSettings() {
  const settings = configStore.settings

  settings.audioPlayerDjLiveGain = 1
  settings.audioPlayerDjLiveLineWidth = 1.6
  settings.audioPlayerDjLiveGlow = true
  settings.audioPlayerDjLiveSmoothing = true
  settings.audioPlayerDjCanvasFps = 60
  settings.audioPlayerDjColorMode = 'default'
  settings.audioPlayerDjColorStart = '#7c3aed'
  settings.audioPlayerDjColorEnd = '#ec4899'
  settings.audioPlayerDjFilterBlur = 0
  settings.audioPlayerDjFilterContrast = 1
  settings.audioPlayerDjFilterSaturation = 1
  settings.audioPlayerDjEffectGlow = false
  settings.audioPlayerDjEffectSparkles = false
  settings.audioPlayerDjEffectIntensity = 50
  configStore.saveStore()
}

// 3D-Perspektive: Verstärkung, Tiefe (Slices), Glättung.
const perspectiveGain = computed({
  get: () => clampGainValue(configStore.settings.audioPlayerDjPerspectiveGain),
  set: value => {
    configStore.settings.audioPlayerDjPerspectiveGain = clampGainValue(value)
    configStore.saveStore()
  }
})

const perspectiveSmoothing = computed({
  get: () => configStore.settings.audioPlayerDjPerspectiveSmoothing !== false,
  set: value => {
    configStore.settings.audioPlayerDjPerspectiveSmoothing = value === true
    configStore.saveStore()
  }
})

const perspectiveDepth = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjPerspectiveDepth)

    if (!Number.isFinite(stored)) {
      return 64
    }

    return Math.round(Math.min(96, Math.max(24, stored)))
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjPerspectiveDepth = Math.round(
      Math.min(96, Math.max(24, numeric))
    )
    configStore.saveStore()
  }
})

function formatPerspectiveDepth(value) {
  const numeric = Number(value)

  return Number.isFinite(numeric) ? `${Math.round(numeric)}` : '64'
}

const perspectiveSpread = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjPerspectiveSpread)

    if (!Number.isFinite(stored)) {
      return 0.34
    }

    return Math.round(Math.min(0.8, Math.max(0.15, stored)) * 100) / 100
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjPerspectiveSpread = Math.round(
      Math.min(0.8, Math.max(0.15, numeric)) * 100
    ) / 100
    configStore.saveStore()
  }
})

function formatPerspectiveSpread(value) {
  const numeric = Number(value)

  return `${Math.round((Number.isFinite(numeric) ? numeric : 0.34) * 100)} %`
}

// 3D-Auslauf des Perspektiv-Stapels: Höhe, Bogen (Krümmung), Winkel
// (seitliches Wegkippen) und Fade-Stärke.
const perspectiveHeight = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjPerspectiveHeight)

    if (!Number.isFinite(stored)) {
      return 0.66
    }

    return Math.round(Math.min(0.9, Math.max(0.15, stored)) * 100) / 100
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjPerspectiveHeight = Math.round(
      Math.min(0.9, Math.max(0.15, numeric)) * 100
    ) / 100
    configStore.saveStore()
  }
})

const perspectiveArc = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjPerspectiveArc)

    if (!Number.isFinite(stored)) {
      return 0
    }

    return Math.round(Math.min(1, Math.max(-1, stored)) * 100) / 100
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjPerspectiveArc = Math.round(
      Math.min(1, Math.max(-1, numeric)) * 100
    ) / 100
    configStore.saveStore()
  }
})

function formatPerspectiveArc(value) {
  const numeric = Number(value)

  if (!Number.isFinite(numeric)) {
    return '0 %'
  }

  const percent = Math.round(numeric * 100)

  return `${percent > 0 ? '+' : ''}${percent} %`
}

const perspectiveAngle = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjPerspectiveAngle)

    if (!Number.isFinite(stored)) {
      return 0
    }

    return Math.round(Math.min(45, Math.max(-45, stored)) * 10) / 10
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjPerspectiveAngle = Math.round(
      Math.min(45, Math.max(-45, numeric)) * 10
    ) / 10
    configStore.saveStore()
  }
})

function formatPerspectiveAngle(value) {
  const numeric = Number(value)

  if (!Number.isFinite(numeric)) {
    return '0°'
  }

  const rounded = Math.round(numeric)

  return `${rounded > 0 ? '+' : ''}${rounded}°`
}

const perspectiveFade = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjPerspectiveFade)

    if (!Number.isFinite(stored)) {
      return 1
    }

    return Math.round(Math.min(2.5, Math.max(0.2, stored)) * 100) / 100
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjPerspectiveFade = Math.round(
      Math.min(2.5, Math.max(0.2, numeric)) * 100
    ) / 100
    configStore.saveStore()
  }
})

function formatPerspectiveFade(value) {
  const numeric = Number(value)

  return `${(Number.isFinite(numeric) ? numeric : 1).toFixed(2)}×`
}

const perspectiveFill = computed({
  get: () => configStore.settings.audioPlayerDjPerspectiveFill !== false,
  set: value => {
    configStore.settings.audioPlayerDjPerspectiveFill = value === true
    configStore.saveStore()
  }
})

watch(perspectiveDepth, depth => {
  if (perspectiveSlices.length > depth) {
    perspectiveSlices.length = depth
  }
})

function resetPerspectiveSettings() {
  const settings = configStore.settings

  settings.audioPlayerDjPerspectiveGain = 1
  settings.audioPlayerDjPerspectiveSmoothing = true
  settings.audioPlayerDjPerspectiveDepth = 64
  settings.audioPlayerDjPerspectiveSpread = 0.34
  settings.audioPlayerDjPerspectiveHeight = 0.66
  settings.audioPlayerDjPerspectiveArc = 0
  settings.audioPlayerDjPerspectiveAngle = 0
  settings.audioPlayerDjPerspectiveFade = 1
  settings.audioPlayerDjPerspectiveFill = true
  settings.audioPlayerDjLiveMode = false
  settings.audioPlayerDjLiveClipLimit = 50
  settings.audioPlayerDjLiveOverdrive = 0
  settings.audioPlayerDjLiveOutput = 100
  settings.audioPlayerDjSurferShow = true
  settings.audioPlayerDjSurferGameMode = 'surfer'
  settings.audioPlayerDjSurferSpeed = 1
  settings.audioPlayerDjSurferSmoothing = 65
  settings.audioPlayerDjSurferStyle = 'board'
  settings.audioPlayerDjSurferPosition = 'auto'
  settings.audioPlayerDjSurferSize = 1
  settings.audioPlayerDjSurferTrail = 60
  settings.audioPlayerDjSurferTerrainSmoothX = 35
  settings.audioPlayerDjSurferTerrainSmoothY = 45
  settings.audioPlayerDjSurferFade = 1
  settings.audioPlayerDjSurferJumpStrength = 100
  settings.audioPlayerDjSurferJumpWidth = 11
  settings.audioPlayerDjSurferJumpAttack = 55
  settings.audioPlayerDjSurferJumpDuration = 1500
  settings.audioPlayerDjSurferJumpFalloff = 1.7
  settings.audioPlayerDjSurferJumpStacks = 4
  settings.audioPlayerDjSurferJumpForm = 'peak'
  settings.audioPlayerDjSurferJumpRing = true
  settings.audioPlayerDjSurferJumpHop = 100
  settings.audioPlayerDjSurferHoldStrength = 35
  settings.audioPlayerDjSurferHoldDelay = 0
  settings.audioPlayerDjSurferHoldFade = 450
  settings.audioPlayerDjSurferHoldPull = 100
  settings.audioPlayerDjSurferBounceBack = 1
  settings.audioPlayerDjReverbMode = false
  settings.audioPlayerDjReverbMix = 30
  settings.audioPlayerDjReverbRoom = 50
  settings.audioPlayerDjReverbDelay = 40
  settings.audioPlayerDjReverbDecay = 2.5
  settings.audioPlayerDjReverbDamping = 50
  settings.audioPlayerDjReverbBandOnly = true
  settings.audioPlayerDjKeybindReverb = true
  settings.audioPlayerDjSurferLayerLive = true
  settings.audioPlayerDjSurferLayerBase = true
  settings.audioPlayerDjSurferLayerDifference = false
  settings.audioPlayerDjSurferLayerOpacity = 100
  settings.audioPlayerDjSurferKeybindFocus = false
  settings.audioPlayerDjKeybindTempoUp = true
  settings.audioPlayerDjKeybindTempoDown = true
  settings.audioPlayerDjKeybindLowBoost = true
  settings.audioPlayerDjKeybindHighBoost = true
  settings.audioPlayerDjKeybindSurferLeft = true
  settings.audioPlayerDjKeybindSurferRight = true
  settings.audioPlayerDjKeybindEqLowUp = true
  settings.audioPlayerDjKeybindEqLowDown = true
  settings.audioPlayerDjKeybindEqMidUp = true
  settings.audioPlayerDjKeybindEqMidDown = true
  settings.audioPlayerDjKeybindEqHighUp = true
  settings.audioPlayerDjKeybindEqHighDown = true
  settings.audioPlayerDjKeybindJump = true
  settings.audioPlayerDjKeybindFullscreen = true
  settings.audioPlayerDjKeybindReverb = true
  settings.audioPlayerDjKeybindReset = true
  settings.audioPlayerDjLandscapeFftExp = 8
  settings.audioPlayerDjLandscapePaintRate = 60
  settings.audioPlayerDjLandscapeBlur = 0
  settings.audioPlayerDjLandscapeOverlap = 50
  settings.audioPlayerDjLandscapeOverlay = 100
  settings.audioPlayerDjHistorySpeed = 1
  settings.audioPlayerDjCanvasFps = 60
  settings.audioPlayerDjColorMode = 'default'
  settings.audioPlayerDjColorStart = '#7c3aed'
  settings.audioPlayerDjColorEnd = '#ec4899'
  settings.audioPlayerDjFilterBlur = 0
  settings.audioPlayerDjFilterContrast = 1
  settings.audioPlayerDjFilterSaturation = 1
  settings.audioPlayerDjEffectGlow = false
  settings.audioPlayerDjEffectSparkles = false
  settings.audioPlayerDjEffectIntensity = 50
  configStore.saveStore()
}

watch(waveformCanvasLarge, large => {
  if (!large) {
    overlaySettingsMenuOpen.value = false
    surferSettingsMenuOpen.value = false
    surferLayerMenuOpen.value = false
  }
})

// 3D-Perspektive: Frequenz-Modus (links→rechts) oder Stereo (L/R gespiegelt).
const perspectiveModelOptions = computed(() => [
  {value: 'mono', label: t('audioPlayer.waveformPerspectiveMono')},
  {value: 'stereo', label: t('audioPlayer.waveformPerspectiveStereo')}
])

const perspectiveModel = computed({
  get: () => {
    const stored = configStore.settings.audioPlayerDjPerspectiveModel

    return stored === 'stereo' ? 'stereo' : 'mono'
  },
  set: value => {
    if (!['mono', 'stereo'].includes(value)) {
      return
    }

    configStore.settings.audioPlayerDjPerspectiveModel = value
    configStore.saveStore()
  }
})

watch(perspectiveModel, () => {
  resetPerspectiveHistory()
  clearWaveformCanvas()
})

// Farben der 3D-Perspektive: Primary (wie Wasserfall) oder Spektrogramm-Heatmap.
const perspectiveColorOptions = computed(() => [
  {value: 'primary', label: t('audioPlayer.waveformPerspectivePrimary')},
  {value: 'spectrogram', label: t('audioPlayer.waveformPerspectiveColors')}
])

const perspectiveColor = computed({
  get: () => {
    const stored = configStore.settings.audioPlayerDjPerspectiveColor

    return stored === 'spectrogram' ? 'spectrogram' : 'primary'
  },
  set: value => {
    if (!['primary', 'spectrogram'].includes(value)) {
      return
    }

    configStore.settings.audioPlayerDjPerspectiveColor = value
    configStore.saveStore()
  }
})

// Die Farb-Tabs der Perspektive (Primary/Farben) sollen sichtbar wirken:
// liegt ein globaler Color-Override an, beim Tab-Wechsel auf Modell-Default.
watch(perspectiveColor, () => {
  if (colorMode.value !== 'default') {
    colorMode.value = 'default'
  }
})

// Ansicht D (Wave-Surfer): Surfer ein-/ausblenden + Bewegungs-Glättung.
const surferShow = computed({
  get: () => configStore.settings.audioPlayerDjSurferShow !== false,
  set: value => {
    configStore.settings.audioPlayerDjSurferShow = value !== false
    configStore.saveStore()
  }
})

const surferGameModeOptions = computed(() => [
  {value: 'surfer', label: t('audioPlayer.waveformSurferModeSurfer')},
  {value: 'eq', label: t('audioPlayer.waveformSurferModeEq')},
  {value: 'eq-fixed', label: t('audioPlayer.waveformSurferModeEqFixed')}
])

const surferGameMode = computed({
  get: () => {
    const stored = configStore.settings.audioPlayerDjSurferGameMode

    return ['surfer', 'eq', 'eq-fixed'].includes(stored) ? stored : 'surfer'
  },
  set: value => {
    if (!['surfer', 'eq', 'eq-fixed'].includes(value)) {
      return
    }

    configStore.settings.audioPlayerDjSurferGameMode = value
    configStore.saveStore()
  }
})

watch(surferGameMode, () => {
  resetSurferInput({keepSpeed: true})
  surferState = null
})

watch(
  [liveMode, waveformViewMode, djMode, timelineTuneOpen, surferGameMode],
  () => {
    updateLiveAudioEffects(performance.now())
  }
)

// Live-Mode an/aus = Full Demo Refresh (Surfer/Spektrum/Handles sauber neu,
// synchron zum weiterlaufenden Audio).
watch(liveMode, () => {
  performFullDemoRefresh()
})

const surferSmoothing = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjSurferSmoothing)

    if (!Number.isFinite(stored)) {
      return 65
    }

    return Math.round(Math.min(100, Math.max(0, stored)))
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjSurferSmoothing = Math.round(
      Math.min(100, Math.max(0, numeric))
    )
    configStore.saveStore()
  }
})

function makeNumericSetting(key, {min, max, fallback, decimals = 0}) {
  const factor = 10 ** decimals

  return computed({
    get: () => {
      const stored = Number(configStore.settings[key])

      if (!Number.isFinite(stored)) {
        return fallback
      }

      return Math.round(Math.min(max, Math.max(min, stored)) * factor) / factor
    },
    set: value => {
      const numeric = Number(value)

      if (!Number.isFinite(numeric)) {
        return
      }

      configStore.settings[key] = Math.round(
        Math.min(max, Math.max(min, numeric)) * factor
      ) / factor
      configStore.saveStore()
    }
  })
}

const surferStyleOptions = computed(() => [
  {value: 'board', label: t('audioPlayer.waveformSurferStyleBoard')},
  {value: 'comet', label: t('audioPlayer.waveformSurferStyleComet')},
  {value: 'dart', label: t('audioPlayer.waveformSurferStyleDart')}
])

const surferStyle = computed({
  get: () => {
    const stored = configStore.settings.audioPlayerDjSurferStyle

    return ['board', 'comet', 'dart'].includes(stored) ? stored : 'board'
  },
  set: value => {
    if (!['board', 'comet', 'dart'].includes(value)) {
      return
    }

    configStore.settings.audioPlayerDjSurferStyle = value
    configStore.saveStore()
  }
})

const surferPositionOptions = computed(() => [
  {value: 'auto', label: t('audioPlayer.waveformSurferPosAuto')},
  {value: 'left', label: t('audioPlayer.waveformSurferPosLeft')},
  {value: 'center', label: t('audioPlayer.waveformSurferPosCenter')},
  {value: 'right', label: t('audioPlayer.waveformSurferPosRight')}
])

const surferPosition = computed({
  get: () => {
    const stored = configStore.settings.audioPlayerDjSurferPosition

    return ['auto', 'left', 'center', 'right'].includes(stored)
      ? stored
      : 'auto'
  },
  set: value => {
    if (!['auto', 'left', 'center', 'right'].includes(value)) {
      return
    }

    configStore.settings.audioPlayerDjSurferPosition = value
    configStore.saveStore()
  }
})

const surferSize = makeNumericSetting('audioPlayerDjSurferSize', {
  min: 0.6,
  max: 1.6,
  fallback: 1,
  decimals: 2
})

const surferTrail = makeNumericSetting('audioPlayerDjSurferTrail', {
  min: 0,
  max: 100,
  fallback: 60,
  decimals: 0
})

const surferTerrainSmoothX = makeNumericSetting(
  'audioPlayerDjSurferTerrainSmoothX',
  {min: 0, max: 100, fallback: 35, decimals: 0}
)

const surferTerrainSmoothY = makeNumericSetting(
  'audioPlayerDjSurferTerrainSmoothY',
  {min: 0, max: 100, fallback: 45, decimals: 0}
)

const surferFade = makeNumericSetting('audioPlayerDjSurferFade', {
  min: 0.2,
  max: 2.5,
  fallback: 1,
  decimals: 2
})

const surferKeybindFocus = computed({
  get: () => configStore.settings.audioPlayerDjSurferKeybindFocus === true,
  set: value => {
    configStore.settings.audioPlayerDjSurferKeybindFocus = value === true
    configStore.saveStore()
  }
})

function makeBooleanSetting(key, fallback = true) {
  return computed({
    get: () => (
      fallback
        ? configStore.settings[key] !== false
        : configStore.settings[key] === true
    ),
    set: value => {
      configStore.settings[key] = fallback ? value !== false : value === true
      configStore.saveStore()
    }
  })
}

const keybindTempoUp = makeBooleanSetting('audioPlayerDjKeybindTempoUp')
const keybindTempoDown = makeBooleanSetting('audioPlayerDjKeybindTempoDown')
const keybindSurferLeft = makeBooleanSetting('audioPlayerDjKeybindSurferLeft')
const keybindSurferRight = makeBooleanSetting('audioPlayerDjKeybindSurferRight')
const keybindEqLowUp = makeBooleanSetting('audioPlayerDjKeybindEqLowUp')
const keybindEqLowDown = makeBooleanSetting('audioPlayerDjKeybindEqLowDown')
const keybindEqMidUp = makeBooleanSetting('audioPlayerDjKeybindEqMidUp')
const keybindEqMidDown = makeBooleanSetting('audioPlayerDjKeybindEqMidDown')
const keybindEqHighUp = makeBooleanSetting('audioPlayerDjKeybindEqHighUp')
const keybindEqHighDown = makeBooleanSetting('audioPlayerDjKeybindEqHighDown')
const keybindJump = makeBooleanSetting('audioPlayerDjKeybindJump')
const keybindFullscreen = makeBooleanSetting('audioPlayerDjKeybindFullscreen')
const keybindReset = makeBooleanSetting('audioPlayerDjKeybindReset')
const surferLayerLive = makeBooleanSetting('audioPlayerDjSurferLayerLive')
const surferLayerBase = makeBooleanSetting('audioPlayerDjSurferLayerBase')
const surferLayerDifference = makeBooleanSetting(
  'audioPlayerDjSurferLayerDifference',
  false
)
const activeSurferLayerCount = computed(() => [
  surferLayerLive.value,
  surferLayerBase.value,
  surferLayerDifference.value
].filter(Boolean).length)

const surferJumpFormOptions = computed(() => [
  {value: 'peak', label: t('audioPlayer.waveformSurferJumpFormPeak')},
  {value: 'ripple', label: t('audioPlayer.waveformSurferJumpFormRipple')},
  {value: 'comb', label: t('audioPlayer.waveformSurferJumpFormComb')}
])

const surferJumpForm = computed({
  get: () => {
    const stored = configStore.settings.audioPlayerDjSurferJumpForm

    return ['peak', 'ripple', 'comb'].includes(stored) ? stored : 'peak'
  },
  set: value => {
    if (!['peak', 'ripple', 'comb'].includes(value)) {
      return
    }

    configStore.settings.audioPlayerDjSurferJumpForm = value
    configStore.saveStore()
  }
})

const surferJumpStrength = makeNumericSetting(
  'audioPlayerDjSurferJumpStrength',
  {min: 20, max: 300, fallback: 100, decimals: 0}
)

const surferJumpWidth = makeNumericSetting(
  'audioPlayerDjSurferJumpWidth',
  {min: 3, max: 50, fallback: 11, decimals: 0}
)

const surferJumpAttack = makeNumericSetting(
  'audioPlayerDjSurferJumpAttack',
  {min: 10, max: 1000, fallback: 55, decimals: 0}
)

const surferJumpDuration = makeNumericSetting(
  'audioPlayerDjSurferJumpDuration',
  {min: 400, max: 12000, fallback: 1500, decimals: 0}
)

const surferJumpFalloff = makeNumericSetting(
  'audioPlayerDjSurferJumpFalloff',
  {min: 0.5, max: 6, fallback: 1.7, decimals: 2}
)

const surferJumpStacks = makeNumericSetting(
  'audioPlayerDjSurferJumpStacks',
  {min: 1, max: 8, fallback: 4, decimals: 0}
)

const surferJumpHop = makeNumericSetting(
  'audioPlayerDjSurferJumpHop',
  {min: 0, max: 200, fallback: 100, decimals: 0}
)

const surferHoldStrength = makeNumericSetting(
  'audioPlayerDjSurferHoldStrength',
  {min: 0, max: 300, fallback: 35, decimals: 0}
)

const surferHoldDelay = makeNumericSetting(
  'audioPlayerDjSurferHoldDelay',
  {min: 0, max: 12000, fallback: 0, decimals: 0}
)

const surferHoldFade = makeNumericSetting(
  'audioPlayerDjSurferHoldFade',
  {min: 50, max: 12000, fallback: 450, decimals: 0}
)

const surferHoldPull = makeNumericSetting(
  'audioPlayerDjSurferHoldPull',
  {min: 10, max: 300, fallback: 100, decimals: 0}
)

const surferBounceBack = makeNumericSetting(
  'audioPlayerDjSurferBounceBack',
  {min: 0.1, max: 8, fallback: 1, decimals: 2}
)

const surferReverbMix = makeNumericSetting(
  'audioPlayerDjReverbMix',
  {min: 0, max: 100, fallback: 30, decimals: 0}
)

const surferReverbRoom = makeNumericSetting(
  'audioPlayerDjReverbRoom',
  {min: 0, max: 100, fallback: 50, decimals: 0}
)

const surferReverbDelay = makeNumericSetting(
  'audioPlayerDjReverbDelay',
  {min: 0, max: 250, fallback: 40, decimals: 0}
)

const surferReverbDecay = makeNumericSetting(
  'audioPlayerDjReverbDecay',
  {min: 0.2, max: 12, fallback: 2.5, decimals: 1}
)

const surferReverbDamping = makeNumericSetting(
  'audioPlayerDjReverbDamping',
  {min: 0, max: 100, fallback: 50, decimals: 0}
)

const reverbBandOnly = makeBooleanSetting('audioPlayerDjReverbBandOnly')

const reverbMode = computed({
  get: () => configStore.settings.audioPlayerDjReverbMode === true,
  set: value => {
    configStore.settings.audioPlayerDjReverbMode = value === true
    configStore.saveStore()
  }
})

const keybindReverb = makeBooleanSetting('audioPlayerDjKeybindReverb')

watch(reverbMode, enabled => {
  surferReverbDelayHeld = false
  surferReverbDelayLevel = 0
  surferReverbDelayRemaining = 0
  surferReverbDelayLastAt = 0
  surferKeyState.jump = false
  surferHoldLevel = 0
  surferHoldDelayRemaining = 0

  if (enabled) {
    surferJumpPulses = []
  }

  updateLiveAudioEffects(performance.now())
})

const surferLayerOpacity = makeNumericSetting(
  'audioPlayerDjSurferLayerOpacity',
  {min: 10, max: 100, fallback: 100, decimals: 0}
)

const liveClipLimit = makeNumericSetting(
  'audioPlayerDjLiveClipLimit',
  {min: 0, max: 100, fallback: 50, decimals: 0}
)

const liveOverdrive = makeNumericSetting(
  'audioPlayerDjLiveOverdrive',
  {min: 0, max: 100, fallback: 0, decimals: 0}
)

const liveOutput = makeNumericSetting(
  'audioPlayerDjLiveOutput',
  {min: 50, max: 150, fallback: 100, decimals: 0}
)

const surferJumpRing = computed({
  get: () => configStore.settings.audioPlayerDjSurferJumpRing !== false,
  set: value => {
    configStore.settings.audioPlayerDjSurferJumpRing = value !== false
    configStore.saveStore()
  }
})

function formatJumpMs(value) {
  const numeric = Number(value)

  return `${Math.round(Number.isFinite(numeric) ? numeric : 55)} ms`
}

function formatJumpDuration(value) {
  const numeric = Number(value)

  return `${((Number.isFinite(numeric) ? numeric : 1500) / 1000).toFixed(2)} s`
}

function formatHoldDelay(value) {
  const numeric = Number(value)

  return `${((Number.isFinite(numeric) ? numeric : 0) / 1000).toFixed(2)} s`
}

function formatHoldFade(value) {
  const numeric = Number(value)

  return `${((Number.isFinite(numeric) ? numeric : 450) / 1000).toFixed(2)} s`
}

function formatReverbDelay(value) {
  const numeric = Number(value)

  return `${Math.round(Number.isFinite(numeric) ? numeric : 40)} ms`
}

function formatReverbDecay(value) {
  const numeric = Number(value)

  return `${(Number.isFinite(numeric) ? numeric : 2.5).toFixed(1)} s`
}

function formatJumpFalloff(value) {
  const numeric = Number(value)

  return (Number.isFinite(numeric) ? numeric : 1.7).toFixed(2)
}

function formatJumpStacks(value) {
  const numeric = Number(value)

  return `${Math.round(Number.isFinite(numeric) ? numeric : 4)}×`
}

function formatBounceBack(value) {
  const numeric = Number(value)

  return `${(Number.isFinite(numeric) ? numeric : 1).toFixed(2)}×`
}

function formatSurferSize(value) {
  const numeric = Number(value)

  return `${(Number.isFinite(numeric) ? numeric : 1).toFixed(2)}×`
}

const surferControlsActive = computed(
  () => !isLayerPlayer.value &&
    !isInline.value &&
    djMode.value &&
    showPlayer.value &&
    timelineTuneOpen.value &&
    waveformViewMode.value === 'surfer'
)

watch(surferControlsActive, active => {
  if (typeof document !== 'undefined') {
    if (active) {
      document.documentElement.dataset.hgcSurferControls = '1'
    } else {
      delete document.documentElement.dataset.hgcSurferControls
    }
  }

  if (active) {
    // Surfer-Tastatur hat Vorrang vor Video-Shortcuts (auch bei Capture).
    // Reverb-Modus startet immer im Default (aus), damit Space = Jump/Boost.
    if (reverbMode.value) {
      reverbMode.value = false
    }
    setActiveMedia('audio')
    return
  }

  // Reverb-Modus ist ein temporärer Surfer-Modus: beim Verlassen automatisch
  // aus, damit Space beim nächsten Surfer-Start wieder Jump/Boost ist.
  if (reverbMode.value) {
    reverbMode.value = false
  }

  persistSurferSpeed()
  resetSurferInput({keepSpeed: true})
})

// Test-Landschaft (Ansichten C/D): FFT-Abtastung, Paint-Rate, Blur, Overlap,
// Overlay-Deckkraft.
const landscapeFftExp = makeNumericSetting('audioPlayerDjLandscapeFftExp', {
  min: 7,
  max: 11,
  fallback: 8,
  decimals: 0
})

const landscapePaintRate = makeNumericSetting(
  'audioPlayerDjLandscapePaintRate',
  {min: 1, max: 60, fallback: 60, decimals: 0}
)

const landscapeBlur = makeNumericSetting('audioPlayerDjLandscapeBlur', {
  min: 0,
  max: 12,
  fallback: 0,
  decimals: 1
})

const landscapeOverlap = makeNumericSetting(
  'audioPlayerDjLandscapeOverlap',
  {min: 0, max: 100, fallback: 50, decimals: 0}
)

const landscapeOverlay = makeNumericSetting(
  'audioPlayerDjLandscapeOverlay',
  {min: 0, max: 200, fallback: 100, decimals: 0}
)

function formatLandscapeFft(value) {
  const exponent = Number(value)

  if (!Number.isFinite(exponent)) {
    return '256'
  }

  return `${Math.round(2 ** Math.min(11, Math.max(7, exponent)))}`
}

function formatLandscapeBlur(value) {
  const numeric = Number(value)

  return `${(Number.isFinite(numeric) ? numeric : 0).toFixed(1)} px`
}

// Multi-Modus: nur der Haupt-Player (nicht Extra-Layer/Inline) bekommt einen
// sanften goldenen Rand, aber erst wenn mehrere Audio-Player aktiv sind.
const {layers: audioPlayerLayers} = useAudioPlayerLayers()
const showMultiAccent = computed(
  () => !isLayerPlayer.value &&
    !isInline.value &&
    configStore.settings.musicLibraryMultiPlayer === true &&
    isPlayerVisible.value &&
    audioPlayerLayers.value.length >= 1
)

// Layer-Player haben eine eigene, lokale Ansicht (Einklappen wirkt nur auf
// diese Instanz, nicht auf den Haupt-Player/andere Layer), starten aber im
// selben Modus wie der Haupt-Player (z. B. Mini, wenn global Mini gewählt ist).
const VIEW_VALUES = ['full', 'small', 'mini']
const layerView = ref(
  VIEW_VALUES.includes(configStore.settings.audioPlayerView)
    ? configStore.settings.audioPlayerView
    : 'full'
)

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

    if (isLayerPlayer.value) {
      return layerView.value
    }

    const stored = configStore.settings.audioPlayerView

    return VIEW_VALUES.includes(stored) ? stored : 'full'
  },
  set: value => {
    if (isInline.value || !VIEW_VALUES.includes(value)) {
      return
    }

    if (isLayerPlayer.value) {
      layerView.value = value
    } else {
      configStore.settings.audioPlayerView = value
      configStore.saveStore()
    }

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
  () => !isInline.value &&
    !linkedVideoActive.value &&
    (docked.value || view.value === 'mini')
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

/*
 * DJ-Mode: Overlay dauerhaft eingeblendet (DJ-Button kann es ein-/ausblenden),
 * sobald ein Track mit Dauer geladen und nicht im Mini-Modus ist.
 */
watch(djMode, enabled => {
  timelineTunePinned.value = enabled

  if (!enabled) {
    cancelCloseTimelineTune()
    resetPitchImmediate()
  }
}, {immediate: true})

watch(
  [
    timelineTunePinned,
    djMode,
    canTimelineTune,
    () => view.value !== 'mini',
    () => $q.screen.gt.sm
  ],
  ([pinned, enabled, can, notMini, desktop]) => {
    const show = pinned && enabled && can && notMini && desktop

    if (show === timelineTuneOpen.value) {
      return
    }

    timelineTuneOpen.value = show

    if (show) {
      nextTick(() => {
        positionTimelineTune()
        startWaveform()
      })
    } else {
      stopWaveformDrawing()
      resetPitchImmediate()
    }
  },
  {immediate: true}
)

watch(view, async () => {
  if (!timelineTuneOpen.value) {
    return
  }

  await nextTick()
  positionTimelineTune()

  if (positionRefreshTimer !== null) {
    clearTimeout(positionRefreshTimer)
  }

  // Nach dem Ansichts-Morph (FLIP) sitzt die Timeline final an neuer Stelle.
  positionRefreshTimer = setTimeout(() => {
    positionRefreshTimer = null
    positionTimelineTune()
  }, 320)
})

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
  {value: 'classic', label: t('audioPlayer.edgeClassic')}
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
    if (isLayerPlayer.value) {
      return
    }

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
 * Lokale Tasten auf der fokussierten Player-Karte nutzen dieselbe Keymap wie
 * der globale Handler (inkl. aktivem Medium, Menü-/Dialog-Schutz).
 */
// Mini-Modus: nach 3 s ohne Interaktion auf 50 % abdunkeln; Interaktion zeigt
// sofort wieder voll (Fade-out 0.5 s linear, Fade-in direkt).
const MINI_IDLE_MS = 3000
const miniIdle = ref(false)
let miniIdleTimer = null

function clearMiniIdleTimer() {
  if (miniIdleTimer !== null) {
    clearTimeout(miniIdleTimer)
    miniIdleTimer = null
  }
}

function noteMiniInteraction() {
  miniIdle.value = false
  clearMiniIdleTimer()

  if (!compactBar.value || !showPlayer.value) {
    return
  }

  miniIdleTimer = setTimeout(() => {
    miniIdleTimer = null

    if (compactBar.value && showPlayer.value) {
      miniIdle.value = true
    }
  }, MINI_IDLE_MS)
}

function onPlayerFocusIn() {
  setActiveMedia('audio')
  noteMiniInteraction()
}

function onPlayerPointerDown() {
  setActiveMedia('audio')
  noteMiniInteraction()
}

function handlePlayerKeydown(event) {
  noteMiniInteraction()

  if (surferControlsActive.value) {
    if (handleSurferKeyDown(event)) {
      event.preventDefault()
      event.stopPropagation()
      return
    }

    if (isSurferKeybindFocusCapture(event)) {
      event.preventDefault()
      event.stopPropagation()
      return
    }
  }

  if (!handleAudioShortcut(event)) {
    return
  }

  event.preventDefault()
  event.stopPropagation()
}

watch(
  [compactBar, showPlayer],
  ([compact, visible]) => {
    if (compact && visible) {
      noteMiniInteraction()
      return
    }

    clearMiniIdleTimer()
    miniIdle.value = false
  },
  {flush: 'post'}
)

onBeforeUnmount(clearMiniIdleTimer)

onMounted(async () => {
  if (isLayerPlayer.value) {
    return
  }

  // Erst den gespeicherten Stand laden, dann die Ordnerberechtigung prüfen.
  await musicStore.loadStore()
  await musicStore.restoreFolder()
  // Restored Queue/Track: Datei sofort vorladen (Dateipfad-Priorität), damit
  // Play nach einem Reload ohne Nachladen direkt startet.
  preloadCurrentTrack?.()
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

/* Multi-Modus mit >1 Player: nur im minimierten Mini-Modus bekommt der
   Haupt-Player 16 px mehr Einzug nach rechts; Small/Big behalten Default. */
.audio-player-overlay--multi-accent.audio-player-overlay--mini-mode:not(.audio-player-overlay--inline):not(.audio-player-overlay--stacked) {
  padding-right: 32px;
}

.audio-player-overlay--multi-accent.audio-player-overlay--mini-mode.audio-player-overlay--compact:not(.audio-player-overlay--inline):not(.audio-player-overlay--stacked) {
  padding-right: 24px;
}

/* Multi-Audio-Player-Modus: sanfter goldener Rand nur am Haupt-Player. */
.audio-player-overlay--multi-accent .wrapper {
  box-shadow:
    0 14px 38px rgba(0, 0, 0, 0.32),
    0 4px 12px rgba(0, 0, 0, 0.22),
    0 0 22px rgba(245, 200, 100, 0.28),
    0 0 0 1px rgba(245, 200, 100, 0.45);
}

body.body--dark .audio-player-overlay--multi-accent .wrapper {
  box-shadow:
    0 16px 42px rgba(0, 0, 0, 0.55),
    0 4px 14px rgba(0, 0, 0, 0.4),
    0 0 24px rgba(245, 200, 100, 0.3),
    0 0 0 1px rgba(245, 200, 100, 0.45);
}

.audio-player-overlay--multi-accent .wrapper::before {
  content: '';

  position: absolute;
  inset: 0;
  z-index: 15;

  border-radius: inherit;
  box-shadow:
    inset 0 0 0 1.5px rgba(245, 200, 100, 0.55),
    inset 0 0 18px rgba(245, 200, 100, 0.16);

  pointer-events: none;
}

/*
 * Rand-Designs (nur Overlay, `hgc-config.audioPlayerEdge`):
 *   fade    Bloom + Blur + weicher Verlauf (Default)
 *   soft    leichter Verlauf, etwas Blur
 *   classic alte Optik: runde Kante, keine Maske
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

/* Layer-Modus: kein eigenes Fixed-Overlay; die Stack-Hülle positioniert. */
.audio-player-overlay .wrapper.wrapper--mini-idle {
  opacity: 0.5;

  transition:
    max-width 0.42s cubic-bezier(0.4, 0, 0.2, 1),
    transform 0.42s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.5s linear;
}

.audio-player-overlay--stacked {
  position: relative;
  inset: auto;
  z-index: auto;

  box-sizing: border-box;
  width: 100%;

  /* Gleiche seitliche Gutter wie der Haupt-Player; die Stack-Hülle selbst
     hat kein Padding mehr (sonst doppelter Einzug für Extra-Layer). */
  padding: 0 16px;

  pointer-events: none;
}

.audio-player-overlay--stacked.audio-player-overlay--compact {
  padding: 0 8px;
}

.audio-player-overlay--stacked .wrapper {
  pointer-events: auto;
}

.audio-player-overlay--stacked.audio-player-overlay--docked {
  /* `container-type: inline-size` würde bei width:auto die Breite auf 0
     kollabieren – volle Breite behalten und die Mini-Leiste rechts ausrichten. */
  width: 100%;
  padding: 0 16px;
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

.audio-player__timeline-host {
  display: flex;
  flex: 1 1 auto;
  align-items: center;

  min-width: 0;
}

/* DJ-Overlay über der Timeline (per Teleport im Body, daher eigene
   Theme-Fläche): Waveform-Canvas, Canvas-Modell-Tabs, Fine-Tuner. */
.audio-player__timeline-tune {
  position: fixed;
  z-index: 3600;

  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;

  box-sizing: border-box;
  width: 300px;
  max-width: calc(100vw - 32px);
  padding: 8px 10px 6px;

  border: 1px solid color-mix(in srgb, var(--q-primary) 32%, transparent);
  border-radius: 16px;

  background: color-mix(in srgb, #14121b 92%, var(--q-primary) 8%);
  box-shadow:
    0 10px 28px rgba(0, 0, 0, 0.45),
    0 0 18px color-mix(in srgb, var(--q-primary) 18%, transparent);

  transform: translate(-50%, -100%);
  pointer-events: auto;

  cursor: grab;
  touch-action: none;
}

.audio-player__timeline-tune--dragging {
  user-select: none;

  cursor: grabbing;
}

.audio-player__timeline-tune--dragging * {
  cursor: grabbing !important;
}

.audio-player__timeline-tune--edge,
.audio-player__timeline-tune--edge * {
  cursor: var(--dj-overlay-cursor) !important;
}

.audio-player__timeline-tune--resizing {
  user-select: none;
}

.audio-player__dj-settings {
  display: flex;
  flex-direction: column;
  gap: 8px;

  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  padding: 8px;
}

.audio-player__dj-settings > * {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: 100%;
}

.audio-player__live-mode {
  flex: 0 0 auto;
  padding: 10px 12px;

  border: 1px solid color-mix(in srgb, var(--q-primary) 30%, transparent);
  border-radius: 12px;

  background: color-mix(in srgb, var(--q-primary) 7%, transparent);

  transition:
    border-color 0.18s ease,
    background 0.18s ease,
    box-shadow 0.18s ease;
}

.audio-player__live-mode--surfer {
  flex: 0 0 auto;
  padding: 8px 10px;

  border-radius: 10px;
}

.audio-player__live-mode--surfer .audio-player__live-mode-title {
  font-size: 11px;
}

.audio-player__live-mode--active {
  border-color: color-mix(in srgb, var(--q-primary) 72%, transparent);
  background: color-mix(in srgb, var(--q-primary) 14%, transparent);
  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--q-primary) 30%, transparent),
    0 0 18px color-mix(in srgb, var(--q-primary) 28%, transparent);
}

.audio-player__live-mode-main {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

.audio-player__live-mode-title {
  display: flex;
  align-items: center;
  gap: 6px;

  font-size: 12px;
  font-weight: 700;
}

.audio-player__live-mode-toggle {
  flex: 0 0 auto;
}

.audio-player__live-mode-hint {
  margin-top: 4px;

  font-size: 11px;
  line-height: 1.35;
  opacity: 0.72;
}

.audio-player__live-mode-expander {
  margin-top: 8px;

  overflow: hidden;

  border-radius: 8px;
  background: color-mix(in srgb, var(--q-primary) 5%, transparent);
}

.audio-player__live-mode-expander :deep(.q-item) {
  min-height: 28px;
  padding: 4px 8px;

  font-size: 11px;
}

.audio-player__live-mode-expander :deep(.q-expansion-item__content) {
  border-top: 1px solid color-mix(in srgb, var(--q-primary) 16%, transparent);
  background: rgba(128, 128, 128, 0.06);
}

.audio-player__live-mode-controls {
  display: flex;
  flex-direction: column;
  gap: 4px;

  padding: 8px 10px 10px;
}

.audio-player__timeline-tune-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.audio-player__timeline-tune-btn {
  min-width: 26px !important;
  min-height: 26px !important;
  padding: 3px !important;

  color: var(--q-primary);
}

.audio-player__capture-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  margin-top: 6px;
}

.audio-player__capture-row .audio-player__live-mode-title {
  font-size: 11px;
}

.audio-player__btn-capture {
  color: var(--q-primary);
}

.audio-player__btn-dim.audio-player__btn-dj--active {
  opacity: 1 !important;
}

.audio-player__timeline-pitch {
  position: relative;
  display: flex;
  align-items: center;

  width: 132px;
  height: 26px;
  padding: 0 4px;
}

.audio-player__timeline-pitch-slider {
  width: 100%;
}

.audio-player__timeline-tune > :not(.audio-player__timeline-stage) {
  flex: 0 0 auto;
}

.audio-player__timeline-stage {
  position: relative;

  display: block;
  flex: 1 1 0;

  width: 100%;
  min-width: 0;
  min-height: 48px;

  border-radius: 10px;
  overflow: hidden;
}

.audio-player__timeline-waveform {
  position: absolute;
  inset: 0;

  display: block;

  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;

  border-radius: 10px;

  background: rgba(0, 0, 0, 0.25);
  color: var(--q-primary);

  cursor: pointer;
}

.audio-player__timeline-waveform:focus-visible {
  outline: 2px solid color-mix(in srgb, var(--q-primary) 60%, transparent);
  outline-offset: 2px;
}

.audio-player__timeline-stage:fullscreen {
  width: 100vw !important;
  height: 100vh !important;
  max-width: none;
  max-height: none;

  border-radius: 0;

  background: #0b0a10;
  cursor: default;
}

.audio-player__timeline-stage:fullscreen .audio-player__timeline-waveform {
  width: 100% !important;
  height: 100% !important;
  max-width: none;
  max-height: none;

  border-radius: 0;

  background: #0b0a10;
  cursor: default;
}

.audio-player__timeline-history-row,
.audio-player__timeline-perspective-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
}

.audio-player__timeline-waveform-tabs {
  align-self: center;
}

.audio-player__timeline-waveform-tabs :deep(.q-btn) {
  min-height: 22px;
  padding: 0 5px;

  font-size: 9.5px;
}

.audio-player__timeline-resolution-btn {
  flex: 0 0 auto;
  min-width: 22px !important;
  min-height: 22px !important;
  padding: 2px !important;

  color: var(--q-primary);
}

.audio-player__dj-view-header {
  display: flex;
  width: 100%;
}

.audio-player__dj-view-tabs {
  width: 100%;
}

.audio-player__dj-view-tabs :deep(.q-btn) {
  flex: 1 1 0;
  min-height: 26px;
  padding: 0 6px;

  font-size: 11px;
}

.audio-player__spectro-panel {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 6px;

  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-height: min(66vh, 600px);
  padding-right: 4px;

  overflow-y: auto;
  scrollbar-gutter: stable;
}

.audio-player__spectro-panel > * {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: 100%;
}

.audio-player__spectro-panel > .q-separator {
  flex: 0 0 auto;

  margin: 0;
}

.audio-player__expander {
  flex: 0 0 auto;
  align-self: stretch;

  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: 100%;

  border: 1px solid color-mix(in srgb, currentColor 12%, transparent);
  border-radius: 10px;
  background: rgba(128, 128, 128, 0.04);
  overflow: hidden;
}

.audio-player__expander :deep(.q-expansion-item__container),
.audio-player__expander :deep(.q-expansion-item__content) {
  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: 100%;
}

.audio-player__expander :deep(.q-item) {
  min-height: 32px;
  padding: 5px 10px;

  font-size: 12px;
  font-weight: 600;
}

.audio-player__expander :deep(.q-expansion-item__content) {
  border-top: 1px solid color-mix(in srgb, currentColor 10%, transparent);
  background: rgba(128, 128, 128, 0.06);
}

.audio-player__expander-body {
  display: flex;
  flex-direction: column;
  gap: 6px;

  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  padding: 8px 10px 10px;
}

.audio-player__expander-body > .q-separator {
  margin: 2px 0;
}

.audio-player__spectro-grid {
  display: flex;
  flex-direction: column;
  gap: 2px;

  width: 100%;
}

.audio-player__spectro-grid .audio-player__spectro-section {
  min-width: 0;
}

.audio-player__spectro-section {
  min-width: 0;
}

.audio-player__spectro-grid .audio-player__spectro-label-row {
  align-items: flex-start;
  gap: 4px;
}

.audio-player__spectro-grid .audio-player__spectro-heading {
  font-size: 10px;
  line-height: 1.25;
}

.audio-player__spectro-grid .audio-player__speed-value {
  min-width: 0;

  font-size: 10px;
  white-space: nowrap;
}

@media (max-width: 360px) {
  .audio-player__spectro-grid {
    grid-template-columns: 1fr;
  }
}

.audio-player__spectro-section {
  display: flex;
  flex-direction: column;
  gap: 2px;

  box-sizing: border-box;
  width: 100%;
  min-width: 0;
  max-width: 100%;
  margin: 0;
}

.audio-player__spectro-heading {
  font-size: 11px;
  font-weight: 600;
  opacity: 0.72;
  letter-spacing: 0.02em;
}

.audio-player__spectro-label-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}

/* Slider-Zeile: Label – Regler – Wert nebeneinander, tight gestapelt. */
.audio-player__spectro-section--slider {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
  min-height: 24px;
}

.audio-player__spectro-section--slider .audio-player__spectro-heading {
  flex: 0 0 42%;
  min-width: 0;

  overflow: hidden;
  font-size: 11px;
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.audio-player__spectro-section--slider .audio-player__spectro-slider {
  flex: 1 1 0;
  width: auto;
  min-width: 0;
}

.audio-player__spectro-section--slider .audio-player__speed-value {
  flex: 0 0 auto;
  min-width: 40px;

  font-size: 10px;
}

.audio-player__spectro-tabs {
  width: 100%;
  margin-top: 2px;
}

.audio-player__spectro-tabs :deep(.q-btn) {
  flex: 1 1 0;
  min-height: 26px;
  padding: 0 6px;

  font-size: 11px;
}

.audio-player__spectro-slider {
  width: 100%;
}

/* Settings-Slider: kompaktes dichtes Padding, damit Label + Regler flach bleiben. */
.audio-player__spectro-slider :deep(.q-slider__track-container--h),
.audio-player__speed-slider :deep(.q-slider__track-container--h) {
  padding: 4px 0;
}

.audio-player__spectro-toggle {
  display: flex;
  width: 100%;
  min-height: 24px;
  margin: 0;
  font-size: 12px;
}

.audio-player__spectro-toggle + .audio-player__spectro-toggle {
  margin-top: -4px;
}

.audio-player__keybind-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.audio-player__keybind-row {
  display: flex;
  align-items: center;
  width: 100%;
  min-height: 24px;
  margin: 0;
  font-size: 12px;
}

.audio-player__keybind-row :deep(.q-checkbox),
.audio-player__keybind-row :deep(.q-toggle) {
  font-size: 12px;
}

.audio-player__spectro-reset {
  flex: 0 0 auto;

  min-height: 28px;

  font-size: 11px;
}

.audio-player__speed-panel {
  min-width: 220px;
  padding: 8px 10px 10px;
}

.audio-player__speed-row {
  display: flex;
  align-items: center;
  gap: 2px;
  min-width: 0;
}

.audio-player__spectro-section--slider .audio-player__speed-row {
  flex: 1 1 0;
}

.audio-player__speed-slider {
  flex: 1 1 auto;
  min-width: 0;
}

.audio-player__speed-btn {
  flex: 0 0 auto;
  min-width: 24px !important;
  min-height: 24px !important;
  padding: 2px !important;

  color: var(--q-primary);
}

.audio-player__speed-value {
  flex: 0 0 auto;
  min-width: 46px;

  font-size: 11px;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.audio-player__timeline-rate {
  position: absolute;
  bottom: 15px;

  color: var(--q-primary);

  font-size: 10px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.04em;
  white-space: nowrap;

  text-shadow:
    0 0 6px color-mix(in srgb, var(--q-primary) 65%, transparent),
    0 0 14px color-mix(in srgb, var(--q-primary) 35%, transparent);

  pointer-events: none;
}

.audio-player__timeline-overlay-settings {
  position: absolute;
  right: 10px;
  bottom: 10px;

  min-width: 22px !important;
  min-height: 22px !important;
  padding: 2px !important;

  color: var(--q-primary);
  opacity: 0.75;
}

.audio-player__timeline-refresh-settings {
  right: 38px;
}

.audio-player__timeline-refresh-settings--surfer {
  right: 94px;
}

.audio-player__timeline-surfer-settings {
  right: 38px;
}

.audio-player__timeline-layers-settings {
  right: 66px;
}

.audio-player__timeline-rate {
  right: 66px;
}

.audio-player__timeline-rate--with-surfer {
  right: 122px;
}

.audio-player__layers-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  width: 100%;

  font-size: 12px;
  font-weight: 700;
}

.audio-player__layers-header-title {
  display: flex;
  align-items: center;
  gap: 6px;
}

.audio-player__layers-count {
  font-size: 10px;
  font-weight: 600;
  opacity: 0.62;
}

.audio-player__layer-list {
  min-width: 240px;
  padding: 4px 0;
}

.audio-player__layer-item {
  min-height: 44px !important;
  padding: 4px 10px !important;
}

.audio-player__layer-item--active {
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
}

.audio-player__layer-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;

  width: 28px;
  height: 28px;

  border: 1px solid currentColor;
  border-radius: 8px;
  background: color-mix(in srgb, currentColor 12%, transparent);
}

.audio-player__layer-icon--live {
  color: #67e8f9;
}

.audio-player__layer-icon--base {
  color: #cbd5e1;
}

.audio-player__layer-icon--difference {
  color: #fbbf24;
}

.audio-player__layer-check {
  font-size: 18px;
  opacity: 0.32;
}

.audio-player__layer-item--active .audio-player__layer-check {
  color: var(--q-primary);
  opacity: 1;
}

.audio-player__layer-opacity {
  padding: 6px 10px 8px;
}

.audio-player__timeline-overlay-settings.audio-player__btn-menu-open {
  opacity: 1 !important;
}

.audio-player__timeline-pitch-mark {
  position: absolute;
  top: 50%;
  left: 50%;
  z-index: 1;

  width: 1px;
  height: 12px;

  background: rgba(255, 255, 255, 0.35);

  transform: translate(-50%, -50%);
  pointer-events: none;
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

.audio-player__dj-menu {
  width: 380px !important;
  max-width: calc(100vw - 24px) !important;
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
