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
  const type = props.data?.type

  let base

  // Der Linientyp bestimmt nur noch die Strichart – die Farbe kommt aus
  // dem Ziel-Node (Rarity/Mastered/Grau) und wird in SkillTree.vue
  // berechnet.
  if (type === 'prerequisite') {
    base = {
      strokeWidth: 3
    }
  } else if (type === 'recommended') {
    base = {
      strokeWidth: 2,
      strokeDasharray: '6 4'
    }
  } else {
    // Verwandt: gepunktet.
    base = {
      strokeWidth: 2,
      strokeDasharray: '2 4',
      strokeLinecap: 'round'
    }
  }

  base.stroke = props.data?.edgeColor ?? '#d1d5db'
  base.opacity = String(props.data?.edgeOpacity ?? 1)

  base.transition = 'opacity 0.2s ease, stroke 0.2s ease'

  return base
})
</script>
