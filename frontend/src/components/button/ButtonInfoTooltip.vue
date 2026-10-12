<template>
  <span @click="showTooltip = !showTooltip">
    <b class="text-primary">{{ text }}</b>

    <q-icon name="mdi-help-circle" class="vertical-top" color="primary" size="10px" />

    <q-tooltip v-model="showTooltip">
      <slot />
    </q-tooltip>
  </span>
</template>

<script setup>
import { ref } from 'vue'

defineProps({
  text: {
    type: String,
    required: true
  }
})

const showTooltip = ref(false)
</script>
