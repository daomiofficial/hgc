<!--
  Fire-Overlay – Feuer-Funken für Fire/Buff-Animationen (Design-Test FI1–FI3, FI1+2, FI3-2).

  Varianten:
  • `embers` (FI1): wenige, langsame rot-orange Glut-Funken, schweben sanft auf.
  • `sparks` (FI2): mehr gelb-goldene Sparkles mit flackerndem Aufstieg.
  • `mix` (FI1+2): Mischung aus FI1-Glut und FI2-Sparkles gleichzeitig.
  • `blaze` (FI3): dichte, helle Funkenmischung über warmem Boden-Glow.
  • `blaze-waves` (FI3-2): wie FI3, aber der Boden-Glow wandert als mehrere,
    häufigere Glow-Wellen (7–10, 7,5–11,5 s) von unten nach oben; starten
    außerhalb unterhalb des Viewports, laufen links/rechts verteilt, teils
    überlappend, Farben wechseln zwischen Rot und Orange.
  • `blaze-waves-many` (FI3-2-2): Kopie von FI3-2 mit wesentlich mehr
    Glow-Wellen (16–24); gleiche Laufzeit und gleichmäßig verteilte Delays
    (konstanter Strom, keine Pausen zwischen den Sets). Als `FI3-2-L`
    dieselbe Optik als Langzeit-Loop (28-s-Testlauf).
  • `blaze-waves-even` (FI3-3): gleichmäßige Wellen – perfekt mittig, sehr
    breite (170 %) und dickere Glow-Bereiche (42 vh), 3 Wellen mit größerem
    Abstand/Gap und konstanter Aufstiegsgeschwindigkeit (10 s); starten
    außerhalb unterhalb des Viewports.
  • `blaze-waves-fast` (FI3-4): Kopie von FI3-3, aber die Glow-Wellen wandern
    wesentlich schneller (4 s statt 10 s).
  • `blaze-waves-big` (FI3-5): Kopie von FI3-4 mit noch größeren/höheren
    Glow-Bereichen (210 %, 56 vh) und größerem Abstand/Gap (2 Wellen).
  • `blaze-waves-huge` (FI3-6): Kopie von FI3-5 mit massiv größeren
    Glow-Bereichen (340 %, 80 vh), größerem Reiseweg und sehr langem,
    weichem Gradient-Fade zum Rand (transparent erst über volle Distanz).

  Läuft wie Heal/Damage global im Vollbild (oder innerhalb der Testbühne),
  bucht nichts und ist reine Optik. Die Partikel kreisen endlos, während
  `active` true ist; der Elternteil steuert Dauer und Ausblenden.
-->
<template>
  <Teleport
    to="body"
    :disabled="within"
  >
    <Transition
      name="fire-fade"
      appear
    >
      <div
        v-if="active"
        :key="variant"
        class="fire-overlay"
        :class="[
          `fire-overlay--${variant}`,
          {
            'fire-overlay--within': within,
            'fire-overlay--over-header': overHeader
          }
        ]"
        :style="{'--fire-fade': `${fadeOut}ms`}"
        aria-hidden="true"
      >
        <span
          v-if="variant === 'blaze'"
          class="fire-overlay__heat"
        />

        <template v-if="['blaze-waves', 'blaze-waves-many', 'blaze-waves-even', 'blaze-waves-fast', 'blaze-waves-big', 'blaze-waves-huge'].includes(variant)">
          <span
            v-for="wave in heatWaves"
            :key="wave.id"
            class="fire-overlay__heat-wave"
            :class="{
              'fire-overlay__heat-wave--even': ['blaze-waves-even', 'blaze-waves-fast', 'blaze-waves-big', 'blaze-waves-huge'].includes(variant),
              'fire-overlay__heat-wave--huge': variant === 'blaze-waves-huge'
            }"
            :style="wave.style"
          />
        </template>

        <span
          v-for="particle in particles"
          :key="particle.id"
          class="fire-overlay__ember"
          :class="`fire-overlay__ember--${particle.kind}`"
          :style="particle.style"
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

  // 'embers' = FI1, 'sparks' = FI2, 'mix' = FI1+2, 'blaze' = FI3, 'blaze-waves' = FI3-2.
  variant: {type: String, default: 'embers'},

  // true = im Container der Testbühne statt bildschirmfüllend.
  within: {type: Boolean, default: false},

  // true = Vollbild über dem Header (z-index 9991); false = darunter.
  overHeader: {type: Boolean, default: false},

  // Ausblenddauer in ms.
  fadeOut: {type: Number, default: 900}
})

const particles = ref([])
const heatWaves = ref([])

const FIRE_VARIANTS = {
  embers: {
    countMin: 12, countMax: 16,
    sizeMin: 2, sizeMax: 4.5,
    durationMin: 8, durationMax: 12,
    riseMin: 85, riseMax: 105,
    drift: 22, glowSize: 5,
    opacityMin: 0.5, opacityMax: 0.85,
    colors: ['#ff6a00', '#ff8c1a', '#ffb347', '#ff4d00']
  },
  sparks: {
    countMin: 22, countMax: 28,
    sizeMin: 1.6, sizeMax: 3.4,
    durationMin: 5.5, durationMax: 9.5,
    riseMin: 90, riseMax: 112,
    drift: 30, glowSize: 6,
    opacityMin: 0.65, opacityMax: 1,
    colors: ['#ffd166', '#ffb703', '#ff8c1a', '#ffe08a']
  },
  blaze: {
    countMin: 34, countMax: 42,
    sizeMin: 1.8, sizeMax: 5.2,
    durationMin: 4.5, durationMax: 8.5,
    riseMin: 95, riseMax: 118,
    drift: 38, glowSize: 8,
    opacityMin: 0.7, opacityMax: 1,
    colors: ['#ff3b00', '#ff6a00', '#ff9e00', '#ffd166', '#fff1b8']
  }
}

FIRE_VARIANTS['blaze-waves'] = FIRE_VARIANTS.blaze
FIRE_VARIANTS['blaze-waves-many'] = FIRE_VARIANTS.blaze
FIRE_VARIANTS['blaze-waves-even'] = FIRE_VARIANTS.blaze
FIRE_VARIANTS['blaze-waves-fast'] = FIRE_VARIANTS.blaze
FIRE_VARIANTS['blaze-waves-big'] = FIRE_VARIANTS.blaze
FIRE_VARIANTS['blaze-waves-huge'] = FIRE_VARIANTS.blaze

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

/**
 * Baut Funken für eine Konfiguration. Negative Delays verteilen die Funken
 * sofort über die Fläche, statt alle unten zu starten.
 */
function createParticles(config, kind) {
  const count = Math.round(randomBetween(config.countMin, config.countMax))
  const list = []

  for (let index = 0; index < count; index += 1) {
    const size = randomBetween(config.sizeMin, config.sizeMax)
    const duration = randomBetween(config.durationMin, config.durationMax)
    const color = config.colors[Math.floor(Math.random() * config.colors.length)]
    const delay = -randomBetween(0, duration)

    list.push({
      id: `${kind}-${index}`,
      kind,
      style: {
        left: `${randomBetween(2, 98).toFixed(2)}%`,
        '--fire-size': `${size.toFixed(1)}px`,
        '--fire-color': color,
        '--fire-glow-size': `${(config.glowSize + size * 0.7).toFixed(1)}px`,
        '--fire-opacity': randomBetween(config.opacityMin, config.opacityMax).toFixed(2),
        '--fire-rise': `${randomBetween(config.riseMin, config.riseMax).toFixed(0)}vh`,
        '--fire-drift': `${randomBetween(-config.drift, config.drift).toFixed(0)}px`,
        '--fire-duration': `${duration.toFixed(2)}s`,
        '--fire-delay': `${delay.toFixed(2)}s`,
        '--fire-rotate': `${randomBetween(-22, 22).toFixed(0)}deg`
      }
    })
  }

  return list
}

function buildParticles() {
  if (props.variant === 'mix') {
    particles.value = [
      ...createParticles(FIRE_VARIANTS.embers, 'embers'),
      ...createParticles(FIRE_VARIANTS.sparks, 'sparks')
    ]
    return
  }

  const config = FIRE_VARIANTS[props.variant] ?? FIRE_VARIANTS.embers
  const isWaves = props.variant === 'blaze-waves' ||
    props.variant === 'blaze-waves-many' ||
    props.variant === 'blaze-waves-even' ||
    props.variant === 'blaze-waves-fast' ||
    props.variant === 'blaze-waves-big' ||
    props.variant === 'blaze-waves-huge'
  const kind = props.variant === 'blaze' || isWaves
    ? 'blaze'
    : props.variant

  particles.value = createParticles(config, kind)
}

/**
 * FI3-2: wiederkehrende Glow-Wellen, die von unten nach oben wandern.
 * Mehrere, zeitlich versetzte Wellen laufen über die Seite: zufällig links/
 * rechts verteilt, teils überlappend, mit kürzeren/ungleichen Laufzeiten und
 * wechselnd zwischen Rot- und Orangetönen.
 */
function buildHeatWaves(countMin = 7, countMax = 10, uniform = false) {
  const count = Math.round(randomBetween(countMin, countMax))
  const fixedDuration = 9.5
  const palette = [
    '255, 38, 0',   // sattes Rot
    '255, 22, 10',  // dunkles Rot
    '255, 64, 0',   // Rot-Orange
    '255, 92, 0',   // Orange
    '255, 118, 18', // warmes Orange
    '255, 140, 30'  // helles Orange
  ]
  const list = []

  for (let index = 0; index < count; index += 1) {
    const duration = uniform ? fixedDuration : randomBetween(7.5, 11.5)
    const rgb = palette[Math.floor(Math.random() * palette.length)]
    // Uniform (FI3-2-2): alle Wellen mit gleicher Laufzeit und exakt
    // gleichmäßig verteilten Start-Delays über die Laufzeit → konstanter
    // Strom ohne Lücken/Pausen, alle starten weiterhin unterhalb des Screens.
    const delay = uniform
      ? (index / count) * duration
      : randomBetween(0, 3)

    list.push({
      id: `heat-wave-${index}`,
      style: {
        '--wave-rgb': rgb,
        '--wave-delay': `${delay.toFixed(2)}s`,
        '--wave-duration': `${duration.toFixed(2)}s`,
        '--wave-left': `${randomBetween(-38, 72).toFixed(0)}%`,
        '--wave-width': `${randomBetween(62, 138).toFixed(0)}%`,
        '--wave-height': `${randomBetween(44, 64).toFixed(0)}vh`,
        '--wave-scale': randomBetween(0.82, 1.3).toFixed(2),
        '--wave-tilt': `${randomBetween(-8, 8).toFixed(1)}deg`,
        '--wave-x': `${randomBetween(-18, 18).toFixed(1)}vw`,
        '--wave-opacity': randomBetween(0.5, 0.95).toFixed(2)
      }
    })
  }

  heatWaves.value = list
}

/**
 * FI3-3/FI3-4: gleichmäßige Wellen. Alle perfekt mittig, volle Breite, gleiche
 * Laufzeit/Geschwindigkeit und exakt gleicher Phasenabstand (konstantes Gap).
 * FI3-4 nutzt dieselbe Geometrie mit deutlich kürzerer Laufzeit (schneller).
 */
function buildHeatWavesEven(duration = 10, count = 3, width = 170, height = 42, travel = null) {
  const list = []

  for (let index = 0; index < count; index += 1) {
    list.push({
      id: `heat-wave-even-${index}`,
      style: {
        '--wave-rgb': '255, 56, 0',
        // Gleichmäßiger Abstand: Welle 1 startet sofort, jede weitere um
        // 1/count Laufzeit versetzt – alle beginnen außerhalb unterhalb des Screens.
        '--wave-delay': `${((index * duration) / count).toFixed(2)}s`,
        '--wave-duration': `${duration}s`,
        '--wave-left': '50%',
        // Deutlich breitere Glow-Bereiche, weiterhin exakt mittig.
        '--wave-width': `${width}%`,
        '--wave-height': `${height}vh`,
        // Reiseweg = Höhe + Startpuffer (12 vh) + Viewporthöhe + etwas Überstand,
        // damit die Welle oben komplett austritt (und der Abstand mitwächst).
        '--wave-travel': `${travel ?? (height + 115)}vh`,
        '--wave-scale': '1',
        '--wave-tilt': '0deg',
        '--wave-x': '0vw',
        '--wave-opacity': '0.9'
      }
    })
  }

  heatWaves.value = list
}

watch(
  () => [props.active, props.variant],
  ([active]) => {
    if (!active) {
      return
    }

    buildParticles()

    if (props.variant === 'blaze-waves') {
      buildHeatWaves(7, 10)
    } else if (props.variant === 'blaze-waves-many') {
      buildHeatWaves(16, 24, true)
    } else if (props.variant === 'blaze-waves-even') {
      buildHeatWavesEven(10, 3, 170, 42)
    } else if (props.variant === 'blaze-waves-fast') {
      buildHeatWavesEven(4, 3, 170, 42)
    } else if (props.variant === 'blaze-waves-big') {
      buildHeatWavesEven(4, 2, 210, 56)
    } else if (props.variant === 'blaze-waves-huge') {
      buildHeatWavesEven(4, 2, 340, 80, 220)
    } else {
      heatWaves.value = []
    }
  },
  {immediate: true}
)
</script>

<style scoped>
.fire-overlay {
  position: fixed;
  inset: 0;
  z-index: 1001;

  overflow: hidden;
  pointer-events: none;

  transition: opacity var(--fire-fade, 900ms) linear;
}

/* Testbühne: im Container, über der Vignette und unter den Rewards. */
.fire-overlay--within {
  position: absolute;
  z-index: 3;
}

.fire-overlay--over-header:not(.fire-overlay--within) {
  z-index: 9991;
}

.fire-fade-enter-active {
  transition: opacity 180ms ease-out;
}

.fire-fade-leave-active {
  transition: opacity var(--fire-fade, 900ms) linear;
}

.fire-fade-enter-from,
.fire-fade-leave-to {
  opacity: 0;
}

/* Warmer Bodenschein für die dichte Variante (FI3). */
.fire-overlay__heat {
  position: absolute;
  right: -10%;
  bottom: -12vh;
  left: -10%;

  height: 38vh;

  background: radial-gradient(
    ellipse at 50% 100%,
    rgba(255, 100, 0, 0.28) 0%,
    rgba(255, 45, 0, 0.13) 42%,
    transparent 72%
  );

  pointer-events: none;
}

.fire-overlay__ember {
  position: absolute;
  bottom: -4vh;

  width: var(--fire-size, 3px);
  height: var(--fire-size, 3px);

  border-radius: 50%;

  background: radial-gradient(
    circle at 35% 35%,
    #fff7d6 0%,
    var(--fire-color, #ff8c1a) 48%,
    transparent 78%
  );

  box-shadow: 0 0 var(--fire-glow-size, 8px) var(--fire-color, #ff8c1a);

  opacity: 0;

  transform: rotate(var(--fire-rotate, 0deg));

  animation-name: fire-ember-rise;
  animation-duration: var(--fire-duration, 7s);
  animation-delay: var(--fire-delay, 0s);
  animation-timing-function: linear;
  animation-iteration-count: infinite;
  animation-fill-mode: both;

  will-change: transform, opacity;
}

/* FI2: schmale, helle Funken mit kleinem Schweif statt runder Glut. */
.fire-overlay--sparks .fire-overlay__ember {
  width: calc(var(--fire-size, 3px) * 0.7);
  height: calc(var(--fire-size, 3px) * 2.1);

  border-radius: 999px;

  background: linear-gradient(
    180deg,
    #fffbe6 0%,
    var(--fire-color, #ffd166) 45%,
    transparent 100%
  );
}

/* FI3: stärkerer Glow je Funke. */
.fire-overlay--blaze .fire-overlay__ember,
.fire-overlay--blaze-waves .fire-overlay__ember,
.fire-overlay--blaze-waves-many .fire-overlay__ember,
.fire-overlay--blaze-waves-even .fire-overlay__ember,
.fire-overlay--blaze-waves-fast .fire-overlay__ember,
.fire-overlay--blaze-waves-big .fire-overlay__ember,
.fire-overlay--blaze-waves-huge .fire-overlay__ember {
  box-shadow:
    0 0 var(--fire-glow-size, 8px) var(--fire-color, #ff6a00),
    0 0 calc(var(--fire-glow-size, 8px) * 1.6) rgba(255, 80, 0, 0.4);
}

/* FI1+2: Sparkles behalten ihre helle Funkenform innerhalb der Mischung. */
.fire-overlay__ember--sparks {
  width: calc(var(--fire-size, 3px) * 0.7);
  height: calc(var(--fire-size, 3px) * 2.1);

  border-radius: 999px;

  background: linear-gradient(
    180deg,
    #fffbe6 0%,
    var(--fire-color, #ffd166) 45%,
    transparent 100%
  );
}

/*
 * FI3-2: wiederkehrende Glow-Wellen, die von unten nach oben wandern.
 * Mehrere, zeitlich versetzte Wellen starten außerhalb unterhalb des
 * Viewports, laufen über die Seite (links/rechts verteilt, teils überlappend,
 * wechselnde Rot-/Orangetöne) und loopen endlos.
 */
.fire-overlay__heat-wave {
  position: absolute;
  left: var(--wave-left, -10%);

  /* Immer komplett unterhalb des Viewports starten (Höhe + Blur-Puffer),
     damit die Welle sichtbar von unten hereinfadet. */
  bottom: calc((var(--wave-height, 56vh) + 12vh) * -1);

  width: var(--wave-width, 130%);
  height: var(--wave-height, 56vh);

  border-radius: 50%;

  background: radial-gradient(
    ellipse 58% 54% at 50% 62%,
    rgba(var(--wave-rgb, 255, 72, 0), 0.36) 0%,
    rgba(var(--wave-rgb, 255, 72, 0), 0.2) 34%,
    rgba(var(--wave-rgb, 255, 72, 0), 0.08) 58%,
    transparent 76%
  );

  filter: blur(16px);

  opacity: 0;

  mix-blend-mode: screen;
  pointer-events: none;

  transform-origin: center;
  animation: fire-glow-wave var(--wave-duration, 7s) ease-in-out var(--wave-delay, 0s) infinite;

  will-change: transform, opacity;
}

/* FI3-3: gleichmäßige Wellen – mittig, volle Breite, lineare Fahrt. */
.fire-overlay__heat-wave--even {
  left: 50%;

  width: var(--wave-width, 100%);
  height: var(--wave-height, 30vh);

  margin-left: calc(var(--wave-width, 100%) / -2);

  border-radius: 50%;

  background: radial-gradient(
    ellipse 50% 54% at 50% 62%,
    rgba(var(--wave-rgb, 255, 56, 0), 0.36) 0%,
    rgba(var(--wave-rgb, 255, 56, 0), 0.24) 45%,
    rgba(var(--wave-rgb, 255, 56, 0), 0.1) 76%,
    transparent 100%
  );

  animation-name: fire-glow-wave-even;
  animation-timing-function: linear;
}

/* FI3-6: massiv größere Glows mit sehr langem, weichem Fade zum Rand. */
.fire-overlay__heat-wave--huge {
  filter: blur(24px);

  background: radial-gradient(
    ellipse 50% 54% at 50% 62%,
    rgba(var(--wave-rgb, 255, 56, 0), 0.34) 0%,
    rgba(var(--wave-rgb, 255, 56, 0), 0.3) 18%,
    rgba(var(--wave-rgb, 255, 56, 0), 0.22) 40%,
    rgba(var(--wave-rgb, 255, 56, 0), 0.13) 62%,
    rgba(var(--wave-rgb, 255, 56, 0), 0.05) 82%,
    transparent 100%
  );
}

@keyframes fire-glow-wave-even {
  0% {
    opacity: 0;
    transform: translate3d(0, 0, 0);
  }

  8% {
    opacity: var(--wave-opacity, 0.9);
  }

  94% {
    opacity: var(--wave-opacity, 0.9);
  }

  100% {
    opacity: 0;
    transform: translate3d(0, calc(var(--wave-travel, 158vh) * -1), 0);
  }
}

@keyframes fire-glow-wave {
  0% {
    opacity: 0;
    transform: translate3d(0, 0, 0)
      rotate(var(--wave-tilt, 0deg))
      scaleX(var(--wave-scale, 1));
  }

  12% {
    opacity: var(--wave-opacity, 0.8);
  }

  30% {
    opacity: var(--wave-opacity, 0.8);
    transform: translate3d(calc(var(--wave-x, 0vw) * 0.35), -38vh, 0)
      rotate(calc(var(--wave-tilt, 0deg) * -0.6))
      scaleX(calc(var(--wave-scale, 1) * 1.04));
  }

  62% {
    opacity: calc(var(--wave-opacity, 0.8) * 0.72);
    transform: translate3d(calc(var(--wave-x, 0vw) * 0.75), -92vh, 0)
      rotate(calc(var(--wave-tilt, 0deg) * 0.5))
      scaleX(calc(var(--wave-scale, 1) * 0.96));
  }

  100% {
    opacity: 0;
    transform: translate3d(var(--wave-x, 0vw), -158vh, 0)
      rotate(var(--wave-tilt, 0deg))
      scaleX(calc(var(--wave-scale, 1) * 0.88));
  }
}

@keyframes fire-ember-rise {
  0% {
    opacity: 0;
    transform: translate3d(0, 0, 0) rotate(var(--fire-rotate, 0deg)) scale(0.65);
  }

  8% {
    opacity: var(--fire-opacity, 0.85);
  }

  28% {
    opacity: var(--fire-opacity, 0.85);
    transform: translate3d(
      calc(var(--fire-drift, 0px) * 0.45),
      calc(var(--fire-rise, 105vh) * -0.28),
      0
    ) rotate(calc(var(--fire-rotate, 0deg) + 8deg)) scale(1);
  }

  52% {
    opacity: calc(var(--fire-opacity, 0.85) * 0.9);
    transform: translate3d(
      calc(var(--fire-drift, 0px) * -0.55),
      calc(var(--fire-rise, 105vh) * -0.6),
      0
    ) rotate(calc(var(--fire-rotate, 0deg) - 8deg)) scale(0.92);
  }

  78% {
    opacity: calc(var(--fire-opacity, 0.85) * 0.5);
  }

  100% {
    opacity: 0;
    transform: translate3d(
      calc(var(--fire-drift, 0px) * 1),
      calc(var(--fire-rise, 105vh) * -1.02),
      0
    ) rotate(calc(var(--fire-rotate, 0deg) + 14deg)) scale(0.55);
  }
}

@media (prefers-reduced-motion: reduce) {
  .fire-overlay__ember {
    animation: none;
    opacity: 0.5;
    transform: translateY(-45vh) rotate(var(--fire-rotate, 0deg));
  }

  .fire-overlay__heat-wave {
    animation: none;
    opacity: 0.18;
    transform: translateY(-70vh);
  }
}
</style>
