<template>
  <q-page
    class="world-peace-page"
    :style-fn="pageStyle"
  >
    <div
      ref="mapContainer"
      class="world-peace-map"
      @mousemove="handleMouseMove"
      @wheel="handleWheel"
    >
      <q-btn
        class="rotation-button"
        round
        color="primary"
        icon="rotate_90_degrees_ccw"
        @click="rotateMap"
      />

      <div class="coordinates-display">
        X: {{ mouseCoordinates.x }}
        Y: {{ mouseCoordinates.y }}
      </div>

      <VueFlow
        :nodes-draggable="false"
        :nodes-connectable="false"

        :zoom-on-pinch="false"
        :zoom-on-scroll="false"
        :pan-on-scroll="true"
        pan-on-scroll-mode="free"

        :nodes="nodes"
        :edges="edges"
        :node-types="nodeTypes"
        :min-zoom="minZoom"
        :max-zoom="2"
        @viewport-change="handleViewportChange"
        @node-click="handleNodeClick"
        @pane-click="closePanel"
      >
        <Controls/>
      </VueFlow>

      <!-- DETAIL PANEL -->
      <!-- key: pro Node neu aufbauen, damit aufgeklappte Bereiche nicht
           von Node zu Node mitwandern (default-opened wird nur beim Setup gelesen). -->
      <WorldPeaceDetailPanel
        v-if="selectedNode"
        :key="selectedNode.id"
        :node="selectedNode"
        @close="closePanel"
      />
    </div>
  </q-page>
</template>

<script setup>
// region IMPORTS
import {computed, markRaw, nextTick, onBeforeUnmount, onMounted, ref} from 'vue'
import {VueFlow, useVueFlow} from '@vue-flow/core'
import {Controls} from '@vue-flow/controls'

import WorldPeaceMapNode from '@/components/worldpeace/WorldPeaceMapNode.vue'
import WorldPeaceNode from '@/components/worldpeace/WorldPeaceNode.vue'
import grandLineMap from '@/assets/grand-line-map-v2-linear.jpg'

import {
  worldPeaceNodes,
  worldPeaceEdges
} from '@/data/worldPeaceMap'
import {worldPeaceMarkdownNodes} from '@/data/worldpeace'
import WorldPeaceDetailPanel from '@/components/worldpeace/WorldPeaceDetailPanel.vue'
// endregion

const {getViewport, setViewport} = useVueFlow()

const nodeTypes = {
  worldPeaceMap: markRaw(WorldPeaceMapNode),
  worldPeace: markRaw(WorldPeaceNode)
}

const mapContainer = ref(null)

const MAP_WIDTH = 4096
const MAP_HEIGHT = 2048
const mapRotation = ref(270)

// --------------------------------------------------
// MINIMUM ZOOM
// --------------------------------------------------

const minZoom = computed(() => {
  if (!mapContainer.value) {
    return 0.05
  }

  const width = mapContainer.value.clientWidth
  const height = mapContainer.value.clientHeight

  const mapWidth =
    mapRotation.value === 270 ? MAP_HEIGHT : MAP_WIDTH

  const mapHeight =
    mapRotation.value === 270 ? MAP_WIDTH : MAP_HEIGHT

  return Math.max(
    width / mapWidth,
    height / mapHeight
  )
})

// --------------------------------------------------
// VIEWPORT BEGRENZEN
// --------------------------------------------------

const clampViewport = (x, y, zoom) => {
  if (!mapContainer.value) {
    return {x, y}
  }

  const width = mapContainer.value.clientWidth
  const height = mapContainer.value.clientHeight

  const mapWidth =
    mapRotation.value === 270 ? MAP_HEIGHT : MAP_WIDTH

  const mapHeight =
    mapRotation.value === 270 ? MAP_WIDTH : MAP_HEIGHT

  const scaledWidth = mapWidth * zoom
  const scaledHeight = mapHeight * zoom

  return {
    x: Math.min(0, Math.max(width - scaledWidth, x)),
    y: Math.min(0, Math.max(height - scaledHeight, y))
  }
}

// --------------------------------------------------
// VIEWPORT CHANGE
// --------------------------------------------------

const pageStyle = offset => ({
  height: CSS.supports('height', '100dvh')
    ? `calc(100dvh - ${offset}px)`
    : `calc(100vh - ${offset}px)`,

  minHeight: CSS.supports('height', '100dvh')
    ? `calc(100dvh - ${offset}px)`
    : `calc(100vh - ${offset}px)`
})

const handleViewportChange = viewport => {
  const clamped = clampViewport(
    viewport.x,
    viewport.y,
    viewport.zoom
  )

  const xChanged =
    Math.abs(clamped.x - viewport.x) > 0.01

  const yChanged =
    Math.abs(clamped.y - viewport.y) > 0.01

  if (!xChanged && !yChanged) {
    return
  }

  setViewport({
    x: clamped.x,
    y: clamped.y,
    zoom: viewport.zoom
  })
}

// --------------------------------------------------
// MAUSKOORDINATEN
// --------------------------------------------------

const mouseCoordinates = ref({
  x: 0,
  y: 0
})

const handleMouseMove = event => {
  const viewport = getViewport()
  const rect = event.currentTarget.getBoundingClientRect()

  const mouseX = event.clientX - rect.left
  const mouseY = event.clientY - rect.top

  mouseCoordinates.value = {
    x: Math.round(
      (mouseX - viewport.x) / viewport.zoom
    ),
    y: Math.round(
      (mouseY - viewport.y) / viewport.zoom
    )
  }
}

// --------------------------------------------------
// ZOOM
//
// Wheel          → Panning
// Ctrl + Wheel   → Zoom auf Mausposition
// --------------------------------------------------

const pinchZoomFactor = 4

const handleWheel = event => {
  if (!event.ctrlKey) {
    return
  }

  event.preventDefault()

  const viewport = getViewport()

  const factor = Math.pow(
    2,
    -event.deltaY * 0.002 * pinchZoomFactor
  )

  const zoom = Math.max(
    minZoom.value,
    Math.min(2, viewport.zoom * factor)
  )

  const rect = event.currentTarget.getBoundingClientRect()
  const mouseX = event.clientX - rect.left
  const mouseY = event.clientY - rect.top

  const flowX =
    (mouseX - viewport.x) / viewport.zoom

  const flowY =
    (mouseY - viewport.y) / viewport.zoom

  const clamped = clampViewport(
    mouseX - flowX * zoom,
    mouseY - flowY * zoom,
    zoom
  )

  setViewport({
    x: clamped.x,
    y: clamped.y,
    zoom
  })
}

// --------------------------------------------------
// ROTATION
//
// 270°:
// x' = y
// y' = MAP_WIDTH - x
// --------------------------------------------------

const getRotatedPosition = position => ({
  x: position.y,
  y: MAP_WIDTH - position.x
})

// --------------------------------------------------
// LOGISCHE NODES
//
// position = Position im ORIGINALEN Koordinatensystem.
//
// Die Rotation wird später dynamisch berechnet.
// --------------------------------------------------

const logicalNodes = ref([
  {
    id: 'map',
    type: 'worldPeaceMap',
    position: { x: 0, y: 0 },
    data: {
      image: grandLineMap,
      rotation: 270
    },
    draggable: false,
    selectable: false,
    connectable: false
  },
  ...worldPeaceNodes,
  ...worldPeaceMarkdownNodes
])

// --------------------------------------------------
// VUE-FLOW NODES
//
// Unsere Position = Mittelpunkt.
// Vue Flow erwartet die obere linke Ecke.
//
// Die Rotation wird hier dynamisch angewendet.
// --------------------------------------------------

const nodes = computed(() => {
  return logicalNodes.value.map(node => {
    if (node.id === 'map') {
      return {
        ...node,
        data: {
          ...node.data,
          rotation: mapRotation.value
        }
      }
    }

    const position =
      mapRotation.value === 270
        ? getRotatedPosition(node.position)
        : node.position

    const width = parseInt(node.style?.width || 0)
    const height = parseInt(node.style?.height || 0)

    return {
      ...node,
      position: {
        x: position.x - width / 2,
        y: position.y - height / 2
      }
    }
  })
})

// --------------------------------------------------
// INITIAL VIEW
// --------------------------------------------------

const fitMapToWidth = () => {
  if (!mapContainer.value) {
    return
  }

  const width = mapContainer.value.clientWidth
  const height = mapContainer.value.clientHeight

  const rotatedMapWidth =
    mapRotation.value === 270
      ? MAP_HEIGHT
      : MAP_WIDTH

  const rotatedMapHeight =
    mapRotation.value === 270
      ? MAP_WIDTH
      : MAP_HEIGHT

  const zoom = width / rotatedMapWidth
  const scaledHeight = rotatedMapHeight * zoom

  setViewport({
    x: 0,
    y: height - scaledHeight,
    zoom
  })
}

// --------------------------------------------------
// MAP ROTATION
// --------------------------------------------------

const rotateMap = () => {
  mapRotation.value =
    mapRotation.value === 0 ? 270 : 0

  nextTick(() => {
    fitMapToWidth()
  })
}

// --------------------------------------------------
// INITIALISIERUNG
// --------------------------------------------------

let resizeObserver

onMounted(() => {
  resizeObserver = new ResizeObserver(() => {
    fitMapToWidth()
  })

  resizeObserver.observe(mapContainer.value)

  requestAnimationFrame(() => {
    fitMapToWidth()
  })
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
})

// --------------------------------------------------
// EDGES
// --------------------------------------------------

const edges = ref(worldPeaceEdges)

// --------------------------------------------------
// AUSWAHL / DETAIL PANEL
// --------------------------------------------------

const selectedNode = ref(null)

const closePanel = () => {
  selectedNode.value = null
}

// Der Bild-Node ist der Hintergrund: sein Klick wirkt wie ein Klick auf leere
// Fläche und schließt das Panel. Er blockiert als großflächiger Node ohnehin
// jeden echten pane-click (`.vue-flow__node { pointer-events: all }`).
const handleNodeClick = event => {
  if (event.node.id === 'map') {
    closePanel()
    return
  }

  selectedNode.value = event.node
}
</script>

<style>
@import '@vue-flow/core/dist/style.css';
@import '@vue-flow/core/dist/theme-default.css';
</style>

<style scoped>
.world-peace-map {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.world-peace-map :deep(.vue-flow) {
  overflow: hidden;
}

.rotation-button {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 100;
}

.coordinates-display {
  position: absolute;
  bottom: 16px;
  left: 16px;
  z-index: 100;
  padding: 6px 10px;
  background: rgba(0, 0, 0, 0.7);
  color: white;
  border-radius: 6px;
  font-family: monospace;
  font-size: 13px;
  pointer-events: none;
}
</style>
