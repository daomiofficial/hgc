<template>
  <div
    class="skill-mastery-bar"
    :class="[
      `skill-mastery-bar--${variant}`,
      `skill-mastery-bar--${tone}`
    ]"
    :style="{'--bar-color': barColor}"
  >
    <!-- 5 STUFEN: an/aus, direkt über der dünnen Stufen-Bar -->
    <div
      v-if="variant === 'levels'"
      class="skill-mastery-bar__levels"
      :aria-hidden="selectable ? undefined : 'true'"
    >
      <button
        v-for="step in 5"
        :key="`level-segment-${step}`"
        type="button"
        class="skill-mastery-bar__level-segment toolbar-btn"
        :class="{
          'skill-mastery-bar__level-segment--filled': step <= clampedLevel,
          'skill-mastery-bar__level-segment--max': clampedLevel >= 5,
          'skill-mastery-bar__level-segment--selectable': selectable
        }"
        :disabled="!selectable"
        :aria-label="`Stufe ${step}`"
        @click.stop="onSelectLevel(step)"
      />
    </div>

    <div
      ref="barRef"
      class="skill-mastery-bar__track"
      :class="{
        'skill-mastery-bar__track--editable': editable,
        'skill-mastery-bar__track--dragging': dragging,
        'skill-mastery-bar__track--bump':
          bump && ['line', 'levels'].includes(variant)
      }"
      :role="editable ? 'slider' : 'meter'"
      :tabindex="editable ? 0 : undefined"
      :aria-label="ariaLabel"
      :aria-valuenow="editable ? clampedPercent : ariaValueNow"
      :aria-valuemin="editable ? 0 : ariaValueMin"
      :aria-valuemax="editable ? 100 : ariaValueMax"
      :aria-valuetext="editable ? `${clampedPercent} %` : undefined"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
      @keydown="onKeydown"
    >
      <div
        class="skill-mastery-bar__fill"
        :class="{
          'skill-mastery-bar__fill--bump': bump && variant === 'stat',
          'skill-mastery-bar__fill--shine': shine
        }"
        :style="{width: `${clampedPercent}%`}"
      />

      <div
        v-if="variant === 'stat'"
        class="skill-mastery-bar__content"
      >
        <span class="skill-mastery-bar__title">{{ title }}</span>
        <span class="skill-mastery-bar__value">{{ valueText }}</span>
      </div>
    </div>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'

const props = defineProps({
  // Füllstand in Prozent (0–100).
  percent: {
    type: Number,
    default: 0
  },

  /*
   * stat  = hoher Balken mit Inset-Labels
   * line  = schmale Linie
   * levels = Duo: 5 Stufen-Segmente direkt über einer schmalen Stufen-Bar
   */
  variant: {
    type: String,
    default: 'stat',
    validator: value => ['stat', 'line', 'levels'].includes(value)
  },

  // Farbe: Mastery folgt der Rarity, XP hat festes Blau.
  tone: {
    type: String,
    default: 'mastery',
    validator: value => ['mastery', 'xp'].includes(value)
  },

  // Stufe 0–5 (nur für `levels`).
  level: {
    type: Number,
    default: 0
  },

  title: {
    type: String,
    default: ''
  },

  valueText: {
    type: String,
    default: ''
  },

  bump: {
    type: Boolean,
    default: false
  },

  shine: {
    type: Boolean,
    default: false
  },

  // Edit-Modus: Ziehen/Klicken auf dem Balken ändert den Wert (1-%-Schritte).
  editable: {
    type: Boolean,
    default: false
  },

  // Stufen-Segmente anklickbar (nur Edit-Modus).
  selectable: {
    type: Boolean,
    default: false
  },

  ariaLabel: {
    type: String,
    default: ''
  },

  ariaValueNow: {
    type: [Number, String],
    default: 0
  },

  ariaValueMin: {
    type: [Number, String],
    default: 0
  },

  ariaValueMax: {
    type: [Number, String],
    default: 100
  }
})

const emit = defineEmits(['update:percent', 'select-level'])

const barRef = ref(null)
const dragging = ref(false)

const clampedPercent = computed(
  () => Math.max(0, Math.min(100, Math.round(Number(props.percent) || 0)))
)

const clampedLevel = computed(
  () => Math.max(0, Math.min(5, Math.round(Number(props.level) || 0)))
)

/*
 * Stat-Farben sind fest an den Typ gebunden – nie Theme-Farben:
 * Mastery = Rarity-/Mastery-Farbe, XP = XP-Blau. Inline gesetzt, damit
 * auch ein geerbter `currentColor`/Theme-Ton die Balken nicht einfärbt.
 */
const barColor = computed(() => (
  props.tone === 'xp'
    ? 'var(--skill-stat-xp-color, #38bdf8)'
    : 'var(--skill-stat-mastery-color, var(--skill-detail-rarity-color, var(--skill-node-color-common, #9ca3af)))'
))

function percentFromEvent(event) {
  const rect = barRef.value?.getBoundingClientRect()

  if (!rect || rect.width <= 0) {
    return 0
  }

  const raw = ((event.clientX - rect.left) / rect.width) * 100

  return Math.max(0, Math.min(100, Math.round(raw)))
}

function emitPercent(percent) {
  emit('update:percent', percent)
}

function onSelectLevel(level) {
  if (!props.selectable) {
    return
  }

  emit('select-level', level)
}

function onPointerDown(event) {
  if (!props.editable || event.button > 0) {
    return
  }

  dragging.value = true
  event.preventDefault()

  barRef.value?.focus?.()
  barRef.value?.setPointerCapture?.(event.pointerId)
  emitPercent(percentFromEvent(event))
}

function onPointerMove(event) {
  if (!dragging.value) {
    return
  }

  emitPercent(percentFromEvent(event))
}

function onPointerUp(event) {
  if (!dragging.value) {
    return
  }

  dragging.value = false
  barRef.value?.releasePointerCapture?.(event.pointerId)
}

function onKeydown(event) {
  if (!props.editable) {
    return
  }

  const current = clampedPercent.value
  let next = null

  if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
    next = current - 1
  } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
    next = current + 1
  } else if (event.key === 'Home') {
    next = 0
  } else if (event.key === 'End') {
    next = 100
  }

  if (next === null) {
    return
  }

  event.preventDefault()
  emitPercent(Math.max(0, Math.min(100, next)))
}
</script>

<style scoped lang="scss">
.skill-mastery-bar {
  --bar-color: var(
    --skill-stat-mastery-color,
    var(--skill-detail-rarity-color, var(--skill-node-color-common, #9ca3af))
  );

  display: flex;
  flex-direction: column;
  gap: 3px;

  width: 100%;
}

.skill-mastery-bar--xp {
  --bar-color: var(--skill-stat-xp-color, #38bdf8);
}

/* ── 5 Stufen-Segmente (Duo oben) ───────────────────────────── */
.skill-mastery-bar__levels {
  display: flex;
  gap: 3px;

  width: 100%;
}

.skill-mastery-bar__level-segment {
  flex: 1;

  height: 8px;
  padding: 0;

  border: 0;
  border-radius: 999px;

  background: color-mix(in srgb, var(--bar-color) 14%, transparent);
  outline: 1px solid color-mix(in srgb, var(--bar-color) 8%, transparent);
  outline-offset: -1px;

  appearance: none;
  cursor: default;

  transition: background 0.2s ease, filter 0.2s ease, outline-color 0.2s ease;

  &--selectable {
    cursor: pointer;

    &:hover,
    &:focus-visible {
      outline-color: color-mix(in srgb, var(--bar-color) 70%, transparent);

      filter: drop-shadow(
        0 0 6px color-mix(in srgb, var(--bar-color) 55%, transparent)
      );
    }
  }

  &:disabled {
    opacity: 1;
  }

  &--filled {
    background: linear-gradient(
      90deg,
      var(--bar-color),
      color-mix(in srgb, var(--bar-color) 70%, white)
    );

    filter: drop-shadow(
      0 0 4px color-mix(in srgb, var(--bar-color) 65%, transparent)
    );
  }

  // Stufe 5 = Abschluss: Mastery gold, XP cyan.
  &--max {
    filter: drop-shadow(
      0 0 6px color-mix(in srgb, var(--bar-color) 80%, transparent)
    );
  }
}

.skill-mastery-bar--mastery .skill-mastery-bar__level-segment--max {
  background: linear-gradient(90deg, #d9a441, #f6c453);
  filter: drop-shadow(0 0 6px rgba(246, 196, 83, 0.65));
}

.skill-mastery-bar--xp .skill-mastery-bar__level-segment--max {
  background: linear-gradient(90deg, #0ea5e9, #a5f3fc);
  filter: drop-shadow(0 0 8px rgba(103, 232, 249, 0.75));
}

/* ── Balken (stat/line/levels) ──────────────────────────────── */
.skill-mastery-bar__track {
  position: relative;

  height: 30px;

  overflow: hidden;

  border-radius: max(6px, var(--skill-node-mastery-radius, 6px));

  background: linear-gradient(
    180deg,
    rgba(17, 24, 39, 0.5),
    rgba(17, 24, 39, 0.36)
  );

  box-shadow:
    inset 0 1px 3px rgba(0, 0, 0, 0.45),
    inset 0 0 0 1px rgba(255, 255, 255, 0.08);
}

/* Duo: die untere Stufen-Bar ist bewusst flacher. */
.skill-mastery-bar--line .skill-mastery-bar__track {
  height: 6px;

  border-radius: var(--skill-node-mastery-radius, 6px);

  background: rgba(0, 0, 0, 0.15);
  box-shadow: none;
}

/* Stufen-Duo: Segmente und Stufen-Bar gleich dick. */
.skill-mastery-bar--levels .skill-mastery-bar__track {
  height: 8px;

  border-radius: var(--skill-node-mastery-radius, 6px);

  background: rgba(0, 0, 0, 0.15);
  box-shadow: none;
}

.skill-mastery-bar__track--editable {
  cursor: ew-resize;

  touch-action: none;
  user-select: none;

  &:focus-visible {
    box-shadow:
      inset 0 1px 3px rgba(0, 0, 0, 0.45),
      inset 0 0 0 2px var(--q-primary);
  }
}

// Während des Ziehens direkt folgen, ohne Feder-Transition.
.skill-mastery-bar__track--dragging .skill-mastery-bar__fill {
  transition: none;
}

.skill-mastery-bar__fill {
  position: absolute;
  inset: 0 auto 0 0;

  overflow: hidden;

  border-radius: inherit;

  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--bar-color) 62%, #000) 0%,
    var(--bar-color) 45%,
    color-mix(in srgb, var(--bar-color) 55%, #fff) 100%
  );

  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.45),
    inset 0 -2px 6px rgba(0, 0, 0, 0.22),
    0 0 14px color-mix(in srgb, var(--bar-color) 60%, transparent);

  transition: width 0.45s cubic-bezier(0.2, 0.9, 0.3, 1.25);

  // Schimmer läuft nur über die gefüllte Fläche.
  &::before {
    content: '';

    position: absolute;
    top: 0;
    bottom: 0;

    width: 42%;

    background: linear-gradient(
      100deg,
      transparent 0%,
      rgba(255, 255, 255, 0.32) 48%,
      transparent 100%
    );

    transform: translateX(-160%) skewX(-18deg);

    animation: skill-mastery-bar-shine 4.2s ease-in-out infinite;

    pointer-events: none;
  }

  // Feine Glitzerpunkte auf der gefüllten Fläche.
  &::after {
    content: '';

    position: absolute;
    inset: 0;

    background:
      radial-gradient(circle at 16% 32%, rgba(255, 255, 255, 0.7) 0 1px, transparent 2px),
      radial-gradient(circle at 54% 70%, rgba(255, 255, 255, 0.45) 0 1px, transparent 2px),
      radial-gradient(circle at 82% 36%, rgba(255, 255, 255, 0.6) 0 1px, transparent 2px);

    animation: skill-mastery-bar-glitter 3.6s ease-in-out infinite;

    pointer-events: none;
  }

  &--shine::before {
    animation-duration: 2.6s;
  }

  &--bump {
    transform-origin: left center;

    animation: skill-mastery-bar-bump 560ms cubic-bezier(0.2, 0.8, 0.3, 1);
  }
}

// Schmale Linien (line/levels): ruhiger, ohne Schimmer/Glitzer.
.skill-mastery-bar--line .skill-mastery-bar__fill,
.skill-mastery-bar--levels .skill-mastery-bar__fill {
  background: linear-gradient(
    90deg,
    var(--bar-color),
    color-mix(in srgb, var(--bar-color) 70%, white)
  );

  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.5),
    0 0 4px var(--bar-color);

  &::before,
  &::after {
    display: none;
  }
}

.skill-mastery-bar__track--bump {
  animation: skill-mastery-bar-bump 560ms cubic-bezier(0.2, 0.8, 0.3, 1);
}

.skill-mastery-bar__content {
  position: relative;
  z-index: 1;

  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;

  height: 100%;
  padding: 0 10px;

  color: #fff;

  text-shadow:
    0 1px 2px rgba(0, 0, 0, 0.85),
    0 0 8px rgba(0, 0, 0, 0.45);

  pointer-events: none;
}

.skill-mastery-bar__title {
  overflow: hidden;

  font-size: 10px;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;

  white-space: nowrap;
  text-overflow: ellipsis;
}

.skill-mastery-bar__value {
  flex-shrink: 0;

  font-size: 11px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;

  white-space: nowrap;
}

@keyframes skill-mastery-bar-bump {
  0% {
    transform: scaleY(1);
    box-shadow: none;
  }

  28% {
    transform: scaleY(1.5);
    box-shadow: 0 0 10px var(--bar-color);
  }

  62% {
    transform: scaleY(0.92);
  }

  100% {
    transform: scaleY(1);
    box-shadow: none;
  }
}

@keyframes skill-mastery-bar-shine {
  0% {
    transform: translateX(-160%) skewX(-18deg);
  }

  55%,
  100% {
    transform: translateX(320%) skewX(-18deg);
  }
}

@keyframes skill-mastery-bar-glitter {
  0%,
  100% {
    opacity: 0.35;
  }

  50% {
    opacity: 0.9;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skill-mastery-bar__fill::before,
  .skill-mastery-bar__fill::after,
  .skill-mastery-bar__fill--bump,
  .skill-mastery-bar__track--bump {
    animation: none;
  }
}
</style>
