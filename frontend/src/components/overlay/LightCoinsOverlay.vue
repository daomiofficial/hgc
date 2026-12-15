<!--
  Light-Coins-Overlay – goldene, halbtransparente Lichtmünzen als Testdesign LC1–LC3.

  Aufbau (Vollbild, kein Oval/Radius):
  • LC2 (`single`): genau ein großer, runder Coin fällt langsam mittig von
    oben nach unten (ohne seitliches Schweben).
  • LC3 (`rain`): 88–118 Coins als Regen – startet oben, mehr mittig als außen
    verteilt, anfangs wenige und über ca. 3,4 s immer dichter werdend.
  • Die ganze Seite ist Spielfeld; Coins fallen über die volle Viewport-Höhe.
  • 32–48 kleine „Coins“ in verschiedenen Größen (10–40 px hoch) und Formen
    von 1:1 (rund) bis 1:3 (schmal oval) starten oben (leicht versetzt) und
    fallen mit unterschiedlichen Fall- und Drehgeschwindigkeiten nach unten;
    unten ausgeblendet, oben sanft wieder rein.
  • Jede Coin hat eigene Phase, Fallzeit und Drehgeschwindigkeit – so drehen
    und blitzen sie asynchron; genau ein innerer Kreis pro Coin.
  • Lichtseiten: Wird die Münze schmaler, wird die Vorderseite (cos > 0) heller
    und die Rückseite (cos < 0) dunkler; beim Breiterwerden läuft beides zur
    Default-Helligkeit zurück.
  • Glanz-Blitz: bei frontaler Drehung (|cos| nahe 1) leuchten Glow, Helligkeit
    und ein weißes Kreuz dezent auf; halbtransparente Gold-/Weiß-Verläufe mit
    einem animierten Lichtkern (rotiert/pulsiert pro Coin asynchron) lassen
    den Untergrund durchscheinen.
-->
<template>
  <Teleport to="body">
    <Transition
      name="coins-fade"
      appear
    >
      <div
        v-if="active"
        class="light-coins"
        aria-hidden="true"
      >
        <div class="light-coins__ellipse">
          <span
            v-for="coin in coins"
            :key="coin.id"
            class="light-coins__coin"
            :ref="el => setCoinElement(el, coin.id)"
            :style="coin.style"
          >
            <span class="light-coins__coin-disc" />
            <span class="light-coins__coin-glint" />
          </span>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import {onBeforeUnmount, ref, watch} from 'vue'

const props = defineProps({
  // true = Overlay sichtbar (Elternteil steuert die Sequenz).
  active: {type: Boolean, default: false},

  // true = LC2: einzelner großer Coin, langsam mittig nach unten.
  single: {type: Boolean, default: false},

  // true = LC3: immer dichter werdender Coin-Regen über die ganze Seite.
  rain: {type: Boolean, default: false}
})

const coins = ref([])
const coinElements = new Map()

/**
 * Merkt sich das DOM-Element einer Coin für die direkte Style-Aktualisierung
 * im Loop (schneller als Vue-Reaktivität bei 100+ Coins).
 *
 * @param {HTMLElement|null} el
 * @param {string|number} id
 */
function setCoinElement(el, id) {
  if (el) {
    coinElements.set(id, el)

    return
  }

  coinElements.delete(id)
}
let frame = null
let startedAt = 0
let lastPaint = 0
const PAINT_MS = 33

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
 * Coins anlegen: Größe, Startphase, Fallzeit, seitliches Schweben und
 * eigene Drehphase/-geschwindigkeit.
 */
function buildCoins() {
  if (props.single) {
    // LC2: ein großer runder Coin, mittig, langsam von oben nach unten.
    const viewportWidth = typeof window === 'undefined' ? 1200 : window.innerWidth
    const large = Math.max(110, Math.min(190, viewportWidth * 0.34))

    coins.value = [{
      id: 'single',
      xBase: 50,
      startDelay: 0.05,
      fallDuration: 5.4,
      swayAmp: 0,
      swayFreq: 0,
      swayOffset: 0,
      spinSpeed: 1.05,
      spinOffset: randomBetween(0, Math.PI * 2),
      baseOpacity: 0.62,
      style: {
        '--coin-size': `${large.toFixed(0)}px`,
        '--coin-ratio': '1',
        left: '50%',
        top: '-10%',
        '--sx': '1',
        '--glint': '0',
        '--coin-light': '1',
        '--coin-opacity': '0',
        '--core-dur': '3.2s',
        '--core-delay': '0s'
      }
    }]

    return
  }

  if (props.rain) {
    // LC3: Coin-Regen – startet oben, mehr mittig als außen verteilt, anfangs
    // wenige und über ~3,4 s immer dichter werdend.
    const count = Math.round(randomBetween(88, 118))
    const rampSeconds = 3.4
    const list = []

    for (let index = 0; index < count; index += 1) {
      const ratioIndex = (index + 1) / count
      // Beschleunigender Start: erst wenige, dann immer mehr.
      const startDelay = rampSeconds * (1 - Math.pow(1 - ratioIndex, 2)) + randomBetween(0, 0.06)
      // Dreiecksverteilung: mehr Coins in der Mitte, weniger an den Rändern.
      const xBase = 50 + (Math.random() + Math.random() - 1) * 47
      const sizeRoll = Math.random()
      const height = sizeRoll < 0.45
        ? randomBetween(10, 18)
        : (sizeRoll < 0.8 ? randomBetween(18, 28) : randomBetween(28, 40))
      const ratio = randomBetween(1 / 3, 1)

      list.push({
        id: index,
        xBase,
        startDelay,
        fallDuration: randomBetween(3.8, 10),
        swayAmp: randomBetween(0.6, 2.6),
        swayFreq: randomBetween(0.35, 0.8),
        swayOffset: randomBetween(0, Math.PI * 2),
        spinSpeed: randomBetween(0.8, 3.4),
        spinOffset: randomBetween(0, Math.PI * 2),
        baseOpacity: randomBetween(0.36, 0.58),
        style: {
          '--coin-size': `${height.toFixed(0)}px`,
          '--coin-ratio': ratio.toFixed(3),
          left: `${xBase.toFixed(1)}%`,
          top: '-10%',
          '--sx': '1',
          '--glint': '0',
          '--coin-light': '1',
          '--coin-opacity': '0',
          '--core-dur': `${randomBetween(2.2, 3.4).toFixed(2)}s`,
          '--core-delay': `-${randomBetween(0, 3).toFixed(2)}s`
        }
      })
    }

    coins.value = list

    return
  }

  const count = Math.round(randomBetween(32, 48))
  const list = []

  for (let index = 0; index < count; index += 1) {
    const xBase = randomBetween(4, 96)
    const sizeRoll = Math.random()
    const height = sizeRoll < 0.45
      ? randomBetween(10, 18)
      : (sizeRoll < 0.8 ? randomBetween(18, 28) : randomBetween(28, 40))
    const ratio = randomBetween(1 / 3, 1)

    list.push({
      id: index,
      xBase,
      // Alle starten oben; gleichmäßig versetzt, damit ein Strom entsteht.
      startDelay: (index / count) * 2.4 + randomBetween(0, 0.35),
      fallDuration: randomBetween(4, 11.5),
      swayAmp: randomBetween(0.6, 2.6),
      swayFreq: randomBetween(0.35, 0.8),
      swayOffset: randomBetween(0, Math.PI * 2),
      spinSpeed: randomBetween(0.8, 3.4),
      spinOffset: randomBetween(0, Math.PI * 2),
      baseOpacity: randomBetween(0.36, 0.58),
      style: {
        // Höhe + Breitenverhältnis (1:1 bis 1:3).
        '--coin-size': `${height.toFixed(0)}px`,
        '--coin-ratio': ratio.toFixed(3),
        left: `${xBase.toFixed(1)}%`,
        top: '50%',
        '--sx': '1',
        '--glint': '0',
        '--coin-light': '1',
        '--coin-opacity': '0',
        '--core-dur': `${randomBetween(2.2, 3.4).toFixed(2)}s`,
        '--core-delay': `-${randomBetween(0, 3).toFixed(2)}s`
      }
    })
  }

  coins.value = list
}

/**
 * Position, Drehung und Glanz für einen Zeitpunkt setzen.
 *
 * @param {number} elapsed Sekunden seit Start
 * @param {Object} coin
 */
function paintCoin(elapsed, coin) {
  const localTime = elapsed - coin.startDelay
  const started = localTime >= 0
  const progress = started ? (localTime / coin.fallDuration) % 1 : 0
  const x = coin.xBase + Math.sin(elapsed * coin.swayFreq + coin.swayOffset) * coin.swayAmp
  const y = -10 + progress * 120
  const angle = coin.spinOffset + elapsed * coin.spinSpeed
  // cos = 1 → Coin frontal (breit), 0 → Kante (schmal); Vorzeichen = Seite.
  const signedFace = Math.cos(angle)
  const face = Math.abs(signedFace)
  const narrow = 1 - face
  // Vorderseite (cos > 0): schmaler = heller; Rückseite (cos < 0): schmaler
  // = dunkler. Beim Breiterwerden läuft beides zu 1 (Default-Farbe) zurück.
  const coinLight = signedFace >= 0
    ? 1 + narrow * 0.38
    : 1 - narrow * 0.42
  const scaleX = 0.18 + 0.82 * face
  const glint = Math.pow(face, 12)
  // An Ober- und Unterkante sanft ein-/ausblenden, damit der Loop nicht springt.
  const edgeFade = started ? Math.max(0, Math.sin(Math.PI * progress)) : 0

  const element = coinElements.get(coin.id)

  if (!element) {
    return
  }

  const style = element.style

  style.left = `${x.toFixed(2)}%`
  style.top = `${y.toFixed(2)}%`
  style.setProperty('--sx', scaleX.toFixed(3))
  style.setProperty('--glint', glint.toFixed(3))
  style.setProperty('--coin-light', coinLight.toFixed(3))
  style.setProperty('--coin-opacity', (coin.baseOpacity * edgeFade).toFixed(3))
}

/**
 * Alle Coins für einen Zeitpunkt aktualisieren.
 *
 * @param {number} elapsed Sekunden seit Start
 */
function paintCoins(elapsed) {
  for (const coin of coins.value) {
    paintCoin(elapsed, coin)
  }
}

function stopCoinsLoop() {
  if (frame !== null) {
    window.cancelAnimationFrame(frame)
    frame = null
  }
}

function startCoinsLoop() {
  stopCoinsLoop()

  if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
    return
  }

  if (window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches) {
    return
  }

  startedAt = performance.now()
  lastPaint = 0

  const tick = now => {
    if (now - lastPaint >= PAINT_MS) {
      lastPaint = now
      paintCoins((now - startedAt) / 1000)
    }

    frame = window.requestAnimationFrame(tick)
  }

  frame = window.requestAnimationFrame(tick)
}

watch(
  () => props.active,
  value => {
    if (value) {
      buildCoins()
      paintCoins(0)
      startCoinsLoop()

      return
    }

    // Coins stehen lassen: Die Hülle blendet per Transition aus.
    stopCoinsLoop()
  },
  {immediate: true}
)

onBeforeUnmount(stopCoinsLoop)
</script>

<style scoped>
.light-coins {
  position: fixed;
  inset: 0;
  z-index: 9990;

  overflow: hidden;
  pointer-events: none;
}

/* Full-Page-Spielfeld: kein Oval, kein Radius, keine Maske. */
.light-coins__ellipse {
  position: absolute;
  inset: 0;

  overflow: hidden;
}

/* Ein-/Ausblenden der ganzen Szene. */
.coins-fade-enter-active {
  transition: opacity 380ms linear;
}

.coins-fade-leave-active {
  transition: opacity 1100ms linear;
}

.coins-fade-enter-from,
.coins-fade-leave-to {
  opacity: 0;
}

/* ── Coin: Position/Größe/Drehung (Werte kommen live aus dem Loop) ── */
.light-coins__coin {
  position: absolute;

  display: block;

  width: calc(var(--coin-size, 64px) * var(--coin-ratio, 1));
  height: var(--coin-size, 64px);

  opacity: var(--coin-opacity, 0);

  transform: translate(-50%, -50%) scaleX(var(--sx, 1));

  filter: brightness(calc(var(--coin-light, 1) * 0.9 + var(--glint, 0) * 0.32));

  pointer-events: none;

  will-change: left, top, transform, opacity, filter;
}

/* ── Münzfläche: halbtransparentes Gold/Weiß mit einem kleinen Innenring ── */
.light-coins__coin-disc {
  position: absolute;
  inset: 0;

  display: block;

  overflow: hidden;

  border-radius: 50%;

  background:
    radial-gradient(
      circle at 30% 26%,
      rgba(255, 255, 255, 0.82) 0%,
      rgba(255, 250, 220, 0.42) 15%,
      transparent 34%
    ),
    radial-gradient(
      circle at 72% 78%,
      rgba(255, 208, 96, 0.34) 0%,
      transparent 46%
    ),
    conic-gradient(
      from 20deg at 50% 50%,
      rgba(255, 244, 196, 0.56) 0%,
      rgba(255, 255, 255, 0.32) 22%,
      rgba(255, 206, 104, 0.48) 48%,
      rgba(255, 250, 226, 0.36) 72%,
      rgba(255, 224, 140, 0.48) 100%
    );

  box-shadow:
    0 0 calc(7px + var(--glint, 0) * 12px) rgba(255, 226, 150, 0.34),
    0 0 2px rgba(255, 248, 220, 0.5),
    inset 0 0 0 1px rgba(255, 252, 236, 0.5),
    inset 0 0 8px rgba(255, 243, 205, 0.3);

  -webkit-backdrop-filter: blur(1px) saturate(1.1);
  backdrop-filter: blur(1px) saturate(1.1);
}

/*
 * Einziger innerer Kreis (animierter Lichtkern): dreht sich langsam und
 * pulsiert leicht – pro Coin mit eigener Dauer/Phase.
 */
.light-coins__coin-disc::after {
  content: '';

  position: absolute;
  inset: 32%;

  border-radius: 50%;

  background:
    radial-gradient(
      circle,
      rgba(255, 255, 255, 0.5) 0%,
      rgba(255, 240, 190, 0.16) 58%,
      transparent 74%
    ),
    conic-gradient(
      from 0deg,
      rgba(255, 255, 255, 0.25) 0%,
      rgba(255, 255, 255, 0.05) 30%,
      rgba(255, 255, 255, 0.28) 55%,
      rgba(255, 255, 255, 0.05) 80%,
      rgba(255, 255, 255, 0.25) 100%
    );

  opacity: 0.8;

  animation: coin-core-spin var(--core-dur, 2.8s) ease-in-out var(--core-delay, 0s) infinite;
}

@keyframes coin-core-spin {
  0% {
    transform: rotate(0deg) scale(0.9);
    opacity: 0.55;
  }

  50% {
    transform: rotate(180deg) scale(1.08);
    opacity: 0.95;
  }

  100% {
    transform: rotate(360deg) scale(0.9);
    opacity: 0.55;
  }
}

/* ── Glanz-Blitz bei frontaler Drehung: weicher Hof + Lichtkreuz ── */
.light-coins__coin-glint {
  position: absolute;
  inset: -28%;

  display: block;

  border-radius: 50%;

  background: radial-gradient(
    circle at 50% 50%,
    rgba(255, 255, 255, 0.82) 0%,
    rgba(255, 248, 210, 0.32) 22%,
    transparent 54%
  );

  opacity: calc(var(--glint, 0) * 0.78);

  pointer-events: none;
}

.light-coins__coin-glint::before,
.light-coins__coin-glint::after {
  content: '';

  position: absolute;
  top: 50%;
  left: 50%;

  width: 122%;
  height: 1.5px;

  border-radius: 999px;

  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0) 0%,
    rgba(255, 255, 255, 0.82) 50%,
    rgba(255, 255, 255, 0) 100%
  );

  transform: translate(-50%, -50%);
}

.light-coins__coin-glint::after {
  transform: translate(-50%, -50%) rotate(90deg);
}

@media (prefers-reduced-motion: reduce) {
  .coins-fade-enter-active,
  .coins-fade-leave-active {
    transition: none;
  }
}
</style>
