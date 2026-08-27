<template>
<q-card
  flat bordered
  style="min-height: 28px"
  :class="StoreConfig.darkmodeActive ? 'infoBoxDark' : 'infoBoxLight'"
>
  <div class="float-left">
    <q-icon
      name="mdi-exclamation-thick"
      :color="StoreConfig.darkmodeActive ? '#00f' : '#0ff'"
      size="xs"
    />
  </div>

  <div class="q-pl-lg q-pr-sm">
    <slot/>
  </div>
</q-card>
</template>

<script setup>
import { computed } from 'vue'
import { storeConfig } from '@/stores/storeConfig'

// >>> Variables <<<
const StoreConfig = computed(() => storeConfig())
</script>

<style>
.infoBoxLight {
  border-color:#00f2;
  background-color: #00f1;
  color: #00f;
}
.infoBoxDark {
  border-color:#0ff2;
  background-color: #0ff1;
  color: #0ff;
}
</style>
