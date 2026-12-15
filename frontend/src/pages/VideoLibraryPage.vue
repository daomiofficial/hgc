<template>
  <q-page>
    <!-- VIDEO LIBRARY -->
    <wrapper-card width="full" mobile-full>
      <wrapper-header :title="$t('navigation.libraries.video')">
        <template #actions>
          <VideoLibrarySettingsButton/>
        </template>
      </wrapper-header>

      <VideoLibraryContent
        :active-video-id="activeVideo?.youtubeId || activeVideo?.id || null"
        :focus-video-id="initialFocusVideoId"
        @select-video="selectVideo"
        @playback-list="playbackList = $event"
      />
    </wrapper-card>

    <!-- VIDEO PLAYER -->
    <wrapper-card width="full" mobile-full>
      <div
        ref="playerSlotRef"
        class="video-library__player-slot"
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
import {nextTick, onMounted, ref, watch} from 'vue'

import WrapperCard from "@/components/wrapper/WrapperCard.vue";
import WrapperHeader from "@/components/wrapper/WrapperHeader.vue";

import VideoLibraryContent from '@/components/video-library/VideoLibraryContent.vue'
import VideoLibrarySettingsButton from '@/components/video-library/VideoLibrarySettingsButton.vue'
import VideoPlayer from '@/components/VideoPlayer.vue'

import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {isSameVideo, useVideoMiniPlayer} from '@/composables/useVideoMiniPlayer'
import {useVideoPlayerHeaderCollapse} from '@/composables/useVideoPlayerHeaderCollapse'
// endregion

// region VARIABLES
const storeVideoLibrary = useStoreVideoLibrary()
const {
  consumePendingReturn,
  isOpen: miniPlayerOpen,
  activeVideo: miniPlayerVideo
} = useVideoMiniPlayer()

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
/* Reserviert die Player-Fläche auch im gedockten Auto-Mini (kein Layoutsprung). */
.video-library__player-slot {
  width: 100%;
  aspect-ratio: 16 / 9;
}
</style>
