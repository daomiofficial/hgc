<template>
  <div
    class="skill-step-controls"
    :class="`skill-step-controls--${tone}`"
    role="group"
    :aria-label="ariaLabel"
  >
    <button
      v-for="button in buttons"
      :key="button.key"
      type="button"
      class="skill-step-controls__btn toolbar-btn"
      :class="{'skill-step-controls__btn--small': button.small}"
      :style="{'--step-alpha': `${stepAlpha(button.distance)}%`}"
      :disabled="button.kind === 'decrease'
        ? disabledDown
        : disabledUp"
      :aria-label="ariaFor(button)"
      @click.stop="trigger(button)"
    >
      {{ labelFor(button) }}
    </button>
  </div>
</template>

<script setup>
import {computed} from 'vue'

const props = defineProps({
  // Von außen nach innen, z. B. [500, 100, 50].
  stepsDown: {
    type: Array,
    default: () => []
  },

  // Von innen nach außen, z. B. [50, 100, 500].
  stepsUp: {
    type: Array,
    default: () => []
  },

  // Prozent-Modus: Labels/ARIA mit „%“.
  percent: {
    type: Boolean,
    default: false
  },

  tone: {
    type: String,
    default: 'mastery',
    validator: value => ['mastery', 'xp'].includes(value)
  },

  disabledDown: {
    type: Boolean,
    default: false
  },

  disabledUp: {
    type: Boolean,
    default: false
  },

  ariaLabel: {
    type: String,
    default: 'Schritte'
  },

  ariaDown: {
    type: Function,
    default: null
  },

  ariaUp: {
    type: Function,
    default: null
  }
})

const emit = defineEmits(['decrease', 'increase'])

const buttons = computed(() => {
  const down = props.stepsDown.map((step, index) => ({
    key: `down-${step}`,
    kind: 'decrease',
    step,
    distance: props.stepsDown.length - index,
    small: false
  }))
  const up = props.stepsUp.map((step, index) => ({
    key: `up-${step}`,
    kind: 'increase',
    step,
    distance: index + 1,
    small: false
  }))

  return [
    ...down,
    {
      key: 'down-1',
      kind: 'decrease',
      step: 1,
      distance: 0,
      small: true
    },
    {
      key: 'up-1',
      kind: 'increase',
      step: 1,
      distance: 0,
      small: true
    },
    ...up
  ]
})

function stepAlpha(distance) {
  return Math.max(10, 30 - distance * 6)
}

function labelFor(button) {
  const sign = button.kind === 'decrease' ? '−' : '+'

  if (button.small) {
    return sign
  }

  return `${sign}${button.step}${props.percent ? ' %' : ''}`
}

function ariaFor(button) {
  const handler = button.kind === 'decrease' ? props.ariaDown : props.ariaUp

  if (typeof handler === 'function') {
    return handler(button.step)
  }

  return labelFor(button)
}

function trigger(button) {
  if (button.kind === 'decrease' ? props.disabledDown : props.disabledUp) {
    return
  }

  emit(button.kind, button.step)
}
</script>

<style scoped lang="scss">
.skill-step-controls {
  --step-color: var(
    --skill-stat-mastery-color,
    var(--skill-detail-rarity-color, var(--skill-node-color-common, #9ca3af))
  );

  display: inline-flex;
  align-items: stretch;

  margin-top: 6px;

  overflow: hidden;

  border: 1px solid color-mix(in srgb, var(--step-color) 38%, transparent);
  border-radius: 8px;
}

.skill-step-controls--xp {
  --step-color: var(--skill-stat-xp-color, #38bdf8);
}

.skill-step-controls__btn {
  position: relative;

  display: inline-flex;
  align-items: center;
  justify-content: center;

  min-width: 28px;
  height: 24px;
  padding: 0 5px;

  border: 0;

  background: color-mix(
    in srgb,
    var(--step-color) var(--step-alpha, 20%),
    transparent
  );
  color: var(--step-color);

  font-size: 9px;
  font-weight: 700;
  line-height: 1;

  cursor: pointer;

  transition: background 0.15s ease, filter 0.15s ease;

  & + &::before {
    content: '';

    position: absolute;
    top: 3px;
    bottom: 3px;
    left: 0;

    width: 1px;

    background: color-mix(in srgb, var(--step-color) 26%, transparent);

    pointer-events: none;
  }

  &--small {
    min-width: 24px;

    font-size: 12px;
  }

  &:not(:disabled):hover {
    filter: brightness(1.2);
  }

  &:disabled {
    cursor: default;

    opacity: 0.4;
  }
}
</style>
