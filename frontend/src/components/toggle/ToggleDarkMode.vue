<template>
  <q-toggle
    :size="$q.screen.lt.sm ? 'sm' : 'md'"
    v-model="StoreConfig.darkmodeActive"
    class="float-right"
    color="dark"
    checked-icon="mdi-weather-night"
    unchecked-icon="mdi-brightness-7"
  >
    <q-tooltip :offset="[0,0]">{{ $t('global.title.darkmode') }}</q-tooltip>
  </q-toggle>
</template>

<script setup>
import { storeConfig } from '@/stores/storeConfig'

// VARIABLES
const StoreConfig = storeConfig() // darkmodeActive wird direkt in store geschrieben
</script>
