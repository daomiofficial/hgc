<template>
  <q-btn
    class="toolbar-btn"
    flat
    round
    dense
    :color="modelValue ? 'primary' : undefined"
    :icon="modelValue
      ? 'mdi-sort-variant-lock-open'
      : 'mdi-sort-variant-lock'"
    :aria-label="modelValue ? lockLabel : unlockLabel"
    @click="emit('update:modelValue', !modelValue)"
  >
    <q-tooltip>
      {{ modelValue ? lockLabel : unlockLabel }}
    </q-tooltip>
  </q-btn>
</template>

<script setup>
/**
 * Lock/Unlock-Button für `SortableList`.
 *
 * `modelValue = true` bedeutet entsperrt (Drag aktiv, offenes Schloss).
 */
defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  lockLabel: {
    type: String,
    default: 'Reihenfolge sperren'
  },
  unlockLabel: {
    type: String,
    default: 'Reihenfolge entsperren'
  }
})

const emit = defineEmits(['update:modelValue'])
</script>
