<template>
  <Teleport to="body">
    <AudioPlayer :src="audioUrl" />
  </Teleport>
</template>

<script setup>
import AudioPlayer from "@/components/AudioPlayer.vue";
import {useMusicPlayer} from "@/composables/useMusicPlayer";

const {audioUrl} = useMusicPlayer()
</script>
