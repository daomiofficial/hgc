<!--
  Shine-Overlay – kurzer Lichtschein („ZACK“-Flash) als Testdesign SH1/SH2/SH3.

  Aufbau:
  • Ovaler Bereich mittig auf dem Screen (oben/unten länger als links/rechts),
    am Rand weich per Radialmaske ausgeblendet.
  • Weiche, leicht geblurrte Lichtstreifen steigen von unten nach oben; jeder
    Streifen hat eine eigene leichte Biegung (Bezier), Neigung und ein sanftes
    seitliches Schwanken – so verschlingen sie sich leicht.
  • SH2 (`drift`): zusätzlich wandern die Streifen langsam nach rechts, jeder
    mit eigener Geschwindigkeit; Schwanken, Steigen und Flash laufen weiter.
  • SH3 (`drift` + `fullscreen`, `flash=false`): Vollbild nur mit Streifen,
    ohne Licht-Flash; alle Linien bedecken die ganze Seite.
  • SH3-2 (`drift` + `fullscreen`): wie SH3, zusätzlich mit dem hellen
    Flash über die ganze Seite.
  Laufzeit SH3/SH3-2: 6,4 s mit langsamem Ausfaden (4,8 s).
  • Ablauf (4,2 s): 1,2 s langsam aufladen, 0,4 s Flash (schneller „ZACK“-
    Sprung auf den Peak), danach 2,6 s linear ausfaden.
-->
<template>
  <Teleport
    to="body"
    :disabled="within"
  >
    <div
      v-if="active"
      class="shine-overlay"
      :class="{
        'shine-overlay--fullscreen': fullscreen,
        'shine-overlay--no-flash': !flash,
        'shine-overlay--within': within,
        'shine-overlay--over-header': overHeader
      }"
      :style="{color}"
      aria-hidden="true"
    >
      <div
        class="shine-overlay__ellipse"
        :class="{'shine-overlay__ellipse--fullscreen': fullscreen}"
      >
        <svg
          class="shine-overlay__svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient
              id="shine-stripe-gradient"
              x1="0"
              y1="1"
              x2="0"
              y2="0"
            >
              <stop
                offset="0%"
                stop-color="currentColor"
                stop-opacity="0"
              />
              <stop
                offset="20%"
                stop-color="currentColor"
                stop-opacity="0.55"
              />
              <stop
                offset="55%"
                stop-color="currentColor"
                stop-opacity="1"
              />
              <stop
                offset="85%"
                stop-color="currentColor"
                stop-opacity="0.6"
              />
              <stop
                offset="100%"
                stop-color="currentColor"
                stop-opacity="0"
              />
            </linearGradient>
          </defs>

          <path
            v-for="stripe in stripes"
            :key="stripe.id"
            class="shine-overlay__stripe"
            :d="stripe.d"
            :style="stripe.style"
            vector-effect="non-scaling-stroke"
          />
        </svg>

        <span
          v-if="flash"
          class="shine-overlay__flash"
        />
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import {ref, watch} from 'vue'

const props = defineProps({
  // true = Overlay sichtbar (Elternteil steuert die Sequenz).
  active: {type: Boolean, default: false},

  // Farbe des Lichtscheins (warmes Weiß/Gold).
  color: {type: String, default: '#fff4cc'},

  // true = SH2: Streifen wandern langsam nach rechts, mit eigenen Tempi.
  drift: {type: Boolean, default: false},

  // true = SH3: Vollbild ohne Oval/Rand-Fade, längerer Lauf + langsamer Fade-out.
  fullscreen: {type: Boolean, default: false},

  // false = SH3 (nur Linien, kein Licht-Flash); SH3-2 behält den Flash.
  flash: {type: Boolean, default: true},

  // true = im Container der Testbühne statt bildschirmfüllend.
  within: {type: Boolean, default: false},

  // true = Vollbild über dem Header (z-index 9992); false = darunter.
  overHeader: {type: Boolean, default: true}
})

const stripes = ref([])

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
 * Streifen bauen: senkrechte Bezier-Bögen von unten (108) nach oben (-8) im
 * 100×100-Raster, jeweils mit eigener Neigung, Biegung und Stärke.
 * Bei `drift` (SH2) starten sie etwas weiter links und wandern mit eigener
 * Geschwindigkeit nach rechts (Ziel-Offset 4–24 Einheiten über 4,2 s).
 */
function buildStripes() {
  const isDrift = props.drift
  const isFull = props.fullscreen
  // SH3 füllt die ganze Fläche: mehr Streifen und Startpunkte über die
  // volle Viewport-Breite (inklusive leichtem Überstand an den Rändern).
  const count = Math.round(isFull ? randomBetween(20, 28) : randomBetween(16, 22))
  const list = []

  for (let index = 0; index < count; index += 1) {
    const bottom = isFull
      ? randomBetween(-4, 104)
      : (isDrift ? randomBetween(2, 84) : randomBetween(4, 96))
    const top = bottom + randomBetween(-6, 6)
    const controlLow = bottom + randomBetween(-5, 5)
    const controlHigh = top + randomBetween(-5, 5)
    const sway = randomBetween(1, 3)
    const driftEnd = isDrift ? randomBetween(4, 24) : 0

    list.push({
      id: index,
      d: `M ${bottom.toFixed(1)} 108 ` +
        `C ${controlLow.toFixed(1)} 74, ${controlHigh.toFixed(1)} 30, ${top.toFixed(1)} -8`,
      style: {
        strokeWidth: randomBetween(1.2, 5.5).toFixed(1),
        opacity: randomBetween(0.25, 0.75).toFixed(2),
        '--sway-x': `${sway.toFixed(1)}px`,
        '--sway-dur': `${randomBetween(2.2, 3.8).toFixed(2)}s`,
        '--sway-delay': `-${randomBetween(0, 1.6).toFixed(2)}s`,
        '--drift-start-x': '0px',
        '--drift-end-x': `${driftEnd.toFixed(1)}px`
      }
    })
  }

  stripes.value = list
}

watch(
  () => props.active,
  value => {
    if (value) {
      buildStripes()

      return
    }

    stripes.value = []
  },
  {immediate: true}
)
</script>

<style scoped>
.shine-overlay {
  position: fixed;
  inset: 0;
  z-index: 1002;

  overflow: hidden;
  pointer-events: none;
}

.shine-overlay--over-header:not(.shine-overlay--within) {
  z-index: 9992;
}

.shine-overlay--within {
  position: absolute;
  z-index: 3;

  width: 100%;
  height: 100%;
}

/* Ovaler Bereich: mittig, vertikal länger als horizontal, Rand weich. */
.shine-overlay__ellipse {
  position: absolute;
  top: 50%;
  left: 50%;

  width: clamp(220px, 44vw, 560px);
  height: clamp(420px, 82vh, 900px);

  overflow: hidden;

  border-radius: 50%;

  opacity: 0;

  transform: translate(-50%, -50%);

  -webkit-mask-image: radial-gradient(
    ellipse 50% 50% at 50% 50%,
    #000 0%,
    #000 52%,
    rgba(0, 0, 0, 0.62) 78%,
    transparent 100%
  );
  mask-image: radial-gradient(
    ellipse 50% 50% at 50% 50%,
    #000 0%,
    #000 52%,
    rgba(0, 0, 0, 0.62) 78%,
    transparent 100%
  );

  animation: shine-scene 4.2s linear both;
}

/* SH3: Vollbild – kein Oval/Radius/Maske, kein Rand-Fade. Feste 100vw×100vh
   Fläche, damit die Szene unabhängig vom Layout über die ganze Seite läuft. */
.shine-overlay--fullscreen {
  width: 100vw;
  height: 100vh;
}

.shine-overlay--within.shine-overlay--fullscreen {
  width: 100%;
  height: 100%;
}

.shine-overlay--fullscreen .shine-overlay__ellipse,
.shine-overlay__ellipse--fullscreen {
  position: fixed;
  inset: 0;

  width: 100vw;
  height: 100vh;

  overflow: hidden;

  border-radius: 0;

  transform: none;

  -webkit-mask-image: none;
  mask-image: none;

  animation: shine-scene-full 6.4s linear both;
}

.shine-overlay--within .shine-overlay__ellipse--fullscreen {
  position: absolute;

  width: 100%;
  height: 100%;
}

/*
 * 4,2 s: 0–28,6 % langsam aufladen, 28,6–38,1 % Flash (0,4 s, mit schnellem
 * ZACK-Sprung bei 29,2 %), danach 38,1–100 % linear ausfaden (2,6 s).
 */
@keyframes shine-scene {
  0% {
    opacity: 0;
  }

  12% {
    opacity: 0.2;
  }

  24% {
    opacity: 0.34;
  }

  28.6% {
    opacity: 0.45;
  }

  29.2% {
    opacity: 1;
  }

  38.1% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}

/* SH3-2: 6,4 s mit Flash (1,2 s laden, 0,4 s Flash, 4,8 s langsam ausfaden). */
@keyframes shine-scene-full {
  0% {
    opacity: 0;
  }

  7.8% {
    opacity: 0.2;
  }

  15.6% {
    opacity: 0.34;
  }

  18.75% {
    opacity: 0.45;
  }

  19.2% {
    opacity: 1;
  }

  25% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}

/* SH3: nur Linien – weich aufladen und langsam ausfaden, ohne Flash-Sprung. */
.shine-overlay--fullscreen.shine-overlay--no-flash .shine-overlay__ellipse {
  animation-name: shine-scene-lines;
}

@keyframes shine-scene-lines {
  0% {
    opacity: 0;
  }

  7.8% {
    opacity: 0.25;
  }

  15.6% {
    opacity: 0.5;
  }

  18.75% {
    opacity: 0.7;
  }

  25% {
    opacity: 0.72;
  }

  100% {
    opacity: 0;
  }
}

.shine-overlay__svg {
  display: block;

  width: 100%;
  height: 100%;

  filter:
    blur(1.1px)
    drop-shadow(0 0 10px currentColor);
}

.shine-overlay__stripe {
  fill: none;
  stroke: url(#shine-stripe-gradient);
  stroke-linecap: round;

  animation:
    shine-stripe-sway var(--sway-dur, 3s) ease-in-out var(--sway-delay, 0s) infinite alternate,
    shine-stripe-rise 4.2s linear both;
}

.shine-overlay--fullscreen .shine-overlay__stripe {
  animation:
    shine-stripe-sway var(--sway-dur, 3s) ease-in-out var(--sway-delay, 0s) infinite alternate,
    shine-stripe-rise 6.4s linear both;
}

/* Leichtes seitliches Schwanken – die Streifen verschlingen sich sanft. */
@keyframes shine-stripe-sway {
  from {
    transform: translateX(calc(var(--sway-x, 1px) * -1));
  }

  to {
    transform: translateX(var(--sway-x, 1px));
  }
}

/* Von unten nach oben steigen; bei SH2 zusätzlich nach rechts wandern. */
@keyframes shine-stripe-rise {
  from {
    translate: var(--drift-start-x, 0px) 8px;
  }

  to {
    translate: var(--drift-end-x, 0px) -8px;
  }
}

/* Peak-Bloom im Flash-Fenster. */
.shine-overlay__flash {
  position: absolute;
  inset: 0;

  background: radial-gradient(
    ellipse 62% 58% at 50% 46%,
    rgba(255, 255, 255, 0.95) 0%,
    currentColor 32%,
    transparent 76%
  );

  mix-blend-mode: screen;

  opacity: 0;

  animation: shine-flash 4.2s linear both;
}

.shine-overlay--fullscreen .shine-overlay__flash {
  animation: shine-flash-full 6.4s linear both;

  /* SH3: kein Oval-Fenster – der Flash läuft bis in die Ecken und über die
     ganze Seite (Radius 100 % × 100 %, zusätzlicher vertikaler Lichtschleier). */
  background:
    radial-gradient(
      ellipse 100% 100% at 50% 48%,
      rgba(255, 255, 255, 0.95) 0%,
      currentColor 38%,
      color-mix(in srgb, currentColor 55%, transparent) 72%,
      transparent 100%
    ),
    linear-gradient(
      180deg,
      transparent 0%,
      color-mix(in srgb, currentColor 30%, transparent) 100%
    );
}

/* SH3: Flash-Peak bei 19,2 %, danach langsames Ausfaden bis 100 %. */
@keyframes shine-flash-full {
  0% {
    opacity: 0;
  }

  18.75% {
    opacity: 0;
  }

  19.2% {
    opacity: 1;
  }

  25% {
    opacity: 0.9;
  }

  100% {
    opacity: 0;
  }
}

@keyframes shine-flash {
  0% {
    opacity: 0;
  }

  28.6% {
    opacity: 0;
  }

  29.2% {
    opacity: 1;
  }

  38.1% {
    opacity: 0.9;
  }

  100% {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .shine-overlay__ellipse,
  .shine-overlay__stripe,
  .shine-overlay__flash {
    animation: none;
    opacity: 0;
  }
}
</style>
