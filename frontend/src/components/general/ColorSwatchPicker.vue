<!--
  Farb-Swatch mit Picker-Menü (Vorschläge + „zuletzt benutzt").

  Nur UI: Der Wert kommt per `v-model` herein und geht per `update:modelValue`
  hinaus. Kein Store, keine Persistenz — der Verlauf lebt in der Komponente
  und ist nach einem Reload weg.
-->
<template>
  <q-btn
    class="toolbar-btn color-swatch"
    round
    dense
    unelevated
    :style="{backgroundColor: modelValue}"
    :aria-label="label"
    :title="label"
  >
    <q-icon
      name="mdi-palette-swatch-outline"
      size="16px"
      color="grey-9"
    />

    <q-menu class="color-swatch__menu">
      <div class="color-swatch__panel">
        <q-color
          :model-value="modelValue"
          format-model="hex"
          @update:model-value="apply"
        />

        <div
          v-if="presets.length"
          class="color-swatch__section"
        >
          <span class="color-swatch__caption">{{ presetsLabel }}</span>

          <div class="color-swatch__row color-swatch__row--presets">
            <q-btn
              v-for="preset in presets"
              :key="`preset-${preset.value}-${preset.label}`"
              class="toolbar-btn color-swatch__dot"
              round
              dense
              unelevated
              :style="{backgroundColor: preset.value}"
              :aria-label="preset.label"
              @click="apply(preset.value)"
            >
              <q-tooltip>{{ preset.label }}</q-tooltip>
            </q-btn>
          </div>
        </div>

        <div class="color-swatch__section">
          <span class="color-swatch__caption">{{ recentLabel }}</span>

          <div class="color-swatch__row">
            <q-btn
              v-for="color in recent"
              :key="`recent-${color}`"
              class="toolbar-btn color-swatch__dot"
              round
              dense
              unelevated
              :style="{backgroundColor: color}"
              :aria-label="color"
              @click="apply(color)"
            >
              <q-tooltip>{{ color }}</q-tooltip>
            </q-btn>

            <span
              v-if="!recent.length"
              class="color-swatch__empty"
            >—</span>
          </div>
        </div>
      </div>
    </q-menu>
  </q-btn>
</template>

<script setup>
import {onBeforeUnmount, ref, watch} from 'vue'

const props = defineProps({
  modelValue: {type: String, default: ''},

  // Tooltip/Aria des Swatch-Buttons.
  label: {type: String, default: ''},

  // Kuratierte Palette: [{label, value}].
  presets: {type: Array, default: () => []},

  presetsLabel: {type: String, default: 'Vorgeschlagene Farben'},
  recentLabel: {type: String, default: 'Zuletzt benutzt:'}
})

const emit = defineEmits(['update:modelValue'])

const recent = ref([])

/**
 * Normalisiert eine Hex-Farbe (klein, mit #).
 *
 * @param {string} color Rohwert aus Picker/Preset
 * @returns {string} gültige Farbe oder ''
 */
function normalize(color) {
  const clean = String(color || '').toLowerCase()

  return /^#[0-9a-f]{6}$/.test(clean) ? clean : ''
}

/**
 * Setzt eine Farbe und schiebt sie in den Verlauf.
 *
 * @param {string} color
 */
function apply(color) {
  const clean = normalize(color)

  if (!clean) {
    return
  }

  emit('update:modelValue', clean)
  remember(clean)
}

/**
 * Verlauf: neueste zuerst, dedupliziert, maximal 6 Einträge.
 *
 * @param {string} color
 */
function remember(color) {
  recent.value = [
    color,
    ...recent.value.filter(item => item !== color)
  ].slice(0, 6)
}

// Beim Ziehen im Spektrum feuert `q-color` viele Zwischenwerte. Erst nach
// kurzer Ruhe wird die tatsächliche Wahl in den Verlauf übernommen.
let recentTimer = null

watch(
  () => props.modelValue,
  color => {
    clearTimeout(recentTimer)

    recentTimer = setTimeout(() => {
      const clean = normalize(color)

      if (clean) {
        remember(clean)
      }
    }, 400)
  }
)

onBeforeUnmount(() => {
  clearTimeout(recentTimer)
})
</script>

<style scoped>
.color-swatch {
  border: 1px solid rgba(0, 0, 0, 0.25) !important;
  box-shadow: none !important;
}

/* Vorschläge + Verlauf unter dem Picker (je Abschnitt 40 px hoch). */
.color-swatch__section {
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 4px;

  min-height: 40px;
  padding: 4px 10px;

  border-top: 1px solid rgba(127, 127, 127, 0.25);
}

.color-swatch__caption {
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;

  opacity: 0.6;
}

.color-swatch__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

/* Vorschläge laufen in einer Zeile und scrollen waagerecht. */
.color-swatch__row--presets {
  flex-wrap: nowrap;
  overflow-x: auto;
  overflow-y: hidden;

  padding-bottom: 2px;

  scrollbar-width: thin;
  -webkit-overflow-scrolling: touch;
}

.color-swatch__row--presets::-webkit-scrollbar {
  height: 4px;
}

.color-swatch__row--presets::-webkit-scrollbar-thumb {
  border-radius: 2px;

  background: rgba(127, 127, 127, 0.45);
}

.color-swatch__dot {
  width: 16px !important;
  min-width: 16px !important;
  height: 16px !important;
  min-height: 16px !important;
  padding: 0;

  border: 1px solid rgba(0, 0, 0, 0.35) !important;
  box-shadow: none !important;
}

.color-swatch__empty {
  font-size: 10px;
  opacity: 0.5;
}
</style>
