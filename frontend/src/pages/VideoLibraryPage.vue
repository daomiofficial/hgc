<template>
  <q-page
    ref="pageRef"
    class="video-library-page"
    :style="pageStyle"
  >
    <!-- VIDEO LIBRARY -->
    <wrapper-card
      :width="isWide ? 'full' : 'narrow'"
      mobile-full
      class="video-library-page__library-card"
    >
      <wrapper-header :title="$t('navigation.libraries.video')">
        <template #actions>
          <BtnWrapper
            icon="mdi-sync"
            :size="36"
            icon-size="20px"
            :aria-label="$t('videoLibrary.syncWithFolder')"
            @click="contentRef?.refreshVideoFolder?.()"
          >
            <q-tooltip>{{ $t('videoLibrary.syncWithFolder') }}</q-tooltip>
          </BtnWrapper>

          <OfflineFilesButton />

          <q-btn
            dense
            flat
            round
            icon="mdi-arrow-left-right"
            class="q-mr-xs toolbar-btn"
            :aria-label="isWide ? $t('musicLibraryPage.narrowView') : $t('musicLibraryPage.wideView')"
            @click="toggleWidth"
          >
            <q-tooltip>{{ isWide ? $t('musicLibraryPage.narrowView') : $t('musicLibraryPage.wideView') }}</q-tooltip>
          </q-btn>

          <VideoLibrarySettingsButton/>
        </template>

        <template #info>
          <div class="text-body2 text-left">
            {{ $t('libraryInfo.video') }}
          </div>
        </template>
      </wrapper-header>

      <VideoLibraryContent
        ref="contentRef"
        :active-video-id="configStore.settings.videoLibraryMultiPlayer === true
          ? null
          : (activeVideo?.youtubeId || activeVideo?.id || null)"
        :active-video-ids="activeVideoIds"
        :focus-video-id="initialFocusVideoId"
        @select-video="selectVideo"
        @playback-list="playbackList = $event"
      />
    </wrapper-card>

    <!-- VIDEO PLAYER -->
    <wrapper-card width="full" mobile-full>
      <div
        ref="playerSlotRef"
        class="video-auto-mini-slot"
        data-video-auto-mini-slot
      >
        <VideoPlayer
          ref="playerRef"
          :video="activeVideo"
          :autoplay="false"
          :auto-mini-play-token="playToken"
          @previous="playSiblingVideo(-1)"
          @next="playSiblingVideo(1)"
          auto-mini
        />
      </div>
    </wrapper-card>
  </q-page>
</template>

<script setup>
// region IMPORTS
import {computed, nextTick, onMounted, ref, watch} from 'vue'

import {Notify} from 'quasar'
import {i18n} from '@/boot/i18n'

import WrapperCard from "@/components/wrapper/WrapperCard.vue";
import WrapperHeader from "@/components/wrapper/WrapperHeader.vue";
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import OfflineFilesButton from '@/components/localFiles/OfflineFilesButton.vue'

import VideoLibraryContent from '@/components/video-library/VideoLibraryContent.vue'
import VideoLibrarySettingsButton from '@/components/video-library/VideoLibrarySettingsButton.vue'
import VideoPlayer from '@/components/VideoPlayer.vue'

import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {isSameVideo, useVideoMiniPlayer} from '@/composables/useVideoMiniPlayer'
import {useVideoMiniPlayerLayers} from '@/composables/useVideoMiniPlayerLayers'
import {useVideoPlayerHeaderCollapse} from '@/composables/useVideoPlayerHeaderCollapse'
import {useViewportFitPage} from '@/composables/useViewportFitPage'
// endregion

// region VARIABLES
const {pageRef, pageStyle} = useViewportFitPage()
const storeVideoLibrary = useStoreVideoLibrary()
const configStore = useStoreConfig()
const contentRef = ref(null)

const isWide = computed({
  get: () => configStore.settings.videoLibraryWide === true,
  set: value => {
    configStore.settings.videoLibraryWide = value === true
    configStore.saveStore?.()
  }
})

function toggleWidth() {
  isWide.value = !isWide.value
}
const {
  consumePendingReturn,
  isOpen: miniPlayerOpen,
  activeVideo: miniPlayerVideo,
  openMiniPlayer
} = useVideoMiniPlayer()
const {
  spawnVideoMiniLayer,
  layers: videoMiniLayers,
  maxLayers: maxVideoMiniLayers
} = useVideoMiniPlayerLayers()

const videoIdentityValues = video => (
  [video?.youtubeId, video?.id].filter(Boolean).map(String)
)

// Im Multi-Modus markiert die Library alle Filme, die gerade in offenen
// Mini-Playern liegen (Main-Mini + Extra-Panels); geschlossene Player fallen
// sofort aus der Markierung. Im Einzelmodus bleibt activeVideoId zuständig.
const activeVideoIds = computed(() => {
  if (configStore.settings.videoLibraryMultiPlayer !== true) {
    return []
  }

  const ids = []

  if (miniPlayerOpen.value && miniPlayerVideo.value) {
    ids.push(...videoIdentityValues(miniPlayerVideo.value))
  }

  for (const layer of videoMiniLayers.value) {
    ids.push(...videoIdentityValues(layer.video))
  }

  return [...new Set(ids)]
})

// Rückkehr aus dem globalen Mini-Player ("Zurück zu Video Library"):
// dasselbe Video an derselben Stelle und im selben Play-Zustand fortsetzen.
const restoredMiniReturn = consumePendingReturn()

// Offener Mini-Player beim direkten Öffnen der Library: dessen Video in der
// Liste fokussieren und als Seiten-Player übernehmen.
const miniFocusVideo = miniPlayerOpen.value && miniPlayerVideo.value
  ? storeVideoLibrary.videos.find(video =>
    isSameVideo(video, miniPlayerVideo.value)
  ) ?? null
  : null
const initialFocusVideo = restoredMiniReturn?.video ?? miniFocusVideo ?? null
const initialFocusVideoId = initialFocusVideo
  ? initialFocusVideo.youtubeId || initialFocusVideo.id
  : null

const playerRef = ref(null)
const playerSlotRef = ref(null)
const activeVideo = ref(
  initialFocusVideo ?? storeVideoLibrary.videos[0] ?? null
)
const playbackList = ref([])
const playToken = ref(0)

watch(
  () => storeVideoLibrary.videos,
  videos => {
    if (!activeVideo.value && videos.length) {
      activeVideo.value = videos[0]
    }
  },
  {immediate: true}
)

useVideoPlayerHeaderCollapse(playerSlotRef)
// endregion

// region LIFECYCLE HOOKS

onMounted(() => {
  if (!restoredMiniReturn) {
    return
  }

  nextTick(() => {
    playerRef.value?.resumeFromMiniPlayer?.({
      currentTime: restoredMiniReturn.currentTime,
      playing: restoredMiniReturn.playing
    })
  })
})

// endregion

// region FUNCTIONS

// selects which video is to currently play
function selectVideo(video) {
  if (configStore.settings.videoLibraryMultiPlayer === true) {
    // Der rechte Haupt-Mini bleibt der erste/älteste Film und läuft weiter.
    // Neue Videos erscheinen als Extra-Panels links in der Reihe; nur der
    // allererste Start übernimmt den Haupt-Mini.
    if (!miniPlayerOpen.value || !miniPlayerVideo.value) {
      openMiniPlayer(video, {autoplay: true})
      return
    }

    const spawned = spawnVideoMiniLayer(video, {autoplay: true})

    if (!spawned) {
      Notify.create({
        type: 'warning',
        message: i18n.global.t('libraryPlayerMode.maxPlayers', {
          count: maxVideoMiniLayers
        })
      })
    }

    return
  }

  activeVideo.value = video
  playToken.value += 1
}

// Overlay-Pfeile/Kurztasten: durch die sichtbare Liste oben blättern und
// das Zielvideo im aktuellen Modus (groß, Fullscreen oder Mini) starten.
function playSiblingVideo(direction) {
  const list = playbackList.value

  if (!list.length) {
    return
  }

  const currentIndex = list.findIndex(video =>
    isSameVideo(video, activeVideo.value)
  )
  const target = currentIndex === -1
    ? list[direction > 0 ? 0 : list.length - 1]
    : list[currentIndex + direction]

  if (!target) {
    return
  }

  activeVideo.value = target
  playerRef.value?.playWhenReady?.()
}

// endregion
</script>

<style lang="scss">
.video-library-page :deep(.hgc-fade-separator) {
  display: none;
}

/*
 * Desktop-Viewport-Fit der Library-Karte: füllt die Viewport-Höhe abzüglich
 * Header/Audio-Player-Padding; der Player bleibt als zweite Karte darunter
 * scrollbar, die Library-Liste scrollt intern.
 */
@media (min-width: 600px) {
  .video-library-page .video-library-page__library-card {
    display: flex;
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: center;
    justify-content: flex-start;

    height: calc(100dvh - var(--viewport-fit-top, 84px));
    min-height: 0;
    box-sizing: border-box;
  }

  .video-library-page .video-library-page__library-card .wrapper-card__card {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
  }

  .video-library-page .video-library-page__library-card .video-library__body {
    flex: 1 1 0;
    height: auto;
    min-height: 0;
  }

  .video-library-page .video-library-page__library-card .video-library__playlists-tab {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-height: 0;
  }

  .video-library-page .video-library-page__library-card .video-library__playlist-list,
  .video-library-page .video-library-page__library-card .video-library__playlist-videos {
    flex: 1 1 0;
    min-height: 0;
    max-height: none;
  }
}
</style>
