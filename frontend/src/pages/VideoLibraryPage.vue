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
        @select-video="selectVideo"
      />
    </wrapper-card>

    <!-- VIDEO PLAYER -->
    <wrapper-card width="full" mobile-full>
      <div class="video-library__player-slot">
        <VideoPlayer
          :video="activeVideo"
          :autoplay="false"
          :auto-mini-play-token="playToken"
          auto-mini
        />
      </div>
    </wrapper-card>
  </q-page>
</template>

<script setup>
// region IMPORTS
import {ref, watch} from 'vue'

import WrapperCard from "@/components/wrapper/WrapperCard.vue";
import WrapperHeader from "@/components/wrapper/WrapperHeader.vue";

import VideoLibraryContent from '@/components/video-library/VideoLibraryContent.vue'
import VideoLibrarySettingsButton from '@/components/video-library/VideoLibrarySettingsButton.vue'
import VideoPlayer from '@/components/VideoPlayer.vue'

import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
// endregion

// region VARIABLES
const storeVideoLibrary = useStoreVideoLibrary()

const activeVideo = ref(storeVideoLibrary.videos[0] ?? null)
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
// endregion

// region LIFECYCLE HOOKS
//
// endregion

// region FUNCTIONS

// selects which video is to currently play
function selectVideo(video) {
  activeVideo.value = video
  playToken.value += 1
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
