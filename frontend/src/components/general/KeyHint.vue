<template>
  <span
    v-if="label"
    class="keybind-hint"
  >({{ label }})</span>
</template>

<script setup>
import {computed} from 'vue'

import {
  getKeybindHint,
  keybindRegistryVersion
} from '@/services/keybinds/keybindService'

const props = defineProps({
  id: {
    type: String,
    required: true
  }
})

const label = computed(() => {
  // Reactive Abhängigkeit auf Register/Unregister.
  keybindRegistryVersion.value

  return getKeybindHint(props.id)
})
</script>

<style scoped>
.keybind-hint {
  white-space: nowrap;
  opacity: 0.72;
}
</style>
