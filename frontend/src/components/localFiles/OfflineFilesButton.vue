<template>
  <template v-if="store.supported">
    <q-btn
      flat
      round
      dense
      icon="mdi-folder-network"
      class="offline-files-button relative-position"
      :size="$q.screen.lt.xs ? 'sm' : 'md'"
      :aria-label="$t('header.offline')"
      @click="showDialog = true"
    >
      <span
        class="offline-files-button__dot"
        :class="dotClass"
      />

      <q-tooltip>{{ tooltip }}</q-tooltip>
    </q-btn>

    <OfflineFilesDialog v-model="showDialog" />
  </template>
</template>

<script setup>
import {computed, onMounted} from 'vue'
import {storeToRefs} from 'pinia'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {useStoreUiSurfaces} from '@/stores/storeUiSurfaces'
import OfflineFilesDialog from '@/components/localFiles/OfflineFilesDialog.vue'

const $q = useQuasar()
const {t} = useI18n()
const store = useLocalFileAccessStore()

// Dialog-Zustand im gemeinsamen Store (Questline-Antworten dürfen ihn öffnen).
const {offlineDialogOpen: showDialog} = storeToRefs(useStoreUiSurfaces())

onMounted(() => {
  void store.init()
})

const dotClass = computed(() => {
  if (store.videoConnected && store.musicConnected) {
    return 'is-ok'
  }

  if (store.videoConnected || store.musicConnected) {
    return 'is-partial'
  }

  if (
    store.videoPermission === 'prompt' ||
    store.musicPermission === 'prompt'
  ) {
    return 'is-attention'
  }

  return 'is-off'
})

const tooltip = computed(() => {
  if (store.videoConnected && store.musicConnected) {
    return t('header.offlineConnected')
  }

  if (store.videoConnected || store.musicConnected) {
    return t('header.offlinePartial')
  }

  return t('header.offline')
})
</script>

<style scoped>
.offline-files-button {
  margin-right: 4px;
}

.offline-files-button__dot {
  position: absolute;
  right: 5px;
  bottom: 5px;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  border: 1px solid var(--q-color-surface, #fff);
  pointer-events: none;
}

.offline-files-button__dot.is-ok {
  background: #21ba45;
}

.offline-files-button__dot.is-partial {
  background: #f2c037;
}

.offline-files-button__dot.is-attention {
  background: #ff9800;
}

.offline-files-button__dot.is-off {
  background: #9e9e9e;
}
</style>
