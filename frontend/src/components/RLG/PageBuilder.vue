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
import { computed, onMounted } from 'vue'

import ModuleSelector from '@/components/RLG/ModuleSelector.vue'
import { dummyData } from '@/data/RLG/dataService'
import {useRLGPagesStore} from "@/stores/RLG/page-store";

// region VARIABLES

// framework
const rlgPagesStore = useRLGPagesStore()

// local
const modulesList = computed(() => rlgPagesStore.moduleLayout)

// endregion

// region LIFECYCLE HOOKS

/**
 * Load the page data from localStorage once initially
 */
onMounted(() => {
  rlgPagesStore.getLocalStorage()
  // + default module layout (if: null)
  if (!rlgPagesStore.moduleLayout) {
    rlgPagesStore.moduleLayout = [
      dummyData.quests,
      dummyData.dailies,
      dummyData.bar
      // dummyData.inventory
    ]
  }
})

// endregion
</script>
