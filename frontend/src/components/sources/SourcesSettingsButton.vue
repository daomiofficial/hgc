<template>
  <BtnWrapper
    icon="mdi-cog-outline"
    :size="36"
    :aria-label="$t('knowledge.sources.settings.title')"
    @click="menuOpen = !menuOpen"
  >
    <q-tooltip>{{ $t('knowledge.sources.settings.title') }}</q-tooltip>

    <QMenuWrapper
      v-model="menuOpen"
      no-parent-event
      anchor="bottom right"
      self="top right"
    >
      <div class="q-pa-sm" style="min-width: 300px; max-width: 90vw">
        <q-toggle
          v-model="linkOnlyByButton"
          :label="$t('knowledge.sources.settings.linkOnlyByButton')"
          dense
          color="primary"
        />

        <div class="text-caption text-grey-6 q-mt-xs">
          {{ $t('knowledge.sources.settings.linkOnlyByButtonHint') }}
        </div>
      </div>
    </QMenuWrapper>
  </BtnWrapper>
</template>

<script setup>
import {computed, ref} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import {useStoreConfig} from '@/stores/storeConfig'

const configStore = useStoreConfig()
const menuOpen = ref(false)

const linkOnlyByButton = computed({
  get: () => configStore.settings.sourcesLinkOnlyByButton === true,
  set: value => {
    configStore.settings.sourcesLinkOnlyByButton = Boolean(value)
    configStore.saveStore?.()
  }
})
</script>
