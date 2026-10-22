<template>
  <div v-for="(module,index) in modulesList" :key="module.id">
    <module-selector
      :type="module.type"
      :id="module.id"
      :data="module.data"
      :index="index"
    />
  </div>
</template>

<script setup>
import {computed, onMounted, watch} from 'vue'

import ModuleSelector from '@/components/RLG/ModuleSelector.vue'

import { dummyData } from '@/data/RLG/dataService'
import {copyObject} from '@/data/RLG/dataUtils'

import {useRLGPagesStore} from "@/stores/RLG/page-store";

// region VARIABLES

// framework
const rlgPagesStore = useRLGPagesStore()

// local
const modulesList = computed(() => rlgPagesStore.moduleLayout)

watch(
  () => rlgPagesStore.moduleLayout,
  (newValue) => {
    console.log('[RLG] moduleLayout wurde aktualisiert:', newValue)
  },
  { deep: true }
)

// endregion

// region LIFECYCLE HOOKS

/**
 * Load the page data from localStorage once initially
 *
 * Wichtig (V0.6): Die Beispiel-Module sind NUR eine Anzeige für den
 * leeren Zustand – sie werden NICHT gespeichert. Früher wurden sie als
 * echte Daten abgelegt; dadurch sah der Sync einen "lokalen Bestand"
 * und blockierte den ersten Login (bootstrap statt pull) – der echte
 * Server-Stand kam nie an. Ohne Speichern bleibt "lokal leer" wahr.
 */
onMounted(async () => {
  await rlgPagesStore.loadStore()

  if (rlgPagesStore.moduleLayout.length === 0) {
    rlgPagesStore.moduleLayout = [
      copyObject(dummyData.quests),
      copyObject(dummyData.dailies),
      copyObject(dummyData.bar)
      // copyObject(dummyData.inventory)
    ]
  }
})

// endregion
</script>
