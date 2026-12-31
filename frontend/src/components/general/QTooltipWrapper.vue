<!--
  QTooltipWrapper – moderne, theme-aware Tooltip-Karte nach Vorbild von
  QMenuWrapper. Nutzt `menuDesign` aus der Config, sofern kein `design`
  gesetzt ist. Teleportiert nach body → Styles bleiben bewusst unscoped.
-->
<template>
  <q-tooltip
    class="q-tooltip-wrapper"
    :class="[
      `q-tooltip-wrapper--design-${tooltipDesign}`,
      {
        'q-tooltip-wrapper--persistent': persistent,
        'q-tooltip-wrapper--interactive': clickToPersist
      }
    ]"
    :model-value="tooltipModelValue"
    :delay="delay"
    :hide-delay="tooltipHideDelay"
    :persistent="tooltipPersistent"
    :anchor="anchor"
    :self="self"
    :offset="offset"
    :max-width="maxWidth"
    :target="target"
    :transition-show="transitionShow"
    :transition-hide="transitionHide"
    @update:model-value="handleModelUpdate"
  >
    <div
      v-if="clickToPersist"
      ref="rootRef"
      class="q-tooltip-wrapper__interactive"
      @mouseenter="handleTipEnter"
      @mouseleave="handleTipLeave"
      @click="handleTipClick"
    >
      <span
        v-if="pinned"
        class="q-tooltip-wrapper__close"
      >
        <BtnWrapper
          icon="mdi-close"
          :size="18"
          icon-size="12px"
          :aria-label="closeLabel"
          @click.stop="closeTooltip"
          @keydown.enter.stop="closeTooltip"
          @pointerdown.stop
        />
      </span>

      <slot />
    </div>

    <slot v-else />
  </q-tooltip>
</template>

<script setup>
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  watch
} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import {useStoreConfig} from '@/stores/storeConfig'
import {getGlobalLanguage} from '@/utils/browserUtils'

const DEFAULT_PERSIST_HIDE_DELAY_MS = 450

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: undefined
  },

  // 'default' | 'dark'; leer = globales Menü-Design (`menuDesign`).
  design: {
    type: String,
    default: ''
  },

  delay: {
    type: Number,
    default: 350
  },

  hideDelay: {
    type: Number,
    default: 0
  },

  /*
   * Hält den Tooltip offen und erlaubt Hover/Textauswahl im Tooltip
   * (z. B. Icon-Test mit kopierbaren Infos).
   */
  persistent: {
    type: Boolean,
    default: false
  },

  /*
   * Interaktiver Tooltip: kurze Schonfrist nach Verlassen des Triggers,
   * Hover auf dem Tooltip hält ihn offen, Klick pinnt ihn (mit X oben
   * rechts) bis zum aktiven Schließen (X, Klick außerhalb, Esc).
   */
  clickToPersist: {
    type: Boolean,
    default: false
  },

  anchor: {
    type: String,
    default: undefined
  },

  self: {
    type: String,
    default: undefined
  },

  offset: {
    type: Array,
    default: undefined
  },

  maxWidth: {
    type: String,
    default: '260px'
  },

  target: {
    type: [Boolean, String, Object],
    default: undefined
  },

  transitionShow: {
    type: String,
    default: 'fade'
  },

  transitionHide: {
    type: String,
    default: 'fade'
  }
})

const emit = defineEmits(['update:modelValue'])

const configStore = useStoreConfig()

const tooltipDesign = computed(() => {
  const stored = props.design || configStore.settings.menuDesign

  return ['default', 'dark'].includes(stored) ? stored : 'default'
})

const rootRef = ref(null)
const internalVisible = ref(props.modelValue === true)
const pinned = ref(false)
const hovered = ref(false)
let hideTimer = null

const clickMode = computed(() => props.clickToPersist === true)
const tooltipModelValue = computed(() => (
  clickMode.value ? internalVisible.value : props.modelValue
))
const tooltipPersistent = computed(() => (
  props.persistent || clickMode.value
))
const tooltipHideDelay = computed(() => (
  clickMode.value ? 0 : props.hideDelay
))
const persistHideDelay = computed(() => {
  const value = Number(props.hideDelay)

  return Number.isFinite(value) && value > 0
    ? value
    : DEFAULT_PERSIST_HIDE_DELAY_MS
})
const closeLabel = computed(() => (
  getGlobalLanguage() === 'de' ? 'Schließen' : 'Close'
))

function clearHideTimer() {
  if (hideTimer !== null) {
    clearTimeout(hideTimer)
    hideTimer = null
  }
}

function resetInteractionState() {
  pinned.value = false
  hovered.value = false
  clearHideTimer()
}

function hideNow({emitChange = true} = {}) {
  clearHideTimer()

  const wasVisible = internalVisible.value

  internalVisible.value = false
  pinned.value = false
  hovered.value = false

  if (emitChange && wasVisible) {
    emit('update:modelValue', false)
  }
}

function scheduleHide() {
  if (!clickMode.value || pinned.value || hovered.value) {
    return
  }

  clearHideTimer()

  hideTimer = setTimeout(() => {
    hideTimer = null

    if (pinned.value || hovered.value) {
      return
    }

    hideNow()
  }, persistHideDelay.value)
}

function handleModelUpdate(value) {
  const next = Boolean(value)

  if (!clickMode.value) {
    emit('update:modelValue', next)
    return
  }

  if (next) {
    clearHideTimer()
    internalVisible.value = true
    emit('update:modelValue', true)
    return
  }

  // Trigger verlassen: nicht sofort schließen, sondern Schonfrist starten.
  scheduleHide()
}

function handleTipEnter() {
  if (!clickMode.value) {
    return
  }

  hovered.value = true
  clearHideTimer()
}

function handleTipLeave() {
  if (!clickMode.value) {
    return
  }

  hovered.value = false

  if (!pinned.value) {
    scheduleHide()
  }
}

function handleTipClick() {
  if (!clickMode.value) {
    return
  }

  clearHideTimer()
  pinned.value = true
}

function closeTooltip() {
  hideNow()
}

function handleDocumentPointerDown(event) {
  if (!clickMode.value || !pinned.value || !internalVisible.value) {
    return
  }

  if (rootRef.value?.contains(event.target)) {
    return
  }

  hideNow()
}

function handleDocumentKeydown(event) {
  if (event.key !== 'Escape' || !clickMode.value || !internalVisible.value) {
    return
  }

  event.stopPropagation()
  hideNow()
}

watch(
  () => props.modelValue,
  value => {
    if (!clickMode.value || value === undefined) {
      return
    }

    if (value) {
      clearHideTimer()
      internalVisible.value = true
    } else if (internalVisible.value) {
      hideNow({emitChange: false})
    }
  }
)

watch(clickMode, enabled => {
  if (enabled) {
    internalVisible.value = props.modelValue === true
    return
  }

  resetInteractionState()
})

onMounted(() => {
  document.addEventListener('pointerdown', handleDocumentPointerDown, true)
  window.addEventListener('keydown', handleDocumentKeydown, true)
})

onBeforeUnmount(() => {
  clearHideTimer()
  document.removeEventListener('pointerdown', handleDocumentPointerDown, true)
  window.removeEventListener('keydown', handleDocumentKeydown, true)
})
</script>

<!-- Bewusst unscoped: der Tooltip wird in ein Portal (body) gerendert und
     trägt dort kein Scope-Attribut. Die Klassennamen sind eindeutig. -->
<style lang="scss">
.q-tooltip.q-tooltip-wrapper {
  max-width: 260px;
  padding: 8px 10px;

  border: 1px solid #ddd;
  border-radius: 12px;

  background: #f7f7f7;
  color: #1f1f1f;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);

  font-size: 12px;
  line-height: 1.4;
  white-space: normal;
  overflow-wrap: anywhere;
}

.q-tooltip.q-tooltip-wrapper--persistent,
.q-tooltip.q-tooltip-wrapper--interactive {
  /* Quasars `.no-pointer-events` nutzt `!important` – für Hover/Klick im
     Tooltip muss das hier ebenfalls überschrieben werden. */
  pointer-events: auto !important;

  user-select: text;
  cursor: auto;
}

.q-tooltip.q-tooltip-wrapper--interactive {
  /* Corner-Badge ragt leicht über die Karte, ohne Inhalts-Padding. */
  overflow: visible !important;
}

.q-tooltip-wrapper__close {
  position: absolute;
  top: -10px;
  left: -10px;
  z-index: 2;

  display: inline-flex;
  line-height: 0;

  border-radius: 50%;
  background: #f7f7f7;
  color: #1f1f1f;

  box-shadow: 0 4px 10px rgba(0, 0, 0, 0.18);
}

.q-tooltip-wrapper__close .q-btn {
  color: inherit !important;
}

body.body--dark .q-tooltip-wrapper__close {
  background: #1f1f1f;
  color: #f0f0f0;

  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
}

body.body--dark .q-tooltip.q-tooltip-wrapper {
  border-color: #3a3a3a;

  background: #1f1f1f;
  color: #f0f0f0;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
}

.q-tooltip.q-tooltip-wrapper--design-default {
  border: 1px solid #ddd;

  background: #f7f7f7;
  color: #1f1f1f;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

body.body--dark .q-tooltip.q-tooltip-wrapper--design-default {
  border-color: #3a3a3a;

  background: #1f1f1f;
  color: #f0f0f0;

  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.55);
}

.q-tooltip.q-tooltip-wrapper--design-dark {
  border-color: transparent;

  background: #fff;
  color: #1f1f1f;

  box-shadow:
    0 0 0 1px rgba(0, 0, 0, 0.06),
    0 10px 30px rgba(0, 0, 0, 0.3);
}

body.body--dark .q-tooltip.q-tooltip-wrapper--design-dark {
  border-color: transparent;

  background: #24212c;
  color: #f0f0f0;

  box-shadow:
    0 0 0 1px rgba(255, 255, 255, 0.08),
    0 12px 34px rgba(0, 0, 0, 0.65);
}

@media (prefers-reduced-motion: reduce) {
  .q-tooltip.q-tooltip-wrapper {
    transition: none !important;
  }
}
</style>
