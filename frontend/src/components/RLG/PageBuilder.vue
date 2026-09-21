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
const modulesList = computed(() => rlgPagesStore.page1)

// endregion

// region LIFECYCLE HOOKS

/**
 * Load the page data from localStorage once initially
 */
onMounted(() => {
  rlgPagesStore.getLocalStorage()
  // + default module layout (if: null)
  if (!rlgPagesStore.page1) {
    rlgPagesStore.page1 = [
      dummyData.quests,
      dummyData.dailies
      // dummyData.inventory
    ]
  }
})

// endregion
</script>
