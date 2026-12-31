<template>
  <BtnWrapper
    icon="mdi-cog-outline"
    :size="36"
    icon-size="20px"
    :aria-label="$t('mapsPage.settingsAria')"
    @click="menuOpen = !menuOpen"
  >
    <q-tooltip>{{ $t('global.label.settings') }}</q-tooltip>

    <QMenuWrapper
      v-model="menuOpen"
      no-parent-event
      anchor="bottom right"
      self="top right"
    >
      <div class="maps-settings-menu q-pa-sm">
        <div class="maps-settings-row">
          <div class="maps-settings-row__head">
            <span>{{ $t('mapsPage.canvas.opacity') }}</span>
            <span class="maps-settings-row__value">{{ canvasOpacity }} %</span>
          </div>

          <div class="maps-settings-slider">
            <QSliderWrapper
              v-model="canvasOpacity"
              :min="0"
              :max="100"
              :step="1"
              :format-value="percentFormat"
              :aria-label="$t('mapsPage.canvas.opacity')"
            />
          </div>
        </div>

        <div class="maps-settings-row">
          <div class="maps-settings-row__head">
            <span>{{ $t('mapsPage.canvas.brightness') }}</span>
            <span class="maps-settings-row__value">{{ canvasBrightness }} %</span>
          </div>

          <div class="maps-settings-slider">
            <QSliderWrapper
              v-model="canvasBrightness"
              :min="20"
              :max="150"
              :step="1"
              :format-value="percentFormat"
              :aria-label="$t('mapsPage.canvas.brightness')"
            />
          </div>
        </div>

        <q-separator class="q-my-sm"/>

        <q-toggle
          v-model="invertColors"
          :label="$t('mapsPage.canvas.invert')"
          dense
          color="primary"
        />

        <q-separator class="q-my-sm"/>

        <div class="maps-settings-row">
          <div class="maps-settings-row__head">
            <span>{{ $t('mapsPage.canvas.nodeZoom') }}</span>
            <span class="maps-settings-row__value">{{ nodeZoomPercent }} %</span>
          </div>

          <div class="maps-settings-slider">
            <QSliderWrapper
              v-model="nodeZoomPercent"
              :min="10"
              :max="100"
              :step="5"
              :format-value="percentFormat"
              :aria-label="$t('mapsPage.canvas.nodeZoom')"
            />
          </div>

          <div class="maps-settings-hint">
            {{ $t('mapsPage.canvas.nodeZoomHint') }}
          </div>
        </div>
      </div>
    </QMenuWrapper>
  </BtnWrapper>
</template>

<script setup>
import {computed, ref} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import QSliderWrapper from '@/components/general/QSliderWrapper.vue'
import {useStoreConfig} from '@/stores/storeConfig'

const configStore = useStoreConfig()
const menuOpen = ref(false)

const canvasOpacity = computed({
  get: () => configStore.settings.mapsCanvasOpacity,
  set: value => {
    configStore.settings.mapsCanvasOpacity = value
    configStore.saveStore?.()
  }
})

const canvasBrightness = computed({
  get: () => configStore.settings.mapsCanvasBrightness,
  set: value => {
    configStore.settings.mapsCanvasBrightness = value
    configStore.saveStore?.()
  }
})

const invertColors = computed({
  get: () => configStore.settings.mapsCanvasInvert === true,
  set: value => {
    configStore.settings.mapsCanvasInvert = value === true
    configStore.saveStore?.()
  }
})

const nodeZoomPercent = computed({
  get: () => configStore.settings.mapsNodeZoomPercent,
  set: value => {
    configStore.settings.mapsNodeZoomPercent = value
    configStore.saveStore?.()
  }
})

function percentFormat(value) {
  return `${value} %`
}
</script>

<style scoped lang="scss">
.maps-settings-menu {
  width: 260px;
  max-width: calc(100vw - 32px);
  box-sizing: border-box;
  overflow-x: hidden;
}

.maps-settings-row {
  min-width: 0;
}

.maps-settings-row + .maps-settings-row {
  margin-top: 12px;
}

/*
 * Der QSlider-Thumb ragt am 0-/100-%-Ende um seinen halben Radius über die
 * Slider-Box. Innenabstand hält ihn innerhalb der Menükarte, damit unten
 * kein horizontaler Scrollbalken entsteht.
 */
.maps-settings-slider {
  padding: 0 10px;
  box-sizing: border-box;
}

.maps-settings-row__head {
  display: flex;
  align-items: center;
  justify-content: space-between;

  margin-bottom: 4px;

  font-size: 12px;
}

.maps-settings-row__value {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  opacity: 0.7;
}

.maps-settings-hint {
  margin-top: 2px;
  font-size: 11px;
  line-height: 1.35;
  opacity: 0.6;
}
</style>
