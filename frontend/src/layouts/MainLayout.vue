<!-- MAIN LAYOUT -->
<!-- Everything starts here. Holds header, footer, menu, navigation and routes to content. -->

<template>
  <q-layout view="hHh lpR fFf">
    <!-- header -->
    <LayoutHeader/>

    <!-- BACKGROUND STARS -->
    <BackgroundStars
      v-if="StoreConfig.backgroundStars !== 'off'"
      :class="{
        'background-stars--overlay':
        StoreConfig.backgroundStars === 'overlay'
      }"
    />

    <!-- TODO: Cookies Dialog für später aufheben -->
    <!--<ConfirmCookiesDialog/>-->

    <!-- page container -->
    <q-page-container>
      <router-view/>
    </q-page-container>
  </q-layout>
</template>

<script setup>
import {watch} from 'vue'
import {Dark} from 'quasar'

import {storeConfig} from '@/stores/storeConfig'

import LayoutHeader from '@/components/layout/LayoutHeader.vue'
import BackgroundStars from "@/data/RLG/BackgroundStars.vue";

// region VARIABLES

const StoreConfig = storeConfig()

// Apply saved darkmode preference immediately
if (StoreConfig.darkmodeActive !== null) {
  Dark.set(StoreConfig.darkmodeActive)
} else {
  Dark.set('auto')
}

// endregion

// region LIFECYCLE HOOKS

watch(
  () => StoreConfig.$state,
  () => {
    StoreConfig.saveSettings()
  },
  {
    deep: true
  }
)
// endregion

// region WATCHERS

/**
 * Watch darkmode preference and update Quasar
 */
watch(
  () => StoreConfig.darkmodeActive,
  (value) => {
    if (value === null) {
      Dark.set('auto')
      return
    }

    Dark.set(value)
  }
)

// endregion
</script>

<style lang="scss">
// region OVERWRITE

body.body--light {
  background: lightgray;
}

body.body--dark .q-page {
  button {
    border: gray solid 2px;
  }
}

.q-dialog__backdrop {
  backdrop-filter: blur(1px);
}

// endregion
</style>
