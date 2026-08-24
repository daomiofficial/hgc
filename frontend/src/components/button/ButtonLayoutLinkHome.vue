<template>
  <q-btn
    flat dense stretch
    class="row q-px-md q-py-sm q-pr-lg"
    :to="to"
  >
    <span
      class="q-mr-sm q-my-auto"
      style="line-height: 90%; font-size: 2.5vmin; text-align: left; font-weight: 300;"
    >The</span>

    <img
      class="q-mr-sm q-my-auto"
      style="width: 8vmin; height: auto"
      src="/hgc_logo_cut_leaf.png"
      alt="Quasar logo"
    />

    <span
      class="q-my-auto"
      style="line-height: 90%; font-size: 2.5vmin; text-align: left; font-weight: 300;"
    >Human<br>Growth<br>Club</span>
  </q-btn>
</template>

<script setup>
import { storeConfig } from 'stores/storeConfig'

// region VARIABLES
const StoreConfig = storeConfig()
// endregion

// region PROPS
defineProps({
  to: {
    type: String,
    required: true
  }
})
// endregion
</script>
