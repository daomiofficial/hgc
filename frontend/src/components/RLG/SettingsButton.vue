<!--
  - Copyright (c) 2024.
  - Nicolas Müller / Daomi (daomiofficial@gmail.com)
  -
  - File description:
  - Reusable component of the settings button of the real life game page header
  -->

<template>
  <!-- BUTTON: Settings -->
  <q-btn
    round
    class="rlg-settings-btn"
    size="15px"
    @click="openDialog.settings = true"
    @mouseenter="transformRotateActive = true"
    @mouseleave="transformRotateActive = false"
    :class="{ transformRotate: transformRotateActive }"
  >
    <q-icon
      name="settings"
    />

    <q-tooltip :delay="500">{{ $t('global.label.settings') }}</q-tooltip>
  </q-btn>

  <!-- DIALOG: Settings dialog -->
  <q-dialog v-model="openDialog.settings">
    <SettingsDialog/>
  </q-dialog>
</template>

<script setup>
import {ref} from 'vue'
import {getCssVar} from 'quasar'

import SettingsDialog from "@/components/RLG/SettingsDialog.vue";

// region VARIABLES
const transformRotateActive = ref(false)
const openDialog = ref({settings: false})

// endregion
</script>

<style lang="scss" scoped>

// region SETTINGS BUTTON

.body--dark .rlg-settings-btn {
  background: #151515 !important;
  color: #fff !important;

  border: 1px solid rgba(255, 255, 255, 0.08);
  box-shadow: none;
}

.body--light .rlg-settings-btn {
  background: #fff !important;
  color: #000 !important;
}

// endregion

// region ROTATE

.transformRotate {
  transform: rotate(180deg);

  // Remove module border while rotating
  border: none !important;

  // Replace normal shadow with primary color
  box-shadow: var(--q-primary) 0 0 1px 1px !important;

  transition: 0.5s;
}

// endregion
</style>
