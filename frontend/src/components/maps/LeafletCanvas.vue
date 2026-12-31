<template>
  <div
    ref="mapEl"
    class="leaflet-canvas"
    role="application"
    :aria-label="$t('mapsPage.mapAria')"
  />
</template>

<script setup>
import {nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

import {normalizeMapMode} from '@/data/maps/mapModes'

const props = defineProps({
  mode: {
    type: String,
    default: 'standard'
  },
  nodes: {
    type: Array,
    default: () => []
  },
  editable: {
    type: Boolean,
    default: false
  },
  nodeZoomPercent: {
    type: Number,
    default: 100
  }
})

const emit = defineEmits(['zoom-change', 'zoom-bounds-change', 'node-move'])

const {t} = useI18n()
const mapEl = ref(null)

const GERMANY_CENTER = [51.1657, 10.4515]
const GERMANY_ZOOM = 6
const MAP_MIN_ZOOM = 2
const MAP_MAX_ZOOM = 20

// Alle Kartentypen teilen sich dasselbe Min-/Max-Level (2–20).
// `maxNativeZoom` begrenzt nur die tatsächlich angefragten Quell-Tiles;
// darüber skaliert Leaflet die höchste native Stufe hoch.
const TILE_LAYERS = {
  standard: {
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    minZoom: MAP_MIN_ZOOM,
    maxZoom: MAP_MAX_ZOOM,
    maxNativeZoom: 19,
    attributionKey: 'mapsPage.attributions.standard'
  },
  terrain: {
    url: 'https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png',
    minZoom: MAP_MIN_ZOOM,
    maxZoom: MAP_MAX_ZOOM,
    maxNativeZoom: 17,
    subdomains: 'abc',
    attributionKey: 'mapsPage.attributions.terrain'
  },
  dark: {
    url: 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png',
    minZoom: MAP_MIN_ZOOM,
    maxZoom: MAP_MAX_ZOOM,
    maxNativeZoom: 20,
    subdomains: 'abcd',
    attributionKey: 'mapsPage.attributions.dark'
  }
}

let map = null
let activeTileLayer = null
const tileLayers = new Map()
const nodeMarkers = new Map()
let resizeObserver = null
let resizeFrame = null
let lastRightClickAt = -Infinity

const RIGHT_CLICK_DOUBLE_MS = 400

function nowMs() {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

function resetToDefaultView(animate = true) {
  if (!map) {
    return
  }

  map.setView(GERMANY_CENTER, Math.min(GERMANY_ZOOM, MAP_MAX_ZOOM), {
    animate
  })
}

function registerRightClick(event) {
  event?.originalEvent?.preventDefault?.()
  event?.originalEvent?.stopPropagation?.()

  const now = nowMs()

  if (now - lastRightClickAt <= RIGHT_CLICK_DOUBLE_MS) {
    lastRightClickAt = -Infinity
    resetToDefaultView(true)
    return
  }

  lastRightClickAt = now
}

function zoomToNode(marker) {
  if (!map || !marker) {
    return
  }

  const position = marker.getLatLng()
  const percent = Math.min(
    100,
    Math.max(10, Math.round(Number(props.nodeZoomPercent) || 100))
  )
  const targetZoom = Math.round(
    MAP_MIN_ZOOM + (MAP_MAX_ZOOM - MAP_MIN_ZOOM) * (percent / 100)
  )

  map.setView(position, targetZoom, {animate: false})
}

const NODE_ICON = L.divIcon({
  className: 'maps-node-icon',
  html: '<span class="maps-node-dot"></span>',
  iconSize: [22, 22],
  iconAnchor: [11, 11]
})

function markerElement(marker) {
  return marker.getElement?.() ?? marker._icon ?? null
}

function applyNodeEditability(marker) {
  if (!marker) {
    return
  }

  const editable = Boolean(props.editable)

  if (marker.dragging) {
    if (editable) {
      marker.dragging.enable()
    } else {
      marker.dragging.disable()
    }
  }

  markerElement(marker)?.classList.toggle(
    'maps-node-icon--editable',
    editable
  )
}

function syncNodeMarkers() {
  if (!map) {
    return
  }

  const seenIds = new Set()

  for (const node of Array.isArray(props.nodes) ? props.nodes : []) {
    const id = node?.id
    const lat = Number(node?.lat)
    const lng = Number(node?.lng)

    if (!id || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      continue
    }

    seenIds.add(id)

    let marker = nodeMarkers.get(id)

    if (!marker) {
      marker = L.marker([lat, lng], {
        icon: NODE_ICON,
        draggable: Boolean(props.editable),
        autoPan: Boolean(props.editable),
        keyboard: true
      })

      marker.on('dragend', () => {
        const position = marker.getLatLng()

        emit('node-move', {
          id,
          lat: position.lat,
          lng: position.lng
        })
      })

      marker.on('dblclick', event => {
        event?.originalEvent?.preventDefault?.()
        event?.originalEvent?.stopPropagation?.()
        zoomToNode(marker)
      })

      marker.on('contextmenu', event => {
        registerRightClick(event)
      })

      marker.addTo(map)
      nodeMarkers.set(id, marker)
      applyNodeEditability(marker)
      continue
    }

    const current = marker.getLatLng()

    if (
      Math.abs(current.lat - lat) > 1e-9 ||
      Math.abs(current.lng - lng) > 1e-9
    ) {
      marker.setLatLng([lat, lng])
    }

    applyNodeEditability(marker)
  }

  for (const [id, marker] of nodeMarkers) {
    if (!seenIds.has(id)) {
      map.removeLayer(marker)
      nodeMarkers.delete(id)
    }
  }
}

function applyAllNodeEditability() {
  for (const marker of nodeMarkers.values()) {
    applyNodeEditability(marker)
  }
}

function getCenter() {
  if (!map) {
    return null
  }

  const center = map.getCenter()

  return {lat: center.lat, lng: center.lng}
}

function tileLayerFor(mode) {
  const normalized = normalizeMapMode(mode)

  if (tileLayers.has(normalized)) {
    return tileLayers.get(normalized)
  }

  const definition = TILE_LAYERS[normalized]
  const layer = L.tileLayer(definition.url, {
    minZoom: definition.minZoom,
    maxZoom: definition.maxZoom,
    maxNativeZoom: definition.maxNativeZoom,
    subdomains: definition.subdomains ?? 'abc',
    attribution: t(definition.attributionKey)
  })

  tileLayers.set(normalized, layer)
  return layer
}

function emitZoomState() {
  if (!map) {
    return
  }

  emit('zoom-change', map.getZoom())
  emit('zoom-bounds-change', {
    min: MAP_MIN_ZOOM,
    max: MAP_MAX_ZOOM
  })
}

function applyTileMode(mode) {
  if (!map) {
    return
  }

  const normalized = normalizeMapMode(mode)

  if (activeTileLayer) {
    map.removeLayer(activeTileLayer)
    activeTileLayer = null
  }

  activeTileLayer = tileLayerFor(normalized)
  activeTileLayer.addTo(map)

  map.setMaxZoom(MAP_MAX_ZOOM)

  if (map.getZoom() > MAP_MAX_ZOOM) {
    map.setZoom(MAP_MAX_ZOOM)
  }

  emitZoomState()
}

function handleZoomEnd() {
  if (map) {
    emit('zoom-change', map.getZoom())
  }
}

function setZoom(zoom, {animate = false} = {}) {
  if (!map) {
    return
  }

  const next = Math.min(
    MAP_MAX_ZOOM,
    Math.max(MAP_MIN_ZOOM, Math.round(Number(zoom) || 0))
  )

  if (next === map.getZoom()) {
    return
  }

  // Slider-Drag: ohne Zoom-Animation, damit schnelle Schritte sofort und
  // ohne abbrechende Animationen ankommen. +/-, Fokus und Wheel/Pan nutzen
  // die Leaflet-Zoom-Animation (animate: true).
  map.setZoom(next, {animate})
}

function focusGermany() {
  resetToDefaultView(true)
}

function handleMapContextMenu(event) {
  registerRightClick(event)
}

function scheduleInvalidate() {
  if (resizeFrame !== null) {
    cancelAnimationFrame(resizeFrame)
  }

  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = null
    map?.invalidateSize({pan: false})
  })
}

onMounted(async () => {
  if (!mapEl.value) {
    return
  }

  map = L.map(mapEl.value, {
    center: GERMANY_CENTER,
    zoom: GERMANY_ZOOM,
    minZoom: MAP_MIN_ZOOM,
    maxZoom: MAP_MAX_ZOOM,
    zoomControl: false,
    attributionControl: true,
    worldCopyJump: true
  })

  map.on('zoom', handleZoomEnd)
  map.on('zoomend', handleZoomEnd)
  map.on('contextmenu', handleMapContextMenu)
  applyTileMode(props.mode)
  syncNodeMarkers()

  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(scheduleInvalidate)
    resizeObserver.observe(mapEl.value)
  }

  window.addEventListener('resize', scheduleInvalidate)

  await nextTick()
  scheduleInvalidate()
})

watch(
  () => props.mode,
  mode => applyTileMode(mode)
)

watch(
  () => props.nodes,
  syncNodeMarkers,
  {deep: true}
)

watch(
  () => props.editable,
  applyAllNodeEditability
)

defineExpose({
  focusGermany,
  setZoom,
  getCenter
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', scheduleInvalidate)

  resizeObserver?.disconnect()
  resizeObserver = null

  if (resizeFrame !== null) {
    cancelAnimationFrame(resizeFrame)
    resizeFrame = null
  }

  if (map) {
    map.off('zoom', handleZoomEnd)
    map.off('zoomend', handleZoomEnd)
    map.off('contextmenu', handleMapContextMenu)
  }

  tileLayers.clear()
  activeTileLayer = null
  nodeMarkers.clear()
  map?.remove()
  map = null
})
</script>

<style scoped lang="scss">
.leaflet-canvas {
  width: 100%;
  height: 100%;
  min-height: 320px;
  background: #e8e8e8;

  .body--dark & {
    background: #1b1b1b;
  }
}

:deep(.leaflet-control-attribution) {
  border-radius: 6px 0 0 0;
  font-size: 10px;
}

:deep(.maps-node-icon) {
  border: 0;
  background: transparent;
}

:deep(.maps-node-dot) {
  display: block;
  width: 16px;
  height: 16px;
  margin: 3px;

  border: 2px solid #fff;
  border-radius: 50%;

  background: var(--q-primary);
  box-shadow: 0 2px 7px rgba(0, 0, 0, 0.45);
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

:deep(.maps-node-icon--editable .maps-node-dot) {
  cursor: grab;
}

:deep(.maps-node-icon--editable .maps-node-dot:hover) {
  transform: scale(1.12);
  box-shadow: 0 3px 10px rgba(0, 0, 0, 0.55);
}

:deep(.maps-node-icon--editable .maps-node-dot:active) {
  cursor: grabbing;
}
</style>
