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
      {'q-tooltip-wrapper--persistent': persistent}
    ]"
    :model-value="modelValue"
    :delay="delay"
    :hide-delay="hideDelay"
    :persistent="persistent"
    :anchor="anchor"
    :self="self"
    :offset="offset"
    :max-width="maxWidth"
    :target="target"
    :transition-show="transitionShow"
    :transition-hide="transitionHide"
    @update:model-value="value => emit('update:modelValue', value)"
  >
    <slot />
  </q-tooltip>
</template>

<script setup>
import {computed} from 'vue'

import {useStoreConfig} from '@/stores/storeConfig'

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

  // Hält den Tooltip offen und erlaubt Hover/Textauswahl im Tooltip
  // (z. B. Icon-Test mit kopierbaren Infos).
  persistent: {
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

.q-tooltip.q-tooltip-wrapper--persistent {
  pointer-events: auto;

  user-select: text;
  cursor: auto;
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
