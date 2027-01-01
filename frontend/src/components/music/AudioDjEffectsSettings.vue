<template>
  <div class="dj-effects-settings">
    <q-toggle
      v-model="glow"
      :label="$t('audioPlayer.waveformEffectGlow')"
      dense
      color="primary"
      class="dj-effects-settings__toggle"
    />
    <q-toggle
      v-model="sparkles"
      :label="$t('audioPlayer.waveformEffectSparkles')"
      dense
      color="primary"
      class="dj-effects-settings__toggle"
    />

    <div class="dj-effects-settings__section">
      <span class="dj-effects-settings__heading">{{ $t('audioPlayer.waveformEffectIntensity') }}</span>
      <QSliderWrapper
        v-model="intensity"
        @dblclick="resetIntensity"
        compact
        class="dj-effects-settings__slider"
        :min="0"
        :max="100"
        :step="5"
        :format-value="formatIntensity"
        :aria-label="$t('audioPlayer.waveformEffectIntensity')"
      />
      <span class="dj-effects-settings__value">{{ formatIntensity(intensity) }}</span>
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useStoreConfig} from '@/stores/storeConfig'
import QSliderWrapper from '@/components/general/QSliderWrapper.vue'

const configStore = useStoreConfig()

const glow = computed({
  get: () => configStore.settings.audioPlayerDjEffectGlow === true,
  set: value => {
    configStore.settings.audioPlayerDjEffectGlow = value === true
    configStore.saveStore()
  }
})

const sparkles = computed({
  get: () => configStore.settings.audioPlayerDjEffectSparkles === true,
  set: value => {
    configStore.settings.audioPlayerDjEffectSparkles = value === true
    configStore.saveStore()
  }
})

const intensity = computed({
  get: () => {
    const stored = Number(configStore.settings.audioPlayerDjEffectIntensity)

    if (!Number.isFinite(stored)) {
      return 50
    }

    return Math.round(Math.min(100, Math.max(0, stored)))
  },
  set: value => {
    const numeric = Number(value)

    if (!Number.isFinite(numeric)) {
      return
    }

    configStore.settings.audioPlayerDjEffectIntensity = Math.round(
      Math.min(100, Math.max(0, numeric))
    )
    configStore.saveStore()
  }
})

function resetIntensity() {
  configStore.settings.audioPlayerDjEffectIntensity = 50
  configStore.saveStore()
}

function formatIntensity(value) {
  const numeric = Number(value)

  return `${Math.round(Number.isFinite(numeric) ? numeric : 50)} %`
}
</script>

<style scoped lang="scss">
.dj-effects-settings {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.dj-effects-settings__toggle {
  display: flex;
  width: 100%;
  min-height: 24px;
  font-size: 12px;
}

/* Slider-Zeile: Label — Regler — Wert nebeneinander, tight gestapelt. */
.dj-effects-settings__section {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 8px;
  min-height: 24px;
}

.dj-effects-settings__heading {
  flex: 0 0 42%;
  min-width: 0;

  overflow: hidden;
  font-size: 11px;
  letter-spacing: 0.02em;
  opacity: 0.65;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dj-effects-settings__value {
  flex: 0 0 auto;
  min-width: 40px;

  font-size: 10px;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.dj-effects-settings__slider {
  flex: 1 1 0;
  width: auto;
  min-width: 0;
}

.dj-effects-settings__slider :deep(.q-slider__track-container--h) {
  padding: 4px 0;
}
</style>
