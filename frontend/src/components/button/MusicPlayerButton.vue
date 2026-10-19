<template>
  <q-btn
    flat
    round
    dense
    icon="mdi-music"
    :size="$q.screen.lt.xs ? 'sm' : 'md'"
  >
    <q-menu v-model="musicMenuOpen">
      <MusicPlayer/>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {ref} from "vue";
import {useQuasar} from "quasar";
import MusicPlayer from "@/components/MusicPlayer.vue";

// region VARIABLES
const $q = useQuasar()
const musicMenuOpen = ref(false)
// endregion
</script>
