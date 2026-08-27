<template>
  <img
    :alt="altText"
    :src="src"
    style="width: auto; transition: 0.5s"
    class="q-mx-auto"
    :style="{ filter: (StoreConfig.darkmodeActive && darkModeInvert) ? 'invert(100%)' : '', height: heightModel + 'px' }"
    @click="heightModel === heightInPixels ? heightModel = heightModel * 2 : heightModel = heightInPixels"
    loading="lazy"
  >
</template>

<script setup>
import { storeConfig } from '@/stores/storeConfig'
import { ref } from 'vue'

// PROPS
const props = defineProps({
  altText: {
    type: String,
    required: true
  },
  src: {
    type: String,
    required: true
  },
  heightInPixels: {
    type: Number,
    required: true
  },
  darkModeInvert: {
    type: Boolean
  }
})

// VARIABLES
const StoreConfig = storeConfig()
const heightModel = ref(props.heightInPixels)
</script>
