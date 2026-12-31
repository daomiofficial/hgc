<template>
  <div
    class="maps-toolbar"
    role="toolbar"
    :aria-label="$t('mapsPage.toolbarAria')"
  >
    <BtnWrapper
      icon="mdi-plus"
      :size="34"
      icon-size="18px"
      :aria-label="$t('mapsPage.addNode')"
      @click="addNode"
    >
      <q-tooltip>{{ $t('mapsPage.addNode') }}</q-tooltip>
    </BtnWrapper>

    <BtnWrapper
      icon="mdi-image-filter-center-focus"
      :size="34"
      icon-size="18px"
      :aria-label="$t('mapsPage.focusGermany')"
      @click="focusGermany"
    >
      <q-tooltip>{{ $t('mapsPage.focusGermany') }}</q-tooltip>
    </BtnWrapper>

    <BtnWrapper
      :icon="currentMode.icon"
      :label="$t(currentMode.labelKey)"
      :size="34"
      icon-size="18px"
      :aria-label="cycleLabel"
      @click="cycleMode"
    >
      <q-tooltip>{{ cycleLabel }}</q-tooltip>
    </BtnWrapper>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import {
  MAP_MODES,
  nextMapMode,
  normalizeMapMode
} from '@/data/maps/mapModes'

const props = defineProps({
  modelValue: {
    type: String,
    default: 'standard'
  }
})

const emit = defineEmits(['update:modelValue', 'focus-germany', 'add-node'])

const {t} = useI18n()

function modeById(id) {
  return MAP_MODES.find(mode => mode.id === id) ?? MAP_MODES[0]
}

const currentMode = computed(() => modeById(normalizeMapMode(props.modelValue)))
const nextMode = computed(() => modeById(nextMapMode(props.modelValue)))

const cycleLabel = computed(() => t('mapsPage.cycleMode', {
  mode: t(currentMode.value.labelKey),
  next: t(nextMode.value.labelKey)
}))

function cycleMode() {
  emit('update:modelValue', nextMode.value.id)
}

function focusGermany() {
  emit('focus-germany')
}

function addNode() {
  emit('add-node')
}
</script>

<style scoped lang="scss">
.maps-toolbar {
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 1100;

  display: flex;
  align-items: center;
  gap: 4px;

  padding: 3px;

  border: 1px solid rgba(0, 0, 0, 0.14);
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.22);
  color: #1f2933;
  backdrop-filter: blur(6px);

  .body--dark & {
    border-color: rgba(255, 255, 255, 0.16);
    background: rgba(30, 30, 36, 0.9);
    color: #f1f1f1;
  }

  :deep(.btn-wrapper) {
    color: inherit;
  }
}
</style>
