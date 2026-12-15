<!--
  Shine-Overlay – kurzer Lichtschein („ZACK“-Flash) als Testdesign SH1/SH2.

  Aufbau:
  • Ovaler Bereich mittig auf dem Screen (oben/unten länger als links/rechts),
    am Rand weich per Radialmaske ausgeblendet.
  • Weiche, leicht geblurrte Lichtstreifen steigen von unten nach oben; jeder
    Streifen hat eine eigene leichte Biegung (Bezier), Neigung und ein sanftes
    seitliches Schwanken – so verschlingen sie sich leicht.
  • SH2 (`drift`): zusätzlich wandern die Streifen langsam nach rechts, jeder
    mit eigener Geschwindigkeit; Schwanken, Steigen und Flash laufen weiter.
  • Ablauf (4,2 s): 1,2 s langsam aufladen, 0,4 s Flash (schneller „ZACK“-
    Sprung auf den Peak), danach 2,6 s linear ausfaden.
-->
<template>
  <Teleport to="body">
    <div
      v-if="active"
      class="shine-overlay"
      :style="{color}"
      aria-hidden="true"
    >
      <div class="shine-overlay__ellipse">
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

        <span class="shine-overlay__flash" />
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
  drift: {type: Boolean, default: false}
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
  const count = Math.round(randomBetween(16, 22))
  const list = []

  for (let index = 0; index < count; index += 1) {
    const bottom = isDrift ? randomBetween(2, 84) : randomBetween(4, 96)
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
  z-index: 9990;

  overflow: hidden;
  pointer-events: none;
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
