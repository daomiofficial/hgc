<!--
  Streifen-Overlay – Teil der Belohnungs-Animationen (VG2–VG9).

  Level-Up-Referenz: In vielen Spielen ist ein Level-Up „aufsteigendes
  Licht" – eine Aura, die sich auflädt (z. B. Dragonball), oder Licht,
  das blitzschnell nach oben schießt. Ein Level-Up-Licht zum Himmel kann
  langsam/fließend (VG9) oder schnell/blitzartig (VG8) animiert werden;
  VG2–VG6 sind die Referenzen, VG7–VG9 kombinieren dieselben Layer neu.

  Erzeugt beim Aktivieren 30–50 frei positionierte Divs im mittleren
  20-%-Band der Fläche (x: 40–60 %, volle Höhe). Jeder Streifen ist
  1–20 px breit und 50–500 px hoch, Farbe kommt von außen.

  Liegt über der Vignette (z-index 1001), aber unter der Reward-Layer
  (9999). `within` verankert das Overlay im Container der Testbühne.
-->
<template>
  <Teleport
    to="body"
    :disabled="within"
  >
    <div
      v-if="visible"
      ref="overlayEl"
      class="streak-overlay"
      :class="{
        'streak-overlay--within': within,
        'streak-overlay--over-header': overHeader,
        'streak-overlay--ray': ray,
        'streak-overlay--faded': faded
      }"
      :style="{
        '--streak-color': color,
        '--streak-fade': `${fadeOut}ms`
      }"
      aria-hidden="true"
    >
      <span
        v-for="streak in streaks"
        :key="streak.id"
        class="streak-overlay__ray"
        :style="streak.style"
      >
        <span class="streak-overlay__bar"/>
      </span>
    </div>
  </Teleport>
</template>

<script setup>
import {nextTick, onBeforeUnmount, ref, watch} from 'vue'

const props = defineProps({
  // true = Overlay sichtbar (Elternteil steuert die Sequenz). Nur dann wird
  // die Sektion überhaupt gerendert – sonst keine Viewport-Last.
  active: {type: Boolean, default: false},

  // Streifenfarbe (z. B. die Level-Up-Farbe).
  color: {type: String, default: '#ffffff'},

  // true = im Container der Testbühne statt bildschirmfüllend.
  within: {type: Boolean, default: false},

  // true = Vollbild über dem Header (z-index 9991); false = darunter.
  overHeader: {type: Boolean, default: false},

  // Menge und Tempo je Design-Version.
  countMin: {type: Number, default: 30},
  countMax: {type: Number, default: 50},
  durationMin: {type: Number, default: 0.7},
  durationMax: {type: Number, default: 4.2},

  // true = Lichtstrahlen-Look (Gradient, Glow, Boden-Schein).
  ray: {type: Boolean, default: false},

  // true = Aufbau-Kurve: Start/Ende garantiert außerhalb des Containers,
  // erst wenige langsame Strahlen, dann immer mehr und schneller.
  ramp: {type: Boolean, default: false},

  // Waagerechtes Band in Prozent (Startwerte 40–60 %, VG5 nutzt 30–70 %).
  bandMin: {type: Number, default: 40},
  bandMax: {type: Number, default: 60},

  // Ausblenddauer in ms (0 = sofort weg). VG5 fade 2 s ab Sekunde 3.
  fadeOut: {type: Number, default: 0},

  // Gesamtdauer der Start-Fenster (ramp). VG5-Sparkle nutzt 5000 ms.
  totalMs: {type: Number, default: 10000},

  // true = jeder Streifen endet garantiert oberhalb des Containers
  // (kein Div bleibt am oberen Rand stehen).
  clearEnd: {type: Boolean, default: false}
})

const streaks = ref([])
const overlayEl = ref(null)

// Sichtbarkeit getrennt von `active`, damit ein Fade-out laufen kann.
const visible = ref(false)
const faded = ref(false)
let fadeTimer = null

// Start-Fenster für den Aufbau: Anteile verdoppeln sich zum Ende hin,
// je Fenster gleich lang — 3,125 % / 6,25 % / 12,5 % / 25 % / 50 % = 100 %.
const RAMP_SHARES = [0.03125, 0.0625, 0.125, 0.25, 0.5]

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
 * Baut die Streifen. Zwei Profile:
 * - Standard (VG2/VG3): zufälliger Start unterhalb, freie Dauer.
 * - `ramp` (VG4): Start 2000–4000 px unter der Unterkante, Ende 2000–4000 px
 *   über der Oberkante, Aufstieg 0,3–1,3 s und Startzeiten nach Anteilen
 *   (3,125 % / 6,25 % / 12,5 % / 25 % / 50 %) über `totalMs`.
 */
async function buildStreaks() {
  const count = Math.round(
    randomBetween(props.countMin, props.countMax)
  )

  if (props.ramp) {
    await nextTick()
  }

  const hostHeight = overlayEl.value?.clientHeight || window.innerHeight
  const list = []

  // Grenzen der Start-Fenster (Index-basiert, letzte Gruppe bekommt den Rest).
  // Die Zeitfenster verteilen sich gleichmäßig über `totalMs`.
  const windowEnds = []
  const windowRanges = []
  let boundary = 0
  let timeCursor = 0

  RAMP_SHARES.forEach((share, windowIndex) => {
    boundary = windowIndex === RAMP_SHARES.length - 1
      ? count
      : Math.min(count, boundary + Math.round(count * share))

    windowEnds.push(boundary)
    windowRanges.push({
      from: timeCursor * props.totalMs,
      to: (timeCursor + share) * props.totalMs
    })
    timeCursor += share
  })

  // Index → Start-Fenster.
  const windowForIndex = index => windowRanges[
    Math.max(0, windowEnds.findIndex(end => index < end))
  ] ?? windowRanges[windowRanges.length - 1]

  for (let index = 0; index < count; index += 1) {
    const width = props.ray
      ? randomBetween(0.1, 12)
      : randomBetween(1, 20)
    const height = randomBetween(50, 500)
    const left = randomBetween(props.bandMin, props.bandMax)
    const opacity = randomBetween(0.12, 0.5)
    const glow = randomBetween(0.5, 1)

    let startY = randomBetween(2000, 4000)
    let travel = randomBetween(-6000, -4000)
    let duration = randomBetween(props.durationMin, props.durationMax)
    let delay = 0

    if (props.ramp) {
      // Start 2000–4000 px unter der Unterkante …
      startY = hostHeight + randomBetween(2000, 4000)

      // … Ende 2000–4000 px über der Oberkante.
      const clearance = randomBetween(2000, 4000)
      const endY = -(clearance + height)

      travel = endY - startY

      // Schneller Aufstieg: 0,3–1,3 s pro Strahl.
      duration = randomBetween(0.3, 1.3)

      // Startzeit nach Anteilen: 10 % / 20 % / 30 % / 40 %.
      const window = windowForIndex(index)

      delay = randomBetween(window.from, window.to)
    } else if (props.clearEnd) {
      // Nur das Ende korrigieren: Start bleibt wie gehabt, der Weg wird so
      // verlängert, dass der Streifen oberhalb des Containers austritt.
      const clearance = randomBetween(300, 800)
      const endY = -(clearance + height)

      travel = endY - startY
    }

    list.push({
      id: `${index}-${Math.round(left * 100)}`,
      style: {
        left: `${left.toFixed(2)}%`,
        top: `${startY.toFixed(0)}px`,
        width: `${width.toFixed(1)}px`,
        height: `${height.toFixed(1)}px`,
        opacity: opacity.toFixed(2),
        '--streak-travel': `${travel.toFixed(0)}px`,
        '--streak-glow': glow.toFixed(2),
        animationDuration: `${duration.toFixed(2)}s`,
        animationDelay: `${delay.toFixed(0)}ms`
      }
    })
  }

  streaks.value = list
}

watch(
  () => props.active,
  value => {
    clearTimeout(fadeTimer)

    if (value) {
      faded.value = false
      visible.value = true
      buildStreaks()

      return
    }

    if (!visible.value) {
      return
    }

    if (props.fadeOut > 0) {
      faded.value = true
      fadeTimer = setTimeout(() => {
        visible.value = false
        faded.value = false
        streaks.value = []
      }, props.fadeOut)

      return
    }

    visible.value = false
    streaks.value = []
  },
  {immediate: true}
)

onBeforeUnmount(() => {
  clearTimeout(fadeTimer)
})
</script>

<style scoped>
.streak-overlay {
  position: fixed;
  inset: 0;
  z-index: 1001;

  /* Kein Clipping hier: die Streifen starten bis +4000 px unterhalb.
     Begrenzt wird erst vom Container (Testbühne). */
  overflow: visible;
  pointer-events: none;

  /* Weich einblenden, damit die Strahlen nicht hart aufploppen. */
  animation: streak-overlay-in 240ms ease-out;

  transition: opacity var(--streak-fade, 0ms) linear;
}

@keyframes streak-overlay-in {
  from {
    opacity: 0;
  }

  to {
    opacity: 1;
  }
}

.streak-overlay--faded {
  opacity: 0;
}

/* Testbühne: im Container statt bildschirmfüllend. */
.streak-overlay--within {
  position: absolute;
  z-index: 3;
}

.streak-overlay--over-header:not(.streak-overlay--within) {
  z-index: 9991;
}

.streak-overlay__ray {
  position: absolute;

  display: block;

  animation-name: streak-drift;
  animation-timing-function: linear;
  animation-fill-mode: forwards;
  animation-iteration-count: 1;
}

.streak-overlay__bar {
  display: block;

  width: 100%;
  height: 100%;

  border-radius: 1px;

  background: var(--streak-color);
}

/* Aufstieg: jeder Streifen steigt seine eigene Distanz nach oben. */
@keyframes streak-drift {
  from {
    transform: translateY(0);
  }

  to {
    transform: translateY(var(--streak-travel, -4000px));
  }
}

@media (prefers-reduced-motion: reduce) {
  .streak-overlay {
    animation: none;
  }

  .streak-overlay__bar {
    animation: none;
  }
}

/*
 * Lichtstrahlen (VG3/VG4): oben spitz zulaufend (Pfeil-/Flammenform),
 * weiche Kanten über Blur, Glow je Strahl (50–100 %).
 */
.streak-overlay--ray .streak-overlay__ray {
  /* Weiche Kanten + Glow, der der Strahlform folgt (Filter auf dem Wrapper,
     damit `clip-path` das Kind formt und der Glow nicht mitgeschnitten wird). */
  filter:
    blur(0.5px)
    drop-shadow(0 0 calc(8px * var(--streak-glow, 1)) rgba(255, 240, 200, 0.55));
}

.streak-overlay--ray .streak-overlay__bar {
  border-radius: 0;

  /* Spitz oben, breit unten. */
  clip-path: polygon(50% 0%, 100% 100%, 0% 100%);

  background: linear-gradient(
    to top,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 250, 235, 0.55) 55%,
    rgba(255, 255, 255, 0.95) 100%
  );
}

.streak-overlay--ray::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;

  height: 22%;

  background: radial-gradient(
    50% 100% at 50% 100%,
    rgba(255, 214, 140, 0.28) 0%,
    transparent 70%
  );

  pointer-events: none;
}
</style>
