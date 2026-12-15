<!--
  BTN-TABS

  Globaler Standard für Multi-Choice-Toggles (2+ Optionen) und
  Button-Gruppen: eine Zeile, ein Button je Option. Aktive Option in
  Primary, inaktive Optionen mit Secondary-Hintergrund (Default-Design
  wie im Skilltree-Manager). Kapselt `q-btn-toggle` mit einheitlichen
  Defaults (dense, flat, unelevated, no-caps).

  Verwendung:
    <BtnTabs v-model="value" :options="options" />
    <BtnTabs v-model="value" :options="options" spread :disable="busy" />
-->
<template>
  <q-btn-toggle
    class="btn-tabs"
    :model-value="modelValue"
    :options="options"
    no-caps
    dense
    flat
    unelevated
    color="secondary"
    toggle-color="primary"
    @update:model-value="value => emit('update:modelValue', value)"
  >
    <template
      v-for="slotName in Object.keys($slots)"
      :key="slotName"
      #[slotName]="slotProps"
    >
      <slot
        :name="slotName"
        v-bind="slotProps || {}"
      />
    </template>
  </q-btn-toggle>
</template>

<script setup>
defineProps({
  modelValue: {
    type: [String, Number, Boolean, Array, Object],
    default: null
  },

  // q-btn-toggle-Optionsliste: { label, value, icon? }[]
  options: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['update:modelValue'])
</script>
