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
    :class="`btn-tabs--design-${design}`"
    :model-value="modelValue"
    :options="options"
    no-caps
    dense
    unelevated
    :rounded="design === 'b'"
    :color="design === 'b' || design === 'c' ? undefined : 'secondary'"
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
  },

  // 'a' = Standard (Secondary/ Primary gefüllt),
  // 'b' = MusicPage-Toggle-Look (rounded außen, inaktiv grau ohne Fläche,
  //       aktiv getönt in Primary),
  // 'c' = Kopie von Design B, Gruppe aber mit 8-px-Radius wie Design D,
  // 'd' = altes general/BtnTabs-Design (8-px-Gruppe, aktiv Primary voll,
  //       inaktiv Secondary, 24 px / 10 px wie im Skilltree-Manager).
  design: {
    type: String,
    default: 'a',
    validator: value => ['a', 'b', 'c', 'd'].includes(value)
  }
})

const emit = defineEmits(['update:modelValue'])
</script>

<style>
/* Design A: inaktive („off“) und disabled Buttons: 50 % Deckkraft,
   Hintergrund Secondary zu 50 % mit Weiß (Light) bzw. Schwarz (Dark) gemischt. */
.btn-tabs--design-a .q-btn[aria-pressed="false"],
.btn-tabs--design-a .q-btn.disabled[aria-disabled="true"] {
  background: color-mix(in srgb, var(--q-secondary) 50%, white) !important;
  opacity: 0.5 !important;
}

body.body--dark .btn-tabs--design-a .q-btn[aria-pressed="false"],
body.body--dark .btn-tabs--design-a .q-btn.disabled[aria-disabled="true"] {
  background: color-mix(in srgb, var(--q-secondary) 50%, black) !important;
}

/* Design B + C: gleiche Farben, Maße und Opacity. Unterschied ist nur der
   Gruppenradius (B = Pill über Quasars `rounded`, C = 8 px wie Design D). */
.btn-tabs--design-b .q-btn,
.btn-tabs--design-c .q-btn {
  min-height: 24px;
  padding: 0 10px;

  border: 0;
  box-shadow: none;

  background: transparent;

  font-size: 11px;
  letter-spacing: 0.02em;
}

.btn-tabs--design-b .q-btn[aria-pressed="false"],
.btn-tabs--design-b .q-btn.disabled[aria-disabled="true"],
.btn-tabs--design-c .q-btn[aria-pressed="false"],
.btn-tabs--design-c .q-btn.disabled[aria-disabled="true"] {
  opacity: 0.5 !important;
}

/* Klarer Disabled-Look (B/C): stärker gedimmt, nicht klickbar, Tooltip darf
   trotzdem auslösen (pointer-events bleibt aktiv). */
.btn-tabs--design-b .q-btn.disabled[aria-disabled="true"],
.btn-tabs--design-c .q-btn.disabled[aria-disabled="true"] {
  opacity: 0.38 !important;
  cursor: not-allowed !important;
  pointer-events: auto;
}

.btn-tabs--design-b .q-btn.bg-primary,
.btn-tabs--design-c .q-btn.bg-primary {
  color: var(--q-primary) !important;
  background: color-mix(in srgb, var(--q-primary) 14%, transparent) !important;
}

/* Design C: nur der Gruppenradius unterscheidet sich von Design B. */
.btn-tabs--design-c.q-btn-group {
  border: 0;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: none;
}

/* Design D: 1:1 das alte general/BtnTabs-Design inkl. Skilltree-Manager-Filter. */
.btn-tabs--design-d.q-btn-group {
  border-radius: 8px;
  overflow: hidden;

  box-shadow:
    0 1px 5px var(--q-shadow-umbra),
    0 2px 2px var(--q-shadow-penumbra),
    0 3px 1px -2px var(--q-shadow-ambient);
}

.btn-tabs--design-d .q-btn {
  min-height: 24px;
  padding: 0 6px;

  border: 0 !important;
  box-shadow: none !important;

  font-size: 10px;
}

/* Aktive Option bleibt solide Primary (kein Header-Verlauf aus app.scss). */
.btn-tabs--design-d .q-btn.bg-primary[aria-pressed="true"] {
  background: var(--q-primary) !important;
}
</style>
