<template>
  <!--
    Gemeinsames 3-Punkte-Menü neben „Ansicht“ für Video-, Musik- und
    Sources-Bibliothek. Bibliotheksspezifische Aktionen kommen über den
    `before`-Slot; Import ist über `showImport` aktivierbar, Merge ist bis
    zur Funktion Platzhalter.
  -->
  <BtnWrapper
    class="library-more-actions"
    icon="mdi-dots-vertical"
    :size="36"
    icon-size="20px"
    :aria-label="$t('libraryMoreActions.aria')"
    @click="menuOpen = !menuOpen"
  >
    <q-tooltip>{{ $t('libraryMoreActions.label') }}</q-tooltip>

    <QMenuWrapper
      v-model="menuOpen"
      no-parent-event
      anchor="bottom right"
      self="top right"
    >
      <q-list class="library-more-actions__menu">
        <slot name="before" />

        <q-item
          v-if="showImport"
          clickable
          v-close-popup
          class="library-more-actions__item"
          @click="emit('import')"
        >
          <q-item-section avatar>
            <q-icon name="mdi-playlist-plus" />
          </q-item-section>

          <q-item-section>
            {{ $t('youtubePlaylist.importTitle') }}
          </q-item-section>
        </q-item>

        <q-item
          clickable
          v-close-popup
          class="library-more-actions__item"
        >
          <q-item-section avatar>
            <q-icon name="mdi-swap-horizontal" />
          </q-item-section>

          <q-item-section>
            {{ $t('libraryMoreActions.mergeLocalOnlinePlaylist') }}
          </q-item-section>
        </q-item>
      </q-list>
    </QMenuWrapper>
  </BtnWrapper>
</template>

<script setup>
import {ref} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'

defineProps({
  // Import-Eintrag nur in Bibliotheken mit passendem Importziel (Video/Musik).
  showImport: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['import'])
const menuOpen = ref(false)
</script>

<style scoped>
.library-more-actions {
  margin-right: -4px;
}

.library-more-actions__menu {
  min-width: 260px;
}
</style>
