<!--
  Teleport-Overlay – „Swirl"-Portale für die Teleport-Animationen TP1–TP3.

  Varianten:
  • `swirl` (TP1): klassischer Wirbelwind. Drei leuchtende Spiralarme drehen
    im Uhrzeigersinn um einen pulsierenden Kern, ein Gegen-Echo dreht langsam
    rückwärts, Ringe und orbitierende Funken rahmen den Sog; kleine Motes
    werden auf einer Spiralbahn in das Zentrum gezogen.
  • `vortex` (TP2): schneller Doppelwirbel. Außen- und Innen-Spiralen drehen
    gegenläufig, gekreuzte Ellipsen-Ringe und rotierende Speed-Speichen
    verstärken den Hyper-Sog; dichte, schnelle Motes stürzen nach innen.
  • `rift` (TP3): ruhiger Dimensionsriss. Dunkler Ereignis-Ring mit goldenen
    Rand-Pulsen, langsam drehenden Spiralarmen, Sternenstaub auf weiten
    Umlaufbahnen und aufsteigenden Glut-Funken.

  Läuft global im Vollbild (oder innerhalb der Testbühne), bucht nichts und
  ist reine Optik. Der Elternteil steuert Dauer und Ausblenden.
-->
<template>
  <Teleport
    to="body"
    :disabled="within"
  >
    <Transition
      name="teleport-fade"
      appear
    >
      <div
        v-if="active"
        class="teleport-overlay"
        :class="[
          `teleport-overlay--${variant}`,
          {
            'teleport-overlay--within': within,
            'teleport-overlay--over-header': overHeader
          }
        ]"
        :style="{'--teleport-fade': `${fadeOut}ms`}"
        aria-hidden="true"
      >
        <div class="teleport-overlay__stage">
          <span class="teleport-overlay__ambient" />
          <span class="teleport-overlay__ambient teleport-overlay__ambient--far" />

          <!-- TP1: klassischer Wirbelwind -->
          <template v-if="variant === 'swirl'">
            <span class="teleport-overlay__halo" />
            <span class="teleport-overlay__ring teleport-overlay__ring--outer" />
            <span class="teleport-overlay__ring teleport-overlay__ring--inner" />

            <svg
              class="teleport-overlay__swirl teleport-overlay__swirl--main"
              viewBox="-100 -100 200 200"
            >
              <path
                v-for="arm in swirlArms"
                :key="arm.id"
                class="teleport-overlay__arm"
                :d="arm.d"
                :stroke-width="arm.width"
                :opacity="arm.opacity"
              />
            </svg>

            <svg
              class="teleport-overlay__swirl teleport-overlay__swirl--echo"
              viewBox="-100 -100 200 200"
            >
              <path
                v-for="arm in swirlEchoArms"
                :key="arm.id"
                class="teleport-overlay__arm"
                :d="arm.d"
                :stroke-width="arm.width"
                :opacity="arm.opacity"
              />
            </svg>

            <span class="teleport-overlay__core" />

            <span
              v-for="spark in swirlSparks"
              :key="spark.id"
              class="teleport-overlay__spark"
              :style="spark.style"
            />

            <span
              v-for="mote in swirlMotes"
              :key="mote.id"
              class="teleport-overlay__mote"
              :style="mote.style"
            />
          </template>

          <!-- TP2: gegenläufiger Doppelwirbel -->
          <template v-else-if="variant === 'vortex'">
            <span class="teleport-overlay__halo teleport-overlay__halo--vortex" />
            <span class="teleport-overlay__orbit teleport-overlay__orbit--a" />
            <span class="teleport-overlay__orbit teleport-overlay__orbit--b" />
            <span class="teleport-overlay__ring teleport-overlay__ring--outer" />
            <span class="teleport-overlay__ring teleport-overlay__ring--inner" />

            <svg
              class="teleport-overlay__swirl teleport-overlay__swirl--vortex-out"
              viewBox="-100 -100 200 200"
            >
              <path
                v-for="arm in vortexArmsOut"
                :key="arm.id"
                class="teleport-overlay__arm"
                :d="arm.d"
                :stroke-width="arm.width"
                :opacity="arm.opacity"
              />
            </svg>

            <svg
              class="teleport-overlay__swirl teleport-overlay__swirl--vortex-in"
              viewBox="-100 -100 200 200"
            >
              <path
                v-for="arm in vortexArmsIn"
                :key="arm.id"
                class="teleport-overlay__arm"
                :d="arm.d"
                :stroke-width="arm.width"
                :opacity="arm.opacity"
              />
            </svg>

            <div class="teleport-overlay__spokes">
              <span
                v-for="spoke in vortexSpokes"
                :key="spoke.id"
                class="teleport-overlay__spoke"
                :style="spoke.style"
              />
            </div>

            <span class="teleport-overlay__core teleport-overlay__core--vortex" />

            <span
              v-for="mote in vortexMotes"
              :key="mote.id"
              class="teleport-overlay__mote teleport-overlay__mote--vortex"
              :style="mote.style"
            />
          </template>

          <!-- TP3: Dimensionsriss -->
          <template v-else>
            <span class="teleport-overlay__halo teleport-overlay__halo--rift" />
            <span
              v-for="pulse in riftPulses"
              :key="pulse.id"
              class="teleport-overlay__pulse-ring"
              :style="pulse.style"
            />
            <span class="teleport-overlay__eclipse" />
            <span class="teleport-overlay__ring teleport-overlay__ring--iris" />
            <span class="teleport-overlay__ring teleport-overlay__ring--outer" />
            <span class="teleport-overlay__ring teleport-overlay__ring--inner" />

            <svg
              class="teleport-overlay__swirl teleport-overlay__swirl--rift-main"
              viewBox="-100 -100 200 200"
            >
              <path
                v-for="arm in riftArms"
                :key="arm.id"
                class="teleport-overlay__arm"
                :d="arm.d"
                :stroke-width="arm.width"
                :opacity="arm.opacity"
              />
            </svg>

            <svg
              class="teleport-overlay__swirl teleport-overlay__swirl--rift-echo"
              viewBox="-100 -100 200 200"
            >
              <path
                v-for="arm in riftArms"
                :key="arm.id"
                class="teleport-overlay__arm"
                :d="arm.d"
                :stroke-width="arm.width"
                :opacity="arm.opacity"
              />
            </svg>

            <span class="teleport-overlay__core teleport-overlay__core--rift" />

            <span
              v-for="ember in riftEmbers"
              :key="ember.id"
              class="teleport-overlay__ember"
              :style="ember.style"
            />

            <span
              v-for="dust in riftDust"
              :key="dust.id"
              class="teleport-overlay__dust"
              :style="dust.style"
            />
          </template>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import {ref, watch} from 'vue'

const props = defineProps({
  // true = Overlay sichtbar (Elternteil steuert die Sequenz).
  active: {type: Boolean, default: false},

  // 'swirl' = TP1, 'vortex' = TP2, 'rift' = TP3.
  variant: {type: String, default: 'swirl'},

  // true = im Container der Testbühne statt bildschirmfüllend.
  within: {type: Boolean, default: false},

  // true = Vollbild über dem Header (z-index 9992); false = darunter.
  overHeader: {type: Boolean, default: false},

  // Ausblenddauer in ms.
  fadeOut: {type: Number, default: 700}
})

const swirlArms = ref([])
const swirlEchoArms = ref([])
const swirlSparks = ref([])
const swirlMotes = ref([])

const vortexArmsIn = ref([])
const vortexArmsOut = ref([])
const vortexSpokes = ref([])
const vortexMotes = ref([])

const riftArms = ref([])
const riftDust = ref([])
const riftEmbers = ref([])
const riftPulses = ref([])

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
 * Zufälliger Eintrag aus einer Liste.
 *
 * @param {string[]} list
 * @returns {string}
 */
function pick(list) {
  return list[Math.floor(Math.random() * list.length)]
}

/**
 * Erzeugt einen Spiralpfad im 200×200-Raster (Mittelpunkt 0/0).
 * Der Radius läuft von `start` nach `end`, während der Winkel um
 * `turns` volle Umdrehungen weiterwandert – so entsteht ein echter Wirbel.
 *
 * @param {Object} options
 * @param {number} options.turns
 * @param {number} options.start
 * @param {number} options.end
 * @param {number} [options.phase]
 * @param {number} [options.steps]
 * @returns {string}
 */
function spiralPath({
  turns,
  start,
  end,
  phase = 0,
  steps = 76
}) {
  const points = []

  for (let index = 0; index <= steps; index += 1) {
    const progress = index / steps
    const angle = phase + progress * turns * Math.PI * 2
    const radius = start + (end - start) * progress
    const x = Math.cos(angle) * radius
    const y = Math.sin(angle) * radius

    points.push(`${index === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`)
  }

  return points.join(' ')
}

/**
 * Baut eine Gruppe gleichmäßig verteilter Spiralarme.
 *
 * @param {Object} config
 * @returns {{id: number, d: string, width: string, opacity: string}[]}
 */
function createArms({
  count,
  turnsMin,
  turnsMax,
  startMin,
  startMax,
  endMin,
  endMax,
  widthMin,
  widthMax,
  opacityMin,
  opacityMax
}) {
  const list = []

  for (let index = 0; index < count; index += 1) {
    const phase = (Math.PI * 2 * index) / count + randomBetween(-0.16, 0.16)

    list.push({
      id: index,
      d: spiralPath({
        turns: randomBetween(turnsMin, turnsMax),
        start: randomBetween(startMin, startMax),
        end: randomBetween(endMin, endMax),
        phase
      }),
      width: randomBetween(widthMin, widthMax).toFixed(2),
      opacity: randomBetween(opacityMin, opacityMax).toFixed(2)
    })
  }

  return list
}

/**
 * Motes, die auf einer Spiralbahn von außen in den Kern gesogen werden.
 * Alle Werte sind CSS-Variablen; die Keyframes `teleport-suck` nutzen sie.
 *
 * @param {Object} config
 * @returns {{id: number, style: Object}[]}
 */
function createMotes({
  count,
  radiusMin,
  radiusMax,
  turnMin,
  turnMax,
  durationMin,
  durationMax,
  sizeMin,
  sizeMax,
  colors
}) {
  const list = []

  for (let index = 0; index < count; index += 1) {
    const duration = randomBetween(durationMin, durationMax)

    list.push({
      id: index,
      style: {
        '--a': `${randomBetween(0, 360).toFixed(0)}deg`,
        '--r': randomBetween(radiusMin, radiusMax).toFixed(3),
        '--turn': `${randomBetween(turnMin, turnMax).toFixed(0)}deg`,
        '--dur': `${duration.toFixed(2)}s`,
        '--delay': `${(-randomBetween(0, duration)).toFixed(2)}s`,
        '--size': `${randomBetween(sizeMin, sizeMax).toFixed(1)}px`,
        '--op': randomBetween(0.55, 0.95).toFixed(2),
        '--mote-color': pick(colors)
      }
    })
  }

  return list
}

/**
 * Kreisende Punkte (Funken oder Sternenstaub) auf einer festen Umlaufbahn.
 *
 * @param {Object} config
 * @returns {{id: number, style: Object}[]}
 */
function createOrbiters({
  count,
  radiusMin,
  radiusMax,
  durationMin,
  durationMax,
  sizeMin,
  sizeMax,
  colors,
  twinkle = false
}) {
  const list = []

  for (let index = 0; index < count; index += 1) {
    const duration = randomBetween(durationMin, durationMax)

    list.push({
      id: index,
      style: {
        '--a': `${randomBetween(0, 360).toFixed(0)}deg`,
        '--r': randomBetween(radiusMin, radiusMax).toFixed(3),
        '--dur': `${duration.toFixed(2)}s`,
        '--delay': `${(-randomBetween(0, duration)).toFixed(2)}s`,
        '--size': `${randomBetween(sizeMin, sizeMax).toFixed(1)}px`,
        '--mote-color': pick(colors),
        ...(twinkle
          ? {'--twinkle': `${randomBetween(1.2, 3.4).toFixed(2)}s`}
          : {})
      }
    })
  }

  return list
}

/**
 * Radiale Speed-Speichen für den Hyper-Wirbel (TP2).
 *
 * @param {number} count
 * @returns {{id: number, style: Object}[]}
 */
function createSpokes(count) {
  const list = []

  for (let index = 0; index < count; index += 1) {
    list.push({
      id: index,
      style: {
        '--a': `${((360 / count) * index + randomBetween(-4, 4)).toFixed(1)}deg`,
        '--len': randomBetween(0.16, 0.44).toFixed(3),
        '--thick': `${randomBetween(1, 2.6).toFixed(1)}px`,
        '--op': randomBetween(0.22, 0.62).toFixed(2),
        '--flick': `${randomBetween(0.55, 1.5).toFixed(2)}s`,
        '--delay': `${(-randomBetween(0, 1.5)).toFixed(2)}s`
      }
    })
  }

  return list
}

/**
 * Aufsteigende Glut-Funken am Rand des Dimensionsrisses (TP3).
 *
 * @param {number} count
 * @returns {{id: number, style: Object}[]}
 */
function createEmbers(count) {
  const list = []

  for (let index = 0; index < count; index += 1) {
    const angle = randomBetween(0, Math.PI * 2)
    const radius = randomBetween(0.31, 0.47)
    const duration = randomBetween(3.2, 5.6)

    list.push({
      id: index,
      style: {
        '--x': `${(50 + Math.cos(angle) * radius * 100).toFixed(1)}%`,
        '--y': `${(50 + Math.sin(angle) * radius * 100).toFixed(1)}%`,
        '--size': `${randomBetween(1.8, 4.2).toFixed(1)}px`,
        '--rise': `${randomBetween(36, 96).toFixed(0)}px`,
        '--drift': `${randomBetween(-22, 22).toFixed(0)}px`,
        '--dur': `${duration.toFixed(2)}s`,
        '--delay': `${(-randomBetween(0, duration)).toFixed(2)}s`,
        '--op': randomBetween(0.55, 0.95).toFixed(2),
        '--mote-color': pick(['#fde68a', '#fbbf24', '#fff7ed', '#f9a8d4'])
      }
    })
  }

  return list
}

/**
 * Drei zeitlich versetzte, nach außen laufende Rand-Pulse (TP3).
 *
 * @returns {{id: number, style: Object}[]}
 */
function createPulses() {
  const duration = 2.8
  const colors = ['#fde68a', '#fbbf24', '#a78bfa']

  return colors.map((color, index) => ({
    id: index,
    style: {
      '--dur': `${duration}s`,
      '--delay': `${(-((duration / colors.length) * index)).toFixed(2)}s`,
      '--pulse-color': color
    }
  }))
}

/**
 * Baut die Bausteine der gewählten Variante. Die alten Arrays bleiben beim
 * Ausblenden stehen, damit die Transition den Wirbel sichtbar ausfaden lässt.
 */
function buildPortal() {
  if (props.variant === 'vortex') {
    vortexArmsOut.value = createArms({
      count: 3,
      turnsMin: 1.0,
      turnsMax: 1.3,
      startMin: 88,
      startMax: 96,
      endMin: 24,
      endMax: 34,
      widthMin: 3.0,
      widthMax: 5.2,
      opacityMin: 0.35,
      opacityMax: 0.6
    })
    vortexArmsIn.value = createArms({
      count: 4,
      turnsMin: 1.75,
      turnsMax: 2.1,
      startMin: 68,
      startMax: 76,
      endMin: 7,
      endMax: 12,
      widthMin: 1.6,
      widthMax: 3.2,
      opacityMin: 0.55,
      opacityMax: 0.9
    })
    vortexSpokes.value = createSpokes(20)
    vortexMotes.value = createMotes({
      count: 30,
      radiusMin: 0.3,
      radiusMax: 0.5,
      turnMin: 240,
      turnMax: 420,
      durationMin: 1.1,
      durationMax: 2.2,
      sizeMin: 2,
      sizeMax: 4.6,
      colors: ['#faf5ff', '#f0abfc', '#e879f9', '#c084fc', '#7dd3fc']
    })

    return
  }

  if (props.variant === 'rift') {
    riftArms.value = createArms({
      count: 2,
      turnsMin: 1.2,
      turnsMax: 1.45,
      startMin: 86,
      startMax: 92,
      endMin: 14,
      endMax: 20,
      widthMin: 1.0,
      widthMax: 1.9,
      opacityMin: 0.45,
      opacityMax: 0.75
    })
    riftDust.value = createOrbiters({
      count: 34,
      radiusMin: 0.3,
      radiusMax: 0.64,
      durationMin: 20,
      durationMax: 46,
      sizeMin: 1.2,
      sizeMax: 3.2,
      colors: ['#fff7ed', '#fde68a', '#fbbf24', '#c4b5fd', '#93c5fd'],
      twinkle: true
    })
    riftEmbers.value = createEmbers(12)
    riftPulses.value = createPulses()

    return
  }

  swirlArms.value = createArms({
    count: 3,
    turnsMin: 1.2,
    turnsMax: 1.5,
    startMin: 84,
    startMax: 92,
    endMin: 9,
    endMax: 15,
    widthMin: 2.2,
    widthMax: 4.2,
    opacityMin: 0.45,
    opacityMax: 0.8
  })
  swirlEchoArms.value = createArms({
    count: 2,
    turnsMin: 1.05,
    turnsMax: 1.35,
    startMin: 78,
    startMax: 88,
    endMin: 14,
    endMax: 22,
    widthMin: 1.2,
    widthMax: 2.4,
    opacityMin: 0.3,
    opacityMax: 0.55
  })
  swirlSparks.value = createOrbiters({
    count: 7,
    radiusMin: 0.47,
    radiusMax: 0.54,
    durationMin: 3.2,
    durationMax: 5.4,
    sizeMin: 2.4,
    sizeMax: 4.6,
    colors: ['#ecfeff', '#99f6e4', '#a5b4fc']
  })
  swirlMotes.value = createMotes({
    count: 24,
    radiusMin: 0.32,
    radiusMax: 0.5,
    turnMin: 200,
    turnMax: 330,
    durationMin: 1.6,
    durationMax: 3.0,
    sizeMin: 2,
    sizeMax: 5,
    colors: ['#ecfeff', '#99f6e4', '#5eead4', '#a5b4fc', '#c4b5fd']
  })
}

watch(
  () => [props.active, props.variant],
  ([active]) => {
    if (!active) {
      return
    }

    buildPortal()
  },
  {immediate: true}
)
</script>

<style scoped>
.teleport-overlay {
  position: fixed;
  inset: 0;
  z-index: 1002;

  overflow: hidden;
  pointer-events: none;

  --tp-a: #5eead4;
  --tp-b: #22d3ee;
  --tp-c: #6366f1;
  --tp-d: #a855f7;
  --tp-core: #f0fdfa;
  --tp-size: clamp(280px, 62vmin, 540px);

  transition: opacity var(--teleport-fade, 700ms) linear;
}

.teleport-overlay--within {
  position: absolute;
  z-index: 3;
}

.teleport-overlay--over-header:not(.teleport-overlay--within) {
  z-index: 9992;
}

.teleport-fade-enter-active {
  transition: opacity 320ms ease-out;
}

.teleport-fade-leave-active {
  transition: opacity var(--teleport-fade, 700ms) linear;
}

.teleport-fade-enter-from,
.teleport-fade-leave-to {
  opacity: 0;
}

/* Varianten-Paletten & Größen */
.teleport-overlay--swirl {
  --tp-a: #5eead4;
  --tp-b: #22d3ee;
  --tp-c: #6366f1;
  --tp-d: #a855f7;
  --tp-core: #f0fdfa;
  --tp-size: clamp(280px, 62vmin, 540px);
}

.teleport-overlay--vortex {
  --tp-a: #f0abfc;
  --tp-b: #c084fc;
  --tp-c: #818cf8;
  --tp-d: #38bdf8;
  --tp-core: #faf5ff;
  --tp-size: clamp(300px, 68vmin, 600px);
}

.teleport-overlay--rift {
  --tp-a: #fde68a;
  --tp-b: #fbbf24;
  --tp-c: #a78bfa;
  --tp-d: #38bdf8;
  --tp-core: #fff7ed;
  --tp-size: clamp(290px, 64vmin, 560px);
}

/* Portalfläche mittig; alle Kinder liegen relativ zu ihr. */
.teleport-overlay__stage {
  position: absolute;
  top: 50%;
  left: 50%;

  width: var(--tp-size);
  height: var(--tp-size);

  transform: translate(-50%, -50%);

  animation: teleport-stage-in 720ms cubic-bezier(0.18, 0.8, 0.24, 1) both;
}

.teleport-overlay--vortex .teleport-overlay__stage {
  animation-duration: 520ms;
}

.teleport-overlay--rift .teleport-overlay__stage {
  animation-duration: 920ms;
}

/* Weicher Farbsog um das Portal (zwei Ebenen für Tiefe). */
.teleport-overlay__ambient {
  position: absolute;
  inset: -26%;

  border-radius: 50%;

  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--tp-b) 32%, transparent) 0%,
    color-mix(in srgb, var(--tp-d) 16%, transparent) 38%,
    transparent 68%
  );

  filter: blur(12px);
  opacity: 0.75;

  animation: teleport-ambient 3.4s ease-in-out infinite;
}

.teleport-overlay__ambient--far {
  inset: -58%;

  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--tp-c) 18%, transparent) 0%,
    transparent 62%
  );

  filter: blur(22px);
  opacity: 0.55;

  animation-duration: 5.2s;
  animation-direction: alternate-reverse;
}

.teleport-overlay--vortex .teleport-overlay__ambient {
  animation-duration: 2.2s;
}

.teleport-overlay--vortex .teleport-overlay__ambient--far {
  animation-duration: 3.4s;
}

.teleport-overlay--rift .teleport-overlay__ambient {
  animation-duration: 4.2s;
}

.teleport-overlay--rift .teleport-overlay__ambient--far {
  animation-duration: 6.4s;
}

/* Heller Halo direkt im Portal. */
.teleport-overlay__halo {
  position: absolute;
  inset: -12%;

  border-radius: 50%;

  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--tp-core) 34%, transparent) 0%,
    color-mix(in srgb, var(--tp-b) 22%, transparent) 34%,
    transparent 66%
  );

  filter: blur(6px);

  animation: teleport-halo 3.2s ease-in-out infinite;
}

.teleport-overlay__halo--vortex {
  inset: -18%;

  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--tp-core) 40%, transparent) 0%,
    color-mix(in srgb, var(--tp-a) 26%, transparent) 32%,
    transparent 64%
  );

  animation-duration: 2s;
}

.teleport-overlay__halo--rift {
  inset: -8%;

  background: radial-gradient(
    circle,
    color-mix(in srgb, var(--tp-a) 28%, transparent) 0%,
    color-mix(in srgb, var(--tp-c) 18%, transparent) 42%,
    transparent 68%
  );

  animation-duration: 4s;
}

/* Rotierende Ringe per Conic-Gradient + Radialmaske. */
.teleport-overlay__ring {
  position: absolute;

  border-radius: 50%;

  background: conic-gradient(
    from 0deg,
    transparent 0deg,
    var(--tp-a) 34deg,
    transparent 82deg,
    var(--tp-c) 142deg,
    transparent 198deg,
    var(--tp-d) 254deg,
    transparent 318deg,
    var(--tp-a) 360deg
  );

  -webkit-mask-image: radial-gradient(
    circle closest-side,
    transparent calc(100% - var(--ring-thick, 4px)),
    #000 calc(100% - var(--ring-thick, 4px) + 1px)
  );
  mask-image: radial-gradient(
    circle closest-side,
    transparent calc(100% - var(--ring-thick, 4px)),
    #000 calc(100% - var(--ring-thick, 4px) + 1px)
  );

  filter: drop-shadow(0 0 6px color-mix(in srgb, var(--tp-b) 70%, transparent));

  animation: teleport-spin 7s linear infinite;
}

.teleport-overlay__ring--outer {
  inset: 0;
  --ring-thick: 4px;

  animation-duration: 7s;
}

.teleport-overlay__ring--inner {
  inset: 13%;
  --ring-thick: 2px;

  opacity: 0.75;

  animation-duration: 4.4s;
  animation-direction: reverse;
}

.teleport-overlay--vortex .teleport-overlay__ring--outer {
  --ring-thick: 5px;

  animation-duration: 3.4s;
}

.teleport-overlay--vortex .teleport-overlay__ring--inner {
  inset: 17%;
  --ring-thick: 2.5px;

  animation-duration: 2.1s;
}

.teleport-overlay--rift .teleport-overlay__ring--outer {
  inset: 2%;
  --ring-thick: 2px;

  opacity: 0.6;

  animation-duration: 14s;
  animation-direction: reverse;
}

.teleport-overlay--rift .teleport-overlay__ring--inner {
  inset: 20%;
  --ring-thick: 1.5px;

  opacity: 0.55;

  animation-duration: 9s;
}

.teleport-overlay--rift .teleport-overlay__ring--iris {
  inset: 5%;
  --ring-thick: 8px;

  background: conic-gradient(
    from 18deg,
    transparent 0deg,
    var(--tp-a) 16deg,
    transparent 36deg,
    var(--tp-a) 64deg,
    transparent 88deg,
    var(--tp-c) 122deg,
    transparent 146deg,
    var(--tp-b) 182deg,
    transparent 206deg,
    var(--tp-a) 244deg,
    transparent 270deg,
    var(--tp-c) 312deg,
    transparent 340deg,
    var(--tp-a) 360deg
  );

  animation-duration: 11s;
}

/* SVG-Spiralen */
.teleport-overlay__swirl {
  position: absolute;
  inset: 0;

  width: 100%;
  height: 100%;

  overflow: visible;
  fill: none;

  transform-origin: 50% 50%;
  will-change: transform;

  animation: teleport-spin 4.4s linear infinite;

  filter:
    drop-shadow(0 0 5px color-mix(in srgb, currentColor 80%, transparent))
    drop-shadow(0 0 16px color-mix(in srgb, var(--tp-b) 45%, transparent));
}

.teleport-overlay__arm {
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.teleport-overlay__swirl--main {
  color: var(--tp-a);

  animation-duration: 4.4s;
}

.teleport-overlay__swirl--echo {
  inset: 4%;

  color: var(--tp-d);
  opacity: 0.6;

  animation-duration: 7.6s;
  animation-direction: reverse;
}

.teleport-overlay__swirl--vortex-out {
  inset: -2%;

  color: var(--tp-a);
  opacity: 0.75;

  animation-duration: 5.4s;
  animation-direction: reverse;
}

.teleport-overlay__swirl--vortex-in {
  inset: 6%;

  color: var(--tp-b);

  animation-duration: 2.5s;

  filter:
    drop-shadow(0 0 5px color-mix(in srgb, var(--tp-core) 85%, transparent))
    drop-shadow(0 0 16px color-mix(in srgb, var(--tp-d) 55%, transparent));
}

.teleport-overlay__swirl--rift-main {
  color: var(--tp-a);
  opacity: 0.62;

  animation-duration: 9.5s;
}

.teleport-overlay__swirl--rift-echo {
  inset: 1%;

  color: var(--tp-c);
  opacity: 0.5;

  animation-duration: 15s;
  animation-direction: reverse;
}

.teleport-overlay__swirl--rift-echo .teleport-overlay__arm {
  stroke-dasharray: 2.2 5.5;
}

/* Leuchtkern */
.teleport-overlay__core {
  position: absolute;
  top: 50%;
  left: 50%;

  width: 18%;
  height: 18%;
  margin: -9% 0 0 -9%;

  border-radius: 50%;

  background: radial-gradient(
    circle,
    #ffffff 0%,
    var(--tp-core) 22%,
    var(--tp-b) 48%,
    transparent 72%
  );

  filter: blur(0.4px);

  box-shadow:
    0 0 24px var(--tp-b),
    0 0 70px color-mix(in srgb, var(--tp-d) 60%, transparent);

  animation: teleport-core-pulse 2.2s ease-in-out infinite;
}

.teleport-overlay__core--vortex {
  width: 15%;
  height: 15%;
  margin: -7.5% 0 0 -7.5%;

  box-shadow:
    0 0 22px var(--tp-a),
    0 0 58px var(--tp-b),
    0 0 110px color-mix(in srgb, var(--tp-d) 60%, transparent);

  animation-duration: 1.15s;
}

.teleport-overlay__core--rift {
  width: 9%;
  height: 9%;
  margin: -4.5% 0 0 -4.5%;

  box-shadow:
    0 0 18px var(--tp-a),
    0 0 46px var(--tp-b),
    0 0 92px color-mix(in srgb, var(--tp-c) 65%, transparent);

  animation-duration: 2.8s;
}

/* TP1: orbitierende Funken */
.teleport-overlay__spark {
  position: absolute;
  top: 50%;
  left: 50%;

  width: var(--size, 3px);
  height: var(--size, 3px);
  margin: calc(var(--size, 3px) / -2) 0 0 calc(var(--size, 3px) / -2);

  border-radius: 50%;

  background: var(--mote-color, var(--tp-core));
  box-shadow:
    0 0 6px var(--mote-color, var(--tp-b)),
    0 0 14px color-mix(in srgb, var(--mote-color, var(--tp-b)) 50%, transparent);

  opacity: 0.25;

  animation: teleport-orbit var(--dur, 4s) linear infinite;
  animation-delay: var(--delay, 0s);
  will-change: transform, opacity;
}

/* Motes, die in den Wirbel gesogen werden */
.teleport-overlay__mote {
  position: absolute;
  top: 50%;
  left: 50%;

  width: var(--size, 4px);
  height: var(--size, 4px);
  margin: calc(var(--size, 4px) / -2) 0 0 calc(var(--size, 4px) / -2);

  border-radius: 50%;

  background: var(--mote-color, var(--tp-core));
  box-shadow:
    0 0 calc(var(--size, 4px) * 2) var(--mote-color, var(--tp-b)),
    0 0 calc(var(--size, 4px) * 5) color-mix(in srgb, var(--mote-color, var(--tp-b)) 42%, transparent);

  opacity: 0;

  animation: teleport-suck var(--dur, 2.2s) cubic-bezier(0.28, 0.05, 0.4, 1) infinite;
  animation-delay: var(--delay, 0s);
  will-change: transform, opacity;
}

.teleport-overlay__mote--vortex {
  box-shadow:
    0 0 calc(var(--size, 4px) * 2) var(--mote-color, var(--tp-a)),
    0 0 calc(var(--size, 4px) * 6) color-mix(in srgb, var(--mote-color, var(--tp-a)) 55%, transparent);
}

/* TP2: gekreuzte Ellipsen-Bahnen */
.teleport-overlay__orbit {
  position: absolute;
  top: 50%;
  left: 50%;

  width: 102%;
  height: 34%;
  margin: -17% 0 0 -51%;

  border: 1.5px solid color-mix(in srgb, var(--tp-a) 72%, transparent);
  border-radius: 50%;

  box-shadow:
    0 0 12px color-mix(in srgb, var(--tp-a) 45%, transparent),
    inset 0 0 10px color-mix(in srgb, var(--tp-d) 30%, transparent);

  opacity: 0.7;

  animation: teleport-orbit-tilt 4.8s linear infinite;
  will-change: transform, opacity;
}

.teleport-overlay__orbit--a {
  --tilt: -28deg;

  animation-duration: 4.8s;
}

.teleport-overlay__orbit--b {
  --tilt: 62deg;

  width: 96%;
  height: 28%;
  margin: -14% 0 0 -48%;

  border-color: color-mix(in srgb, var(--tp-d) 72%, transparent);
  box-shadow:
    0 0 14px color-mix(in srgb, var(--tp-d) 48%, transparent),
    inset 0 0 10px color-mix(in srgb, var(--tp-b) 34%, transparent);

  animation-duration: 6.6s;
  animation-direction: reverse;
}

/* TP2: rotierende Speed-Speichen */
.teleport-overlay__spokes {
  position: absolute;
  inset: 0;

  animation: teleport-spin 4.2s linear infinite;
  will-change: transform;
}

.teleport-overlay__spoke {
  position: absolute;
  top: 50%;
  left: 50%;

  width: calc(var(--tp-size) * var(--len, 0.3));
  height: var(--thick, 1.5px);
  margin-top: calc(var(--thick, 1.5px) / -2);

  border-radius: 999px;

  background: linear-gradient(
    90deg,
    transparent 0%,
    var(--tp-a) 38%,
    var(--tp-core) 100%
  );

  filter: drop-shadow(0 0 4px var(--tp-b));

  opacity: var(--op, 0.4);

  transform-origin: 0 50%;
  transform: rotate(var(--a, 0deg)) translateX(calc(var(--tp-size) * 0.14));

  animation: teleport-spoke-flick var(--flick, 1s) ease-in-out infinite alternate;
  animation-delay: var(--delay, 0s);
}

/* TP3: dunkler Ereignis-Ring + Rand-Pulse */
.teleport-overlay__eclipse {
  position: absolute;
  top: 50%;
  left: 50%;

  width: 56%;
  height: 56%;
  margin: -28% 0 0 -28%;

  border-radius: 50%;

  background: radial-gradient(
    circle at 50% 46%,
    #080512 0%,
    #0f0a24 46%,
    #1e1150 64%,
    color-mix(in srgb, var(--tp-c) 55%, transparent) 77%,
    transparent 86%
  );

  box-shadow:
    inset 0 0 32px rgba(0, 0, 0, 0.92),
    0 0 40px color-mix(in srgb, var(--tp-c) 42%, transparent);

  animation: teleport-eclipse-pulse 3.2s ease-in-out infinite;
}

.teleport-overlay__pulse-ring {
  position: absolute;
  top: 50%;
  left: 50%;

  width: 58%;
  height: 58%;
  margin: -29% 0 0 -29%;

  border: 1.5px solid var(--pulse-color, var(--tp-a));
  border-radius: 50%;

  box-shadow: 0 0 14px color-mix(in srgb, var(--pulse-color, var(--tp-a)) 55%, transparent);

  opacity: 0;

  animation: teleport-ring-pulse var(--dur, 2.8s) cubic-bezier(0.2, 0.6, 0.3, 1) infinite;
  animation-delay: var(--delay, 0s);
  will-change: transform, opacity;
}

/* TP3: Sternenstaub auf weiten Umlaufbahnen */
.teleport-overlay__dust {
  position: absolute;
  top: 50%;
  left: 50%;

  width: var(--size, 2px);
  height: var(--size, 2px);
  margin: calc(var(--size, 2px) / -2) 0 0 calc(var(--size, 2px) / -2);

  border-radius: 50%;

  background: var(--mote-color, var(--tp-core));
  box-shadow: 0 0 calc(var(--size, 2px) * 3) var(--mote-color, var(--tp-a));

  opacity: 0.3;

  animation:
    teleport-orbit var(--dur, 30s) linear infinite,
    teleport-twinkle var(--twinkle, 2s) ease-in-out infinite alternate;
  animation-delay: var(--delay, 0s), var(--delay, 0s);
  will-change: transform, opacity;
}

/* TP3: aufsteigende Glut-Funken */
.teleport-overlay__ember {
  position: absolute;
  left: var(--x, 50%);
  top: var(--y, 50%);

  width: var(--size, 3px);
  height: var(--size, 3px);
  margin: calc(var(--size, 3px) / -2) 0 0 calc(var(--size, 3px) / -2);

  border-radius: 50%;

  background: var(--mote-color, var(--tp-a));
  box-shadow:
    0 0 6px var(--mote-color, var(--tp-a)),
    0 0 16px color-mix(in srgb, var(--mote-color, var(--tp-a)) 55%, transparent);

  opacity: 0;

  animation: teleport-ember var(--dur, 4s) ease-out infinite;
  animation-delay: var(--delay, 0s);
  will-change: transform, opacity;
}

/* Keyframes */
@keyframes teleport-spin {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}

@keyframes teleport-stage-in {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.68);
  }

  100% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }
}

@keyframes teleport-ambient {
  0%,
  100% {
    opacity: 0.5;
    transform: scale(0.94);
  }

  50% {
    opacity: 0.9;
    transform: scale(1.06);
  }
}

@keyframes teleport-halo {
  0%,
  100% {
    opacity: 0.55;
    transform: scale(0.96);
  }

  50% {
    opacity: 0.95;
    transform: scale(1.06);
  }
}

@keyframes teleport-core-pulse {
  0%,
  100% {
    opacity: 0.85;
    transform: scale(0.9);
  }

  50% {
    opacity: 1;
    transform: scale(1.12);
  }
}

@keyframes teleport-orbit {
  from {
    opacity: 0.25;
    transform: rotate(var(--a, 0deg)) translateX(calc(var(--tp-size) * var(--r, 0.45))) scale(0.82);
  }

  50% {
    opacity: 1;
    transform: rotate(calc(var(--a, 0deg) + 180deg)) translateX(calc(var(--tp-size) * var(--r, 0.45))) scale(1.08);
  }

  to {
    opacity: 0.25;
    transform: rotate(calc(var(--a, 0deg) + 360deg)) translateX(calc(var(--tp-size) * var(--r, 0.45))) scale(0.82);
  }
}

@keyframes teleport-orbit-tilt {
  from {
    opacity: 0.55;
    transform: rotate(var(--tilt, -28deg)) scaleY(0.92);
  }

  50% {
    opacity: 0.95;
  }

  to {
    opacity: 0.55;
    transform: rotate(calc(var(--tilt, -28deg) + 360deg)) scaleY(0.92);
  }
}

@keyframes teleport-suck {
  0% {
    opacity: 0;
    transform: rotate(var(--a, 0deg)) translateX(calc(var(--tp-size) * var(--r, 0.45))) scale(0.62);
  }

  14% {
    opacity: var(--op, 0.85);
  }

  72% {
    opacity: var(--op, 0.85);
  }

  100% {
    opacity: 0;
    transform: rotate(calc(var(--a, 0deg) + var(--turn, 240deg))) translateX(calc(var(--tp-size) * 0.02)) scale(0.12);
  }
}

@keyframes teleport-spoke-flick {
  from {
    opacity: calc(var(--op, 0.4) * 0.35);
  }

  to {
    opacity: var(--op, 0.4);
  }
}

@keyframes teleport-eclipse-pulse {
  0%,
  100% {
    opacity: 0.9;
    transform: scale(0.98);
  }

  50% {
    opacity: 1;
    transform: scale(1.03);
  }
}

@keyframes teleport-ring-pulse {
  0% {
    opacity: 0;
    transform: scale(0.55);
  }

  18% {
    opacity: 0.82;
  }

  100% {
    opacity: 0;
    transform: scale(1.78);
  }
}

@keyframes teleport-twinkle {
  from {
    opacity: 0.25;
  }

  to {
    opacity: 1;
  }
}

@keyframes teleport-ember {
  0% {
    opacity: 0;
    transform: translate(0, 0) scale(0.5);
  }

  18% {
    opacity: var(--op, 0.8);
  }

  100% {
    opacity: 0;
    transform: translate(var(--drift, 0px), calc(-1 * var(--rise, 60px))) scale(0.2);
  }
}

@media (prefers-reduced-motion: reduce) {
  .teleport-overlay__swirl,
  .teleport-overlay__ring,
  .teleport-overlay__spokes,
  .teleport-overlay__orbit,
  .teleport-overlay__spark,
  .teleport-overlay__mote,
  .teleport-overlay__dust,
  .teleport-overlay__ember,
  .teleport-overlay__pulse-ring {
    animation-duration: 18s !important;
  }
}
</style>
