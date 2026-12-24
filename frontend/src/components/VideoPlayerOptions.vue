<template>
  <q-btn
    flat
    round
    dense
    :size="overlay ? 'md' : undefined"
    :icon="loopEnabled ? 'repeat_on' : 'repeat'"
    :aria-label="t('videoPlayer.toggleLoop')"
    :class="[
      overlay ? 'fullscreen-btn' : '',
      {'video-controls-btn--active': loopEnabled}
    ]"
    @click="emit('toggle-loop')"
  >
    <q-tooltip>
      {{
        loopEnabled
          ? t('videoPlayer.loopOff')
          : t('videoPlayer.loopOn')
      }}
      (L)
    </q-tooltip>
  </q-btn>

  <q-btn
    ref="muteButtonRef"
    flat
    round
    dense
    :size="overlay ? 'md' : undefined"
    :icon="isMuted ? 'volume_off' : 'volume_up'"
    :aria-label="isMuted
      ? t('videoPlayer.unmute')
      : t('videoPlayer.mute')"
    :class="[
      overlay ? 'fullscreen-btn' : '',
      {'video-controls-btn--active': isMuted}
    ]"
    @click="emit('toggle-mute')"
    @mouseenter="openVolumeMenu"
    @mouseleave="scheduleVolumeMenuClose"
  >
    <q-tooltip v-if="!volumeMenuOpen">
      {{
        isMuted
          ? t('videoPlayer.unmute')
          : t('videoPlayer.mute')
      }}
      (M)
    </q-tooltip>

    <q-menu
      v-model="volumeMenuModel"
      anchor="top middle"
      self="bottom middle"
      dark
      class="video-volume-menu"
      @mouseenter="cancelVolumeMenuClose"
      @mouseleave="scheduleVolumeMenuClose"
      @click.stop
    >
      <div
        class="video-volume-menu__body"
        @mousemove="emit('interact')"
        @pointerdown="emit('interact')"
        @touchstart="emit('interact')"
        @click="emit('interact')"
        @keydown="emit('interact')"
      >
        <q-icon
          :name="volumeLevel === 0
            ? 'volume_off'
            : volumeLevel < 50
              ? 'volume_down'
              : 'volume_up'"
          size="18px"
        />

        <q-slider
          :model-value="volumeLevel"
          :min="0"
          :max="100"
          :step="5"
          class="video-volume-menu__slider"
          :aria-label="t('videoPlayer.volume')"
          @update:model-value="percent => emit('update-volume', percent)"
        />

        <span class="video-volume-menu__value">
          {{ volumeLevel }}%
        </span>
      </div>
    </q-menu>
  </q-btn>

  <q-btn
    flat
    round
    dense
    :size="overlay ? 'md' : undefined"
    icon="mdi-speedometer"
    :aria-label="t('videoPlayer.speed')"
    :class="[
      overlay ? 'fullscreen-btn' : '',
      {'video-controls-btn--active': speed !== 1}
    ]"
    @click.stop
  >
    <q-tooltip>
      {{ t('videoPlayer.speed') }}: {{ speed }}x
    </q-tooltip>

    <q-menu
      v-model="speedMenuModel"
      anchor="top middle"
      self="bottom middle"
      dark
      class="video-speed-menu"
      @click.stop
    >
      <div
        class="video-speed-menu__body"
        @mousemove="emit('interact')"
        @pointerdown="emit('interact')"
        @touchstart="emit('interact')"
        @click="emit('interact')"
        @keydown="emit('interact')"
      >
        <div class="video-speed-menu__head">
          <span>{{ t('videoPlayer.speed') }}</span>
          <strong>{{ speed }}x</strong>
        </div>

        <q-slider
          :model-value="speed"
          :min="0.25"
          :max="2"
          :step="0.25"
          label
          :label-value="`${speed}x`"
          @update:model-value="rate => emit('update-speed', rate)"
        />
      </div>
    </q-menu>
  </q-btn>

  <q-btn
    flat
    round
    dense
    :size="overlay ? 'md' : undefined"
    icon="mdi-music"
    :aria-label="t('videoPlayer.musicPlayer')"
    :class="[
      overlay ? 'fullscreen-btn' : '',
      {'video-controls-btn--active': isMusicPlayerVisible}
    ]"
    @click="emit('toggle-music')"
  >
    <q-tooltip>
      {{ isMusicPlayerVisible ? 'Musikplayer ausblenden' : 'Musikplayer öffnen' }}
    </q-tooltip>
  </q-btn>

  <!-- Mini-Modus: umschalten zwischen Mini- und Node-Player -->
  <q-btn
    flat
    round
    dense
    :size="overlay ? 'md' : undefined"
    :icon="miniModeIcon"
    :aria-label="miniModeLabel"
    :class="[
      overlay ? 'fullscreen-btn' : '',
      {'video-controls-btn--active': miniModeActive}
    ]"
    @click.stop="emit('toggle-mini')"
  >
    <q-tooltip>{{ miniModeHint }}</q-tooltip>
  </q-btn>
</template>

<script setup>
import {computed, onBeforeUnmount, ref} from 'vue'

import {i18n} from '@/boot/i18n'

const t = i18n.global.t
const emit = defineEmits([
  'toggle-loop',
  'toggle-mute',
  'update:volumeMenuOpen',
  'update:speedMenuOpen',
  'update-volume',
  'update-speed',
  'toggle-music',
  'toggle-mini',
  'interact'
])

const props = defineProps({
  overlay: {
    type: Boolean,
    default: false
  },
  loopEnabled: {
    type: Boolean,
    default: false
  },
  isMuted: {
    type: Boolean,
    default: false
  },
  volumeLevel: {
    type: Number,
    default: 0
  },
  volumeMenuOpen: {
    type: Boolean,
    default: false
  },
  speedMenuOpen: {
    type: Boolean,
    default: false
  },
  speed: {
    type: Number,
    default: 1
  },
  isMusicPlayerVisible: {
    type: Boolean,
    default: false
  },
  miniModeActive: {
    type: Boolean,
    default: false
  },
  miniModeIcon: {
    type: String,
    default: 'mdi-picture-in-picture-bottom-right'
  },
  miniModeLabel: {
    type: String,
    default: ''
  },
  miniModeHint: {
    type: String,
    default: ''
  }
})

const muteButtonRef = ref(null)
let volumeMenuCloseTimeout = null

const volumeMenuModel = computed({
  get: () => props.volumeMenuOpen,
  set: value => emit('update:volumeMenuOpen', value === true)
})

const speedMenuModel = computed({
  get: () => props.speedMenuOpen,
  set: value => emit('update:speedMenuOpen', value === true)
})

function openVolumeMenu() {
  clearTimeout(volumeMenuCloseTimeout)
  volumeMenuModel.value = true
}

function cancelVolumeMenuClose() {
  clearTimeout(volumeMenuCloseTimeout)
}

function scheduleVolumeMenuClose() {
  clearTimeout(volumeMenuCloseTimeout)
  volumeMenuCloseTimeout = window.setTimeout(() => {
    volumeMenuModel.value = false
  }, 250)
}

function muteButtonContains(element) {
  const button = muteButtonRef.value?.$el ?? muteButtonRef.value

  return button instanceof HTMLElement &&
    Boolean(element) &&
    button.contains(element)
}

onBeforeUnmount(() => {
  clearTimeout(volumeMenuCloseTimeout)
})

defineExpose({
  muteButtonContains
})
</script>
