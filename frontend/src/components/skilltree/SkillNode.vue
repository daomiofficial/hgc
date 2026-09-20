<template>
  <div
    class="skill-node"
    :class="`skill-node--${data.state}`"
    @click="handleClick"
  >
    <Handle
      type="target"
      :position="Position.Top"
    />

    <div class="skill-node__icon">
      {{ data.icon }}
    </div>

    <div class="skill-node__title">
      {{ data.title }}
    </div>

    <div class="skill-node__category">
      {{ data.category }}
    </div>

    <div class="skill-node__level">
      {{ '★'.repeat(data.level) }}{{ '☆'.repeat(5 - data.level) }}
    </div>

    <div class="skill-node__state">
      {{ stateLabel }}
    </div>

    <Handle
      type="source"
      :position="Position.Bottom"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { Handle, Position } from '@vue-flow/core'

const props = defineProps({
  data: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['select'])

const handleClick = () => {
  emit('select', props.data.id)
}

const stateLabel = computed(() => {
  if (props.data.state === 'locked') {
    return 'Gesperrt'
  }

  if (props.data.state === 'available') {
    return 'Verfügbar'
  }

  if (props.data.state === 'active') {
    return 'Aktiv'
  }

  if (props.data.state === 'mastered') {
    return 'Gemeistert'
  }

  return ''
})
</script>

<style scoped lang="scss">
.skill-node {
  min-width: 160px;
  padding: 16px;
  border-radius: 16px;
  background: white;
  color: #222;
  border: 2px solid #ddd;
  text-align: center;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.12);
  transition:
    transform 0.2s ease,
    box-shadow 0.2s ease,
    border-color 0.2s ease,
    opacity 0.2s ease;

  &--locked {
    opacity: 0.45;
    filter: grayscale(0.8);
  }

  &--available {
    border-color: #0891B2;
  }

  &--active {
    border-color: #7C3AED;
    box-shadow:
      0 0 0 3px rgba(124, 58, 237, 0.12),
      0 6px 20px rgba(124, 58, 237, 0.2);
  }

  &--mastered {
    border-color: #D97706;
    box-shadow:
      0 0 0 3px rgba(217, 119, 6, 0.12),
      0 6px 20px rgba(217, 119, 6, 0.2);
  }

  &__icon {
    font-size: 32px;
    margin-bottom: 8px;
  }

  &__title {
    font-size: 18px;
    font-weight: 600;
  }

  &__category {
    margin-top: 4px;
    font-size: 12px;
    opacity: 0.6;
  }

  &__level {
    margin-top: 8px;
    font-size: 14px;
    letter-spacing: 2px;
  }

  &__state {
    margin-top: 8px;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    opacity: 0.55;
  }
}
</style>
