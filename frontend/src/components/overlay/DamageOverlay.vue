<!--
  Damage-Overlay – Gegenstück zum Heal-Overlay (Design-Test DM1–DM5).

  Fünf Varianten:
  • `edge` (DM1): rote Rand-Glut, die wie ein Puls um den Bildschirm atmet.
  • `edge-deep` (DM1-2): mittlere Stufe – tiefer und stärker als DM1.
  • `edge-deep-once` (DM1-3): stärker als DM1-2, ein Flash (kein Puls).
  • `edge-deep-once-max` (DM1-4): stärkste Stufe, ein Flash, global.
  • `flash` (DM2): harter roter Doppel-Flash, schnell und flach.
  • `flash-scratch` (DM2-2): DM2 + ein großer 3-Klauen-Hieb, synchron
    auf dem zweiten Flash (BOOM) einsetzend.
  • `scratches` (DM3): Kratzer, die nacheinander übers Bild ziehen und ausfaden.
  • `scratches-more` (DM3-2): mehr, längere und dickere Klauen (2 pro Strich).
  • `scratches-max` (DM3-3): größte Stufe – 3 Klauen je Hieb, starkes Glow.
  • `scratches-all` (DM3-4): 3–5 Cluster, je eine Richtung und 1–3 Striche
    mit verschiedenen Längen/Designs; 10–70 vw (Desktop) bzw. 5–150 vw (mobil).
  • `crack` (DM4): Riss vom Einschlagpunkt nach außen + kurzer Impact-Punkt.
  • `shock` (DM5): rote Schockwellen-Ringe, die schnell nach außen laufen.
  • `edge-scratch` (DM6): DM1 + DM3 – Rand-Glut mit Kratzern darüber.
  • `edge-scratch-many` (DM6-2): DM6, aber fünfmal so viele Kratzer.

  Läuft wie Heal über der dunklen Vignette, bucht nichts, nur Optik.
-->
<template>
  <Teleport
    to="body"
    :disabled="within"
  >
    <Transition
      name="damage-fade"
      appear
    >
      <div
        v-if="active"
        :key="variant"
        class="damage-overlay"
        :class="[
          `damage-overlay--${variant}`,
          {
            'damage-overlay--within': within,
            'damage-overlay--over-header': overHeader
          }
        ]"
        :style="{'--damage-fade': `${fadeOut}ms`}"
        aria-hidden="true"
      >
        <span class="damage-overlay__edge" />

        <template v-if="['flash', 'flash-scratch'].includes(variant)">
          <span class="damage-overlay__flash" />

          <span class="damage-overlay__flash damage-overlay__flash--late" />
        </template>

        <template v-if="['scratches', 'scratches-more', 'scratches-max', 'scratches-all', 'edge-scratch', 'edge-scratch-many', 'flash-scratch'].includes(variant)">
          <span
            v-for="scratch in scratches"
            :key="scratch.id"
            :class="['damage-overlay__scratch', scratch.modifier]"
            :style="scratch.style"
          />
        </template>

        <template v-if="variant === 'crack'">
          <svg
            class="damage-overlay__crack"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <path
              v-for="line in cracks"
              :key="line.id"
              class="damage-overlay__crack-path"
              :d="line.d"
              pathLength="1"
              :style="line.style"
              vector-effect="non-scaling-stroke"
            />
          </svg>

          <span
            class="damage-overlay__impact"
            :style="{
              '--impact-x': `${impactPoint.x}%`,
              '--impact-y': `${impactPoint.y}%`
            }"
          />
        </template>

        <template v-if="variant === 'shock'">
          <span
            v-for="wave in waves"
            :key="wave.id"
            class="damage-overlay__wave"
            :style="wave.style"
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

  // 'edge' = DM1, 'edge-deep' = DM1-2, 'edge-deep-once' = DM1-3,
  // 'edge-deep-once-max' = DM1-4 (stärkste Stufe), 'flash' = DM2,
  // 'flash-scratch' = DM2-2 (Doppel-Flash + ein großer 3-Klauen-Hieb),
  // 'scratches' = DM3, 'scratches-more' = DM3-2, 'scratches-max' = DM3-3,
  // 'scratches-all' = DM3-4 (alle drei Stufen gleichzeitig),
  // 'crack' = DM4, 'shock' = DM5, 'edge-scratch' = DM6 (DM1 + DM3),
  // 'edge-scratch-many' = DM6-2 (DM6 mit 5× so vielen Kratzern).
  variant: {type: String, default: 'edge'},

  // true = im Container der Testbühne statt bildschirmfüllend.
  within: {type: Boolean, default: false},

  // true = Vollbild über dem Header (z-index 9991); false = darunter.
  overHeader: {type: Boolean, default: false},

  // Ausblenddauer in ms (Schaden ist schneller als Heal).
  fadeOut: {type: Number, default: 600}
})

const scratches = ref([])
const cracks = ref([])
const waves = ref([])
const impactPoint = ref({x: 50, y: 45})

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
 * DM3-Tiers: Menge, Länge, Dicke und die Zahl der Klauen je Hieb steigen
 * von Stufe zu Stufe – so wirkt DM3-3 wie ein richtiger Klauenhieb.
 */
const SCRATCH_TIERS = {
  scratches: {
    strikesMin: 5, strikesMax: 8,
    lengthMin: 16, lengthMax: 34,
    thicknessMin: 1, thicknessMax: 2.6,
    claws: 1, gap: 0, delayMax: 0.55
  },
  'scratches-more': {
    strikesMin: 8, strikesMax: 12,
    lengthMin: 24, lengthMax: 46,
    thicknessMin: 1.6, thicknessMax: 3.6,
    claws: 2, gap: 7, delayMax: 0.65
  },
  'scratches-max': {
    strikesMin: 10, strikesMax: 14,
    lengthMin: 32, lengthMax: 60,
    thicknessMin: 2.2, thicknessMax: 5,
    claws: 3, gap: 11, delayMax: 0.75
  },
  // DM2-2: ein einzelner großer Hieb mit drei Klauen wie DM3-3. Startet
  // 0.30 s nach Overlay-Beginn (zweiter DM2-Flash startet bei 0.28 s und
  // erreicht seinen Peak bei ~0.33 s) und zieht in 0.42 s schnell ein.
  'flash-scratch': {
    strikesMin: 1, strikesMax: 1,
    lengthMin: 42, lengthMax: 60,
    thicknessMin: 2.2, thicknessMax: 5,
    claws: 3, gap: 11,
    delayMin: 0.30, delayMax: 0,
    durationMin: 0.42, durationMax: 0.42,
    angleMin: -32, angleMax: -12,
    leftMin: 18, leftMax: 38,
    topMin: 24, topMax: 52
  }
}

/**
 * DM2-2: Der einzelne 3-Klauen-Hieb muss komplett im Viewport liegen.
 * Berechnet Startpunkt und Länge (px) so, dass alle Klauen inklusive
 * senkrechtem Versatz und Sicherheitsrand (für Glow) sichtbar bleiben.
 */
function flashScratchGeometry(angle, desiredLengthPercent, gap) {
  const width = typeof window === 'undefined' ? 1200 : window.innerWidth
  const height = typeof window === 'undefined' ? 800 : window.innerHeight
  const theta = angle * Math.PI / 180
  const cos = Math.cos(theta)
  const sin = Math.sin(theta)
  const margin = Math.max(28, Math.min(width, height) * 0.06)
  const clawSpanX = Math.abs(sin) * gap
  const clawSpanY = Math.abs(cos) * gap
  const maxByWidth = (
    width - margin * 2 - clawSpanX * 2
  ) / Math.max(Math.abs(cos), 0.15)
  const maxByHeight = (
    height - margin * 2 - clawSpanY * 2
  ) / Math.max(Math.abs(sin), 0.15)
  const maxLength = Math.max(
    48,
    Math.min(maxByWidth, maxByHeight, width * 0.72)
  )
  const desired = width * (desiredLengthPercent / 100)
  const length = Math.max(48, Math.min(desired, maxLength))
  const dx = cos * length
  const dy = sin * length
  const minX = margin + clawSpanX
  const maxX = width - margin - clawSpanX - dx
  const minY = margin + clawSpanY - dy
  const maxY = height - margin - clawSpanY
  const pick = (min, max) => {
    if (max <= min) {
      return (min + max) / 2
    }

    return min + (max - min) * randomBetween(0.2, 0.8)
  }

  return {
    left: pick(minX, maxX),
    top: pick(minY, maxY),
    length
  }
}

/**
 * Baut die Kratzer einer Stufe.
 *
 * @param {string} tierKey Schlüssel aus SCRATCH_TIERS
 * @param {Object} [options]
 * @param {number} [options.delayOffset] zusätzliche Verzögerung in Sekunden
 * @param {number} [options.countFactor] Mengen-Faktor (DM6-2 nutzt 5)
 * @returns {Array<{id: string, modifier: string, style: Object}>}
 */
function scratchEntries(tierKey, options = {}) {
  const {
    delayOffset = 0,
    countFactor = 1
  } = options
  const tier = SCRATCH_TIERS[tierKey] ?? SCRATCH_TIERS.scratches
  const modifier = tierKey === 'scratches-more'
    ? 'damage-overlay__scratch--more'
    : (['scratches-max', 'flash-scratch'].includes(tierKey)
      ? 'damage-overlay__scratch--max'
      : '')
  const strikes = Math.round(
    randomBetween(tier.strikesMin, tier.strikesMax) * countFactor
  )
  const list = []

  const isFlashScratch = tierKey === 'flash-scratch'

  for (let index = 0; index < strikes; index += 1) {
    const angle = randomBetween(tier.angleMin ?? -38, tier.angleMax ?? -8)
    const rawLeft = randomBetween(tier.leftMin ?? 6, tier.leftMax ?? 78)
    const rawTop = randomBetween(tier.topMin ?? 10, tier.topMax ?? 86)
    const rawLength = randomBetween(tier.lengthMin, tier.lengthMax)
    const thickness = randomBetween(tier.thicknessMin, tier.thicknessMax)
    const duration = randomBetween(tier.durationMin ?? 0.8, tier.durationMax ?? 1.2)
    const delay = delayOffset +
      randomBetween(tier.delayMin ?? 0, tier.delayMax ?? 0.55)
    const rad = angle * Math.PI / 180
    const flashGeometry = isFlashScratch
      ? flashScratchGeometry(angle, rawLength, tier.gap)
      : null
    const baseLeft = flashGeometry
      ? `${flashGeometry.left.toFixed(1)}px`
      : `${rawLeft.toFixed(1)}%`
    const baseTop = flashGeometry
      ? `${flashGeometry.top.toFixed(1)}px`
      : `${rawTop.toFixed(1)}%`
    const lengthValue = flashGeometry
      ? `${flashGeometry.length.toFixed(1)}px`
      : `${rawLength.toFixed(0)}%`

    // Versatz senkrecht zur Linie: mehrere Kratzer einer „Hand".
    const perpX = Math.cos(rad + Math.PI / 2)
    const perpY = Math.sin(rad + Math.PI / 2)

    for (let claw = 0; claw < tier.claws; claw += 1) {
      const offset = (claw - (tier.claws - 1) / 2) * tier.gap

      list.push({
        id: `${tierKey}-${index}-${claw}`,
        modifier,
        style: {
          left: `calc(${baseLeft} + ${(perpX * offset).toFixed(1)}px)`,
          top: `calc(${baseTop} + ${(perpY * offset).toFixed(1)}px)`,
          '--scratch-length': lengthValue,
          '--scratch-thickness': `${thickness.toFixed(1)}px`,
          '--scratch-angle': `${angle.toFixed(1)}deg`,
          animationDuration: `${duration.toFixed(2)}s`,
          animationDelay: `${delay.toFixed(2)}s`
        }
      })
    }
  }

  return list
}

/**
 * DM3-4: 3–5 Cluster; pro Cluster eine Richtung und 1–3 Striche mit
 * unterschiedlichen Längen und Designs. Desktop 10–70 vw, mobil 5–150 vw.
 */
function buildScratchClusters() {
  const isWide = typeof window === 'undefined' || window.innerWidth >= 900
  const lengthMin = isWide ? 10 : 5
  const lengthMax = isWide ? 70 : 150
  const clusterCount = Math.round(randomBetween(3, 5))
  const tierKeys = ['scratches', 'scratches-more', 'scratches-max']
  const list = []

  for (let cluster = 0; cluster < clusterCount; cluster += 1) {
    const tierKey = tierKeys[cluster % tierKeys.length]
    const tier = SCRATCH_TIERS[tierKey]
    const modifier = tierKey === 'scratches-more'
      ? 'damage-overlay__scratch--more'
      : (tierKey === 'scratches-max' ? 'damage-overlay__scratch--max' : '')
    const angle = randomBetween(-38, -8)
    const left = randomBetween(8, 72)
    const top = randomBetween(12, 84)
    const strokeCount = Math.round(randomBetween(1, 3))
    const gap = tier.claws > 1 ? tier.gap : randomBetween(5, 9)
    const clusterDelay = cluster * randomBetween(0.14, 0.32) + randomBetween(0, 0.12)
    const rad = angle * Math.PI / 180
    const perpX = Math.cos(rad + Math.PI / 2)
    const perpY = Math.sin(rad + Math.PI / 2)

    // Ein Cluster startet als Block (fast gleiche Zeit), mit 1–3 Strichen.
    for (let stroke = 0; stroke < strokeCount; stroke += 1) {
      const offset = (stroke - (strokeCount - 1) / 2) * gap
      const length = randomBetween(lengthMin, lengthMax)
      const thickness = randomBetween(tier.thicknessMin, tier.thicknessMax)
      const delay = clusterDelay + randomBetween(0, 0.06)

      list.push({
        id: `cluster-${cluster}-${stroke}`,
        modifier,
        style: {
          left: `calc(${left.toFixed(1)}% + ${(perpX * offset).toFixed(1)}px)`,
          top: `calc(${top.toFixed(1)}% + ${(perpY * offset).toFixed(1)}px)`,
          '--scratch-length': `${length.toFixed(1)}vw`,
          '--scratch-thickness': `${thickness.toFixed(1)}px`,
          '--scratch-angle': `${angle.toFixed(1)}deg`,
          animationDuration: `${randomBetween(0.9, 1.4).toFixed(2)}s`,
          animationDelay: `${delay.toFixed(2)}s`
        }
      })
    }
  }

  scratches.value = list
}

/**
 * DM3: Kratzer – dünne, rote Linien mit unterschiedlicher Neigung und Länge.
 * DM3-2/DM3-3: mehr Hiebe, längere/dickere Striche und mehrere Klauen je
 * Hieb, senkrecht zur Linienrichtung versetzt.
 * DM3-4: 3–5 zusammenhängende Cluster, je eine Richtung und 1–3 Striche
 * mit unterschiedlichen Längen und Designs.
 */
function buildScratches() {
  if (props.variant === 'scratches-all') {
    buildScratchClusters()

    return
  }

  // DM6-2: DM6 mit fünfmal so vielen Kratzern.
  if (props.variant === 'edge-scratch-many') {
    scratches.value = scratchEntries('scratches', {countFactor: 5})

    return
  }

  scratches.value = scratchEntries(props.variant)
}

/**
 * DM4: Riss – gezackte Linien vom Einschlagpunkt nach außen.
 * `pathLength="1"` normalisiert die Zeichenanimation unabhängig von der Länge.
 */
function buildCracks() {
  const count = Math.round(randomBetween(5, 8))
  const cx = 46 + randomBetween(0, 10)
  const cy = 40 + randomBetween(0, 12)
  const list = []

  impactPoint.value = {x: cx, y: cy}

  for (let index = 0; index < count; index += 1) {
    const baseAngle = (360 / count) * index + randomBetween(-14, 14)
    const length = randomBetween(16, 42)
    const steps = Math.round(randomBetween(3, 5))
    const points = [[cx, cy]]

    let x = cx
    let y = cy

    for (let step = 0; step < steps; step += 1) {
      const angle = (baseAngle + randomBetween(-16, 16)) * Math.PI / 180
      const segment = length / steps

      x += Math.cos(angle) * segment
      y += Math.sin(angle) * segment
      points.push([x, y])
    }

    list.push({
      id: `crack-${index}`,
      d: points
        .map((point, pointIndex) => (
          `${pointIndex === 0 ? 'M' : 'L'} ${point[0].toFixed(1)} ${point[1].toFixed(1)}`
        ))
        .join(' '),
      style: {
        strokeWidth: randomBetween(0.5, 1.4).toFixed(2),
        animationDuration: `${randomBetween(0.5, 1.1).toFixed(2)}s`,
        animationDelay: `${randomBetween(0, 0.22).toFixed(2)}s`
      }
    })
  }

  cracks.value = list
}

/**
 * DM5: Schockwellen – zwei bis drei Ringe, die schnell nach außen laufen.
 */
function buildWaves() {
  const count = Math.round(randomBetween(2, 3))
  const list = []

  for (let index = 0; index < count; index += 1) {
    list.push({
      id: `wave-${index}`,
      style: {
        '--wave-size': `${randomBetween(30, 55).toFixed(0)}vmin`,
        '--wave-stroke': `${randomBetween(1.5, 2.6).toFixed(1)}px`,
        animationDuration: `${randomBetween(0.9, 1.3).toFixed(2)}s`,
        animationDelay: `${randomBetween(0, 0.3).toFixed(2)}s`
      }
    })
  }

  waves.value = list
}

watch(
  () => [props.active, props.variant],
  ([active]) => {
    if (!active) {
      // Arrays stehen lassen: Das Overlay blendet per Transition aus, die
      // Kratzer/Risse/Wellen müssen bis zum Ende sichtbar bleiben.
      return
    }

    if (['scratches', 'scratches-more', 'scratches-max', 'scratches-all', 'edge-scratch', 'edge-scratch-many', 'flash-scratch'].includes(props.variant)) {
      buildScratches()
    }

    if (props.variant === 'crack') {
      buildCracks()
    }

    if (props.variant === 'shock') {
      buildWaves()
    }
  },
  {immediate: true}
)
</script>

<style scoped>
.damage-overlay {
  position: fixed;
  inset: 0;
  z-index: 1001;

  overflow: hidden;
  pointer-events: none;

  transition: opacity var(--damage-fade, 600ms) linear;
}

/* Testbühne: im Container, über der Vignette, unter den Rewards. */
.damage-overlay--within {
  position: absolute;
  z-index: 3;
}

.damage-overlay--over-header:not(.damage-overlay--within) {
  z-index: 9991;
}

.damage-fade-enter-active {
  transition: opacity 120ms linear;
}

.damage-fade-leave-active {
  transition: opacity var(--damage-fade, 600ms) linear;
}

.damage-fade-enter-from,
.damage-fade-leave-to {
  opacity: 0;
}

/* ── Rand-Glut (alle Varianten, Intensität je Variante) ─────── */
.damage-overlay__edge {
  position: absolute;
  inset: 0;

  background:
    radial-gradient(
      ellipse 120% 100% at 50% 50%,
      transparent 48%,
      rgba(180, 0, 0, 0.55) 100%
    ),
    radial-gradient(
      ellipse 100% 100% at 50% 50%,
      transparent 72%,
      rgba(255, 0, 0, 0.3) 100%
    );

  opacity: 0;

  animation: damage-edge-breathe 1.9s ease-in-out both;
}

@keyframes damage-edge-breathe {
  0% {
    opacity: 0;
  }

  12% {
    opacity: 1;
  }

  30% {
    opacity: 0.55;
  }

  52% {
    opacity: 0.95;
  }

  75% {
    opacity: 0.45;
  }

  100% {
    opacity: 0;
  }
}

/* DM1: die Rand-Glut bleibt länger und atmet stärker. */
.damage-overlay--edge .damage-overlay__edge {
  animation-duration: 2.4s;
}

/*
 * DM1 → DM1-4 ist eine Aufstufung: Jede Stufe greift tiefer in den Viewport
 * und ist kräftiger. DM1-3 bleibt bewusst unter der alten Tiefe.
 */

/* DM1-2: mittlere Stufe (etwas tiefer als DM1), atmet zweimal. */
.damage-overlay--edge-deep .damage-overlay__edge {
  background:
    radial-gradient(
      ellipse 125% 105% at 50% 50%,
      transparent 38%,
      rgba(165, 0, 0, 0.5) 68%,
      rgba(130, 0, 0, 0.75) 100%
    ),
    radial-gradient(
      ellipse 105% 105% at 50% 50%,
      transparent 60%,
      rgba(255, 20, 20, 0.32) 100%
    );

  animation-duration: 2.9s;
}

/* DM1-3: stärker als DM1-2, aber weniger Glow als vorher; ein Flash. */
.damage-overlay--edge-deep-once .damage-overlay__edge {
  background:
    radial-gradient(
      ellipse 128% 110% at 50% 50%,
      transparent 28%,
      rgba(155, 0, 0, 0.45) 64%,
      rgba(120, 0, 0, 0.72) 100%
    ),
    radial-gradient(
      ellipse 110% 108% at 50% 50%,
      transparent 50%,
      rgba(255, 25, 25, 0.36) 100%
    );

  animation-name: damage-edge-once;
  animation-duration: 2.2s;
}

/* DM1-4: stärkste Stufe; ein Flash, global im Vollbild. */
.damage-overlay--edge-deep-once-max .damage-overlay__edge {
  background:
    radial-gradient(
      ellipse 132% 115% at 50% 50%,
      transparent 18%,
      rgba(140, 0, 0, 0.6) 60%,
      rgba(100, 0, 0, 0.92) 100%
    ),
    radial-gradient(
      ellipse 115% 112% at 50% 50%,
      transparent 40%,
      rgba(255, 30, 30, 0.5) 100%
    );

  animation-name: damage-edge-once;
  animation-duration: 2.4s;
}

@keyframes damage-edge-once {
  0% {
    opacity: 0;
  }

  14% {
    opacity: 1;
  }

  70% {
    opacity: 0.85;
  }

  100% {
    opacity: 0;
  }
}

/* DM2: Flash nimmt den Rand mit, aber schneller. DM2-2 erbt das. */
.damage-overlay--flash .damage-overlay__edge,
.damage-overlay--flash-scratch .damage-overlay__edge {
  animation-duration: 0.55s;
}

/* ── DM2: Roter Doppel-Flash ─────────────────────────────────── */
.damage-overlay__flash {
  position: absolute;
  inset: 0;

  background: radial-gradient(
    circle at 50% 45%,
    rgba(255, 90, 90, 0.55) 0%,
    rgba(170, 0, 0, 0.7) 100%
  );

  opacity: 0;

  animation: damage-flash 0.55s ease-out both;
}

.damage-overlay__flash--late {
  animation-duration: 0.6s;
  animation-delay: 0.28s;
}

@keyframes damage-flash {
  0% {
    opacity: 0;
  }

  8% {
    opacity: 0.95;
  }

  35% {
    opacity: 0.35;
  }

  100% {
    opacity: 0;
  }
}

/* ── DM3: Kratzer ziehen nacheinander übers Bild ─────────────── */
.damage-overlay__scratch {
  position: absolute;

  display: block;

  width: var(--scratch-length, 24%);
  height: var(--scratch-thickness, 2px);

  border-radius: 999px;

  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 150, 150, 0.9) 25%,
    rgba(255, 40, 40, 0.9) 60%,
    rgba(255, 0, 0, 0) 100%
  );

  filter: drop-shadow(0 0 6px rgba(255, 30, 30, 0.8));

  opacity: 0;

  transform: rotate(var(--scratch-angle, -24deg)) scaleX(0);
  transform-origin: left center;

  animation-name: damage-scratch;
  animation-timing-function: cubic-bezier(0.2, 0.8, 0.3, 1);
  animation-fill-mode: both;
}

@keyframes damage-scratch {
  0% {
    transform: rotate(var(--scratch-angle, -24deg)) scaleX(0);
    opacity: 0;
  }

  10% {
    transform: rotate(var(--scratch-angle, -24deg)) scaleX(1);
    opacity: 1;
  }

  55% {
    opacity: 0.9;
  }

  100% {
    transform: rotate(var(--scratch-angle, -24deg)) scaleX(1.03);
    opacity: 0;
  }
}

/* DM3-2: mehr Sättigung und stärkerer Glow. */
.damage-overlay--scratches-more .damage-overlay__scratch,
.damage-overlay__scratch--more {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 190, 190, 0.95) 20%,
    rgba(255, 55, 55, 0.95) 55%,
    rgba(255, 0, 0, 0) 100%
  );

  filter: drop-shadow(0 0 9px rgba(255, 30, 30, 0.9));
}

/* DM3-3: heller Kern, tiefes Rot, doppeltes Glow – der stärkste Hieb. */
.damage-overlay--scratches-max .damage-overlay__scratch,
.damage-overlay__scratch--max {
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 240, 240, 1) 16%,
    rgba(255, 70, 70, 1) 45%,
    rgba(255, 0, 0, 0.18) 82%,
    rgba(255, 0, 0, 0) 100%
  );

  filter:
    drop-shadow(0 0 12px rgba(255, 40, 40, 0.95))
    drop-shadow(0 0 3px rgba(255, 255, 255, 0.5));
}

/* ── DM4: Riss vom Einschlagpunkt ────────────────────────────── */
.damage-overlay__crack {
  position: absolute;
  inset: 0;

  width: 100%;
  height: 100%;
}

.damage-overlay__crack-path {
  fill: none;
  stroke: #ff3b3b;
  stroke-linecap: round;
  stroke-linejoin: round;

  stroke-dasharray: 1;
  stroke-dashoffset: 1;

  filter: drop-shadow(0 0 4px rgba(255, 40, 40, 0.8));

  animation-name: damage-crack-draw;
  animation-timing-function: ease-out;
  animation-fill-mode: both;
}

@keyframes damage-crack-draw {
  0% {
    stroke-dashoffset: 1;
    opacity: 1;
  }

  40% {
    stroke-dashoffset: 0;
    opacity: 1;
  }

  100% {
    stroke-dashoffset: 0;
    opacity: 0;
  }
}

.damage-overlay__impact {
  position: absolute;
  top: var(--impact-y, 45%);
  left: var(--impact-x, 50%);

  width: 10px;
  height: 10px;

  border-radius: 50%;

  background: radial-gradient(
    circle,
    #fff 0%,
    #ff4d4d 35%,
    rgba(255, 0, 0, 0) 70%
  );

  box-shadow: 0 0 24px 6px rgba(255, 0, 0, 0.6);

  opacity: 0;

  transform: translate(-50%, -50%) scale(0.4);

  animation: damage-impact 1.1s ease-out both;
}

@keyframes damage-impact {
  0% {
    transform: translate(-50%, -50%) scale(0.4);
    opacity: 0;
  }

  15% {
    transform: translate(-50%, -50%) scale(1);
    opacity: 1;
  }

  100% {
    transform: translate(-50%, -50%) scale(0.7);
    opacity: 0;
  }
}

/* ── DM5: Schockwellen ───────────────────────────────────────── */
.damage-overlay__wave {
  position: absolute;
  top: 48%;
  left: 50%;

  display: block;

  width: var(--wave-size, 36vmin);
  height: var(--wave-size, 36vmin);

  border: var(--wave-stroke, 2px) solid rgba(255, 60, 60, 0.9);
  border-radius: 50%;

  box-shadow:
    0 0 24px rgba(255, 0, 0, 0.45),
    inset 0 0 18px rgba(255, 0, 0, 0.35);

  opacity: 0;

  transform: translate(-50%, -50%) scale(0.25);

  animation-name: damage-wave;
  animation-timing-function: cubic-bezier(0.16, 0.75, 0.3, 1);
  animation-fill-mode: both;
}

@keyframes damage-wave {
  0% {
    transform: translate(-50%, -50%) scale(0.25);
    opacity: 0;
  }

  12% {
    opacity: 0.9;
  }

  60% {
    opacity: 0.35;
  }

  100% {
    transform: translate(-50%, -50%) scale(2.6);
    opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .damage-overlay__edge,
  .damage-overlay__flash,
  .damage-overlay__scratch,
  .damage-overlay__crack-path,
  .damage-overlay__impact,
  .damage-overlay__wave {
    animation: none;
  }
}
</style>
