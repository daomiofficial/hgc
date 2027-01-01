<template>
  <div class="dj-color-settings">
    <div class="dj-color-settings__field">
      <span class="dj-color-settings__heading">{{ $t('audioPlayer.waveformColorMode') }}</span>
      <QSelectWrapper
        v-model="colorMode"
        class="dj-color-settings__select"
        :options="colorModeOptions"
        emit-value
        map-options
      />
    </div>

    <!-- Gradient-Picker: zwei Endfarben + Vorschau (native Color-Inputs, klein
         und ohne zusaetzliches Overlay im Menue). -->
    <div class="dj-color-settings__gradient">
      <div class="dj-color-settings__end">
        <span class="dj-color-settings__heading">{{ $t('audioPlayer.waveformColorStart') }}</span>
        <input
          type="color"
          class="dj-color-settings__input"
          :value="colorStart"
          :aria-label="$t('audioPlayer.waveformColorStart')"
          @input="colorStart = $event.target.value"
        >
      </div>

      <div
        class="dj-color-settings__preview"
        :style="previewStyle"
        aria-hidden="true"
      />

      <div class="dj-color-settings__end">
        <span class="dj-color-settings__heading">{{ $t('audioPlayer.waveformColorEnd') }}</span>
        <input
          type="color"
          class="dj-color-settings__input"
          :value="colorEnd"
          :aria-label="$t('audioPlayer.waveformColorEnd')"
          @input="colorEnd = $event.target.value"
        >
      </div>
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'
import {useStoreConfig} from '@/stores/storeConfig'
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'

const {t} = useI18n()
const configStore = useStoreConfig()

const COLOR_MODES = [
  'default',
  'spectro',
  'primary',
  'secondary',
  'primary-secondary',
  'custom'
]
const HEX_PATTERN = /^#[0-9a-f]{6}$/i

function normalizeHex(value, fallback) {
  return HEX_PATTERN.test(value || '') ? value : fallback
}

const colorModeOptions = computed(() => [
  {value: 'default', label: t('audioPlayer.waveformColorModeDefault')},
  {value: 'spectro', label: t('audioPlayer.waveformColorModeSpectro')},
  {value: 'primary', label: t('audioPlayer.waveformColorModePrimary')},
  {value: 'secondary', label: t('audioPlayer.waveformColorModeSecondary')},
  {value: 'primary-secondary', label: t('audioPlayer.waveformColorModePrimarySecondary')},
  {value: 'custom', label: t('audioPlayer.waveformColorModeCustom')}
])

const colorMode = computed({
  get: () => {
    const stored = configStore.settings.audioPlayerDjColorMode

    return COLOR_MODES.includes(stored) ? stored : 'default'
  },
  set: value => {
    if (!COLOR_MODES.includes(value)) {
      return
    }

    configStore.settings.audioPlayerDjColorMode = value
    configStore.saveStore()
  }
})

const colorStart = computed({
  get: () => normalizeHex(
    configStore.settings.audioPlayerDjColorStart,
    '#7c3aed'
  ),
  set: value => {
    configStore.settings.audioPlayerDjColorStart = normalizeHex(
      value,
      '#7c3aed'
    )
    configStore.saveStore()
  }
})

const colorEnd = computed({
  get: () => normalizeHex(
    configStore.settings.audioPlayerDjColorEnd,
    '#ec4899'
  ),
  set: value => {
    configStore.settings.audioPlayerDjColorEnd = normalizeHex(
      value,
      '#ec4899'
    )
    configStore.saveStore()
  }
})

const previewStyle = computed(() => ({
  background: `linear-gradient(90deg, ${colorStart.value}, ${colorEnd.value})`
}))
</script>

<style scoped lang="scss">
.dj-color-settings {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.dj-color-settings__field {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dj-color-settings__heading {
  font-size: 11px;
  opacity: 0.65;
  letter-spacing: 0.02em;
}

.dj-color-settings__select {
  width: 100%;
}

.dj-color-settings__gradient {
  display: flex;
  align-items: flex-end;
  gap: 8px;
}

.dj-color-settings__end {
  display: flex;
  flex: 0 0 auto;
  flex-direction: column;
  gap: 4px;
}

.dj-color-settings__input {
  width: 40px;
  height: 24px;
  padding: 0;

  border: 1px solid rgba(128, 128, 128, 0.4);
  border-radius: 6px;

  background: transparent;

  cursor: pointer;
}

.dj-color-settings__preview {
  flex: 1 1 auto;

  height: 24px;
  margin-bottom: 1px;

  border: 1px solid rgba(128, 128, 128, 0.35);
  border-radius: 6px;
}
</style>
