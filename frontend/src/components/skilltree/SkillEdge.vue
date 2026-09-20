<template>
  <BezierEdge
    v-bind="props"
    :style="edgeStyle"
  />
</template>

<script setup>
import { computed } from 'vue'
import { BezierEdge } from '@vue-flow/core'

const props = defineProps([
  'sourceX',
  'sourceY',
  'targetX',
  'targetY',
  'sourcePosition',
  'targetPosition',
  'data',
  'markerEnd'
])

const edgeStyle = computed(() => {
  if (props.data?.type === 'prerequisite') {
    return {
      stroke: '#7C3AED',
      strokeWidth: 3
    }
  }

  if (props.data?.type === 'recommended') {
    return {
      stroke: '#0891B2',
      strokeWidth: 2,
      strokeDasharray: '6 4'
    }
  }

  return {
    stroke: '#999',
    strokeWidth: 2
  }
})
</script>
