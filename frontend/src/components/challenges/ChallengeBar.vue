<!--
  Inline-Fortschrittsleiste für Challenges (Vorbild: TodayBarsModule).
  Label/Username liegt links, Wert rechts — beides in der Bar. Füllung oder
  eigene Segmente liegen als Hintergrund hinter dem Inhalt.
-->
<template>
  <div
    class="challenge-bar"
    :class="{
      'challenge-bar--clickable': clickable,
      'challenge-bar--large': large
    }"
    :style="{'--challenge-bar-color': color}"
    :role="clickable ? 'button' : null"
    :tabindex="clickable ? 0 : null"
    :aria-label="clickable ? ariaLabel : null"
    @click="activate"
    @keydown.enter.prevent="activate"
    @keydown.space.prevent="activate"
  >
    <slot name="background"/>

    <div
      v-if="hasProgress"
      class="challenge-bar__fill"
      :style="{width: `${clampedProgress}%`}"
    />

    <div class="challenge-bar__content">
      <div class="challenge-bar__left">
        <slot/>
      </div>

      <div class="challenge-bar__right">
        <slot name="value"/>
      </div>
    </div>

    <q-tooltip v-if="tooltip">{{ tooltip }}</q-tooltip>
  </div>
</template>

<script setup>
import {computed} from 'vue'

const props = defineProps({
  color: {
    type: String,
    default: 'var(--q-primary)'
  },
  progress: {
    type: Number,
    default: null
  },
  clickable: {
    type: Boolean,
    default: false
  },
  large: {
    type: Boolean,
    default: false
  },
  ariaLabel: {
    type: String,
    default: ''
  },
  tooltip: {
    type: String,
    default: ''
  }
})

const emit = defineEmits(['click'])

const hasProgress = computed(() => {
  return props.progress !== null && props.progress !== undefined
})

const clampedProgress = computed(() => {
  const value = Number(props.progress)

  if (!Number.isFinite(value)) {
    return 0
  }

  return Math.min(100, Math.max(0, value))
})

/**
 * Löst den Klick nur bei klickbaren Bars aus (Tastatur inklusive).
 *
 * @param {Event} event DOM-Event
 */
function activate(event) {
  if (!props.clickable) {
    return
  }

  emit('click', event)
}
</script>

<style scoped lang="scss">
.challenge-bar {
  --challenge-bar-color: var(--q-primary);

  position: relative;
  display: block;
  width: 100%;
  height: 26px;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, currentColor 10%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 7%, transparent);
  color: inherit;
  font-size: 12px;
  line-height: 1;
}

.challenge-bar--clickable {
  cursor: pointer;
}

.challenge-bar--clickable:focus-visible {
  outline: 2px solid var(--challenge-bar-color);
  outline-offset: 2px;
}

.challenge-bar__fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: inherit;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--challenge-bar-color) 28%, transparent),
    color-mix(in srgb, var(--challenge-bar-color) 48%, transparent)
  );
  transition: width 0.35s ease;
}

.challenge-bar__content {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 100%;
  min-width: 0;
  padding: 0 10px;
}

.challenge-bar__left {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
  font-weight: 500;
  white-space: nowrap;
}

.challenge-bar__left > * {
  min-width: 0;
}

.challenge-bar__right {
  display: inline-flex;
  align-items: center;
  flex: none;
  gap: 4px;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

/* Große Variante für die Haupt-Bar (zweizeiliger Titel links). */
.challenge-bar--large {
  height: 64px;
  border-color: color-mix(in srgb, currentColor 14%, transparent);
  border-radius: 14px;
  background:
    radial-gradient(
      110% 160% at 0% 0%,
      color-mix(in srgb, var(--challenge-bar-color) 13%, transparent),
      transparent 55%
    ),
    color-mix(in srgb, currentColor 6%, transparent);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, currentColor 12%, transparent),
    inset 0 -10px 18px color-mix(in srgb, currentColor 4%, transparent);
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.challenge-bar--large.challenge-bar--clickable:hover {
  border-color: color-mix(in srgb, var(--challenge-bar-color) 45%, transparent);
  box-shadow:
    inset 0 1px 0 color-mix(in srgb, currentColor 12%, transparent),
    inset 0 -10px 18px color-mix(in srgb, currentColor 4%, transparent),
    0 4px 16px color-mix(in srgb, var(--challenge-bar-color) 14%, transparent);
}

.challenge-bar--large .challenge-bar__content {
  gap: 14px;
  padding: 0 18px;
}

.challenge-bar--large .challenge-bar__fill {
  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, #fff 18%, transparent),
      transparent 48%
    ),
    linear-gradient(
      90deg,
      color-mix(in srgb, var(--challenge-bar-color) 30%, transparent),
      color-mix(in srgb, var(--challenge-bar-color) 55%, transparent)
    );
}

.challenge-bar--large .challenge-bar__left {
  gap: 12px;
}

.challenge-bar--large .challenge-bar__right {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.01em;
}

</style>
