<template>
  <q-header :elevated="!StoreConfig.darkmodeActive" class="bg-primary">
    <q-toolbar
      class="row"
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
    </q-toolbar>
  </q-header>
</template>

<script setup>
import ButtonLayoutMenu from '@/components/button/ButtonLayoutMenu.vue'
import ToggleDarkMode from '@/components/toggle/ToggleDarkMode.vue'
import LayoutToolbar from '@/components/layout/LayoutToolbar.vue'
import { storeConfig } from '@/stores/storeConfig'

const StoreConfig = storeConfig()
</script>
