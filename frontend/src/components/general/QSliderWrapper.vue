<!--
  Basis-Wrapper für `q-slider` (globales Default-Design für Slider).

  Setzt die App-Defaults (7-px-Track, 17-px-Thumb, Primary/Secondary) und
  ergänzt ein einheitliches Hover-/Drag-Tooltip:
    - Hover: Wert an der Mausposition (horizontal X, vertikal Y), gesnappt
      auf `step` und über `formatValue` formatiert.
    - Drag/Pan: Tooltip folgt dem Thumb und zeigt den aktuellen Wert.
    - Das Tooltip wird nach `body` teleportiert (fixed), damit es weder von
      Karten-`overflow: hidden` noch von Menüs abgeschnitten wird.

  Größe kommt vom umgebenden Section-Wrapper (horizontale Slider füllen die
  Breite); `width`/`height` überschreiben die Wrapper-Größe (v. a. vertikal,
  Default 38 × 200 px). `step`/`snap` sind die Quasar-Schrittweiten.

  `compact` ist die dichte Menü-/Settings-Variante: Quasars `dense`
  (6-px-Padding statt 12) plus schmalerer Track (4 px) und kleiner Thumb
  (12 px), damit viele Regler in Menüs/Expander passen.
-->
<template>
  <div
    ref="rootRef"
    class="q-slider-wrapper"
    :class="[
      vertical ? 'q-slider-wrapper--vertical' : 'q-slider-wrapper--horizontal',
      {
        'q-slider-wrapper--compact': compact,
        'q-slider-wrapper--interacting': tooltipVisible,
        'q-slider-wrapper--disabled': disable
      }
    ]"
    :style="wrapperStyle"
    @pointerenter="onPointerEnter"
    @pointermove="onPointerMove"
    @pointerleave="onPointerLeave"
  >
    <q-slider
      ref="sliderRef"
      :model-value="modelValue"
      :min="min"
      :max="max"
      :step="step"
      :snap="snap"
      :vertical="vertical"
      :reverse="reverse"
      :dense="compact"
      :track-size="effectiveTrackSize"
      :thumb-size="effectiveThumbSize"
      :color="color"
      :selection-color="selectionColor"
      :inner-track-color="innerTrackColor"
      :thumb-color="thumbColor"
      :disable="disable"
      :readonly="readonly"
      :aria-label="ariaLabel"
      class="q-slider-wrapper__slider"
      @update:model-value="value => emit('update:modelValue', value)"
      @change="value => emit('change', value)"
      @pan="handlePan"
    />

    <Teleport to="body">
      <div
        v-if="tooltipVisible"
        class="q-slider-wrapper__tooltip"
        :class="vertical
          ? 'q-slider-wrapper__tooltip--vertical'
          : 'q-slider-wrapper__tooltip--horizontal'"
        :style="tooltipStyle"
        role="presentation"
      >
        {{ tooltipText }}
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'

const props = defineProps({
  modelValue: {
    type: Number,
    default: 0
  },

  min: {
    type: Number,
    default: 0
  },

  max: {
    type: Number,
    default: 100
  },

  // Quasar-Schrittweite (0 = kontinuierlich) und Snap-Verhalten.
  step: {
    type: Number,
    default: 1
  },

  snap: {
    type: Boolean,
    default: false
  },

  vertical: {
    type: Boolean,
    default: false
  },

  // Wertrichtung umkehren (z. B. vertikaler Zoom-Slider: oben = max).
  reverse: {
    type: Boolean,
    default: false
  },

  // Überschreiben die Wrapper-Größe; sonst füllt der Slider die Section.
  width: {
    type: [Number, String],
    default: undefined
  },

  height: {
    type: [Number, String],
    default: undefined
  },

  // Formatiert Hover-/Drag-Tooltip (z. B. Zeit, Prozent, Lautstärke).
  formatValue: {
    type: Function,
    default: value => String(value)
  },

  // Tooltip dauerhaft am Thumb anzeigen (statt nur bei Hover/Drag) und dort
  // immer den aktuellen modelValue statt des Hover-Vorschauwerts zeigen.
  alwaysTooltip: {
    type: Boolean,
    default: false
  },

  // Kompakte Menü-/Settings-Variante (dense + dünnerer Track + kleiner Thumb).
  compact: {
    type: Boolean,
    default: false
  },

  // Design-Defaults des App-Sliders.
  color: {
    type: String,
    default: 'primary'
  },

  selectionColor: {
    type: String,
    default: 'secondary'
  },

  innerTrackColor: {
    type: String,
    default: 'black'
  },

  // undefined = Default je Modus (7 px / 17 px, compact: 4 px / 12 px).
  trackSize: {
    type: String,
    default: undefined
  },

  thumbSize: {
    type: String,
    default: undefined
  },

  thumbColor: {
    type: String,
    default: undefined
  },

  disable: {
    type: Boolean,
    default: false
  },

  readonly: {
    type: Boolean,
    default: false
  },

  ariaLabel: {
    type: String,
    default: undefined
  }
})

const emit = defineEmits(['update:modelValue', 'change', 'pan'])

const rootRef = ref(null)
const sliderRef = ref(null)
const dragging = ref(false)
const hover = ref(null)

function toCssSize(value) {
  if (value === undefined || value === null || value === '') {
    return undefined
  }

  return typeof value === 'number' ? `${value}px` : value
}

const effectiveTrackSize = computed(() => (
  props.trackSize ?? (props.compact ? '4px' : '7px')
))

const effectiveThumbSize = computed(() => (
  props.thumbSize ?? (props.compact ? '12px' : '17px')
))

const wrapperStyle = computed(() => {
  const style = {}
  const width = toCssSize(props.width)
  const height = toCssSize(props.height)

  if (width !== undefined) {
    style.width = width
  }

  if (height !== undefined) {
    style.height = height
  }

  return style
})

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

function getSliderRect() {
  const element = sliderRef.value?.$el || rootRef.value

  return element?.getBoundingClientRect?.() || null
}

// Mausposition → Verhältnis 0…1 (wie Quasars Drag-Mapping: horizontal X,
// vertikal Y von oben nach unten).
function ratioFromPointer(event) {
  const rect = getSliderRect()

  if (!rect || rect.width <= 0 || rect.height <= 0) {
    return 0
  }

  const raw = props.vertical
    ? (event.clientY - rect.top) / rect.height
    : (event.clientX - rect.left) / rect.width

  return clamp(raw, 0, 1)
}

function ratioToValue(ratio) {
  const range = props.max - props.min
  let value = props.min + clamp(ratio, 0, 1) * range

  if (props.step > 0) {
    const decimals = Math.max(
      (String(props.step).trim().split('.')[1] || '').length,
      (String(props.min).trim().split('.')[1] || '').length
    )

    value = props.min + Math.round((value - props.min) / props.step) * props.step
    value = Number(value.toFixed(decimals))
  }

  return clamp(value, props.min, props.max)
}

const knobRatio = computed(() => {
  const range = props.max - props.min

  if (range <= 0) {
    return 0
  }

  const linear = clamp((props.modelValue - props.min) / range, 0, 1)

  // Sichtbare Position von oben/links: bei reverse liegt max am Anfang.
  return props.reverse ? 1 - linear : linear
})

const tooltipVisible = computed(() => (
  props.alwaysTooltip || dragging.value || hover.value !== null
))

const tooltipText = computed(() => {
  const value = props.alwaysTooltip || dragging.value
    ? props.modelValue
    : hover.value?.value ?? props.modelValue

  return props.formatValue(value)
})

/*
 * Position des Tooltips (fixed im Body):
 *   horizontal: über dem Maus-/Thumb-Punkt, unterhalb wenn oben kein Platz;
 *   vertikal: seitlich neben dem Thumb, links wenn rechts kein Platz.
 */
const tooltipStyle = computed(() => {
  if (!tooltipVisible.value) {
    return {}
  }

  const rect = getSliderRect()

  if (!rect) {
    return {}
  }

  const ratio = props.alwaysTooltip || dragging.value
    ? knobRatio.value
    : hover.value?.ratio ?? knobRatio.value

  if (props.vertical) {
    const y = clamp(
      rect.top + ratio * rect.height,
      20,
      window.innerHeight - 20
    )
    const placeLeft = rect.right + 72 > window.innerWidth
    const left = placeLeft ? rect.left - 10 : rect.right + 10

    return {
      left: `${left}px`,
      top: `${y}px`,
      transform: placeLeft
        ? 'translate(-100%, -50%)'
        : 'translate(0, -50%)'
    }
  }

  const x = clamp(
    rect.left + ratio * rect.width,
    32,
    window.innerWidth - 32
  )
  const placeBelow = rect.top < 40
  const top = placeBelow ? rect.bottom + 10 : rect.top - 10

  return {
    left: `${x}px`,
    top: `${top}px`,
    transform: placeBelow
      ? 'translate(-50%, 0)'
      : 'translate(-50%, -100%)'
  }
})

function updateHover(event) {
  if (event.pointerType === 'touch') {
    return
  }

  const ratio = ratioFromPointer(event)
  const valueRatio = props.reverse ? 1 - ratio : ratio

  hover.value = {
    ratio,
    value: ratioToValue(valueRatio)
  }
}

function onPointerEnter(event) {
  if (props.readonly) {
    return
  }

  updateHover(event)
}

function onPointerMove(event) {
  if (props.readonly || dragging.value) {
    return
  }

  updateHover(event)
}

function onPointerLeave() {
  if (!dragging.value) {
    hover.value = null
  }
}

function handlePan(phase) {
  if (phase === 'start') {
    dragging.value = true
    hover.value = null
  } else if (phase === 'end') {
    dragging.value = false
    hover.value = null
  }

  emit('pan', phase)
}
</script>

<style scoped lang="scss">
.q-slider-wrapper {
  position: relative;
  display: flex;
  align-items: center;
  min-width: 0;
}

.q-slider-wrapper--horizontal {
  width: 100%;
}

.q-slider-wrapper--horizontal :deep(.q-slider) {
  flex: 1 1 auto;
  width: 100%;
  min-width: 0;
}

/* Vertikal: Default-Größe, per `width`/`height` überschreibbar. */
.q-slider-wrapper--vertical {
  justify-content: center;

  width: 38px;
  height: 200px;
}

.q-slider-wrapper--vertical :deep(.q-slider) {
  width: 100%;
  height: 100%;
}

/*
 * Quasars vertikaler Track sitzt linksbündig im 12-px-Padding des
 * Track-Containers (Track-Breite = trackSize), während der Thumb am Track
 * zentriert ist. Ohne Zentrierung wirkt der Slider je nach Wrapper-Breite
 * seitlich verschoben – deshalb Track im Container horizontal mittig setzen.
 */
.q-slider-wrapper--vertical :deep(.q-slider__track-container--v) {
  display: flex;
  justify-content: center;
}

.q-slider-wrapper--disabled {
  pointer-events: none;
}

/*
 * Tooltip: dieselbe Glas-Pille für Timeline- und Volume-Slider (hell/dunkel).
 * Liegt im Body-Portal über Menüs (z-index 6000) und der Player-Leiste.
 */
.q-slider-wrapper__tooltip {
  position: fixed;
  z-index: 7000;

  padding: 2px 8px;

  border: 1px solid color-mix(in srgb, var(--q-primary) 32%, transparent);
  border-radius: 999px;

  background: color-mix(in srgb, var(--q-primary) 8%, rgba(255, 255, 255, 0.92));
  color: rgba(0, 0, 0, 0.82);

  box-shadow:
    0 4px 14px rgba(0, 0, 0, 0.22),
    0 0 12px color-mix(in srgb, var(--q-primary) 22%, transparent);

  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);

  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: 1.5;
  white-space: nowrap;
  pointer-events: none;
}

body.body--dark .q-slider-wrapper__tooltip {
  border-color: color-mix(in srgb, var(--q-primary) 38%, transparent);

  background: color-mix(in srgb, var(--q-primary) 12%, rgba(18, 17, 22, 0.92));
  color: #fff;

  box-shadow:
    0 6px 18px rgba(0, 0, 0, 0.5),
    0 0 14px color-mix(in srgb, var(--q-primary) 30%, transparent);
}
</style>
