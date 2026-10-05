<template>
  <q-dialog
    v-if="!storeConfig.settings.cookiesAccepted"
    :model-value="true"
    position="bottom"
    persistent seamless
    transition-show="scale"
    transition-hide="scale">
    <q-card :style="$q.dark.isActive ? 'box-shadow: white 0 0 15px 5px' : ''">
      <!-- cookies text -->
      <div class="q-px-lg q-py-md">
        This website saves <u>cookies</u>, to save your configurations.
        <br>
        <q-list dense>
          <q-item-label header>Saved Configurations:</q-item-label>
          <q-item>Dark Mode (set manually)</q-item>
          <q-item>Challenges (clicked done)</q-item>
        </q-list>
      </div>

      <q-separator/>

      <!-- buttons -->
      <div class="q-pa-sm q-gutter-x-xs row">
        <q-btn
          flat
          class="col"
          :class="$q.dark.isActive ? 'bg-primary' : 'bg-accent'"
          style="min-width: 100px"
          label="Accept cookies"
          @click="acceptCookies"
          v-close-popup
        />

        <q-btn
          flat
          class="col"
          style="min-width: 100px"
          label="Don't accept cookies"
          @click="storeConfig.settings.cookiesAccepted = false"
          v-close-popup
        />
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {useQuasar} from "quasar";

import {useStoreConfig} from '@/stores/storeConfig'

// VARIABLES
const $q = useQuasar()

const storeConfig = useStoreConfig()

// FUNCTIONS
function acceptCookies() {
  storeConfig.settings.cookiesAccepted = true

  if (storeConfig.settings.darkmodeActive === null) {
    storeConfig.settings.darkmodeActive = $q.dark.isActive
  }

  // save wird von watcher in MainLayout ausgeführt
}
</script>
