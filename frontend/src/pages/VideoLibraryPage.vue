<template>
  <q-page>
    <!-- VIDEO LIBRARY -->
    <wrapper-card>
      <wrapper-header :title="$t('navigation.libraries.video')"/>

      <VideoLibraryContent
        :active-video-id="activeVideo?.youtubeId ?? null"
        @select-video="selectVideo"
      />
    </wrapper-card>

    <!-- VIDEO PLAYER -->
    <wrapper-card>
      <VideoPlayer
        :video="activeVideo"
        :autoplay="false"
        auto-mini
      />
    </wrapper-card>
  </q-page>
</template>

<script setup>
// region IMPORTS
import {ref} from 'vue'

import WrapperCard from "@/components/wrapper/WrapperCard.vue";
import WrapperHeader from "@/components/wrapper/WrapperHeader.vue";

import VideoLibraryContent from '@/components/video-library/VideoLibraryContent.vue'
import VideoPlayer from '@/components/VideoPlayer.vue'

import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
// endregion

// region VARIABLES
const storeVideoLibrary = useStoreVideoLibrary()

const activeVideo = ref(storeVideoLibrary.videos[0] ?? null)
// endregion

// region LIFECYCLE HOOKS
//
// endregion

// region FUNCTIONS

// selects which video is to currently play
function selectVideo(video) {
  activeVideo.value = video
}

// endregion
</script>

<style lang="scss">

</style>
