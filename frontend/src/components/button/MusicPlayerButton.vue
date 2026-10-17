<template>
  <q-btn
    flat
    round
    dense
    icon="mdi-music"
  >
    <q-menu v-model="musicMenuOpen">
      <MusicPlayer/>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {ref} from "vue";
import MusicPlayer from "@/components/MusicPlayer.vue";

// region VARIABLES
const musicMenuOpen = ref(false)
// endregion
</script>
