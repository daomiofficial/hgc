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
    class="toolbar-btn"
    size="15px"
    :color="quasar.dark.isActive ? 'dark' : 'white'"
    :text-color="quasar.dark.isActive ? 'white' : 'black'"
    @click="openDialog.settings = true"
    @mouseenter="transformRotateActive = true"
    @mouseleave="transformRotateActive = false"
    :class="{ transformRotate: transformRotateActive }"
    :style="transformRotateActive ? 'box-shadow: ' + getCssVar('primary') + ' 0 0 1px 1px !important' : ''"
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
import {getCssVar, useQuasar} from 'quasar'

import SettingsDialog from "@/components/RLG/SettingsDialog.vue";

// region VARIABLES
const quasar = useQuasar()

const transformRotateActive = ref(false)
const openDialog = ref({settings: false})

// endregion
</script>

<style lang="scss" scoped>
.transformRotate {
  transform: rotate(180deg);
  transition: 0.5s;
}
</style>
