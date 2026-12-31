<template>
  <div
    class="maps-zoom"
    role="group"
    :aria-label="$t('mapsPage.zoomAria')"
  >
    <BtnWrapper
      icon="mdi-plus"
      :size="24"
      icon-size="14px"
      class="maps-zoom__btn"
      :aria-label="$t('mapsPage.zoomIn')"
      :disable="modelValue >= max"
      @click="stepZoom(1)"
    >
      <q-tooltip>{{ $t('mapsPage.zoomIn') }}</q-tooltip>
    </BtnWrapper>

    <QSliderWrapper
      vertical
      reverse
      always-tooltip
      :model-value="modelValue"
      :min="min"
      :max="max"
      :step="1"
      :width="28"
      :height="108"
      track-size="4px"
      thumb-size="12px"
      color="primary"
      selection-color="primary"
      :aria-label="$t('mapsPage.zoomAria')"
      :format-value="value => $t('mapsPage.zoomLevel', {level: value})"
      @update:model-value="value => emit('update:modelValue', value)"
      @change="value => emit('change', value)"
    />

    <BtnWrapper
      icon="mdi-minus"
      :size="24"
      icon-size="14px"
      class="maps-zoom__btn"
      :aria-label="$t('mapsPage.zoomOut')"
      :disable="modelValue <= min"
      @click="stepZoom(-1)"
    >
      <q-tooltip>{{ $t('mapsPage.zoomOut') }}</q-tooltip>
    </BtnWrapper>
  </div>
</template>

<script setup>
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QSliderWrapper from '@/components/general/QSliderWrapper.vue'

const props = defineProps({
  modelValue: {
    type: Number,
    default: 6
  },
  min: {
    type: Number,
    default: 2
  },
  max: {
    type: Number,
    default: 20
  }
})

const emit = defineEmits(['update:modelValue', 'change', 'step'])

function stepZoom(delta) {
  const next = Math.min(
    props.max,
    Math.max(props.min, Math.round(Number(props.modelValue) + delta))
  )

  if (next === props.modelValue) {
    return
  }

  emit('step', next)
}
</script>

<style scoped lang="scss">
.maps-zoom {
  position: absolute;
  top: 62px;
  right: 12px;
  z-index: 1100;

  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 2px;

  padding: 5px 3px;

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

.maps-zoom__btn {
  opacity: 0.7;
}

.maps-zoom__btn:hover {
  opacity: 1;
}
</style>
