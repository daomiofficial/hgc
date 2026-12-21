<!--
  Breiten-Hülle für Filterfelder in der Library-Toolbar:
  - wächst mit Label/Wert bis `maxWidth` (Default 320 px),
  - bleibt aber mindestens `minWidth` breit (Default 120 px),
  - `measure` nimmt einen oder mehrere mögliche Anzeigetexte (Label, Wert).
-->
<template>
  <div
    class="library-filter-field"
    :style="fieldStyle"
  >
    <div
      class="library-filter-field__measure"
      aria-hidden="true"
    >
      <span
        v-for="(text, index) in measureTexts"
        :key="index"
      >{{ text }}</span>
    </div>

    <div class="library-filter-field__control">
      <slot/>
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'

const props = defineProps({
  minWidth: {
    type: Number,
    default: 120
  },
  maxWidth: {
    type: Number,
    default: 320
  },
  // Platz für Innenpadding + Icons (Dropdown/Clear) rechts vom Text.
  reserveRight: {
    type: Number,
    default: 64
  },
  measure: {
    type: [String, Number, Array],
    default: ''
  }
})

const measureTexts = computed(() => {
  const list = Array.isArray(props.measure) ? props.measure : [props.measure]

  return list
    .map(value => String(value ?? ''))
    .filter(value => value.length > 0)
})

const fieldStyle = computed(() => ({
  '--library-filter-field-min-width': `${props.minWidth}px`,
  '--library-filter-field-max-width': `${props.maxWidth}px`,
  '--library-filter-field-reserve-right': `${props.reserveRight}px`
}))
</script>

<style scoped>
.library-filter-field {
  position: relative;

  display: inline-block;
  flex: 0 0 auto;

  width: max-content;
  min-width: var(--library-filter-field-min-width);
  max-width: var(--library-filter-field-max-width);
  height: 40px;

  vertical-align: middle;
}

.library-filter-field__measure {
  display: block;

  height: 0;
  padding: 0 var(--library-filter-field-reserve-right) 0 12px;

  overflow: hidden;
  visibility: hidden;
  pointer-events: none;
  user-select: none;

  font-size: 14px;
  line-height: 1;
  letter-spacing: 0.009em;
  white-space: nowrap;
}

.library-filter-field__measure span {
  display: block;
}

.library-filter-field__control {
  position: absolute;
  inset: 0;

  min-width: 0;
}

.library-filter-field__control :deep(.q-field) {
  width: 100%;
}
</style>
