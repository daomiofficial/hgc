<!--
  Heal-Overlay – Teil der Belohnungs-Animationen (Design-Test HE1–HE7).

  Varianten:
  • `neon` (HE1): sanft fallende, leuchtende Heilungs-Sporen (ohne Linienfäden).
  • `neon-aqua` (HE1+2): HE1 + HE2 kombiniert – nur Partikel (Neon-Grün und
    Wasser-Grün gleichzeitig).
  • `aqua-motes` (HE2): nur die fallenden Partikel (Sporen) in Wasser-Grün
    – ohne Bänder.
  • `aqua` (HE2-2): weiche `skew`-Bänder, blasses Wasser-Grün, starker Blur.
  • `aqua-grow` (HE2-3): Bänder werden beim Fallen länger/breiter.
  • `aqua-rays` (HE2-4): Kopie von HE2-2; Bänder bleiben an der oberen
    Bildschirmkante verankert, werden nach unten länger und richten sich
    langsam fast vertikal aus (nur minimal randomisiert).
  • `aqua-rays-long` (HE2-5): Kopie von HE2-4, komplett langsamer/länger
    gezogen (Bänder und Sporen mit ~1,9-facher Laufzeit und Delay).
  • `aqua-rays-long-glow` (HE2-6): Kopie von HE2-5, zusätzlich wächst pro
    Lichtstrahl ein eigener Glow mit (wie HE2-3).
  • `breathe` (HE3): Atemlicht, mint, aufsteigende Fäden + atmender Kern.
  • `breathe-fade` (HE3-2): HE3-Kopie; Linien sind im Kern gesättigt und
    laufen nach außen in dunkles, transparenteres Grün aus (Radialmaske am
    SVG, Übergang etwa auf Höhe des inneren Glows).
  • `neon-flex` (HE4): HE1, Linien verbiegen sich asynchron.
  • `dawn` (HE5): Sonnenaufgang, warme Lichtschäfte steigen von unten.
  • `well` (HE6): Quelle, konzentrische Ringe breiten sich aus.
  • `well-bloom` (HE6-2): Quellblüte, versetzte weiche Ringe, wandernder
    Glanz und aufsteigende Lichtsporen (Mint → Gold).
  • `pulse` (HE7): Herzlicht, weicher Doppelpuls mit Beat-Ringen.

  Richtung HE1–HE4: oben nach unten (HE3 aufsteigend). HE5–HE7 steigen.
  Standard einmalig, kein Reset; mit `loop` (aktive Buffs) endlos.
  Nur bei `active` gerendert, immer über der Vignette.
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
          {
            'heal-overlay--within': within,
            'heal-overlay--over-header': overHeader,
            'heal-overlay--loop': loop
          }
        ]"
        :style="{'--heal-fade': `${fadeOut}ms`}"
        aria-hidden="true"
      >
        <svg
          v-if="variant === 'neon-flex' || variant === 'breathe' || variant === 'breathe-fade'"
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
          v-if="variant === 'breathe' || variant === 'breathe-fade'"
          class="heal-overlay__orb"
        />

        <template v-if="['aqua', 'aqua-grow', 'aqua-rays', 'aqua-rays-long', 'aqua-rays-long-glow'].includes(variant)">
          <span
            v-for="band in bands"
            :key="band.id"
            class="heal-overlay__band"
            :style="band.style"
          />
        </template>

        <!-- HE5 „Sonnenaufgang": warmer Horizont + aufsteigende Lichtschäfte. -->
        <template v-if="variant === 'dawn'">
          <span class="heal-overlay__dawn-glow" />

          <span
            v-for="shaft in shafts"
            :key="shaft.id"
            class="heal-overlay__shaft"
            :style="shaft.style"
          />
        </template>

        <!-- HE6 „Quelle" + Ableger: Kern + nach außen laufende Ringe. -->
        <template v-if="['well', 'well-bloom'].includes(variant)">
          <span
            v-if="variant === 'well-bloom'"
            class="heal-overlay__bloom-glow"
          />
          <span class="heal-overlay__well-core" />

          <span
            v-for="ring in rings"
            :key="ring.id"
            class="heal-overlay__ring"
            :style="ring.style"
          />
        </template>

        <!-- HE7 „Herzlicht": Doppelpuls-Kern + Beat-Ringe. -->
        <template v-if="variant === 'pulse'">
          <span class="heal-overlay__heart" />

          <span
            v-for="beat in beats"
            :key="beat.id"
            class="heal-overlay__beat"
            :style="beat.style"
          />
        </template>

        <!-- HE1+2: beide Partikel-Systeme parallel, jeweils 1:1 wie HE1/HE2. -->
        <template v-if="variant === 'neon-aqua'">
          <div class="heal-overlay__layer heal-overlay__layer--neon">
            <span
              v-for="mote in neonMotes"
              :key="mote.id"
              class="heal-overlay__mote"
              :style="mote.style"
            />
          </div>
          <div class="heal-overlay__layer heal-overlay__layer--aqua">
            <span
              v-for="mote in aquaMotes"
              :key="mote.id"
              class="heal-overlay__mote"
              :style="mote.style"
            />
          </div>
        </template>

        <template v-else>
          <span
            v-for="mote in motes"
            :key="mote.id"
            class="heal-overlay__mote"
            :style="mote.style"
          />
        </template>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import {ref, watch} from 'vue'

const props = defineProps({
  // true = Overlay sichtbar (Elternteil steuert die Sequenz).
  active: {type: Boolean, default: false},

  // 'neon' = HE1 (kräftig, fallende Sporen), 'neon-aqua' = HE1+2 (HE1 + HE2
  // als gemischte Partikel), 'aqua-motes' = HE2 (nur fallende Partikel, ohne Bänder), 'aqua' = HE2-2 (blass, Skew-Bänder),
  // 'breathe' = HE3 (Atemlicht), 'neon-flex' = HE4 (HE1 + verbiegende Linien),
  // 'aqua-grow' = HE2-3 (Bänder werden beim Fallen länger und breiter),
  // 'aqua-rays' = HE2-4 (Kopie von HE2-2: oben verankerte, länger werdende
  // Lichtstrahlen, die sich am Ende fast vertikal ausrichten),
  // 'aqua-rays-long' = HE2-5 (Kopie von HE2-4 mit ~1,9-fach gestreckter Zeit),
  // 'aqua-rays-long-glow' = HE2-6 (HE2-5 + Glow pro Lichtstrahl wie HE2-3),
  // 'dawn' = HE5 (Sonnenaufgang), 'well' = HE6 (Quelle/Ringe),
  // 'well-bloom' = HE6-2 (Quellblüte),
  // 'pulse' = HE7 (Herzlicht/Doppelpuls), 'breathe-fade' = HE3-2 (HE3 mit
  // gesättigtem Kern und transparentem, dunklem Grün nach außen).
  variant: {type: String, default: 'neon'},

  // true = Endlos-Loop (aktiver Heilungs-Buff); false = einmalige Szene
  // (Design-Test, Eintrags-Feedback).
  loop: {type: Boolean, default: false},

  // true = im Container der Testbühne statt bildschirmfüllend.
  within: {type: Boolean, default: false},

  // true = Vollbild über dem Header (z-index 9991); false = darunter.
  overHeader: {type: Boolean, default: false},

  // Ausblenddauer in ms.
  fadeOut: {type: Number, default: 1000}
})

const lines = ref([])
const bands = ref([])
const motes = ref([])
// HE1+2: zwei getrennte Partikel-Systeme (HE1 und HE2) laufen parallel.
const neonMotes = ref([])
const aquaMotes = ref([])
// HE5–HE7: eigene Bausteine je Szene.
const shafts = ref([])
const rings = ref([])
const beats = ref([])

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
  const isBreath = props.variant === 'breathe' || props.variant === 'breathe-fade'
  const isFade = props.variant === 'breathe-fade'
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

    if (isFade) {
      // Innen (hinter dem Glow) gesättigtes Mint, nach außen dunkles Grün,
      // das zusätzlich transparenter wird. Die Radialmaske am SVG blendet
      // den Rest weich auf Höhe des inneren Glows aus.
      const distance = Math.abs(x - 50) / 50
      const fade = Math.min(1, Math.max(0, (distance - 0.1) / 0.62))
      const inner = [125, 255, 196]
      const outer = [16, 72, 50]
      const rgb = inner.map((channel, channelIndex) => (
        Math.round(channel + (outer[channelIndex] - channel) * fade)
      ))

      style.color = `rgb(${rgb.join(', ')})`
      style.opacity = (opacity * (1 - 0.45 * fade)).toFixed(2)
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
  const isLongRays = ['aqua-rays-long', 'aqua-rays-long-glow'].includes(props.variant)
  const hasStripeGlow = isGrow || props.variant === 'aqua-rays-long-glow'
  const isRays = props.variant === 'aqua-rays' || isLongRays
  // HE2-5/HE2-6: gleiche Lichtstrahlen wie HE2-4, nur die Zeitachse ist länger.
  const rayTimeScale = isLongRays ? 1.9 : 1
  const count = Math.round(randomBetween(26, 40))
  const list = []

  for (let index = 0; index < count; index += 1) {
    const width = randomBetween(4, 26)
    const height = randomBetween(
      isRays ? 38 : 18,
      isRays ? 72 : 60
    )
    const left = randomBetween(0, 100)
    const skew = randomBetween(-6, 6)
    const duration = (isRays
      ? randomBetween(5.5, 8)
      : randomBetween(4, 8)) * (isRays ? rayTimeScale : 1)
    const delay = randomBetween(0, 1.6) * (isRays ? rayTimeScale : 1)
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

    if (isRays) {
      // HE2-4/HE2-5: oben hinter der Bildschirmkante verankert; nur nach unten
      // wachsend (scaleY mit transform-origin top), Drehung endet nahe 0°.
      const endSkew = randomBetween(-0.6, 0.6)
      const startScale = randomBetween(0.22, 0.42)
      const endScale = randomBetween(1.15, 1.55)
      const midScale = startScale + (endScale - startScale) * 0.55

      style.top = `${(-randomBetween(10, 22)).toFixed(1)}%`
      style['--band-end-skew'] = `${endSkew.toFixed(2)}deg`
      style['--band-mid-skew'] = `${(skew * 0.55).toFixed(2)}deg`
      style['--band-start-scale'] = startScale.toFixed(3)
      style['--band-mid-scale'] = midScale.toFixed(3)
      style['--band-end-scale'] = endScale.toFixed(3)
    }

    if (hasStripeGlow) {
      // Glow-Ziel je Band: manche bleiben leise (bis 30 %), andere bis 200 %.
      const glowMax = randomBetween(0.3, 2)
      const glowScale = 1 + Math.max(0, glowMax - 1) * 0.6

      style['--glow-max'] = glowMax.toFixed(2)
      style['--glow-scale'] = glowScale.toFixed(2)
      style['--glow-duration'] = `${duration.toFixed(2)}s`
      style['--glow-delay'] = `${delay.toFixed(2)}s`
    }

    list.push({id: `band-${index}`, style})
  }

  bands.value = list
}

/**
 * HE5 „Sonnenaufgang": warme, senkrechte Lichtschäfte steigen von unten auf.
 */
function buildShafts() {
  const count = Math.round(randomBetween(9, 14))
  const list = []

  for (let index = 0; index < count; index += 1) {
    const opacity = randomBetween(0.25, 0.75)

    list.push({
      id: `shaft-${index}`,
      style: {
        left: `${randomBetween(1, 97).toFixed(1)}%`,
        width: `${randomBetween(8, 40).toFixed(0)}px`,
        height: `${randomBetween(35, 92).toFixed(0)}%`,
        opacity: opacity.toFixed(2),
        '--shaft-skew': `${randomBetween(-4, 4).toFixed(1)}deg`,
        '--shaft-duration': `${randomBetween(5, 9).toFixed(2)}s`,
        '--shaft-delay': `${randomBetween(0, 2.6).toFixed(2)}s`,
        '--shaft-opacity': opacity.toFixed(2)
      }
    })
  }

  shafts.value = list
}

/**
 * HE6 „Quelle": konzentrische Ringe laufen langsam aus der Mitte nach außen.
 * HE6-2 (`well-bloom`): mehr, dünnere Ringe mit gleichmäßigem Versatz.
 */
function buildRings() {
  const isBloom = props.variant === 'well-bloom'
  const count = Math.round(isBloom ? randomBetween(9, 12) : randomBetween(7, 10))
  const list = []

  for (let index = 0; index < count; index += 1) {
    const style = isBloom
      ? {
          '--ring-size': `${randomBetween(30, 66).toFixed(0)}vmin`,
          '--ring-stroke': `${randomBetween(0.8, 1.8).toFixed(1)}px`,
          '--ring-scale': randomBetween(1.8, 2.8).toFixed(2),
          '--ring-opacity': randomBetween(0.25, 0.55).toFixed(2),
          animationDuration: `${randomBetween(5, 7.2).toFixed(2)}s`,
          animationDelay: `${(index * randomBetween(0.32, 0.5) + randomBetween(0, 0.25)).toFixed(2)}s`
        }
      : {
          '--ring-size': `${randomBetween(34, 68).toFixed(0)}vmin`,
          '--ring-stroke': `${randomBetween(1, 2.4).toFixed(1)}px`,
          '--ring-scale': randomBetween(1.7, 2.6).toFixed(2),
          '--ring-opacity': randomBetween(0.3, 0.65).toFixed(2),
          animationDuration: `${randomBetween(4.2, 6.5).toFixed(2)}s`,
          animationDelay: `${randomBetween(0, 2.8).toFixed(2)}s`
        }

    list.push({
      id: `ring-${index}`,
      style
    })
  }

  rings.value = list
}

/**
 * HE7 „Herzlicht": Ringe im Takt des Doppelpulses, leicht versetzt.
 */
function buildBeats() {
  const count = Math.round(randomBetween(4, 6))
  const list = []

  for (let index = 0; index < count; index += 1) {
    list.push({
      id: `beat-${index}`,
      style: {
        '--beat-size': `${randomBetween(20, 40).toFixed(0)}vmin`,
        animationDuration: '2.2s',
        animationDelay: `${(index * 0.55).toFixed(2)}s`
      }
    })
  }

  beats.value = list
}

/**
 * Kleine Lichtsporen – langsam sinkende Punkte.
 * Baut eine Gruppe Sporen mit den Parametern der jeweiligen Basis-Variante.
 */
function createMoteGroup(isBreath, idPrefix = 'mote') {
  const count = Math.round(
    isBreath ? randomBetween(10, 18) : randomBetween(18, 30)
  )
  // HE2-5/HE2-6: Sporen wie HE2-4, nur langsamer (gleiche 1,9-fache Zeitstreckung).
  const timeScale = ['aqua-rays-long', 'aqua-rays-long-glow'].includes(props.variant)
    ? 1.9
    : 1
  const list = []

  for (let index = 0; index < count; index += 1) {
    const size = randomBetween(1.5, isBreath ? 3.5 : 5)
    const duration = (isBreath
      ? randomBetween(6, 11)
      : randomBetween(3, 7)) * timeScale
    const delay = randomBetween(0, isBreath ? 2.8 : 1.8) * timeScale
    const drift = randomBetween(-18, 18)

    list.push({
      id: `${idPrefix}-${index}`,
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

  return list
}

function buildMotes() {
  if (props.variant === 'neon-aqua') {
    // HE1+2: HE1 und HE2 getrennt aufbauen (eigene Layer/Farben/Systeme),
    // beide laufen gleichzeitig mit identischen Regeln wie ihre Basis.
    neonMotes.value = createMoteGroup(false, 'mote-neon')
    aquaMotes.value = createMoteGroup(false, 'mote-aqua')

    return
  }

  neonMotes.value = []
  aquaMotes.value = []

  // Atemlicht + Quellblüte: weniger, weiche, langsame Sporen.
  const isBreath = ['breathe', 'well-bloom'].includes(props.variant)

  motes.value = createMoteGroup(isBreath)
}

watch(
  () => props.active,
  value => {
    if (!value) {
      // Arrays bewusst stehen lassen: Das Overlay blendet per Transition aus,
      // die Kinder müssen dafür bis zum Ende sichtbar bleiben.
      return
    }

    if (props.variant === 'neon') {
      // HE1: nur fallende Heilungs-Sporen, keine vertikalen Linienfäden.
      lines.value = []
    } else {
      buildLines()
    }

    if (props.variant === 'aqua-motes') {
      // HE2: nur Partikel, keine Bänder.
      bands.value = []
    } else {
      buildBands()
    }

    buildMotes()

    if (props.variant === 'dawn') {
      buildShafts()
    }

    if (['well', 'well-bloom'].includes(props.variant)) {
      buildRings()
    }

    if (props.variant === 'pulse') {
      buildBeats()
    }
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

.heal-overlay--over-header:not(.heal-overlay--within) {
  z-index: 9991;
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

.heal-overlay--neon-flex .heal-overlay__flow {
  animation-name: heal-path-fall;
  animation-timing-function: linear;
  animation-fill-mode: both;
}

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

.heal-overlay--breathe .heal-overlay__flow,
.heal-overlay--breathe-fade .heal-overlay__flow {
  animation-name: heal-path-rise;
  animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  animation-fill-mode: both;
}

.heal-overlay--breathe .heal-overlay__path,
.heal-overlay--breathe-fade .heal-overlay__path {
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

/* HE3-2: gleiche Atemform, aber über dem Glow gesättigt und außen dunkel. */
.heal-overlay--breathe-fade {
  color: #a7f3d0;
}

/*
 * Radialmaske: Innen (Höhe des Glows) volle Deckkraft, außen dunkel und
 * transparenter. Der Radius orientiert sich am inneren Glow (56vmin).
 */
.heal-overlay--breathe-fade .heal-overlay__svg {
  mask-image: radial-gradient(
    circle 34vmin at 50% 52%,
    #000 0%,
    #000 55%,
    rgba(0, 0, 0, 0.35) 80%,
    rgba(0, 0, 0, 0.12) 100%
  );
  -webkit-mask-image: radial-gradient(
    circle 34vmin at 50% 52%,
    #000 0%,
    #000 55%,
    rgba(0, 0, 0, 0.35) 80%,
    rgba(0, 0, 0, 0.12) 100%
  );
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

/* ── HE2-2: Wasser-Grün, Skew-Bänder ────────────────────────── */
.heal-overlay--aqua .heal-overlay__band,
.heal-overlay--aqua-rays .heal-overlay__band,
.heal-overlay--aqua-rays-long .heal-overlay__band,
.heal-overlay--aqua-rays-long-glow .heal-overlay__band {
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

  animation-fill-mode: both;
}

.heal-overlay--aqua .heal-overlay__band {
  transform: skewX(var(--band-skew, 0deg));

  animation-name: heal-band-fall;
  animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
}

/* HE2-4: oben verankerte Lichtstrahlen, die nach unten länger werden und
   sich langsam fast vertikal ausrichten (kein Überdrehen in Gegenrichtung). */
.heal-overlay--aqua-rays .heal-overlay__band,
.heal-overlay--aqua-rays-long .heal-overlay__band,
.heal-overlay--aqua-rays-long-glow .heal-overlay__band {
  top: var(--band-top, -16%);

  transform-origin: top center;
  transform: scaleY(var(--band-start-scale, 0.3)) skewX(var(--band-skew, 0deg));

  animation-name: heal-band-ray;
  animation-timing-function: cubic-bezier(0.22, 0.61, 0.36, 1);
}

/* HE2-6: sanfter ease-in-out-Einstieg wie HE2-2. */
.heal-overlay--aqua-rays-long-glow .heal-overlay__band {
  animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
}

/* HE2-3: dünn starten, beim Fallen länger und etwas breiter werden. */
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
 * HE2-3: Glow startet leise (10 %) und wächst pro Band bis zu einem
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

/* HE2-6: Glow pro Lichtstrahl wie HE2-3, synchron zu Laufzeit und Delay. */
.heal-overlay--aqua-rays-long-glow .heal-overlay__band::before {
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
  animation-duration: var(--glow-duration, 8s);
  animation-delay: var(--glow-delay, 0s);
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

@keyframes heal-band-ray {
  0% {
    transform: scaleY(var(--band-start-scale, 0.3)) skewX(var(--band-skew, 0deg));
    opacity: 0;
  }

  12% {
    opacity: 1;
  }

  55% {
    transform: scaleY(var(--band-mid-scale, 0.85)) skewX(var(--band-mid-skew, 0deg));
    opacity: 0.95;
  }

  86% {
    transform: scaleY(var(--band-end-scale, 1.3)) skewX(var(--band-end-skew, 0deg));
    opacity: 0.95;
  }

  100% {
    transform: scaleY(calc(var(--band-end-scale, 1.3) * 1.03)) skewX(var(--band-end-skew, 0deg));
    opacity: 0;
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

/* ── HE5 „Sonnenaufgang": warmer Horizont, Lichtschäfte steigen ── */
.heal-overlay--dawn {
  color: #ffd58a;
}

.heal-overlay__dawn-glow {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;

  height: 62%;

  background:
    radial-gradient(60% 100% at 50% 100%, rgba(255, 196, 110, 0.5), transparent 70%),
    linear-gradient(to top, rgba(255, 186, 94, 0.35), transparent 85%);

  filter: blur(14px);

  animation: heal-dawn-rise 6s ease-out both;
}

@keyframes heal-dawn-rise {
  0% {
    transform: translateY(14%) scaleY(0.7);
    opacity: 0;
  }

  35% {
    opacity: 0.9;
  }

  75% {
    opacity: 1;
  }

  100% {
    transform: translateY(0) scaleY(1);
    opacity: 0.55;
  }
}

.heal-overlay__shaft {
  position: absolute;
  bottom: -8%;

  display: block;

  border-radius: 999px;

  background: linear-gradient(
    to top,
    rgba(255, 210, 130, 0.55),
    rgba(255, 210, 130, 0) 80%
  );

  filter: blur(6px);

  transform-origin: bottom center;

  animation-name: heal-shaft-rise;
  animation-duration: var(--shaft-duration, 6s);
  animation-delay: var(--shaft-delay, 0s);
  animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1);
  animation-fill-mode: both;
}

@keyframes heal-shaft-rise {
  from {
    transform: translateY(18%) scaleY(0.6) skewX(var(--shaft-skew, 0deg));
    opacity: 0;
  }

  30% {
    opacity: 1;
  }

  80% {
    opacity: 0.85;
  }

  to {
    transform: translateY(-6%) scaleY(1) skewX(calc(var(--shaft-skew, 0deg) * -1));
    opacity: 0;
  }
}

/* ── HE6 „Quelle": Kern + nach außen laufende Ringe ───────────── */
.heal-overlay--well {
  color: #99f6e4;
}

.heal-overlay__well-core {
  position: absolute;
  top: 55%;
  left: 50%;

  width: min(46vmin, 360px);
  height: min(46vmin, 360px);

  border-radius: 50%;

  background: radial-gradient(
    circle,
    rgba(94, 234, 212, 0.35) 0%,
    rgba(153, 246, 228, 0.14) 44%,
    transparent 72%
  );

  filter: blur(18px);

  transform: translate(-50%, -50%);

  animation: heal-well-core 4.5s ease-in-out infinite;
}

@keyframes heal-well-core {
  0%,
  100% {
    transform: translate(-50%, -50%) scale(0.86);
    opacity: 0.5;
  }

  50% {
    transform: translate(-50%, -50%) scale(1.12);
    opacity: 0.9;
  }
}

.heal-overlay__ring {
  position: absolute;
  top: 55%;
  left: 50%;

  display: block;

  width: var(--ring-size, 40vmin);
  height: var(--ring-size, 40vmin);

  border: var(--ring-stroke, 1px) solid currentColor;
  border-radius: 50%;

  opacity: 0;

  transform: translate(-50%, -50%) scale(0.12);

  filter: blur(0.4px) drop-shadow(0 0 8px rgba(94, 234, 212, 0.45));

  animation-name: heal-ring-spread;
  animation-timing-function: cubic-bezier(0.2, 0.6, 0.3, 1);
  animation-fill-mode: both;
}

@keyframes heal-ring-spread {
  0% {
    transform: translate(-50%, -50%) scale(0.12);
    opacity: 0;
  }

  18% {
    opacity: var(--ring-opacity, 0.55);
  }

  70% {
    opacity: calc(var(--ring-opacity, 0.55) * 0.5);
  }

  100% {
    transform: translate(-50%, -50%) scale(var(--ring-scale, 1.8));
    opacity: 0;
  }
}

/* ── HE6-2 „Quellblüte": weiche Ringe + wandernder Glanz ─────── */
.heal-overlay--well-bloom {
  color: #6ee7b7;
}

.heal-overlay__bloom-glow {
  position: absolute;
  top: 55%;
  left: 50%;

  width: min(70vmin, 560px);
  height: min(70vmin, 560px);

  border-radius: 50%;

  background: radial-gradient(
    circle,
    rgba(253, 230, 138, 0.26) 0%,
    rgba(110, 231, 183, 0.16) 38%,
    transparent 70%
  );

  filter: blur(22px);

  transform: translate(-50%, -50%);

  animation: heal-bloom-shimmer 6.5s ease-in-out infinite;
}

.heal-overlay__bloom-glow::before {
  position: absolute;
  inset: 12%;

  content: '';

  border-radius: 50%;

  background: conic-gradient(
    from 0deg,
    transparent 0deg,
    rgba(253, 230, 138, 0.5) 70deg,
    transparent 150deg,
    rgba(110, 231, 183, 0.4) 240deg,
    transparent 330deg
  );

  -webkit-mask-image: radial-gradient(circle, transparent 54%, #000 58%, #000 60%, transparent 64%);
  mask-image: radial-gradient(circle, transparent 54%, #000 58%, #000 60%, transparent 64%);

  animation: heal-bloom-wander 7s linear infinite;
}

@keyframes heal-bloom-shimmer {
  0%,
  100% {
    transform: translate(-50%, -50%) scale(0.92) rotate(0deg);
    opacity: 0.45;
  }

  50% {
    transform: translate(-50%, -50%) scale(1.16) rotate(12deg);
    opacity: 0.85;
  }
}

@keyframes heal-bloom-wander {
  to {
    transform: rotate(360deg);
  }
}

.heal-overlay--well-bloom .heal-overlay__well-core {
  background: radial-gradient(
    circle,
    rgba(253, 230, 138, 0.34) 0%,
    rgba(110, 231, 183, 0.2) 42%,
    rgba(52, 211, 153, 0.06) 64%,
    transparent 76%
  );

  filter: blur(20px);

  animation-duration: 6.5s;
}

.heal-overlay--well-bloom .heal-overlay__ring {
  border-color: rgba(167, 243, 208, 0.85);

  filter:
    blur(1px)
    drop-shadow(0 0 10px rgba(110, 231, 183, 0.5))
    drop-shadow(0 0 18px rgba(253, 230, 138, 0.28));
}

/* ── HE7 „Herzlicht": Doppelpuls-Kern + Beat-Ringe ────────────── */
.heal-overlay--pulse {
  color: #baf7cf;
}

.heal-overlay__heart {
  position: absolute;
  top: 52%;
  left: 50%;

  width: min(30vmin, 240px);
  height: min(30vmin, 240px);

  border-radius: 50%;

  background: radial-gradient(
    circle,
    rgba(255, 226, 160, 0.55) 0%,
    rgba(134, 239, 172, 0.28) 46%,
    transparent 72%
  );

  filter: blur(10px);

  transform: translate(-50%, -50%);

  animation: heal-heart-beat 2.2s ease-in-out infinite;
}

@keyframes heal-heart-beat {
  0%,
  100% {
    transform: translate(-50%, -50%) scale(0.95);
    opacity: 0.65;
  }

  12% {
    transform: translate(-50%, -50%) scale(1.12);
    opacity: 1;
  }

  22% {
    transform: translate(-50%, -50%) scale(1.02);
    opacity: 0.85;
  }

  32% {
    transform: translate(-50%, -50%) scale(1.18);
    opacity: 1;
  }

  60% {
    transform: translate(-50%, -50%) scale(0.98);
    opacity: 0.7;
  }
}

.heal-overlay__beat {
  position: absolute;
  top: 52%;
  left: 50%;

  display: block;

  width: var(--beat-size, 28vmin);
  height: var(--beat-size, 28vmin);

  border: 1.5px solid currentColor;
  border-radius: 50%;

  opacity: 0;

  transform: translate(-50%, -50%) scale(0.5);

  filter: drop-shadow(0 0 8px rgba(134, 239, 172, 0.4));

  animation-name: heal-beat-ring;
  animation-timing-function: cubic-bezier(0.2, 0.7, 0.3, 1);
  animation-iteration-count: infinite;
  animation-fill-mode: both;
}

@keyframes heal-beat-ring {
  0% {
    transform: translate(-50%, -50%) scale(0.5);
    opacity: 0;
  }

  10% {
    opacity: 0.7;
  }

  55% {
    opacity: 0.25;
  }

  100% {
    transform: translate(-50%, -50%) scale(1.9);
    opacity: 0;
  }
}

/* HE1+2: zwei getrennte Partikel-Layer – Farben wie HE1 bzw. HE2. */
.heal-overlay__layer {
  position: absolute;
  inset: 0;

  overflow: hidden;

  pointer-events: none;
}

.heal-overlay__layer--neon {
  color: #4ade80;
}

.heal-overlay__layer--aqua {
  color: #99f6e4;
}

/* ── Sporen (alle Varianten) ───────────────────────────────── */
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

.heal-overlay--aqua .heal-overlay__mote,
.heal-overlay--aqua-rays .heal-overlay__mote,
.heal-overlay--aqua-rays-long .heal-overlay__mote,
.heal-overlay--aqua-rays-long-glow .heal-overlay__mote,
.heal-overlay--aqua-motes .heal-overlay__mote {
  color: #99f6e4;
}

/* HE5–HE7: Sporen steigen auf – Heilung kommt von unten. */
.heal-overlay--dawn .heal-overlay__mote,
.heal-overlay--well .heal-overlay__mote,
.heal-overlay--well-bloom .heal-overlay__mote,
.heal-overlay--pulse .heal-overlay__mote {
  top: auto;
  bottom: -8px;

  animation-name: heal-mote-rise;
}

/* HE6-2: Sporen im Mint-Gold-Wechsel. */
.heal-overlay--well-bloom .heal-overlay__mote {
  color: #a7f3d0;

  filter: blur(0.8px) drop-shadow(0 0 4px rgba(110, 231, 183, 0.8));
}

.heal-overlay--well-bloom .heal-overlay__mote:nth-child(3n) {
  color: #fde68a;

  box-shadow: 0 0 6px rgba(253, 230, 138, 0.7);
}

@keyframes heal-mote-rise {
  from {
    transform: translate(0, 0);
    opacity: 0;
  }

  20% {
    opacity: 1;
  }

  to {
    transform: translate(var(--mote-drift, 0), -100vh);
    opacity: 0;
  }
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

/* Aktiver Heilungs-Buff läuft wie Feuer endlos, bis der Buff endet. */
.heal-overlay--loop .heal-overlay__flow,
.heal-overlay--loop .heal-overlay__path,
.heal-overlay--loop .heal-overlay__mote,
.heal-overlay--loop .heal-overlay__band,
.heal-overlay--loop .heal-overlay__band::before,
.heal-overlay--loop .heal-overlay__dawn-glow,
.heal-overlay--loop .heal-overlay__shaft,
.heal-overlay--loop .heal-overlay__ring,
.heal-overlay--loop .heal-overlay__beat {
  animation-iteration-count: infinite;
}

/* Quelle (HE6): die Ringe laufen nur einmal beim Buff-Start; im Loop
   bleiben Kern und aufsteigende Sporen aktiv. */
.heal-overlay--loop.heal-overlay--well .heal-overlay__ring {
  animation-iteration-count: 1;
}

/*
 * Sonnenaufgang im Buff-Loop: Glow und Lichtschäfte faden einmal beim
 * Start ein, bleiben dann sichtbar und atmen nur leicht. Der Fade-out
 * kommt ausschließlich vom Overlay-Ende (active=false), nicht vom Loop.
 */
.heal-overlay--loop.heal-overlay--dawn .heal-overlay__dawn-glow {
  animation-name: heal-dawn-rise, heal-dawn-breathe;
  animation-duration: 6s, 9s;
  animation-delay: 0s, 6s;
  animation-timing-function: ease-out, ease-in-out;
  animation-fill-mode: both, none;
  animation-iteration-count: 1, infinite;
}

.heal-overlay--loop.heal-overlay--dawn .heal-overlay__shaft {
  animation-name: heal-shaft-enter, heal-shaft-sway;
  animation-duration: var(--shaft-duration, 6s), calc(var(--shaft-duration, 6s) * 1.6);
  animation-delay: var(--shaft-delay, 0s), calc(var(--shaft-delay, 0s) + var(--shaft-duration, 6s));
  animation-timing-function: cubic-bezier(0.37, 0, 0.63, 1), ease-in-out;
  animation-fill-mode: both, none;
  animation-iteration-count: 1, infinite;
}

@keyframes heal-dawn-breathe {
  0%,
  100% {
    transform: translateY(0) scaleY(1);
    opacity: 0.55;
  }

  50% {
    transform: translateY(-1.5%) scaleY(1.03);
    opacity: 0.72;
  }
}

@keyframes heal-shaft-enter {
  from {
    transform: translateY(18%) scaleY(0.6) skewX(var(--shaft-skew, 0deg));
    opacity: 0;
  }

  35% {
    opacity: var(--shaft-opacity, 0.6);
  }

  to {
    transform: translateY(-6%) scaleY(1) skewX(calc(var(--shaft-skew, 0deg) * -1));
    opacity: var(--shaft-opacity, 0.6);
  }
}

@keyframes heal-shaft-sway {
  0%,
  100% {
    transform: translateY(-6%) scaleY(1) skewX(calc(var(--shaft-skew, 0deg) * -1));
    opacity: var(--shaft-opacity, 0.6);
  }

  50% {
    transform: translateY(-8.5%) scaleY(1.04) skewX(calc(var(--shaft-skew, 0deg) * 0.35));
    opacity: calc(var(--shaft-opacity, 0.6) * 1.15);
  }
}

@media (prefers-reduced-motion: reduce) {
  .heal-overlay__path,
  .heal-overlay__band,
  .heal-overlay__mote,
  .heal-overlay__shaft,
  .heal-overlay__ring,
  .heal-overlay__beat,
  .heal-overlay__well-core,
  .heal-overlay__bloom-glow,
  .heal-overlay__bloom-glow::before {
    animation: none;
  }
}
</style>
