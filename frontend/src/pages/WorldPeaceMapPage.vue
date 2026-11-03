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
      <div class="map-controls">
        <q-btn
          round
          color="primary"
          icon="rotate_90_degrees_ccw"
          aria-label="Karte drehen"
          @click="rotateMap"
        >
          <q-tooltip>Karte drehen</q-tooltip>
        </q-btn>

        <!-- Header ist ausgeblendet: hier zurückholen (Canvas hat kein Scrollen). -->
        <q-btn
          v-if="showHeaderReveal"
          round
          class="header-reveal-button"
          icon="mdi-chevron-down"
          aria-label="Header anzeigen"
          @click="layoutHeaderStore.revealHeader()"
        >
          <q-tooltip>Header anzeigen</q-tooltip>
        </q-btn>
      </div>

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

      <!-- KAPITEL-NAVIGATION (Handle rechts, Beschreibung gleitet von rechts herein) -->
      <WorldPeaceChapterNav
        v-model:open="chapterMenuOpen"
        v-model:active="activeChapterId"
      />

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
import {computed, markRaw, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {VueFlow, useVueFlow} from '@vue-flow/core'
import {Controls} from '@vue-flow/controls'

import WorldPeaceMapNode from '@/components/worldpeace/WorldPeaceMapNode.vue'
import WorldPeaceNode from '@/components/worldpeace/WorldPeaceNode.vue'
import WorldPeaceChapterArea from '@/components/worldpeace/WorldPeaceChapterArea.vue'
import WorldPeaceChapterDim from '@/components/worldpeace/WorldPeaceChapterDim.vue'
import WorldPeaceChapterNav from '@/components/worldpeace/WorldPeaceChapterNav.vue'
import grandLineMap from '@/assets/grand-line-map-v2-linear.jpg'

import {
  worldPeaceNodes,
  worldPeaceEdges
} from '@/data/worldPeaceMap'
import {worldPeaceMarkdownNodes} from '@/data/worldpeace'
import {worldPeacePhases} from '@/data/worldpeace/phases'
import WorldPeaceDetailPanel from '@/components/worldpeace/WorldPeaceDetailPanel.vue'

import {useStoreConfig} from '@/stores/storeConfig'
import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'
// endregion

const {getViewport, setViewport} = useVueFlow()

const storeConfig = useStoreConfig()
const layoutHeaderStore = useLayoutHeaderStore()

// Header ist weg und ein Ausblend-Modus aktiv → Chevron zum Zurückholen zeigen.
const showHeaderReveal = computed(
  () => storeConfig.settings.headerMode !== 'normal' && !layoutHeaderStore.headerVisible
)

const nodeTypes = {
  worldPeaceMap: markRaw(WorldPeaceMapNode),
  worldPeace: markRaw(WorldPeaceNode),
  worldPeaceChapterArea: markRaw(WorldPeaceChapterArea),
  worldPeaceChapterDim: markRaw(WorldPeaceChapterDim)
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
// KAPITEL-BÄNDER
//
// Die Bänder sind Abschnittsmarkierungen auf der Route, keine Container:
// Stationen werden ausschließlich nach ihrer Zeitposition (x) platziert und
// keinem Kapitel zugeordnet.
//
// Die Route wird gleichmäßig auf die Kapitel verteilt — jedes Band ist
// gleich groß. Kapitel I liegt am Anfang (bei 270° unten), das letzte am
// Ziel (oben). Die Bänder liegen hinter den Stationen und sind nicht
// interaktiv — navigiert wird über die Kapitel-Leiste.
// --------------------------------------------------

const CHAPTER_AREA_INSET = 24

// Länge eines Bandes auf der Route. Bewusst aus der Anzahl der Kapitel
// berechnet: Ein Kapitel dazunehmen oder entfernen verteilt die Route neu,
// statt eine Grenze von Hand nachzuziehen.
const CHAPTER_SPAN = MAP_WIDTH / worldPeacePhases.length

const chapterMenuOpen = ref(false)
const activeChapterId = ref(null)

const chapterAreaNodes = computed(() => {
  return worldPeacePhases.map((phase, index) => {
    const from = index * CHAPTER_SPAN
    const to = from + CHAPTER_SPAN
    const active = phase.id === activeChapterId.value

    // 270°: Die Route läuft auf der x-Achse nach oben. Das Band liegt quer
    // über die Karte, y ergibt sich aus dem invertierten x-Bereich.
    if (mapRotation.value === 270) {
      return {
        id: `chapter-${phase.id}`,
        type: 'worldPeaceChapterArea',
        position: {
          x: CHAPTER_AREA_INSET,
          y: MAP_WIDTH - to
        },
        data: {...phase, orientation: 'horizontal', active},
        style: {
          width: `${MAP_HEIGHT - CHAPTER_AREA_INSET * 2}px`,
          height: `${to - from}px`,
          // Bänder dürfen keine Klicks abfangen — sonst würde der
          // pane-click (Panel schließen) auf der halben Karte nicht mehr
          // funktionieren.
          pointerEvents: 'none'
        },
        draggable: false,
        selectable: false,
        connectable: false,
        zIndex: 1
      }
    }

    // 0°: Die Route läuft auf der x-Achse nach rechts. Das Band steht
    // senkrecht über die volle Kartenhöhe.
    return {
      id: `chapter-${phase.id}`,
      type: 'worldPeaceChapterArea',
      position: {
        x: from,
        y: CHAPTER_AREA_INSET
      },
      data: {...phase, orientation: 'vertical', active},
      style: {
        width: `${to - from}px`,
        height: `${MAP_HEIGHT - CHAPTER_AREA_INSET * 2}px`,
        pointerEvents: 'none'
      },
      draggable: false,
      selectable: false,
      connectable: false,
      zIndex: 1
    }
  })
})

// --------------------------------------------------
// ABDUNKLUNG DES AKTIVEN KAPITELS
//
// Shadow-of-War-Effekt: Ist ein Kapitel aktiv, bleibt nur dessen Band hell,
// der Rest der Karte legt sich in Schatten. Umgesetzt als zwei Flächen, die
// genau das Band aussparen — kein Masken-Schnitt, damit die Kante exakt auf
// der Kapitelgrenze liegt.
//
// Die Flächen liegen mit z-index 3 über den Stationen (2). Alles, was im
// Band steht, ist durch die Lücke sichtbar; alles davor und danach wird
// abgedunkelt. Ohne aktives Kapitel existieren sie nicht.
// --------------------------------------------------

const chapterDimNodes = computed(() => {
  const index = worldPeacePhases.findIndex(
    phase => phase.id === activeChapterId.value
  )

  if (index < 0) {
    return []
  }

  const from = index * CHAPTER_SPAN
  const to = from + CHAPTER_SPAN

  if (mapRotation.value === 270) {
    // y = MAP_WIDTH - x: Das Band liegt zwischen MAP_WIDTH - to (oben) und
    // MAP_WIDTH - from (unten).
    const bandStart = MAP_WIDTH - to
    const bandEnd = MAP_WIDTH - from

    return [
      {
        id: 'chapter-dim-before',
        type: 'worldPeaceChapterDim',
        position: {x: 0, y: 0},
        data: {orientation: 'horizontal', edge: 'before'},
        style: {
          width: `${MAP_HEIGHT}px`,
          height: `${bandStart}px`,
          pointerEvents: 'none'
        },
        draggable: false,
        selectable: false,
        connectable: false,
        zIndex: 3
      },
      {
        id: 'chapter-dim-after',
        type: 'worldPeaceChapterDim',
        position: {x: 0, y: bandEnd},
        data: {orientation: 'horizontal', edge: 'after'},
        style: {
          width: `${MAP_HEIGHT}px`,
          height: `${MAP_WIDTH - bandEnd}px`,
          pointerEvents: 'none'
        },
        draggable: false,
        selectable: false,
        connectable: false,
        zIndex: 3
      }
    ]
  }

  // 0°: Die Route läuft nach rechts, das Band steht zwischen `from` und `to`.
  return [
    {
      id: 'chapter-dim-before',
      type: 'worldPeaceChapterDim',
      position: {x: 0, y: 0},
      data: {orientation: 'vertical', edge: 'before'},
      style: {
        width: `${from}px`,
        height: `${MAP_HEIGHT}px`,
        pointerEvents: 'none'
      },
      draggable: false,
      selectable: false,
      connectable: false,
      zIndex: 3
    },
    {
      id: 'chapter-dim-after',
      type: 'worldPeaceChapterDim',
      position: {x: to, y: 0},
      data: {orientation: 'vertical', edge: 'after'},
      style: {
        width: `${MAP_WIDTH - to}px`,
        height: `${MAP_HEIGHT}px`,
        pointerEvents: 'none'
      },
      draggable: false,
      selectable: false,
      connectable: false,
      zIndex: 3
    }
  ]
})

// --------------------------------------------------
// VUE-FLOW NODES
//
// Unsere Position = Mittelpunkt.
// Vue Flow erwartet die obere linke Ecke.
//
// Die Rotation wird hier dynamisch angewendet.
// --------------------------------------------------

const nodes = computed(() => {
  const flowNodes = logicalNodes.value.map(node => {
    if (node.id === 'map') {
      return {
        ...node,
        zIndex: 0,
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
      // Stationen liegen über den Kapitel-Bändern.
      zIndex: 2,
      position: {
        x: position.x - width / 2,
        y: position.y - height / 2
      }
    }
  })

  // Reihenfolge = Stapelreihenfolge bei gleichem z-index:
  // Karte (0), Kapitel-Bänder (1), Stationen (2), Abdunklung (3).
  const mapNode = flowNodes.find(node => node.id === 'map')
  const contentNodes = flowNodes.filter(node => node.id !== 'map')

  return [
    mapNode,
    ...chapterAreaNodes.value,
    ...contentNodes,
    ...chapterDimNodes.value
  ]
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

// Kapitel-Beschreibung und Node-Detail teilen sich denselben Platz rechts.
// Sobald ein Kapitel aktiv wird, schließt das Node-Detail.
watch(activeChapterId, chapterId => {
  if (chapterId) {
    selectedNode.value = null
  }
})

// Der Bild-Node ist der Hintergrund: sein Klick wirkt wie ein Klick auf leere
// Fläche und schließt das Panel. Er blockiert als großflächiger Node ohnehin
// jeden echten pane-click (`.vue-flow__node { pointer-events: all }`).
const handleNodeClick = event => {
  // Node-Detail und Kapitel-Beschreibung schließen sich gegenseitig aus.
  chapterMenuOpen.value = false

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

.map-controls {
  position: absolute;
  top: 16px;
  left: 16px;
  z-index: 100;
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

/*
 * Neutraler Hintergrund statt --q-primary: der Button ist kein Kartenwerkzeug,
 * sondern gehört zur App-Navigation. Hell auf Hell, dunkel auf Dunkel.
 */
.header-reveal-button {
  background: #f5f5f5;
  color: #222;
}

body.body--dark .header-reveal-button {
  background: #2a2a2a;
  color: #f0f0f0;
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
