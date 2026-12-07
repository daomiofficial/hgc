<template>
  <!--
    Globale Button-Tabs (Segmented Control).

    Standard für spätere Umbauten: aktive Option in Primary, inaktive
    Optionen mit Secondary-Hintergrund (statt transparent). Nutzt
    `toolbar-btn`, damit Rahmen/Schatten global entfernt bleiben.
  -->
  <q-btn-group
    class="hgc-btn-tabs"
    :class="{ 'hgc-btn-tabs--spread': spread }"
  >
    <q-btn
      v-for="option in normalizedOptions"
      :key="String(option.value)"
      class="toolbar-btn hgc-btn-tabs__btn"
      :class="{ 'hgc-btn-tabs__btn--active': isActive(option) }"
      :color="isActive(option) ? color : inactiveColor"
      :label="option.label"
      :dense="dense"
      :no-caps="noCaps"
      :disable="option.disable"
      unelevated
      @click="select(option)"
    />
  </q-btn-group>
</template>

<script setup>
import {computed} from 'vue'

const props = defineProps({
  modelValue: {
    type: [String, Number, Boolean],
    default: null
  },

  // [{label, value, disable?}] oder einfache Strings
  options: {
    type: Array,
    default: () => []
  },

  spread: {
    type: Boolean,
    default: false
  },

  dense: {
    type: Boolean,
    default: true
  },

  noCaps: {
    type: Boolean,
    default: true
  },

  // Aktive Option
  color: {
    type: String,
    default: 'primary'
  },

  // Inaktive Optionen: Secondary-Hintergrund
  inactiveColor: {
    type: String,
    default: 'secondary'
  }
})

const emit = defineEmits(['update:modelValue'])

const normalizedOptions = computed(() => props.options.map(option => (
  typeof option === 'string' || typeof option === 'number'
    ? {label: String(option), value: option}
    : option
)))

function isActive(option) {
  return option.value === props.modelValue
}

function select(option) {
  if (option.disable) {
    return
  }

  emit('update:modelValue', option.value)
}
</script>

<style lang="scss">
.hgc-btn-tabs {
  border-radius: 8px;
  overflow: hidden;
}

.hgc-btn-tabs--spread {
  display: flex;
  width: 100%;
}

.hgc-btn-tabs--spread .hgc-btn-tabs__btn {
  flex: 1 1 0;
  min-width: 0;
}

.hgc-btn-tabs__btn {
  border-radius: 0;
}

/* Inaktive Tabs behalten den Secondary-Hintergrund auch im Dark Mode. */
.hgc-btn-tabs__btn:not(.hgc-btn-tabs__btn--active) {
  box-shadow: none;
}
</style>
