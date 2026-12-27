<template>
  <q-icon
    name="mdi-information-outline"
    class="mini-info-icon"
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
defineProps({
  text: {
    type: String,
    default: ''
  },

  size: {
    type: String,
    default: '14px'
  }
})
</script>

<style scoped lang="scss">
.mini-info-icon {
  opacity: 0.55;

  cursor: help;

  &:hover,
  &:focus-visible {
    opacity: 0.9;
  }
}
</style>
