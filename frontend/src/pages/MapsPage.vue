<template>
  <q-page
    ref="pageRef"
    class="maps-page"
    :style="pageStyle"
  >
    <wrapper-card
      :width="isWide ? 'full' : 'narrow'"
      mobile-full
      class="maps-page__card"
      :style="cardStyle"
    >
      <wrapper-header :title="$t('mapsPage.title')">
        <template #actions>
          <!-- Seite schmal (800 px) ↔ volle Breite (wie Musikbibliothek) -->
          <BtnWrapper
            icon="mdi-arrow-left-right"
            :size="36"
            icon-size="20px"
            class="q-mr-xs"
            :aria-label="isWide ? $t('mapsPage.narrowView') : $t('mapsPage.wideView')"
            @click="toggleWidth"
          >
            <q-tooltip>
              {{ isWide ? $t('mapsPage.narrowView') : $t('mapsPage.wideView') }}
            </q-tooltip>
          </BtnWrapper>

          <BtnWrapper
            :icon="isEditMode
              ? 'mdi-lock-open-variant-outline'
              : 'mdi-lock-outline'"
            :size="36"
            icon-size="20px"
            class="q-mr-xs"
            :aria-label="isEditMode
              ? $t('mapsPage.lockView')
              : $t('mapsPage.unlockEdit')"
            @click="toggleEditMode"
          >
            <q-tooltip>
              {{ isEditMode
                ? $t('mapsPage.lockView')
                : $t('mapsPage.unlockEdit') }}
            </q-tooltip>
          </BtnWrapper>

          <MapsSettingsButton/>
        </template>
      </wrapper-header>

      <div class="maps-page__body">
        <div class="maps-page__canvas-wrap">
          <LeafletCanvas
            ref="leafletRef"
            class="maps-page__canvas"
            :style="canvasStyle"
            :mode="mapMode"
            :nodes="mapNodes"
            :editable="isEditMode"
            :node-zoom-percent="nodeZoomPercent"
            @zoom-change="onMapZoomChange"
            @zoom-bounds-change="onZoomBoundsChange"
            @node-move="moveNode"
          />
          <MapsToolbar
            v-model="mapMode"
            @focus-germany="focusGermany"
            @add-node="addNodeAtCenter"
          />
          <MapsZoomControl
            :model-value="mapZoom"
            :min="zoomBounds.min"
            :max="zoomBounds.max"
            @update:model-value="onZoomSliderChange"
            @step="onZoomStep"
          />
        </div>
      </div>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useQuasar} from 'quasar'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import LeafletCanvas from '@/components/maps/LeafletCanvas.vue'
import MapsSettingsButton from '@/components/maps/MapsSettingsButton.vue'
import MapsToolbar from '@/components/maps/MapsToolbar.vue'
import MapsZoomControl from '@/components/maps/MapsZoomControl.vue'
import {normalizeMapMode} from '@/data/maps/mapModes'
import {useStoreConfig} from '@/stores/storeConfig'
import {useViewportFitPage} from '@/composables/useViewportFitPage'

const $q = useQuasar()
const {pageRef, pageStyle} = useViewportFitPage()
const configStore = useStoreConfig()
const leafletRef = ref(null)

const mapZoom = ref(6)
const zoomBounds = ref({min: 2, max: 20})
const mapNodes = ref([])
const isEditMode = ref(false)

const nodeZoomPercent = computed(() => {
  const raw = Number(configStore.settings.mapsNodeZoomPercent)

  return Number.isFinite(raw)
    ? Math.min(100, Math.max(10, Math.round(raw)))
    : 100
})

const isWide = computed({
  get: () => configStore.settings.mapsWide === true,
  set: value => {
    configStore.settings.mapsWide = value === true
    configStore.saveStore?.()
  }
})

const mapMode = computed({
  get: () => normalizeMapMode(configStore.settings.mapsDisplayMode),
  set: value => {
    configStore.settings.mapsDisplayMode = normalizeMapMode(value)
    configStore.saveStore?.()
  }
})

const cardStyle = computed(() => ({
  '--maps-card-max': isWide.value ? `${$q.screen.width}px` : '800px'
}))

const canvasStyle = computed(() => {
  const rawOpacity = Number(configStore.settings.mapsCanvasOpacity)
  const rawBrightness = Number(configStore.settings.mapsCanvasBrightness)
  const opacity = Number.isFinite(rawOpacity)
    ? Math.min(100, Math.max(0, rawOpacity))
    : 100
  const brightness = Number.isFinite(rawBrightness)
    ? Math.min(150, Math.max(20, rawBrightness))
    : 100
  const invert = configStore.settings.mapsCanvasInvert === true

  return {
    opacity: `${opacity / 100}`,
    filter: `invert(${invert ? 1 : 0}) brightness(${brightness / 100})`
  }
})

function toggleWidth() {
  isWide.value = !isWide.value
}

function onMapZoomChange(value) {
  const zoom = Number(value)

  if (Number.isFinite(zoom)) {
    mapZoom.value = zoom
  }
}

function onZoomBoundsChange(bounds) {
  const min = Number(bounds?.min)
  const max = Number(bounds?.max)

  if (Number.isFinite(min) && Number.isFinite(max) && max >= min) {
    zoomBounds.value = {min, max}

    if (mapZoom.value < min) {
      mapZoom.value = min
    } else if (mapZoom.value > max) {
      mapZoom.value = max
    }
  }
}

function onZoomSliderChange(value) {
  const zoom = Number(value)

  if (!Number.isFinite(zoom)) {
    return
  }

  mapZoom.value = zoom
  leafletRef.value?.setZoom?.(zoom, {animate: false})
}

function onZoomStep(value) {
  const zoom = Number(value)

  if (!Number.isFinite(zoom)) {
    return
  }

  mapZoom.value = zoom
  leafletRef.value?.setZoom?.(zoom, {animate: true})
}

function focusGermany() {
  leafletRef.value?.focusGermany?.()
}

function toggleEditMode() {
  isEditMode.value = !isEditMode.value
}

function addNodeAtCenter() {
  const center = leafletRef.value?.getCenter?.()

  if (!center) {
    return
  }

  const id = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `node-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`

  mapNodes.value.push({
    id,
    lat: center.lat,
    lng: center.lng
  })
}

function moveNode(payload) {
  if (!payload?.id) {
    return
  }

  const node = mapNodes.value.find(entry => entry.id === payload.id)
  const lat = Number(payload.lat)
  const lng = Number(payload.lng)

  if (!node || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return
  }

  node.lat = lat
  node.lng = lng
}
</script>

<style scoped lang="scss">
.maps-page :deep(.hgc-fade-separator) {
  display: none;
}

/*
 * Breiten-Toggle animieren: WrapperCard setzt im Full-Modus `max-width: none`
 * (nicht animierbar). Die Seite gibt deshalb eine px-Grenze als CSS-Variable
 * vor und blendet zwischen 800 px und Viewport-Breite über.
 */
.maps-page :deep(.wrapper-card .wrapper-card__card) {
  width: 100%;
  max-width: var(--maps-card-max, 800px);
  transition: max-width 0.38s cubic-bezier(0.4, 0, 0.2, 1);
}

.maps-page__body {
  height: calc(100vh - 220px);
  min-height: 420px;
  padding: 0 16px 16px;
  box-sizing: border-box;
}

.maps-page__canvas-wrap {
  position: relative;
  width: 100%;
  height: 100%;
  min-height: 0;

  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 12px;
  overflow: hidden;

  .body--dark & {
    border-color: rgba(255, 255, 255, 0.14);
  }
}

.maps-page__canvas {
  width: 100%;
  height: 100%;
  min-height: 0;
}

/*
 * Desktop-Viewport-Fit: Karte füllt die Seite wie in der Musikbibliothek;
 * Header bleibt oben, Canvas schrumpft mit dem Viewport.
 */
@media (min-width: 600px) {
  .maps-page {
    height: calc(100dvh - var(--viewport-fit-top, 84px));
    min-height: 0 !important;
    overflow: hidden;
  }

  .maps-page__card {
    display: flex;
    flex-direction: column;
    flex-wrap: nowrap;
    align-items: center;
    justify-content: flex-start;

    height: 100%;
    min-height: 0;
    box-sizing: border-box;
  }

  .maps-page__card :deep(.wrapper-card__card) {
    display: flex;
    flex: 1 1 0;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;
  }

  .maps-page__body {
    display: flex;
    flex: 1 1 0;
    height: auto;
    min-height: 0;
  }

  .maps-page__canvas-wrap {
    flex: 1 1 0;
    min-height: 0;
  }
}
</style>
