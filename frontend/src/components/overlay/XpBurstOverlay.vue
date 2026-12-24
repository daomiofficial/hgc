<!--
  XP-Sterne + Vignette-Flash – Hintergrund-Effekte für die Testvarianten XP4–XP6.

  • Sterne starten am Button-Mittelpunkt, wandern nach außen und zoomen dabei
    kurz auf (in) und wieder ab (out).
  • `flash`: zusätzlich eine farbige Vignette – 0,3 s einblenden, 0,1 s halten,
    1,7 s ausblenden (2,1 s gesamt).
  • `particles`: zusätzlich aufsteigende Leuchtpartikel, die seitlich wandern.

  Rein visuell: kein Store, keine Buchung. Liegt unter den Belohnungszahlen.
-->
<template>
  <Teleport
    to="body"
    :disabled="within"
  >
    <div
      v-if="active"
      class="xp-burst"
      :class="{
        'xp-burst--within': within,
        'xp-burst--over-header': overHeader
      }"
      :style="{color}"
      aria-hidden="true"
    >
      <span
        v-if="flash"
        class="xp-burst__flash"
      />

      <q-icon
        v-for="star in stars"
        :key="star.id"
        name="mdi-star-four-points"
        class="xp-burst__star"
        :style="star.style"
      />

      <span
        v-for="particle in particleList"
        :key="particle.id"
        class="xp-burst__particle"
        :style="particle.style"
      />
    </div>
  </Teleport>
</template>

<script setup>
import {ref, watch} from 'vue'

const props = defineProps({
  // true = Overlay sichtbar (Elternteil steuert die Sequenz).
  active: {type: Boolean, default: false},

  // Farbe für Sterne und Vignette (XP-Farbe).
  color: {type: String, default: '#21daeb'},

  // Startpunkt in Bildschirm-Pixeln (Button-Mittelpunkt).
  x: {type: Number, default: 0},
  y: {type: Number, default: 0},

  // true = zusätzliche farbige Vignette (XP5).
  flash: {type: Boolean, default: false},

  // true = zusätzlich aufsteigende Leuchtpartikel (XP6).
  particles: {type: Boolean, default: false},

  // true = im Container der Testbühne statt bildschirmfüllend.
  within: {type: Boolean, default: false},

  // true = Vollbild über dem Header (z-index 9992); false = darunter.
  overHeader: {type: Boolean, default: true}
})

const stars = ref([])
const particleList = ref([])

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
 * Sterne am Startpunkt verteilen: Richtung, Distanz, Größe und Tempo
 * variieren leicht, damit der Ring organisch wirkt.
 */
function buildStars() {
  const count = Math.round(randomBetween(9, 14))
  const x = props.x || window.innerWidth / 2
  const y = props.y || window.innerHeight / 2
  const list = []

  for (let index = 0; index < count; index += 1) {
    const angle = randomBetween(0, Math.PI * 2)
    const distance = randomBetween(70, 230)
    const size = randomBetween(10, 26)

    list.push({
      id: index,
      style: {
        left: `${x.toFixed(0)}px`,
        top: `${y.toFixed(0)}px`,
        fontSize: `${size.toFixed(0)}px`,
        '--dx': `${(Math.cos(angle) * distance).toFixed(0)}px`,
        '--dy': `${(Math.sin(angle) * distance).toFixed(0)}px`,
        animationDelay: `${randomBetween(0, 0.2).toFixed(2)}s`,
        animationDuration: `${randomBetween(1.4, 2).toFixed(2)}s`
      }
    })
  }

  stars.value = list
}

/**
 * XP6: Leuchtpartikel steigen von unten nach oben und wandern dabei seitlich
 * hin und her (wie aufsteigender Schnee/Sternenstaub).
 */
function buildParticles() {
  const count = Math.round(randomBetween(26, 40))
  const list = []

  for (let index = 0; index < count; index += 1) {
    const size = randomBetween(2, 6)

    list.push({
      id: index,
      style: {
        left: `${randomBetween(2, 98).toFixed(1)}%`,
        '--particle-size': `${size.toFixed(1)}px`,
        '--sway': `${randomBetween(-70, 70).toFixed(0)}px`,
        '--particle-alpha': randomBetween(0.5, 0.95).toFixed(2),
        animationDelay: `${randomBetween(0, 0.6).toFixed(2)}s`,
        animationDuration: `${randomBetween(2.4, 3.6).toFixed(2)}s`
      }
    })
  }

  particleList.value = list
}

watch(
  () => props.active,
  value => {
    if (value) {
      buildStars()

      if (props.particles) {
        buildParticles()
      }

      return
    }

    stars.value = []
    particleList.value = []
  },
  {immediate: true}
)
</script>

<style scoped>
.xp-burst {
  position: fixed;
  inset: 0;
  z-index: 1002;

  overflow: hidden;
  pointer-events: none;
}

.xp-burst--over-header:not(.xp-burst--within) {
  z-index: 9992;
}

.xp-burst--within {
  position: absolute;
  z-index: 3;
}

/* Sterne: vom Startpunkt nach außen, kurz auf- und wieder abzoomen. */
.xp-burst__star {
  position: absolute;

  color: currentColor;

  filter: drop-shadow(0 0 8px currentColor);

  transform: translate(-50%, -50%);

  animation-name: xp-star-burst;
  animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
  animation-fill-mode: both;
}

@keyframes xp-star-burst {
  0% {
    transform: translate(-50%, -50%) scale(0.2);
    opacity: 0;
  }

  18% {
    transform:
      translate(calc(-50% + (var(--dx) * 0.18)), calc(-50% + (var(--dy) * 0.18)))
      scale(1.15);
    opacity: 1;
  }

  70% {
    opacity: 0.8;
  }

  100% {
    transform: translate(calc(-50% + var(--dx)), calc(-50% + var(--dy))) scale(0.55);
    opacity: 0;
  }
}

/* XP6: Leuchtpartikel steigen unten auf und wandern seitlich hin und her. */
.xp-burst__particle {
  position: absolute;
  bottom: -16px;

  display: block;

  width: var(--particle-size, 4px);
  height: var(--particle-size, 4px);

  border-radius: 50%;

  background: currentColor;
  box-shadow:
    0 0 10px currentColor,
    0 0 22px currentColor;

  opacity: 0;

  animation-name: xp-particle-rise;
  animation-timing-function: linear;
  animation-fill-mode: both;
}

@keyframes xp-particle-rise {
  0% {
    transform: translate(0, 0);
    opacity: 0;
  }

  12% {
    opacity: var(--particle-alpha, 0.8);
  }

  25% {
    transform: translate(var(--sway, 0), -26vh);
  }

  50% {
    transform: translate(calc(var(--sway, 0px) * -0.7), -55vh);
  }

  75% {
    transform: translate(calc(var(--sway, 0px) * 1.1), -82vh);
    opacity: 0.8;
  }

  100% {
    transform: translate(0, -112vh);
    opacity: 0;
  }
}

/*
 * Vignette-Flash: 2,1 s gesamt – 0,3 s einblenden (14,29 %), 0,1 s halten
 * (bis 19,05 %), dann 1,7 s linear ausblenden.
 */
.xp-burst__flash {
  position: absolute;
  inset: 0;

  background: radial-gradient(
    ellipse 120% 100% at 50% 50%,
    transparent 32%,
    currentColor 100%
  );

  opacity: 0;

  animation: xp-burst-flash 2.1s linear both;
}

@keyframes xp-burst-flash {
  0% {
    opacity: 0;
  }

  14.29% {
    opacity: 0.85;
  }

  19.05% {
    opacity: 0.85;
  }

  100% {
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .xp-burst__star,
  .xp-burst__flash,
  .xp-burst__particle {
    animation: none;
    opacity: 0;
  }
}
</style>
