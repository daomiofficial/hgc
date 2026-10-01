<template>
  <q-header
    :elevated="!$q.dark.isActive"
    :reveal="StoreConfig.revealLayoutHeader"
    class="bg-primary"
  >
    <q-toolbar
      class="layout-header-toolbar"
      :style="$q.screen.lt.sm ? 'height: 50px' : 'height: auto'"
    >
      <!-- left -->
      <ButtonLayoutMenu/>

      <q-space/>

      <!-- center -->
      <LayoutToolbar/>

      <q-space/>

      <!-- right -->
      <ToggleDarkMode/>

      <!-- SETTINGS -->
      <LayoutSettings/>
    </q-toolbar>
  </q-header>
</template>

<script setup>
import {useQuasar} from "quasar";

import ButtonLayoutMenu from '@/components/button/ButtonLayoutMenu.vue'
import ToggleDarkMode from '@/components/toggle/ToggleDarkMode.vue'
import LayoutToolbar from '@/components/layout/LayoutToolbar.vue'
import LayoutSettings from "@/components/layout/LayoutSettings.vue";

import {storeConfig} from '@/stores/storeConfig'

const $q = useQuasar()

const StoreConfig = storeConfig()
</script>

<style scoped>
.layout-header-toolbar {
  flex-wrap: nowrap;
}

.layout-header-toolbar > :deep(.layout-toolbar-scroll) {
  min-width: 0;
}
</style>
