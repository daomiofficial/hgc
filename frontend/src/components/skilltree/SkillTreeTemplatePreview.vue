<template>
  <div class="skill-template-preview">
    <svg
      v-if="layout.nodes.length > 0"
      class="skill-template-preview__svg"
      :viewBox="`0 0 ${CANVAS.width} ${CANVAS.height}`"
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
    >
      <line
        v-for="edge in layout.edges"
        :key="edge.id"
        class="skill-template-preview__edge"
        :x1="edge.x1"
        :y1="edge.y1"
        :x2="edge.x2"
        :y2="edge.y2"
      />

      <g
        v-for="node in layout.nodes"
        :key="node.id"
      >
        <rect
          class="skill-template-preview__node"
          :class="`skill-template-preview__node--${node.type}`"
          :x="node.x"
          :y="node.y"
          :width="node.width"
          :height="node.height"
          rx="4"
        />

        <text
          v-if="node.label"
          class="skill-template-preview__label"
          :x="node.x + node.width / 2"
          :y="node.y + node.height / 2"
          :font-size="node.fontSize"
          text-anchor="middle"
          dominant-baseline="middle"
        >
          {{ node.label }}
        </text>
      </g>
    </svg>

    <div
      v-else
      class="skill-template-preview__empty"
    >
      Keine Vorschau
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'

import {buildTemplateGraph} from '@/services/skilltree/skillTreeTemplates'

const props = defineProps({
  templateId: {
    type: String,
    default: 'default'
  }
})

const CANVAS = {
  width: 320,
  height: 104
}

const PADDING = 8
const GAP_X = 10
const GAP_Y = 6
const MIN_CELL_WIDTH = 26
const MAX_CELL_WIDTH = 88
const MIN_CELL_HEIGHT = 10
const MAX_CELL_HEIGHT = 34

const graph = computed(() => {
  try {
    return buildTemplateGraph(props.templateId, {
      treeId: 'preview',
      title: 'Start'
    })
  } catch {
    return {nodes: [], edges: []}
  }
})

/**
 * Baut aus den echten Positionen ein kompaktes Raster: gleiche Spalten/Zeilen
 * bleiben erhalten, die Abstände werden auf die Mini-Fläche gestaucht.
 * So bleiben auch lange Ketten lesbar, ohne dass Nodes zu Streifen schrumpfen.
 */
const layout = computed(() => {
  const nodes = graph.value.nodes ?? []
  const edges = graph.value.edges ?? []

  if (nodes.length === 0) {
    return {nodes: [], edges: []}
  }

  const columns = uniquePositions(nodes.map(node => node.position.x))
  const rows = uniquePositions(nodes.map(node => node.position.y))

  const cellWidth = clamp(
    (CANVAS.width - PADDING * 2 - GAP_X * (columns.length - 1)) / columns.length,
    MIN_CELL_WIDTH,
    MAX_CELL_WIDTH
  )
  const cellHeight = clamp(
    (CANVAS.height - PADDING * 2 - GAP_Y * (rows.length - 1)) / rows.length,
    MIN_CELL_HEIGHT,
    MAX_CELL_HEIGHT
  )

  const contentWidth = columns.length * cellWidth + GAP_X * (columns.length - 1)
  const contentHeight = rows.length * cellHeight + GAP_Y * (rows.length - 1)
  const originX = (CANVAS.width - contentWidth) / 2
  const originY = (CANVAS.height - contentHeight) / 2

  const centerById = new Map()

  const renderedNodes = nodes.map(node => {
    const column = columns.indexOf(groupOf(node.position.x))
    const row = rows.indexOf(groupOf(node.position.y))
    const x = originX + column * (cellWidth + GAP_X)
    const y = originY + row * (cellHeight + GAP_Y)

    centerById.set(node.id, {x: x + cellWidth / 2, y: y + cellHeight / 2})

    const fontSize = Math.min(8, Math.max(5, cellHeight * 0.5))

    return {
      id: node.id,
      type: node.type,
      x,
      y,
      width: cellWidth,
      height: cellHeight,
      fontSize,
      label: shortTitle(node, cellWidth, fontSize)
    }
  })

  const renderedEdges = edges.map(edge => {
    const from = centerById.get(edge.source)
    const to = centerById.get(edge.target)

    return {
      id: edge.id,
      x1: from?.x ?? 0,
      y1: from?.y ?? 0,
      x2: to?.x ?? 0,
      y2: to?.y ?? 0
    }
  })

  return {nodes: renderedNodes, edges: renderedEdges}
})

function groupOf(value) {
  return Math.round(Number(value ?? 0) / 20) * 20
}

function uniquePositions(values) {
  return [...new Set(values.map(groupOf))].sort((a, b) => a - b)
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function shortTitle(node, cellWidth, fontSize) {
  const title = String(node.data?.title ?? '').trim()

  if (!title) {
    return ''
  }

  const maxChars = Math.max(3, Math.floor(cellWidth / (fontSize * 0.6)))

  if (title.length <= maxChars) {
    return title
  }

  return `${title.slice(0, Math.max(2, maxChars - 1))}…`
}
</script>

<style scoped lang="scss">
.skill-template-preview {
  position: relative;

  width: 100%;
  height: 104px;

  overflow: hidden;

  border: 1px solid rgba(127, 127, 127, 0.22);
  border-radius: 8px;

  background: color-mix(in srgb, currentColor 3%, transparent);
}

.skill-template-preview__svg {
  display: block;

  width: 100%;
  height: 100%;
}

.skill-template-preview__edge {
  stroke: color-mix(in srgb, currentColor 28%, transparent);
  stroke-width: 1.2;
}

.skill-template-preview__node {
  fill: color-mix(in srgb, var(--q-primary) 14%, transparent);
  stroke: color-mix(in srgb, var(--q-primary) 55%, transparent);
  stroke-width: 1;
}

.skill-template-preview__node--header {
  fill: color-mix(in srgb, currentColor 10%, transparent);
  stroke: color-mix(in srgb, currentColor 28%, transparent);
}

.skill-template-preview__node--content {
  fill: color-mix(in srgb, #f59e0b 14%, transparent);
  stroke: color-mix(in srgb, #f59e0b 55%, transparent);
}

.skill-template-preview__node--text {
  fill: color-mix(in srgb, #38bdf8 12%, transparent);
  stroke: color-mix(in srgb, #38bdf8 45%, transparent);
}

.skill-template-preview__label {
  fill: currentColor;

  font-weight: 600;

  pointer-events: none;

  opacity: 0.85;
}

.skill-template-preview__empty {
  display: flex;
  align-items: center;
  justify-content: center;

  height: 100%;

  font-size: 11px;

  opacity: 0.55;
}
</style>
