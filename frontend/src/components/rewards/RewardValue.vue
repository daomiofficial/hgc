<!--
  Große XP-/Mastery-Zahl im Look der Floating-Rewards (Gradient + Glow).
  Eine Quelle für Farben: `data/rewardStyles.js`.
-->
<template>
  <span
    class="reward-value"
    :style="styleVars"
  >
    <span class="reward-value__amount">+{{ amount }}</span>
    <span class="reward-value__label">{{ labelText }}</span>
  </span>
</template>

<script setup>
import {computed} from 'vue'

import {rewardStyles} from '@/data/rewardStyles'

const props = defineProps({
  type: {
    type: String,
    default: 'xp',
    validator: value => ['xp', 'mastery'].includes(value)
  },

  amount: {
    type: Number,
    default: 0
  }
})

const style = computed(() => rewardStyles[props.type] ?? rewardStyles.xp)

const labelText = computed(() => (
  props.type === 'mastery' ? 'Mastery' : 'XP'
))

const styleVars = computed(() => ({
  '--reward-color': style.value.color,
  '--reward-color-dark': style.value.colorDark
}))
</script>

<style scoped>
.reward-value {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
}

.reward-value__amount {
  font-size: 1.7rem;
  font-weight: 800;
  line-height: 1;
  font-variant-numeric: tabular-nums;

  background: linear-gradient(
    180deg,
    #ffffff 0%,
    var(--reward-color) 58%,
    var(--reward-color-dark) 100%
  );
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;

  filter:
    drop-shadow(0 0 4px var(--reward-color))
    drop-shadow(0 0 10px color-mix(in srgb, var(--reward-color) 70%, transparent));

  /* Nur der Glow atmet – Schrift bleibt in Größe und Deckkraft ruhig. */
  animation: reward-value-breathe 3.2s ease-in-out infinite;
}

@keyframes reward-value-breathe {
  0%,
  100% {
    filter:
      drop-shadow(0 0 2px var(--reward-color))
      drop-shadow(0 0 6px color-mix(in srgb, var(--reward-color) 40%, transparent));
  }

  50% {
    filter:
      drop-shadow(0 0 5px var(--reward-color))
      drop-shadow(0 0 14px color-mix(in srgb, var(--reward-color) 80%, transparent));
  }
}

@media (prefers-reduced-motion: reduce) {
  .reward-value__amount {
    animation: none;
  }
}

.reward-value__label {
  font-size: 0.55rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;

  color: var(--reward-color);
  opacity: 0.9;
}
</style>
