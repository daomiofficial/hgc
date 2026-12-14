<template>
  <template v-if="store.supported">
    <BtnWrapper
      class="offline-files-button relative-position"
      icon="mdi-folder-network"
      :size="$q.screen.lt.xs ? 32 : 36"
      :aria-label="$t('header.offline')"
      v-close-popup
      @click="showDialog = true"
    >
      <span
        class="offline-files-button__dot"
        :class="dotClass"
      />

      <q-tooltip class="offline-files-tooltip">
        <div class="offline-files-tooltip__title">{{ $t('header.offline') }}</div>
        <div>{{ $t('offlineFiles.tooltip.video') }}: {{ shortStatus('video') }}</div>
        <div>{{ $t('offlineFiles.tooltip.music') }}: {{ shortStatus('music') }}</div>
      </q-tooltip>
    </BtnWrapper>
  </template>
</template>

<script setup>
import {computed, onMounted} from 'vue'
import {storeToRefs} from 'pinia'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {useStoreUiSurfaces} from '@/stores/storeUiSurfaces'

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

  // Verbindung wird erwartet, kommt aber nicht: verweigert oder ohne Antwort.
  if (
    store.staleFor('video') ||
    store.staleFor('music') ||
    store.videoPermission === 'denied' ||
    store.musicPermission === 'denied'
  ) {
    return 'is-error'
  }

  if (
    store.videoPermission === 'prompt' ||
    store.musicPermission === 'prompt'
  ) {
    return 'is-attention'
  }

  return 'is-off'
})

// Kurzstatus je Ordner für den mehrzeiligen Tooltip.
function shortStatus(kind) {
  return t(`offlineFiles.shortStatus.${store.statusFor(kind)}`)
}
</script>

<style scoped>
.offline-files-button {
  margin-right: 4px;
}

.offline-files-button :deep(.btn-wrapper__content) {
  width: 100%;
  height: 100%;
}

.offline-files-tooltip {
  text-align: left;
}

.offline-files-tooltip__title {
  font-weight: 600;
  margin-bottom: 2px;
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

.offline-files-button__dot.is-error {
  background: #c10015;
}

.offline-files-button__dot.is-off {
  background: #9e9e9e;
}
</style>
