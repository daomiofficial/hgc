<template>
  <q-icon
    :name="resolvedIcon"
    class="mini-info-icon"
    :class="`mini-info-icon--${resolvedDesign}`"
    :size="size"
    tabindex="0"
    role="img"
    :aria-label="text"
  >
    <q-tooltip
      v-if="text || $slots.default"
      max-width="260px"
    >
      <slot>{{ text }}</slot>
    </q-tooltip>
  </q-icon>
</template>

<script setup>
import {computed} from 'vue'

const DESIGNS = {
  info: 'mdi-information-outline',
  warning: 'mdi-alert-outline',
  error: 'mdi-alert-circle-outline'
}

const props = defineProps({
  text: {
    type: String,
    default: ''
  },

  size: {
    type: String,
    default: '14px'
  },

  // Standard bleibt das bisherige Info-Icon.
  design: {
    type: String,
    default: 'info',
    validator: value => ['info', 'warning', 'error'].includes(value)
  },

  // Optionales Icon-Override; leer = Design-Standard.
  icon: {
    type: String,
    default: ''
  }
})

const resolvedDesign = computed(() => (
  DESIGNS[props.design] ? props.design : 'info'
))

const resolvedIcon = computed(() => (
  props.icon || DESIGNS[resolvedDesign.value]
))
</script>

<style scoped lang="scss">
.mini-info-icon {
  flex: none;

  padding: 2px;

  opacity: 0.55;

  cursor: help;

  &:hover,
  &:focus-visible {
    opacity: 0.9;
  }

  &--warning {
    color: var(--q-warning);

    opacity: 0.85;
  }

  &--error {
    color: var(--q-negative);

    opacity: 0.85;
  }

  &--warning:hover,
  &--warning:focus-visible,
  &--error:hover,
  &--error:focus-visible {
    opacity: 1;
  }
}
</style>
