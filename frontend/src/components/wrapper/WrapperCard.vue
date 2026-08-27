<template>
  <!-- wrapper -->
  <div class="row q-pa-md flex-center">
    <!-- card -->
    <q-card
      :flat="StoreConfig.darkmodeActive"
      :bordered="StoreConfig.darkmodeActive"
      class="full-width"
      style="max-width: 800px"
    >
      <!-- content -->
      <slot/>
    </q-card>
  </div>
</template>

<script setup>
// frameworks
import { computed } from 'vue'
// helpers
import { storeConfig } from '@/stores/storeConfig'

// >>> Variables <<<
const StoreConfig = computed(() => storeConfig())
</script>
