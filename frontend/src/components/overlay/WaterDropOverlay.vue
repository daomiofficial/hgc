<!--
  WaterDropOverlay – Wasserringe für den Design-Test „Wassertropfen“.

  Varianten (nur Ringe, keine Sporen oder Kerne):
  • `drop` (WD1): einzelner Tropfen – ruhige, konzentrische Wellenringe.
  • `double` (WD2): Doppelschlag – zwei versetzte Ringfamilien mit Echo.
  • `rain` (WD3): Tropfenregen – mehrere kleine Einschläge plus Hauptwelle.

  Jede Welle besteht aus einem hellen Wellenkamm, einem weichen dunklen
  Trog (Pseudo-Element) und optional einem nachlaufenden Echo-Ring.
  Exakt runde Ringe (Breite = Höhe), Ausbreitung schnell außen, langsam
  ausklingend. Einmalig, kein Reset. Nur bei `active` sichtbar.
-->
<template>
  <Teleport
    to="body"
    :disabled="within"
  >
    <Transition
      name="water-drop-fade"
      appear
    >
      <div
        v-if="active"
        class="water-drop-overlay"
        :class="[
          `water-drop-overlay--${variant}`,
          {
            'water-drop-overlay--within': within,
            'water-drop-overlay--over-header': overHeader
          }
        ]"
        :style="{'--water-drop-fade': `${fadeOut}ms`}"
        aria-hidden="true"
      >
        <span
          v-for="ring in rings"
          :key="ring.id"
          class="water-drop__ring"
          :class="ring.modifier"
          :style="ring.style"
        />
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import {ref, watch} from 'vue'

const props = defineProps({
  // true = Overlay sichtbar (Elternteil steuert die Sequenz).
  active: {type: Boolean, default: false},

  // 'drop' = WD1 (Einzelwurf), 'double' = WD2 (Doppelschlag),
  // 'rain' = WD3 (Tropfenregen).
  variant: {type: String, default: 'drop'},

  // true = im Container der Testbühne statt bildschirmfüllend.
  within: {type: Boolean, default: false},

  // true = Vollbild über dem Header (z-index 9991); false = darunter.
  overHeader: {type: Boolean, default: false},

  // Ausblenddauer in ms.
  fadeOut: {type: Number, default: 1000}
})

const rings = ref([])

/**
 * Zahl zwischen min und max.
 *
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function randomBetween(min, max) {
  return min + Math.random() * (max - min)
}

/**
 * Baut einen einzelnen Wellenring mit allen CSS-Variablen.
 *
 * @param {object} options
 * @returns {{id: string, modifier: string, style: object}}
 */
function createRing({
  id,
  x,
  y,
  size,
  scale,
  stroke,
  opacity,
  duration,
  delay,
  modifier = ''
}) {
  return {
    id,
    modifier,
    style: {
      '--ripple-x': `${x.toFixed(1)}%`,
      '--ripple-y': `${y.toFixed(1)}%`,
      '--ripple-size': `${size.toFixed(1)}vmin`,
      '--ripple-stroke': `${stroke.toFixed(1)}px`,
      '--ripple-scale': scale.toFixed(2),
      '--ripple-opacity': opacity.toFixed(2),
      animationDuration: `${duration.toFixed(2)}s`,
      animationDelay: `${delay.toFixed(2)}s`
    }
  }
}

/**
 * Ringfamilie um einen Einschlagpunkt: mehrere Wellen mit wachsendem
 * Versatz; ein Teil bekommt einen weicheren Echo-Ring (Nachhall).
 *
 * @param {object} options
 * @returns {Array<{id: string, modifier: string, style: object}>}
 */
function ringFamily({
  idPrefix,
  count,
  x,
  y,
  sizeMin,
  sizeMax,
  scaleMin,
  scaleMax,
  strokeMin,
  strokeMax,
  opacityMin,
  opacityMax,
  durationMin,
  durationMax,
  delayStart = 0,
  delayStepMin = 0.42,
  delayStepMax = 0.72,
  modifier = '',
  echoChance = 0.65,
  echoScale = 1
}) {
  const list = []
  let delay = delayStart

  for (let index = 0; index < count; index += 1) {
    const size = randomBetween(sizeMin, sizeMax)
    const scale = randomBetween(scaleMin, scaleMax)
    const stroke = randomBetween(strokeMin, strokeMax)
    const opacity = randomBetween(opacityMin, opacityMax)
    const duration = randomBetween(durationMin, durationMax)

    list.push(createRing({
      id: `${idPrefix}-${index}`,
      x,
      y,
      size,
      scale,
      stroke,
      opacity,
      duration,
      delay,
      modifier
    }))

    if (Math.random() < echoChance) {
      list.push(createRing({
        id: `${idPrefix}-echo-${index}`,
        x,
        y,
        size: size * randomBetween(0.96, 1),
        scale: scale * randomBetween(0.96, 1.02),
        stroke: Math.max(0.6, stroke * 0.55),
        opacity: opacity * 0.5,
        duration: duration * randomBetween(1.05, 1.18),
        delay: delay + randomBetween(0.06, 0.15),
        modifier: `${modifier} water-drop__ring--echo`.trim()
      }))
    }

    delay += randomBetween(delayStepMin, delayStepMax) * echoScale
  }

  return list
}

/**
 * WD1 „Einzelwurf": ein Tropfen, ruhige Ringe aus der Mitte.
 */
function buildDropRings() {
  rings.value = ringFamily({
    idPrefix: 'drop',
    count: Math.round(randomBetween(8, 10)),
    x: 50,
    y: 54,
    sizeMin: 24,
    sizeMax: 58,
    scaleMin: 2.0,
    scaleMax: 3.1,
    strokeMin: 1.1,
    strokeMax: 2.2,
    opacityMin: 0.42,
    opacityMax: 0.85,
    durationMin: 4.6,
    durationMax: 7.0,
    delayStepMin: 0.42,
    delayStepMax: 0.68,
    echoChance: 0.75
  })
}

/**
 * WD2 „Doppelschlag": großer Einschlag plus versetzter, kleinerer
 * Nachschlag (Abpraller) mit eigener, kürzerer Ringfamilie.
 */
function buildDoubleRings() {
  const primary = ringFamily({
    idPrefix: 'double-main',
    count: Math.round(randomBetween(6, 7)),
    x: 48.5,
    y: 54,
    sizeMin: 24,
    sizeMax: 52,
    scaleMin: 2.1,
    scaleMax: 3.0,
    strokeMin: 1.1,
    strokeMax: 2.0,
    opacityMin: 0.4,
    opacityMax: 0.78,
    durationMin: 4.8,
    durationMax: 7.2,
    delayStepMin: 0.55,
    delayStepMax: 0.82,
    echoChance: 0.7
  })

  const secondary = ringFamily({
    idPrefix: 'double-echo-drop',
    count: Math.round(randomBetween(5, 6)),
    x: 53.5,
    y: 50.5,
    sizeMin: 16,
    sizeMax: 40,
    scaleMin: 2.0,
    scaleMax: 2.8,
    strokeMin: 0.9,
    strokeMax: 1.7,
    opacityMin: 0.35,
    opacityMax: 0.7,
    durationMin: 4.0,
    durationMax: 6.0,
    delayStart: randomBetween(1.15, 1.55),
    delayStepMin: 0.46,
    delayStepMax: 0.7,
    modifier: 'water-drop__ring--secondary',
    echoChance: 0.55
  })

  rings.value = [...primary, ...secondary]
}

/**
 * WD3 „Tropfenregen": große Hauptwelle plus mehrere kleinere Einschläge
 * rund um die Mitte, die zeitversetzt eigene Ringe werfen.
 */
function buildRainRings() {
  const list = ringFamily({
    idPrefix: 'rain-main',
    count: Math.round(randomBetween(5, 6)),
    x: 50,
    y: 54,
    sizeMin: 28,
    sizeMax: 56,
    scaleMin: 2.0,
    scaleMax: 3.0,
    strokeMin: 1.1,
    strokeMax: 2.0,
    opacityMin: 0.38,
    opacityMax: 0.75,
    durationMin: 5.0,
    durationMax: 7.5,
    delayStepMin: 0.7,
    delayStepMax: 1.05,
    echoChance: 0.6
  })

  const spots = Math.round(randomBetween(5, 6))

  for (let index = 0; index < spots; index += 1) {
    const x = randomBetween(24, 76)
    const y = randomBetween(32, 70)
    const impactDelay = randomBetween(0.25, 3.6)

    list.push(...ringFamily({
      idPrefix: `rain-spot-${index}`,
      count: Math.round(randomBetween(3, 4)),
      x,
      y,
      sizeMin: 8,
      sizeMax: 20,
      scaleMin: 2.0,
      scaleMax: 2.9,
      strokeMin: 0.8,
      strokeMax: 1.6,
      opacityMin: 0.3,
      opacityMax: 0.65,
      durationMin: 2.2,
      durationMax: 3.8,
      delayStart: impactDelay,
      delayStepMin: 0.28,
      delayStepMax: 0.5,
      modifier: 'water-drop__ring--small',
      echoChance: 0.45
    }))
  }

  rings.value = list
}

function buildRings() {
  if (props.variant === 'double') {
    buildDoubleRings()

    return
  }

  if (props.variant === 'rain') {
    buildRainRings()

    return
  }

  buildDropRings()
}

watch(
  () => props.active,
  value => {
    if (!value) {
      // Arrays stehen lassen: das Overlay blendet per Transition aus.
      return
    }

    buildRings()
  },
  {immediate: true}
)
</script>

<style scoped>
.water-drop-overlay {
  position: fixed;
  inset: 0;
  z-index: 1001;

  overflow: hidden;
  pointer-events: none;

  transition: opacity var(--water-drop-fade, 1000ms) linear;
}

/* Testbühne: im Container, über der Vignette, unter den Rewards. */
.water-drop-overlay--within {
  position: absolute;
  z-index: 3;
}

.water-drop-overlay--over-header:not(.water-drop-overlay--within) {
  z-index: 9991;
}

.water-drop-fade-enter-active {
  transition: opacity 240ms linear;
}

.water-drop-fade-leave-active {
  transition: opacity var(--water-drop-fade, 1000ms) linear;
}

.water-drop-fade-enter-from,
.water-drop-fade-leave-to {
  opacity: 0;
}

/* ── Wellenring: heller Kamm + dunkler Trog + weicher Nachhall ── */
.water-drop__ring {
  position: absolute;
  top: var(--ripple-y, 54%);
  left: var(--ripple-x, 50%);

  display: block;

  /* Wie HE6: exakt quadratische Box (Breite = Höhe) + Kreis-Radius.
     aspect-ratio sichert die runde Form zusätzlich gegen Layout-Einflüsse. */
  box-sizing: border-box;

  width: var(--ripple-size, 40vmin);
  height: var(--ripple-size, 40vmin);
  min-width: var(--ripple-size, 40vmin);
  min-height: var(--ripple-size, 40vmin);
  aspect-ratio: 1 / 1;

  border: var(--ripple-stroke, 1.4px) solid var(--ripple-light, #e0f2fe);
  border-radius: 50%;

  opacity: 0;

  transform: translate(-50%, -50%) scale(0.06);

  filter:
    drop-shadow(0 0 4px rgba(224, 242, 254, 0.55))
    drop-shadow(0 0 12px rgba(56, 189, 248, 0.35));

  animation-name: water-ripple-spread;
  animation-timing-function: cubic-bezier(0.16, 0.58, 0.24, 1);
  animation-fill-mode: both;
  will-change: transform, opacity;
}

/* Dunkler Trog direkt am Kamm: gibt der Welle Tiefe. */
.water-drop__ring::before {
  position: absolute;
  inset: calc(var(--ripple-stroke, 1.4px) * -1.4);

  content: '';

  border: calc(var(--ripple-stroke, 1.4px) * 2.2) solid rgba(3, 35, 56, 0.32);
  border-radius: 50%;

  filter: blur(2px);
  opacity: 0.7;
}

/* Innere Lichtspiegelung auf dem Wasser. */
.water-drop__ring::after {
  position: absolute;
  inset: calc(var(--ripple-stroke, 1.4px) * 1.6);

  content: '';

  border: calc(var(--ripple-stroke, 1.4px) * 0.8) solid rgba(125, 211, 252, 0.3);
  border-radius: 50%;

  filter: blur(0.5px);
}

@keyframes water-ripple-spread {
  0% {
    transform: translate(-50%, -50%) scale(0.06);
    opacity: 0;
  }

  7% {
    opacity: var(--ripple-opacity, 0.7);
  }

  18% {
    opacity: calc(var(--ripple-opacity, 0.7) * 0.95);
  }

  60% {
    opacity: calc(var(--ripple-opacity, 0.7) * 0.45);
  }

  100% {
    transform: translate(-50%, -50%) scale(var(--ripple-scale, 2.4));
    opacity: 0;
  }
}

/* WD2: zweiter, etwas tieferer Einschlag. */
.water-drop__ring--secondary {
  --ripple-light: #7dd3fc;
}

.water-drop__ring--secondary::after {
  border-color: rgba(56, 189, 248, 0.32);
}

/* Nachlaufender Echo-Ring: dünner, weicher, länger unterwegs. */
.water-drop__ring--echo {
  --ripple-light: rgba(186, 230, 253, 0.55);

  filter: blur(0.8px) drop-shadow(0 0 6px rgba(125, 211, 252, 0.25));
}

.water-drop__ring--echo::before,
.water-drop__ring--echo::after {
  opacity: 0.35;
}

/* WD3: kleine Einschläge wirken zarter. */
.water-drop__ring--small {
  filter: drop-shadow(0 0 3px rgba(224, 242, 254, 0.45));
}

.water-drop__ring--small::before {
  filter: blur(1.4px);
  opacity: 0.45;
}

@media (prefers-reduced-motion: reduce) {
  .water-drop__ring {
    animation: none;
  }
}
</style>
