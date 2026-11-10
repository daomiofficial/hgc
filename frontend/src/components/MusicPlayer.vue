<template>
  <Teleport to="body">
    <AudioPlayer />
    <MusicLibraryDialog />
  </Teleport>
</template>

<script setup>
import AudioPlayer from '@/components/AudioPlayer.vue'
import MusicLibraryDialog from '@/components/MusicLibraryDialog.vue'
</script>
