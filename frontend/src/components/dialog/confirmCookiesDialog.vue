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
        {{ $t('cookies.textBefore') }} <u>{{ $t('cookies.textCookies') }}</u>{{ $t('cookies.textAfter') }}
        <br>
        <q-list dense>
          <q-item-label header>{{ $t('cookies.savedTitle') }}</q-item-label>
          <q-item>{{ $t('cookies.savedDarkMode') }}</q-item>
          <q-item>{{ $t('cookies.savedChallenges') }}</q-item>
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
          :label="$t('cookies.accept')"
          @click="acceptCookies"
          v-close-popup
        />

        <q-btn
          flat
          class="col"
          style="min-width: 100px"
          :label="$t('cookies.decline')"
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
