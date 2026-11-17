<template>
  <q-dialog
    v-model="isLibraryOpen"
    :maximized="$q.screen.lt.sm"
    transition-show="slide-up"
    transition-hide="slide-down"
  >
    <q-card
      class="music-library-dialog-card"
      :style="$q.screen.lt.sm ? '' : 'width: 760px; max-width: 94vw; height: 75vh'"
    >
      <MusicLibraryContent
        :active="isLibraryOpen"
        :show-title="true"
        :show-close="true"
        :show-expand="true"
        @close="isLibraryOpen = false"
      />
    </q-card>
  </q-dialog>
</template>

<script setup>
import {useQuasar} from 'quasar'

import MusicLibraryContent from '@/components/MusicLibraryContent.vue'
import {useMusicPlayer} from '@/composables/useMusicPlayer'

const $q = useQuasar()
const {isLibraryOpen} = useMusicPlayer()
</script>

<style scoped>
.music-library-dialog-card {
  display: flex;
  flex-direction: column;
}
</style>
