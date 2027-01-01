<template>
  <div class="dj-filter-settings">
    <div class="dj-filter-settings__section">
      <span class="dj-filter-settings__heading">{{ $t('audioPlayer.waveformBlur') }}</span>
      <QSliderWrapper
        v-model="blur"
        @dblclick="resetFilter('blur')"
        compact
        class="dj-filter-settings__slider"
        :min="0"
        :max="16"
        :step="0.5"
        :format-value="formatBlur"
        :aria-label="$t('audioPlayer.waveformBlur')"
      />
      <span class="dj-filter-settings__value">{{ formatBlur(blur) }}</span>
    </div>

    <div class="dj-filter-settings__section">
      <span class="dj-filter-settings__heading">{{ $t('audioPlayer.waveformContrast') }}</span>
      <QSliderWrapper
        v-model="contrast"
        @dblclick="resetFilter('contrast')"
        compact
        class="dj-filter-settings__slider"
        :min="0.5"
        :max="1.5"
        :step="0.05"
        :format-value="formatFactor"
        :aria-label="$t('audioPlayer.waveformContrast')"
      />
      <span class="dj-filter-settings__value">{{ formatFactor(contrast) }}</span>
    </div>

    <div class="dj-filter-settings__section">
      <span class="dj-filter-settings__heading">{{ $t('audioPlayer.waveformSaturation') }}</span>
      <QSliderWrapper
        v-model="saturation"
        @dblclick="resetFilter('saturation')"
        compact
        class="dj-filter-settings__slider"
        :min="0"
        :max="2"
        :step="0.05"
        :format-value="formatSaturation"
        :aria-label="$t('audioPlayer.waveformSaturation')"
      />
      <span class="dj-filter-settings__value">{{ formatSaturation(saturation) }}</span>
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useStoreConfig} from '@/stores/storeConfig'
import QSliderWrapper from '@/components/general/QSliderWrapper.vue'

const configStore = useStoreConfig()

const blur = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjFilterBlur)

    if (!Number.isFinite(stored)) {
      return 0
    }

    return Math.round(Math.min(16, Math.max(0, stored)) * 10) / 10
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjFilterBlur = Math.round(
      Math.min(16, Math.max(0, numeric)) * 10
    ) / 10
    configStore.saveStore()
  }
})

const contrast = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjFilterContrast)

    if (!Number.isFinite(stored)) {
      return 1
    }

    return Math.round(Math.min(1.5, Math.max(0.5, stored)) * 100) / 100
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjFilterContrast = Math.round(
      Math.min(1.5, Math.max(0.5, numeric)) * 100
    ) / 100
    configStore.saveStore()
  }
})

const saturation = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjFilterSaturation)

    if (!Number.isFinite(stored)) {
      return 1
    }

    return Math.round(Math.min(2, Math.max(0, stored)) * 100) / 100
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjFilterSaturation = Math.round(
      Math.min(2, Math.max(0, numeric)) * 100
    ) / 100
    configStore.saveStore()
  }
})

const FILTER_DEFAULTS = {
  blur: {key: 'audioPlayerDjFilterBlur', value: 0},
  contrast: {key: 'audioPlayerDjFilterContrast', value: 1},
  saturation: {key: 'audioPlayerDjFilterSaturation', value: 1}
}

function resetFilter(name) {
  const entry = FILTER_DEFAULTS[name]

  if (!entry) {
    return
  }

  configStore.settings[entry.key] = entry.value
  configStore.saveStore()
}

function formatBlur(value) {
  const numeric = Number(value)

  return `${(Number.isFinite(numeric) ? numeric : 0).toFixed(1)} px`
}

function formatFactor(value) {
  const numeric = Number(value)

  return `${(Number.isFinite(numeric) ? numeric : 1).toFixed(2)}×`
}

function formatSaturation(value) {
  const numeric = Number(value)

  return `${Math.round((Number.isFinite(numeric) ? numeric : 1) * 100)} %`
}
</script>

<style scoped lang="scss">
.dj-filter-settings {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

/* Slider-Zeile: Label — Regler — Wert nebeneinander, tight gestapelt. */
.dj-filter-settings__section {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
  min-height: 24px;
}

.dj-filter-settings__heading {
  flex: 0 0 42%;
  min-width: 0;

  overflow: hidden;
  font-size: 11px;
  letter-spacing: 0.02em;
  opacity: 0.65;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dj-filter-settings__value {
  flex: 0 0 auto;
  min-width: 40px;

  font-size: 10px;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.dj-filter-settings__slider {
  flex: 1 1 0;
  width: auto;
  min-width: 0;
}

.dj-filter-settings__slider :deep(.q-slider__track-container--h) {
  padding: 4px 0;
}
</style>
