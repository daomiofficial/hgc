<!--
  Workout-Impact als winziger Farbpunkt:
  grün = low, gelb = medium, rot = high. Klick zykelt und zeigt für 2 s
  eine kleine Info direkt über dem Punkt (kein Tooltip).
-->
<template>
  <span class="impact-dot-wrap">
    <q-btn
      ref="buttonRef"
      class="toolbar-btn impact-dot"
      :class="{ 'impact-dot--readonly': readonly }"
      flat
      round
      dense
      :ripple="!readonly"
      :tabindex="readonly ? -1 : 0"
      :aria-disabled="readonly"
      :aria-label="readonly
        ? $t('workoutBuilder.impact.aria', {label})
        : $t('workoutBuilder.impact.ariaToggle', {label})"
      @pointerdown.stop.prevent="onPointerDown"
      @click.stop="onClick"
    >
      <span
        class="impact-dot__circle"
        :class="`impact-dot__circle--${impact}`"
      />
    </q-btn>

    <!-- Body-Teleport: nicht von overflow/Stacking der Listenzeile abschneidbar. -->
    <Teleport to="body">
      <transition name="impact-dot-fade">
        <span
          v-if="hintVisible"
          class="impact-dot__hint"
          :style="hintStyle"
          role="status"
        >
          {{ hintText }}
        </span>
      </transition>
    </Teleport>
  </span>
</template>

<script setup>
import {computed, onBeforeUnmount, ref} from 'vue'

import {getTrackingRates} from '@/services/skilltree/trackingRewardSettings'

const props = defineProps({
  impact: {
    type: String,
    default: 'medium'
  },

  // 'mastery' (Workout) oder 'xp' (Wissen/Video)
  mode: {
    type: String,
    default: 'mastery',
    validator: value => ['mastery', 'xp'].includes(value)
  },

  // Anzeigen, aber nicht klickbar (z. B. View-Modus im Builder).
  readonly: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['cycle'])

const CYCLE = ['low', 'medium', 'high']

const hintVisible = ref(false)
const hintText = ref('')
const hintStyle = ref({})
const buttonRef = ref(null)
let hintTimer = null
let lastPointerAt = 0

const label = computed(() => ({
  low: 'Low',
  medium: 'Medium',
  high: 'High'
}[props.impact] ?? 'Medium'))

function rateFor(impact) {
  const rates = getTrackingRates()
  const index = CYCLE.indexOf(impact)
  const values = props.mode === 'xp'
    ? [rates.pointsPerMinuteLow, rates.pointsPerMinute, rates.pointsPerMinuteHigh]
    : [
      rates.masteryPerMinuteLow,
      rates.masteryPerMinute,
      rates.masteryPerMinuteHigh
    ]

  return values[index] ?? values[1]
}

/**
 * Pointerdown deckt Maus UND Touch ab (Android-Tap). Der danach folgende
 * synthetische Click wird geschluckt, damit nicht doppelt gezählt wird.
 */
function onPointerDown() {
  if (props.readonly) {
    return
  }

  lastPointerAt = Date.now()
  cycle()
}

function onClick() {
  if (props.readonly || Date.now() - lastPointerAt < 500) {
    return
  }

  cycle()
}

function cycle() {
  const next = CYCLE[
    (CYCLE.indexOf(props.impact) + 1) % CYCLE.length
  ]

  hintText.value = `${next.toUpperCase()} impact - ${rateFor(next)} ` +
    `${props.mode === 'xp' ? 'xp' : 'mp'}/min`

  const element = buttonRef.value?.$el ?? buttonRef.value
  const rect = element?.getBoundingClientRect?.()

  if (rect) {
    hintStyle.value = {
      left: `${rect.left + rect.width / 2}px`,
      top: `${rect.top - 8}px`
    }
  }

  hintVisible.value = true

  clearTimeout(hintTimer)
  hintTimer = window.setTimeout(() => {
    hintVisible.value = false
  }, 2000)

  emit('cycle')
}

onBeforeUnmount(() => {
  clearTimeout(hintTimer)
})
</script>

<style scoped>
.impact-dot-wrap {
  position: relative;

  display: inline-flex;
  align-items: center;
}

.impact-dot {
  position: relative;

  width: 16px;
  height: 16px;
  min-width: 16px;
  min-height: 16px;

  padding: 0;
}

.impact-dot--readonly {
  cursor: default;
  pointer-events: none;
}

.impact-dot--readonly .impact-dot__circle {
  opacity: 0.6;
}

/* Punkt exakt in der Button-Mitte (unabhängig vom Quasar-Innenlayout). */
.impact-dot__circle {
  position: absolute;
  inset: 0;

  width: 8px;
  height: 8px;

  margin: auto;

  border-radius: 50%;
}

.impact-dot__circle--low {
  background: #43a047;
}

.impact-dot__circle--medium {
  background: #f9a825;
}

.impact-dot__circle--high {
  background: #e53935;
}

/* Kurzes Info-Fenster direkt über dem Punkt (2 s, kein Tooltip). */
.impact-dot__hint {
  position: fixed;
  z-index: 2147483000;

  padding: 3px 6px;

  border-radius: 6px;

  background: rgba(0, 0, 0, 0.86);

  font-size: 10px;
  line-height: 1.2;
  white-space: nowrap;

  color: #fff;

  transform: translate(-50%, -100%);

  pointer-events: none;
}

.impact-dot-fade-enter-active,
.impact-dot-fade-leave-active {
  transition: opacity 0.15s ease;
}

.impact-dot-fade-enter-from,
.impact-dot-fade-leave-to {
  opacity: 0;
}
</style>
