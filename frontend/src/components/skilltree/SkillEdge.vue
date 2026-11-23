<template>
  <!-- Hauptpfad: weicher Schein unter der eigentlichen Linie. -->
  <BaseEdge
    v-if="isHauptpfad"
    :path="path"
    :style="glowStyle"
  />

  <BaseEdge
    :path="path"
    :marker-end="markerEnd"
    :style="edgeStyle"
  />
</template>

<script setup>
import { computed } from 'vue'
import {
  BaseEdge,
  getBezierPath,
  getSmoothStepPath,
  getStraightPath,
  Position
} from '@vue-flow/core'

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

const isHauptpfad = computed(() => Boolean(props.data?.hauptpfad))

const glowStyle = computed(() => ({
  stroke: props.data?.edgeColor ?? '#d1d5db',
  strokeWidth: 8,
  strokeLinecap: 'round',
  opacity: '0.18'
}))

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
  } else if (type === 'possibility') {
    // Neutraler Weg: feine Punkte, sichtbar aber ohne Empfehlungs-Charakter.
    base = {
      strokeWidth: 2,
      strokeDasharray: '1 5',
      strokeLinecap: 'round'
    }
  } else {
    // Verwandt: gepunktet; die Deckkraft wird in SkillTree.vue gesteuert
    // (sehr dezent, leuchtet nur beim Fokus auf).
    base = {
      strokeWidth: 2,
      strokeDasharray: '2 4',
      strokeLinecap: 'round'
    }
  }

  base.stroke = props.data?.edgeColor ?? '#d1d5db'
  base.opacity = String(props.data?.edgeOpacity ?? 1)

  // Hauptpfad: durchgezogen und kräftiger, damit die Kette lesbar bleibt.
  if (isHauptpfad.value) {
    base.strokeWidth = 4
    base.strokeLinecap = 'round'
    delete base.strokeDasharray
  }

  base.transition = 'opacity 0.2s ease, stroke 0.2s ease'

  return base
})

const FUTURISTIC_CHAMFER = 18

/**
 * Baut einen rechtwinkligen Pfad und ersetzt jede Ecke durch eine
 * 45°-Schräge. Dadurch entstehen an jeder Ecke zwei Gelenke.
 */
function buildFuturisticPath({
  sourceX,
  sourceY,
  targetX,
  targetY
}) {
  const midY = (sourceY + targetY) / 2
  const points = [
    {x: sourceX, y: sourceY},
    {x: sourceX, y: midY},
    {x: targetX, y: midY},
    {x: targetX, y: targetY}
  ]

  // Doppelte Punkte (gleiche x- oder y-Werte) würden nur Nullstrecken
  // erzeugen.
  const unique = points.filter((point, index) => {
    if (index === 0) {
      return true
    }

    const previous = points[index - 1]

    return Math.abs(point.x - previous.x) > 0.5 ||
      Math.abs(point.y - previous.y) > 0.5
  })

  if (unique.length < 2) {
    return `M ${sourceX} ${sourceY} L ${targetX} ${targetY}`
  }

  let d = `M ${unique[0].x} ${unique[0].y}`

  for (let i = 1; i < unique.length - 1; i++) {
    const previous = unique[i - 1]
    const corner = unique[i]
    const next = unique[i + 1]

    const inLength = Math.hypot(
      corner.x - previous.x,
      corner.y - previous.y
    )
    const outLength = Math.hypot(
      next.x - corner.x,
      next.y - corner.y
    )

    // Bei sehr kurzen Segmenten verkleinert sich die Schräge mit, damit
    // sie nicht über die Nachbarpunkte hinausläuft.
    const size = Math.min(
      FUTURISTIC_CHAMFER,
      inLength / 2,
      outLength / 2
    )

    if (size < 1) {
      d += ` L ${corner.x} ${corner.y}`
      continue
    }

    const before = {
      x: corner.x + (previous.x - corner.x) * (size / inLength),
      y: corner.y + (previous.y - corner.y) * (size / inLength)
    }
    const after = {
      x: corner.x + (next.x - corner.x) * (size / outLength),
      y: corner.y + (next.y - corner.y) * (size / outLength)
    }

    d += ` L ${before.x} ${before.y} L ${after.x} ${after.y}`
  }

  const last = unique[unique.length - 1]

  return `${d} L ${last.x} ${last.y}`
}

const path = computed(() => {
  const style = props.data?.connectionStyle ?? 'default'

  const params = {
    sourceX: props.sourceX,
    sourceY: props.sourceY,
    sourcePosition: props.sourcePosition ?? Position.Bottom,
    targetX: props.targetX,
    targetY: props.targetY,
    targetPosition: props.targetPosition ?? Position.Top
  }

  if (style === 'direct') {
    return getStraightPath(params)[0]
  }

  if (style === 'game') {
    return getSmoothStepPath({
      ...params,
      borderRadius: 0,
      offset: 28
    })[0]
  }

  if (style === 'futuristic') {
    return buildFuturisticPath(params)
  }

  return getBezierPath(params)[0]
})
</script>
