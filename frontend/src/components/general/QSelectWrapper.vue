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
    :label="isChip ? undefined : label"
    :label-slot="!isChip && useLabelSlot"
    :dense="dense"
    :outlined="outlined && !isChip"
    :borderless="isChip"
    :options-dense="optionsDense"
    :hide-bottom-space="isChip ? true : hideBottomSpace"
    :dropdown-icon="isChip ? 'mdi-menu-down' : undefined"
    :disable="disable"
    :multiple="multiple"
    :use-chips="useChips"
    :emit-value="emitValue"
    :map-options="mapOptions"
    :option-label="optionLabel"
    :option-value="optionValue"
    class="q-select-wrapper"
    :class="{'q-select-wrapper--chip': isChip}"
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
  },

  // 'default' = normales outlined-Feld; 'chip' = flache, kleine Badge-Optik
  // (ohne Label, mit Caret; Orientierung: Rarity-Chip im Skill-Detail-Panel).
  design: {
    type: String,
    default: 'default',
    validator: value => ['default', 'chip'].includes(value)
  }
})

const emit = defineEmits(['update:modelValue'])

const slots = useSlots()

const isChip = computed(() => props.design === 'chip')

// Leere Felder ohne Label bekommen kein `q-field--labeled` (kein Extra-Raum).
const useLabelSlot = computed(
  () => props.labelSlot && (
    Boolean(props.label) || Boolean(slots.label)
  )
)
</script>

<style>
/* Chip-Design: flach, klein, ohne Label; nutzt denselben q-select-Baum. */
.q-select-wrapper--chip {
  flex: 0 0 auto;
  min-height: 24px;
  padding: 0 6px;
  border: 1px solid color-mix(in srgb, var(--q-primary) 45%, transparent);
  border-radius: 6px;
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
  font-size: 11px;
  line-height: 1.2;
  color: var(--q-primary);
}

.q-select-wrapper--chip .q-field__control {
  min-height: 24px;
  height: 24px;
  padding: 0;
  color: inherit;
}

.q-select-wrapper--chip .q-field__control::before,
.q-select-wrapper--chip .q-field__control::after {
  border: 0 !important;
}

.q-select-wrapper--chip .q-field__native,
.q-select-wrapper--chip .q-field__input {
  min-height: 24px;
  padding: 0 2px;
  font-size: 11px;
  color: inherit;
}

.q-select-wrapper--chip .q-field__append {
  height: 24px;
  padding-left: 2px;
}

.q-select-wrapper--chip .q-field__append .q-icon {
  font-size: 14px;
  color: inherit;
}
</style>
