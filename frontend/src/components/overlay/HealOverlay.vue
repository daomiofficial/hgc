<!--
  Heal-Overlay – Teil der Belohnungs-Animationen (Design-Test HE1/HE2).

  Zwei Varianten:
  • `neon` (HE1): geschwungene SVG-Linien, kräftiges Neon-Grün, Glow.
  • `aqua` (HE2): weiche `skew`-Bänder, blasses Wasser-Grün, starker Blur.

  Richtung: oben nach unten. Einmalig, kein Loop. Nur bei `active` gerendert.
  Liegt wie die Vignette im Container (Testbühne) und unter der Reward-Layer.
-->
<template>
  <Teleport
    to="body"
    :disabled="within"
  >
    <Transition
      name="heal-fade"
      appear
    >
      <div
        v-if="active"
        class="heal-overlay"
        :class="[
          `heal-overlay--${variant}`,
          {'heal-overlay--within': within}
        ]"
        :style="{'--heal-fade': `${fadeOut}ms`}"
        aria-hidden="true"
      >
        <svg
          v-if="variant === 'neon' || variant === 'neon-flex' || variant === 'breathe'"
          class="heal-overlay__svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <g
            v-for="line in lines"
            :key="line.id"
            class="heal-overlay__flow"
            :style="line.groupStyle"
          >
            <path
              class="heal-overlay__path"
              :d="line.d"
              :style="line.style"
              vector-effect="non-scaling-stroke"
            />
          </g>
        </svg>

        <span
          v-if="variant === 'breathe'"
          class="heal-overlay__orb"
        />

        <template v-if="variant === 'aqua' || variant === 'aqua-grow'">
          <span
            v-for="band in bands"
            :key="band.id"
            class="heal-overlay__band"
            :style="band.style"
          />
        </template>

        <span
          v-for="mote in motes"
          :key="mote.id"
          class="heal-overlay__mote"
          :style="mote.style"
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

  // 'neon' = HE1 (kräftig, SVG-Linien), 'aqua' = HE2 (blass, Skew-Bänder),
  // 'breathe' = HE3 (Atemlicht), 'neon-flex' = HE4 (HE1 + verbiegende Linien),
  // 'aqua-grow' = HE2-2 (Bänder werden beim Fallen länger und breiter).
  variant: {type: String, default: 'neon'},

  // true = im Container der Testbühne statt bildschirmfüllend.
  within: {type: Boolean, default: false},

  // Ausblenddauer in ms.
  fadeOut: {type: Number, default: 1000}
})

const lines = ref([])
const bands = ref([])
const motes = ref([])

/**
 * Zahl zwischen min und max (beide inklusive).
 *
 * @param {number} min
 * @param {number} max
 * @returns {number}
 */
function randomBetween(min, max) {
  return min + Math.random() * (max - min)
}

// Einstellungen für HE4 (Linien „verbiegen" sich leicht, asynchron).
const FLEX_DURATION_MIN = 2.6
const FLEX_DURATION_MAX = 4.4
const FLEX_DELAY_MAX = 3
const FLEX_SCALE_MIN = 0.9
const FLEX_SCALE_MAX = 1.1
const FLEX_ROTATE_MIN = -1.4
const FLEX_ROTATE_MAX = 1.4

/**
 * HE1: leicht geschwungene, senkrechte Linien (nur milde Wellen, keine
 * Sinuskurve). Stroke-Breiten und Tempo variieren pro Linie.
 * HE3 (`breathe`): dieselben Formen, aber hauchdünn, langsamer und in
 * Gegenrichtung (unten → oben) wie aufsteigende Lichtfäden.
 * HE4 (`neon-flex`): wie HE1, zusätzlich verbiegt sich jede Linie in
 * eigenen, leicht versetzten Abständen (scaleX + minimale Drehung).
 */
function buildLines() {
  const isBreath = props.variant === 'breathe'
  const isFlex = props.variant === 'neon-flex'
  const count = Math.round(
    isBreath ? randomBetween(8, 12) : randomBetween(12, 18)
  )
  const list = []

  for (let index = 0; index < count; index += 1) {
    const x = randomBetween(6, 94)
    const amplitude = randomBetween(1.5, 5)
    const stroke = isBreath
      ? randomBetween(0.35, 1.1)
      : randomBetween(0.6, 2.4)
    const duration = isBreath
      ? randomBetween(7, 11)
      : randomBetween(3.4, 6)
    const delay = randomBetween(0, isBreath ? 2.4 : 1.2)
    const opacity = isBreath
      ? randomBetween(0.12, 0.35)
      : randomBetween(0.35, 0.9)

    const style = {
      strokeWidth: stroke.toFixed(2),
      opacity: opacity.toFixed(2)
    }

    if (isFlex) {
      // Flex-Werte pro Linie: ähnliche, aber nicht gleiche Abstände.
      style.animationDuration = `${randomBetween(FLEX_DURATION_MIN, FLEX_DURATION_MAX).toFixed(2)}s`
      style.animationDelay = `${randomBetween(0, FLEX_DELAY_MAX).toFixed(2)}s`
      style['--flex-scale'] = randomBetween(FLEX_SCALE_MIN, FLEX_SCALE_MAX).toFixed(3)
      style['--flex-rotate'] = `${randomBetween(FLEX_ROTATE_MIN, FLEX_ROTATE_MAX).toFixed(2)}deg`
    }

    list.push({
      id: `line-${index}`,
      d: `M ${x.toFixed(1)} -12 ` +
        `C ${(x + amplitude).toFixed(1)} 18, ` +
        `${(x - amplitude).toFixed(1)} 42, ${x.toFixed(1)} 62 ` +
        `S ${(x + amplitude).toFixed(1)} 92, ${x.toFixed(1)} 112`,
      style,
      groupStyle: {
        animationDuration: `${duration.toFixed(2)}s`,
        animationDelay: `${delay.toFixed(2)}s`
      }
    })
  }

  lines.value = list
}

/**
 * HE2: breite, weiche Bänder mit leichter Neigung (skew), die nach unten
 * treiben. Blasses Wasser-Grün, starker Blur.
 */
function buildBands() {
  const isGrow = props.variant === 'aqua-grow'
  const count = Math.round(randomBetween(26, 40))
  const list = []

  for (let index = 0; index < count; index += 1) {
    const width = randomBetween(4, 26)
    const height = randomBetween(18, 60)
    const left = randomBetween(0, 100)
    const skew = randomBetween(-6, 6)
    const duration = randomBetween(4, 8)
    const delay = randomBetween(0, 1.6)
    const opacity = randomBetween(0.12, 0.35)

    const style = {
      left: `${left.toFixed(2)}%`,
      width: `${width.toFixed(1)}px`,
      height: `${height.toFixed(0)}%`,
      opacity: opacity.toFixed(2),
      '--band-skew': `${skew.toFixed(1)}deg`,
      animationDuration: `${duration.toFixed(2)}s`,
      animationDelay: `${delay.toFixed(2)}s`
    }

    if (isGrow) {
      // Glow-Ziel je Band: manche bleiben leise (bis 30 %), andere bis 200 %.
      const glowMax = randomBetween(0.3, 2)
      const glowScale = 1 + Math.max(0, glowMax - 1) * 0.6

      style['--glow-max'] = glowMax.toFixed(2)
      style['--glow-scale'] = glowScale.toFixed(2)
      style['--glow-duration'] = `${duration.toFixed(2)}s`
    }

    list.push({id: `band-${index}`, style})
  }

  bands.value = list
}

/**
 * Kleine Lichtsporen für beide Varianten – langsam sinkende Punkte.
 */
function buildMotes() {
  const isBreath = props.variant === 'breathe'
  const count = Math.round(
    isBreath ? randomBetween(10, 18) : randomBetween(18, 30)
  )
  const list = []

  for (let index = 0; index < count; index += 1) {
    const size = randomBetween(1.5, isBreath ? 3.5 : 5)
    const duration = isBreath
      ? randomBetween(6, 11)
      : randomBetween(3, 7)
    const delay = randomBetween(0, isBreath ? 2.8 : 1.8)
    const drift = randomBetween(-18, 18)

    list.push({
      id: `mote-${index}`,
      style: {
        left: `${randomBetween(4, 96).toFixed(1)}%`,
        width: `${size.toFixed(1)}px`,
        height: `${size.toFixed(1)}px`,
        opacity: randomBetween(
          isBreath ? 0.15 : 0.25,
          isBreath ? 0.45 : 0.7
        ).toFixed(2),
        '--mote-drift': `${drift.toFixed(0)}px`,
        animationDuration: `${duration.toFixed(2)}s`,
        animationDelay: `${delay.toFixed(2)}s`
      }
    })
  }

  motes.value = list
}

watch(
  () => props.active,
  value => {
    if (!value) {
      lines.value = []
      bands.value = []
      motes.value = []

      return
    }

    buildLines()
    buildBands()
    buildMotes()
  },
  {immediate: true}
)
</script>

<style scoped>
.heal-overlay {
  position: fixed;
  inset: 0;
  z-index: 1001;

  overflow: hidden;
  pointer-events: none;

  transition: opacity var(--heal-fade, 1000ms) linear;
}

/* Testbühne: im Container, über der Vignette, unter den Rewards. */
.heal-overlay--within {
  position: absolute;
  z-index: 3;
}

.heal-fade-enter-active {
  transition: opacity 300ms linear;
}

.heal-fade-leave-active {
  transition: opacity var(--heal-fade, 1000ms) linear;
}

.heal-fade-enter-from,
.heal-fade-leave-to {
  opacity: 0;
}

/* ── HE1: Neon-Grün, SVG-Linien ─────────────────────────────── */
.heal-overlay--neon {
  color: #4ade80;
}

.heal-overlay__svg {
  display: block;

  width: 100%;
  height: 100%;
}

.heal-overlay__path {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
}

.heal-overlay--neon .heal-overlay__flow,
.heal-overlay--neon-flex .heal-overlay__flow {
  animation-name: heal-path-fall;
  animation-timing-function: linear;
  animation-fill-mode: both;
}

.heal-overlay--neon .heal-overlay__path,
.heal-overlay--neon-flex .heal-overlay__path {
  filter: drop-shadow(0 0 6px rgba(74, 222, 128, 0.75));
}

/* HE4: jede Linie verbiegt sich in eigenen Abständen (asynchron). */
.heal-overlay--neon-flex .heal-overlay__path {
  transform-box: fill-box;
  transform-origin: center;

  animation-name: heal-path-flex;
  animation-timing-function: ease-in-out;
  animation-iteration-count: infinite;
  animation-fill-mode: both;
}

@keyframes heal-path-flex {
  0%,
  100% {
    transform: scaleX(1) rotate(0deg);
  }

  50% {
    transform: scaleX(var(--flex-scale, 1)) rotate(var(--flex-rotate, 0deg));
  }
}

@keyframes heal-path-fall {
  from {
    transform: translateY(-6%);
    opacity: 0;
  }

  18% {
    opacity: 1;
  }

  80% {
    opacity: 1;
  }

  to {
    transform: translateY(10%);
    opacity: 0;
  }
}

/* ── HE3 „Atemlicht": mint, hauchdünn, aufsteigend, atmender Kern ── */
.heal-overlay--breathe {
  color: #a7f3d0;
}

.heal-overlay--breathe .heal-overlay__flow {
  animation-name: heal-path-rise;
  animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  animation-fill-mode: both;
}

.heal-overlay--breathe .heal-overlay__path {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;

  filter:
    blur(0.6px)
    drop-shadow(0 0 10px rgba(52, 211, 153, 0.45));
}

@keyframes heal-path-rise {
  from {
    transform: translateY(9%);
    opacity: 0;
  }

  22% {
    opacity: 1;
  }

  78% {
    opacity: 1;
  }

  to {
    transform: translateY(-9%);
    opacity: 0;
  }
}

.heal-overlay__orb {
  position: absolute;
  left: 50%;
  top: 52%;

  width: min(56vmin, 420px);
  height: min(56vmin, 420px);

  border-radius: 50%;

  background: radial-gradient(
    circle,
    rgba(52, 211, 153, 0.32) 0%,
    rgba(167, 243, 208, 0.14) 42%,
    transparent 70%
  );

  filter: blur(18px);

  transform: translate(-50%, -50%) scale(0.92);

  animation: heal-orb-breathe 5.6s ease-in-out infinite;

  pointer-events: none;
}

@keyframes heal-orb-breathe {
  0%,
  100% {
    transform: translate(-50%, -50%) scale(0.9);
    opacity: 0.45;
  }

  50% {
    transform: translate(-50%, -50%) scale(1.12);
    opacity: 0.85;
  }
}

/* ── HE2: Wasser-Grün, Skew-Bänder ──────────────────────────── */.heal-overlay--aqua .heal-overlay__band {
  position: absolute;
  top: -30%;

  display: block;

  border-radius: 999px;

  background: linear-gradient(
    180deg,
    rgba(167, 243, 208, 0) 0%,
    rgba(153, 246, 228, 0.5) 45%,
    rgba(167, 243, 208, 0) 100%
  );

  filter: blur(3px);

  transform: skewX(var(--band-skew, 0deg));

  animation-name: heal-band-fall;
  animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  animation-fill-mode: both;
}

/* HE2-2: dünn starten, beim Fallen länger und etwas breiter werden. */
.heal-overlay--aqua-grow .heal-overlay__band {
  position: absolute;
  top: -30%;

  display: block;

  border-radius: 999px;

  background: linear-gradient(
    180deg,
    rgba(167, 243, 208, 0) 0%,
    rgba(153, 246, 228, 0.5) 45%,
    rgba(167, 243, 208, 0) 100%
  );

  filter: blur(3px);

  transform-origin: top center;

  animation-name: heal-band-grow;
  animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  animation-fill-mode: both;
}

@keyframes heal-band-grow {
  from {
    transform: translateY(0) skewX(var(--band-skew, 0deg)) scale(0.55, 0.5);
    opacity: 0;
  }

  15% {
    opacity: 1;
  }

  85% {
    opacity: 1;
  }

  to {
    transform: translateY(140%) skewX(calc(var(--band-skew, 0deg) * -1)) scale(1.15, 1.35);
    opacity: 0;
  }
}

/*
 * HE2-2: Glow startet leise (10 %) und wächst pro Band bis zu einem
 * zufälligen Ziel (30 %–200 %). >100 % wird über Scale + Blur spürbar.
 */
.heal-overlay--aqua-grow .heal-overlay__band::before {
  content: '';

  position: absolute;
  inset: -4px;

  border-radius: inherit;

  background: inherit;

  filter: blur(6px);

  opacity: 0.1;

  transform: scale(1);

  animation-name: heal-band-glow;
  animation-timing-function: ease-in-out;
  animation-fill-mode: both;
  animation-duration: var(--glow-duration, 4s);
}

@keyframes heal-band-glow {
  from {
    opacity: 0.1;
    transform: scale(1);
  }

  to {
    opacity: min(var(--glow-max, 1), 1);
    transform: scale(var(--glow-scale, 1));
  }
}

/* Summen-Glow: alle Bänder zusammen heller werden lassen. */
.heal-overlay--aqua-grow::after {
  content: '';

  position: absolute;
  inset: 0;

  background: radial-gradient(
    70% 60% at 50% 50%,
    rgba(153, 246, 228, 0.22) 0%,
    transparent 72%
  );

  opacity: 0;

  animation: heal-grow-ambience 5s ease-in-out both;
  pointer-events: none;
}

@keyframes heal-grow-ambience {
  from {
    opacity: 0;
  }

  60% {
    opacity: 0.9;
  }

  to {
    opacity: 0.35;
  }
}

@keyframes heal-band-fall {
  from {
    transform: translateY(0) skewX(var(--band-skew, 0deg));
    opacity: 0;
  }

  15% {
    opacity: 1;
  }

  85% {
    opacity: 1;
  }

  to {
    transform: translateY(140%) skewX(calc(var(--band-skew, 0deg) * -1));
    opacity: 0;
  }
}

/* ── Sporen (beide Varianten) ───────────────────────────────── */
.heal-overlay__mote {
  position: absolute;
  top: -8px;

  display: block;

  border-radius: 50%;

  background: currentColor;

  filter: blur(1px);

  animation-name: heal-mote-fall;
  animation-timing-function: linear;
  animation-fill-mode: both;
}

.heal-overlay--aqua .heal-overlay__mote {
  color: #99f6e4;
}

@keyframes heal-mote-fall {
  from {
    transform: translate(0, 0);
    opacity: 0;
  }

  20% {
    opacity: 1;
  }

  to {
    transform: translate(var(--mote-drift, 0), 100vh);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .heal-overlay__path,
  .heal-overlay__band,
  .heal-overlay__mote {
    animation: none;
  }
}
</style>
