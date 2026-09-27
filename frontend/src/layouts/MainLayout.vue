<!-- MAIN LAYOUT -->
<!-- Everything starts here. Holds header, footer, menu, navigation and routes to content. -->

<template>
  <q-layout view="hHh lpR fFf">
    <!-- header -->
    <LayoutHeader/>

    <confirmCookiesDialog/>

    <!-- page container -->
    <q-page-container>
      <router-view/>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import { onMounted, watch } from 'vue'
import { Dark } from 'quasar'

import { storeConfig } from '@/stores/storeConfig'
import { storeChallenges } from '@/stores/storeChallenges'
import { setBrowserDataToLocal, setLocalDataToBrowser } from '@/utils/browserUtils'

import LayoutHeader from '@/components/layout/LayoutHeader.vue'
import ConfirmCookiesDialog from '@/components/dialog/confirmCookiesDialog.vue'

// region VARIABLES

const StoreConfig = storeConfig()
const StoreChallenges = storeChallenges()

// endregion

// region LIFECYCLE HOOKS

/**
 * Initialize website data globally
 */
onMounted(() => {
  setBrowserDataToLocal()

  // Apply the persisted darkmode preference to Quasar
  Dark.set(StoreConfig.darkmodeActive)
})

// endregion

// region WATCHERS

/**
 * Watch darkmode preference and update Quasar
 */
watch(() => StoreConfig.darkmodeActive, (value) => {
  Dark.set(value)
})

/**
 * Watch changes in storeConfig and save them to browser storage
 */
watch(StoreConfig, () => {
  setLocalDataToBrowser()
})

/**
 * Watch changes in storeChallenges and save them to browser storage
 */
watch(StoreChallenges, () => {
  setLocalDataToBrowser()
})

// endregion
</script>

<style lang="scss">
// region OVERWRITE

body.body--light { background: lightgray; } // css for light mode

body.body--dark .q-page { button { border: gray solid 2px; } } // css for dark mode

.q-dialog__backdrop { backdrop-filter: blur(1px); }

// endregion
</style>
