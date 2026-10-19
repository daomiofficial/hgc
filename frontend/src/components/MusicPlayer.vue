<template>
  <!-- if: video file -->
<!--  <VideoPlayer/> -->

  <!-- if: audio file -->
  <AudioPlayer
    :src="src"
  />
</template>

<script setup>
import AudioPlayer from "@/components/AudioPlayer.vue";

/*
 * MUSIC PLAYER
 *
 * Auflösungsschicht zwischen Button und konkretem Player.
 * Der Button liefert nur die Quelle (src) – hier wird entschieden,
 * ob daraus ein Audio- oder Video-Player wird.
 *
 * Aktuell unterstützen wir nur Audio (mp3).
 */
defineProps({
  src: {
    type: String,
    required: true
  }
})
</script>
