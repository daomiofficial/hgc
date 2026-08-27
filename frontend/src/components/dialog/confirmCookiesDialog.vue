<template>
  <q-dialog
    v-if="!StoreConfig.cookiesAccepted"
    :model-value="true"
    position="bottom"
    persistent seamless
    transition-show="scale"
    transition-hide="scale">
    <q-card :style="StoreConfig.darkmodeActive ? 'box-shadow: white 0 0 15px 5px' : ''">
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
          :class="StoreConfig.darkmodeActive ? 'bg-primary' : 'bg-accent'"
          style="min-width: 100px"
          label="Accept cookies"
          @click="StoreConfig.cookiesAccepted = true"
          v-close-popup
        />

        <q-btn
          flat
          class="col"
          style="min-width: 100px"
          label="Don't accept cookies"
          @click="StoreConfig.cookiesAccepted = false"
          v-close-popup
        />
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { storeConfig } from '@/stores/storeConfig'

// VARIABLES
const StoreConfig = storeConfig()
</script>
