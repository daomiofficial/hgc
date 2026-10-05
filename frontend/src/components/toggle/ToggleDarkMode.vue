<template>
  <q-toggle
    :size="$q.screen.lt.sm ? 'sm' : 'md'"
    :model-value="$q.dark.isActive"
    @update:model-value="setDarkmode"
    class="float-right"
    color="dark"
    checked-icon="mdi-weather-night"
    unchecked-icon="mdi-brightness-7"
  >
    <q-tooltip :offset="[0,0]">
      {{ $t('global.title.darkmode') }}
    </q-tooltip>
  </q-toggle>
</template>

<script setup>
import { useQuasar } from 'quasar'
import { useStoreConfig } from '@/stores/storeConfig'

const $q = useQuasar()
const storeConfig = useStoreConfig()

function setDarkmode (value) {
  storeConfig.settings.darkmodeActive = value

  // save wird von watcher in MainLayout ausgeführt

  $q.dark.set(value)
}
</script>
