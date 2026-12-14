<!--
  Basis-Wrapper für `q-select` (Default für alle Select-/Auswahlfelder).

  Setzt die App-Defaults `outlined dense options-dense` und reicht Modell,
  Optionen und alle Slots (`option`, `selected`, `label`, `no-option`, …)
  unverändert an Quasar durch. Nicht deklarierte Props (z. B. `clearable`,
  `use-input`, `stack-label`) fallen automatisch auf den `q-select` durch.

  **Label-Regel (DESIGN):** Das Label gehört inline ins Feld (`label`-Prop
  bzw. `#label`-Slot, `label-slot`). Ein externes Label über dem Feld ist die
  Ausnahme (`label-slot` explizit aus + eigenes Element).
-->
<template>
  <q-select
    :model-value="modelValue"
    :options="options"
    :label="label"
    :label-slot="useLabelSlot"
    :dense="dense"
    :outlined="outlined"
    :options-dense="optionsDense"
    :hide-bottom-space="hideBottomSpace"
    :disable="disable"
    :multiple="multiple"
    :use-chips="useChips"
    :emit-value="emitValue"
    :map-options="mapOptions"
    :option-label="optionLabel"
    :option-value="optionValue"
    class="q-select-wrapper"
    @update:model-value="value => emit('update:modelValue', value)"
  >
    <template
      v-for="(_, name) in $slots"
      :key="name"
      #[name]="scope"
    >
      <slot :name="name" v-bind="scope || {}" />
    </template>
  </q-select>
</template>

<script setup>
import {computed, useSlots} from 'vue'

const props = defineProps({
  modelValue: {
    type: [String, Number, Boolean, Array, Object],
    default: null
  },

  options: {
    type: Array,
    default: () => []
  },

  label: {
    type: String,
    default: undefined
  },

  // App-Defaults: kompakt, outlined, dichte Optionsliste.
  dense: {
    type: Boolean,
    default: true
  },

  outlined: {
    type: Boolean,
    default: true
  },

  optionsDense: {
    type: Boolean,
    default: true
  },

  hideBottomSpace: {
    type: Boolean,
    default: false
  },

  disable: {
    type: Boolean,
    default: false
  },

  multiple: {
    type: Boolean,
    default: false
  },

  useChips: {
    type: Boolean,
    default: false
  },

  emitValue: {
    type: Boolean,
    default: false
  },

  mapOptions: {
    type: Boolean,
    default: false
  },

  optionLabel: {
    type: [String, Function],
    default: undefined
  },

  optionValue: {
    type: [String, Function],
    default: undefined
  },

  // DESIGN-Default: Label inline im Feld (`label-slot`), damit auch ein
  // eigener `#label`-Slot überall funktioniert. Externe Labels sind die
  // Ausnahme: `:label-slot="false"` und eigenes Element über dem Feld.
  labelSlot: {
    type: Boolean,
    default: true
  }
})

const emit = defineEmits(['update:modelValue'])

const slots = useSlots()

// Leere Felder ohne Label bekommen kein `q-field--labeled` (kein Extra-Raum).
const useLabelSlot = computed(
  () => props.labelSlot && (
    Boolean(props.label) || Boolean(slots.label)
  )
)
</script>
