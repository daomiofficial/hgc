<template>
  <Teleport
    to="body"
    :disabled="within"
  >
    <!-- Rein dekorativ: klick-durchlässig und für Screenreader unsichtbar. -->
    <div
      class="floating-rewards"
      :class="{
        'floating-rewards--within': within,
        'floating-rewards--over-header': overHeader
      }"
      aria-hidden="true"
    >
      <!-- Lichtblitz hinter den großen Ereignissen (WoW-Anmutung). -->
      <div
        v-for="item in flashes"
        :key="`flash-${item.id}`"
        class="floating-rewards__flash"
        :style="{
          background: flashGradient(item),
          animationDuration: `${item.flashDuration ?? item.lifetime}ms`
        }"
      />

      <!-- Hochzählende Hauptzahl im Einzel-Modus: von hier springen die Zahlen. -->
      <span
        v-if="visibleCounter"
        :key="`counter-${visibleCounter.id}`"
        class="floating-counter"
        :class="`floating-counter--design-${visibleCounter.design || 'v1'}`"
        :style="counterStyle(visibleCounter)"
      >
        <span
          v-for="index in visibleCounter.sparkles"
          :key="`counter-sparkle-${visibleCounter.tier}-${index}`"
          class="floating-reward__sparkle floating-reward__sparkle--spread"
          :style="sparkleStyle(visibleCounter, index)"
        />

        <span class="floating-counter__main">
          <q-icon
            v-if="visibleCounter.icon"
            :name="visibleCounter.icon"
            class="floating-counter__icon"
          />
          <span
            :key="`counter-tier-${visibleCounter.tier}`"
            class="floating-counter__value"
            :class="`floating-counter__value--tier-${visibleCounter.tier}`"
          >
            {{ visibleCounter.text }}
          </span>
        </span>
        <span class="floating-counter__label">{{ visibleCounter.label }}</span>
      </span>

      <span
        v-for="item in visibleItems"
        :key="item.id"
        class="floating-reward"
        :class="[
          `floating-reward--${item.motion}`,
          `floating-reward--design-${item.design || 'v1'}`,
          `floating-reward--type-${item.type || 'unknown'}`,
          {
            'floating-reward--uppercase': item.uppercase,
            'floating-reward--blur': item.motion === 'float' ||
              item.motion === 'fountain'
          }
        ]"
        :style="rewardStyle(item)"
      >
        <!-- Glow + Ringe nur bei Aufstiegen, nicht bei laufenden Zahlen. -->
        <span
          v-if="item.fx"
          class="floating-reward__fx"
        >
          <span class="floating-reward__glow"/>
          <span class="floating-reward__ring"/>
          <span class="floating-reward__ring floating-reward__ring--late"/>
        </span>

        <!-- Kleine Funken: bei Zahlen über das ganze Wort verteilt, bei Aufstiegen sternförmig. -->
        <span
          v-for="index in item.sparkles"
          :key="`sparkle-${index}`"
          class="floating-reward__sparkle"
          :class="`floating-reward__sparkle--${item.sparkleMode}`"
          :style="sparkleStyle(item, index)"
        />

        <span
          :key="`level-main-${item.number !== undefined ? item.pulse : 0}`"
          class="floating-reward__main"
          :class="{
            'floating-reward__main--level-pop': item.number !== undefined && item.pulse > 0
          }"
        >
          <q-icon
            v-if="item.icon"
            :name="item.icon"
            class="floating-reward__icon"
          />

          <!-- Level-Up: Präfix steht, die Zahl springt von Stufe zu Stufe. -->
          <template v-if="item.number !== undefined">
            <span class="floating-reward__text">{{ item.prefix }}</span>

            <span class="floating-reward__window">
              <span
                v-if="item.pulse > 0"
                :key="`level-ghost-${item.pulse}`"
                class="floating-reward__ghost"
              >
                {{ item.number - 1 }}
              </span>

              <span
                :key="`level-number-${item.pulse}`"
                class="floating-reward__number"
                :class="{
                  'floating-reward__number--final': item.final,
                  'floating-reward__number--pop': item.pulse > 0
                }"
              >
                {{ item.number }}
              </span>
            </span>
          </template>

          <span
            v-else
            class="floating-reward__text"
          >{{ item.text }}</span>
        </span>

        <span
          v-if="item.subtitle"
          class="floating-reward__sub"
        >
          {{ item.subtitle }}
        </span>
      </span>
    </div>
  </Teleport>
</template>

<script setup>
import {computed} from 'vue'

import {useFloatingRewards} from '@/composables/useFloatingRewards'

const {items, counter} = useFloatingRewards()

const props = defineProps({
  // Nur Items dieser Design-Version rendern (Default: alle).
  design: {type: String, default: ''},

  // true = Layer liegt im Container der Seite (Testbühne) statt global.
  within: {type: Boolean, default: false},

  // Surface-Filter: 'app' = normaler App-Betrieb, 'tools-test' = Testseite.
  surface: {type: String, default: 'app'},

  // true = Vollbild über dem Header (z-index 9999); false = darunter.
  overHeader: {type: Boolean, default: true}
})

const itemsOfSurface = computed(() => items.value.filter(
  item => (item.surface || 'app') === props.surface
))

// Zwei Instanzen teilen sich denselben Store: die App nutzt `surface="app"`,
// die Testseite eine eigene Surface und blendet alle Designs gemeinsam ein.
const visibleItems = computed(() => (
  props.design
    ? itemsOfSurface.value.filter(item => (item.design || 'v1') === props.design)
    : itemsOfSurface.value
))

const visibleCounter = computed(() => {
  const current = counter.value

  if (
    !current ||
    (current.surface || 'app') !== props.surface ||
    (props.design && (current.design || 'v1') !== props.design)
  ) {
    return null
  }

  return current
})

const flashes = computed(() => visibleItems.value.filter(item => item.flash))

// Funken-Größe je Größenstufe der Hauptzahl (gleiche Stufen wie die
// Schriftgrößen: 2,6 → 3,1 → 3,7 → 4,5 → 5,6 rem). Funken wachsen also mit.
const COUNTER_TIER_SPARKLE_SCALE = [1, 1.2, 1.45, 1.75, 2.15]

/**
 * Hauptzahl: gleiche Optik wie die Belohnungen, nur größer und statisch.
 */
function counterStyle (item) {
  const scale = COUNTER_TIER_SPARKLE_SCALE[item.tier] ?? 1

  return {
    left: `${item.x}px`,
    top: `${item.y}px`,
    '--reward-color': item.color,
    '--reward-color-dark': item.colorDark,
    '--reward-duration': `${item.lifetime}ms`,
    '--counter-sparkle-scale': scale
  }
}

/**
 * Alles Visuelle kommt als CSS-Variable aus der Registry – die CSS-Klassen
 * kennen keine Farben und keine Typen mehr, nur noch Bewegungsarten.
 */
function rewardStyle (item) {
  return {
    left: `${item.x}px`,
    top: `${item.y}px`,
    '--drift': `${item.drift}px`,
    '--fountain-x': `${item.fountainX ?? 0}px`,
    '--fountain-y': `${item.fountainY ?? 0}px`,
    '--tilt': `${item.tilt ?? 0}deg`,
    '--reward-color': item.color,
    '--reward-color-dark': item.colorDark,
    '--reward-duration': `${item.lifetime}ms`,
    fontSize: item.size
  }
}

function flashGradient (item) {
  return `radial-gradient(circle at 50% 42%, ${item.color}59 0%, ${item.colorDark}26 36%, transparent 70%)`
}

/**
 * Funken-Geometrie. Deterministisch aus Item-ID + Index, damit die Funken
 * bei einem Re-Render nicht an andere Positionen springen.
 *
 * 'burst'  – sternförmig vom Zentrum nach außen (Aufstiege).
 * 'spread' – über die ganze Wortbreite verteilt, steigen leicht auf (Zahlen).
 */
function sparkleStyle (item, index) {
  const count = item.sparkles
  const seed = item.id * 31 + index * 17

  if (item.sparkleMode === 'spread') {
    const step = count > 1 ? 92 / (count - 1) : 0
    // Hauptzahl-Funken wachsen mit der Größenstufe mit (auch der Aufstieg).
    const tierScale = item.tier !== undefined
      ? (COUNTER_TIER_SPARKLE_SCALE[item.tier] ?? 1)
      : 1

    return {
      '--x': `${Math.round(4 + step * (index - 1) + (seed % 5) - 2)}%`,
      '--y': `${Math.round(15 + (seed % 70))}%`,
      '--rise': `${Math.round(item.sparkleSpread * tierScale * (0.6 + (seed % 40) / 100))}px`,
      '--delay': `${seed % 240}ms`
    }
  }

  const angle = Math.round((360 / count) * (index - 1) + (seed % 24) - 12)
  const distance = Math.round(item.sparkleSpread * (0.6 + (seed % 40) / 100))
  const delay = seed % 140

  return {
    '--angle': `${angle}deg`,
    '--distance': `${distance}px`,
    '--delay': `${delay}ms`
  }
}
</script>

<style scoped lang="scss">
/*
 * Eigene Ebene über allem (Header 2000, Dialoge 6000): Belohnungen sollen
 * sichtbar sein, ohne Klicks zu blockieren.
 */
.floating-rewards {
  position: fixed;
  inset: 0;
  z-index: 1003;
  pointer-events: none;
  overflow: hidden;
}

.floating-rewards--over-header:not(.floating-rewards--within) {
  z-index: 9999;
}

/*
 * Testbühne: gleiche Optik, aber im Container der Seite verankert.
 * Nur Design-Test-Instanzen nutzen das (`within`), der App-Betrieb bleibt fix.
 */
.floating-rewards--within {
  position: absolute;
  z-index: 4;
}

/* Design V2–V5 (Testbühne): große Ereignisse füllen die Bühne (VG1-Größe),
   VG6 bleibt bewusst beim normalen Level-Up. */
.floating-rewards--within .floating-reward--celebrate.floating-reward--design-v2 .floating-reward__text,
.floating-rewards--within .floating-reward--celebrate.floating-reward--design-v2 .floating-reward__number,
.floating-rewards--within .floating-reward--celebrate.floating-reward--design-v3 .floating-reward__text,
.floating-rewards--within .floating-reward--celebrate.floating-reward--design-v3 .floating-reward__number,
.floating-rewards--within .floating-reward--celebrate.floating-reward--design-v4 .floating-reward__text,
.floating-rewards--within .floating-reward--celebrate.floating-reward--design-v4 .floating-reward__number,
.floating-rewards--within .floating-reward--celebrate.floating-reward--design-v5 .floating-reward__text,
.floating-rewards--within .floating-reward--celebrate.floating-reward--design-v5 .floating-reward__number {
  font-size: clamp(4rem, 20vmin, 18rem) !important;
}

/* LU1-3 (Level-Up v2): großes Ereignis füllt auch außerhalb der Bühne das Bild. */
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v2 .floating-reward__text,
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v2 .floating-reward__number {
  font-size: clamp(4rem, 20vmin, 18rem) !important;
}

/* LU1-2 / LU1-2-2 / LU1-2-3 / LU1-2-4 (v17–v20): mittlere Größe zwischen LU1 und LU1-3. */
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v17 .floating-reward__text,
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v17 .floating-reward__number,
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v18 .floating-reward__text,
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v18 .floating-reward__number,
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v19 .floating-reward__text,
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v19 .floating-reward__number,
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v20 .floating-reward__text,
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v20 .floating-reward__number {
  font-size: clamp(3.8rem, 10vmin, 9rem) !important;
}

/* LU1-2-2/3: ruhiger Auftritt ohne Start-Bubble (nur der Wechsel bubbled). */
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v18,
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v19 {
  animation-name: reward-level-quiet-in;
}

/* LU1-2-4: langsames Einfaden + Wartezeit vor dem Level-Up (Anticipation). */
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v20 {
  animation-name: reward-level-anticipation;
}

/* LU1-2-2: Zahl bleibt beim Start ruhig, bubbled erst beim Wechsel. */
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v18 .floating-reward__number:not(.floating-reward__number--pop) {
  animation: none;
}

/* LU1-2-3/4: Zahl selbst ruhig, stattdessen bubbled die ganze Level-Zeile. */
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v19 .floating-reward__number,
.floating-reward--celebrate.floating-reward--type-profile-level.floating-reward--design-v20 .floating-reward__number {
  animation: none;
}

.floating-reward--design-v19 .floating-reward__main--level-pop,
.floating-reward--design-v20 .floating-reward__main--level-pop {
  animation: reward-level-line-bubble 620ms cubic-bezier(0.16, 0.86, 0.3, 1.12);
}

.floating-reward {
  position: absolute;
  transform: translate(-50%, -50%);

  display: flex;
  flex-direction: column;
  align-items: center;

  font-weight: 800;
  letter-spacing: 0.02em;
  white-space: nowrap;

  will-change: transform, opacity;
}

/* XP/Mastery: Blur hinter der Zahl, weich nach außen auslaufend.
   Der Blur sitzt auf einem Pseudo-Element (kein Filter auf dem Parent),
   damit der Backdrop die Seite sieht; die Maske blendet die Kante aus. */
.floating-reward--blur::before {
  content: '';

  position: absolute;
  inset: -22px -30px;

  z-index: 0;

  border-radius: 999px;
  background: color-mix(in srgb, var(--reward-color) 8%, transparent);

  backdrop-filter: blur(8px) saturate(1.1);
  -webkit-backdrop-filter: blur(8px) saturate(1.1);

  -webkit-mask-image: radial-gradient(
    ellipse at center,
    #000 30%,
    transparent 72%
  );
  mask-image: radial-gradient(
    ellipse at center,
    #000 30%,
    transparent 72%
  );

  pointer-events: none;
}

.floating-reward--uppercase {
  text-transform: uppercase;
  letter-spacing: 0.08em;
}

/* Hochzählende Hauptzahl: bleibt unten stehen, mit Icon, Glow, Halo und Funken. */
.floating-counter {
  position: absolute;
  transform: translate(-50%, -50%);

  /* Über den Einzelzahlen: die Hauptzahl darf nicht verdeckt werden. */
  z-index: 5;

  display: flex;
  flex-direction: column;
  align-items: center;

  font-size: 1.75rem;
  font-weight: 800;
  white-space: nowrap;

  filter: drop-shadow(0 3px 0 rgba(0, 0, 0, 0.6));

  animation: reward-counter var(--reward-duration) ease-out forwards;
  will-change: transform, opacity;
}

/* Farbiger Glow-Halo + dunkler Halo: hält die Hauptzahl lesbar. */
.floating-counter::before {
  content: '';

  position: absolute;
  inset: -22px -30px;
  z-index: -1;

  border-radius: 999px;
  background:
    radial-gradient(
      ellipse at center,
      color-mix(in srgb, var(--reward-color) 26%, transparent) 0%,
      transparent 64%
    ),
    radial-gradient(
      ellipse at center,
      rgba(0, 0, 0, 0.55) 0%,
      rgba(0, 0, 0, 0.25) 55%,
      transparent 78%
    );

  animation: reward-counter-halo var(--reward-duration) ease-out forwards;
}

.floating-counter__main {
  position: relative;
  z-index: 1;

  display: flex;
  align-items: center;
  gap: 0.25em;
}

.floating-counter__icon {
  font-size: 0.82em;
  color: var(--reward-color);

  filter:
    drop-shadow(0 0 4px var(--reward-color))
    drop-shadow(0 0 10px color-mix(in srgb, var(--reward-color) 70%, transparent));
}

.floating-counter__value {
  font-size: 2.6rem;
  line-height: 1;

  background: linear-gradient(
    180deg,
    #ffffff 0%,
    var(--reward-color) 58%,
    var(--reward-color-dark) 100%
  );
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;

  /* Glow in der Reward-Farbe wie bei der Summary-Animation. */
  filter:
    drop-shadow(0 0 4px var(--reward-color))
    drop-shadow(0 0 10px color-mix(in srgb, var(--reward-color) 70%, transparent));

  // Ploppt beim Stufenwechsel kurz auf (Element wird per :key neu gemountet).
  animation: reward-counter-bubble 420ms cubic-bezier(0.2, 0.8, 0.3, 1);

  &--tier-1 {
    font-size: 3.1rem;
  }

  &--tier-2 {
    font-size: 3.7rem;
  }

  &--tier-3 {
    font-size: 4.5rem;
  }

  &--tier-4 {
    font-size: 5.6rem;
  }
}

.floating-counter__label {
  margin-top: 2px;

  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--reward-color);
  opacity: 0.92;
}

.floating-reward__main {
  position: relative;
  z-index: 1;

  display: flex;
  align-items: center;
  gap: 0.35em;

  /* Weiche Kontur - funktioniert auch mit Verlaufs-Text. */
  filter: drop-shadow(0 2px 0 rgba(0, 0, 0, 0.6));
}

/* Verlauf von fast weiß über die Akzentfarbe in den dunklen Ton. */
.floating-reward__text,
.floating-reward__number {
  background: linear-gradient(
    180deg,
    #ffffff 0%,
    var(--reward-color) 58%,
    var(--reward-color-dark) 100%
  );
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;

  /* Glow in der Reward-Farbe (XP/Mastery/Stufe). */
  filter:
    drop-shadow(0 0 4px var(--reward-color))
    drop-shadow(0 0 10px color-mix(in srgb, var(--reward-color) 70%, transparent));
}

/* --- Level-Up: springende Zahl --- */

.floating-reward__window {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.floating-reward__number {
  display: inline-block;

  font-size: 1.16em;
  font-variant-numeric: tabular-nums;

  // Neue Stufe springt von unten herein, schwingt kurz über und rastet ein.
  animation: reward-level-roll 620ms cubic-bezier(0.16, 0.86, 0.3, 1.12);

  &--final {
    animation-name: reward-level-settle;
    animation-duration: 900ms;
  }
}

/* Alte Stufe: steigt hinter der neuen Zahl auf und verblasst. */
.floating-reward__ghost {
  position: absolute;
  left: 50%;
  top: 50%;

  font-size: 0.72em;
  font-variant-numeric: tabular-nums;

  color: var(--reward-color);
  opacity: 0;

  animation: reward-level-ghost 700ms ease-out forwards;
}

.floating-reward__icon {
  color: var(--reward-color);
}

.floating-reward__sub {
  position: relative;
  z-index: 1;

  margin-top: 4px;
  font-size: 0.5em;
  font-weight: 700;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: var(--reward-color);
  opacity: 0.92;
}

/*
 * FX-Ebene: weicher Glow + zwei nach außen laufende Ringe.
 * currentColor übernimmt die Farbe des jeweiligen Typs.
 */
.floating-reward__fx {
  position: absolute;
  left: 50%;
  top: 50%;
  z-index: 0;
  color: var(--reward-color);
}

.floating-reward__glow {
  position: absolute;
  left: 50%;
  top: 50%;

  width: 340px;
  height: 340px;
  margin: -170px 0 0 -170px;

  border-radius: 50%;
  background: radial-gradient(circle, currentColor 0%, transparent 68%);
  opacity: 0;

  filter: blur(14px);
  animation: reward-glow var(--reward-duration) ease-out forwards;
}

.floating-reward__ring {
  position: absolute;
  left: 50%;
  top: 50%;

  width: 140px;
  height: 140px;
  margin: -70px 0 0 -70px;

  border: 2px solid currentColor;
  border-radius: 50%;
  opacity: 0;

  animation: reward-ring 1600ms cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
}

.floating-reward__ring--late {
  animation-delay: 420ms;
}

/*
 * Funken: kleine Punkte. Größe in em, damit sie mit der Schriftgröße des
 * Typs mitwächst.
 */
.floating-reward__sparkle {
  position: absolute;

  border-radius: 50%;
  background: var(--reward-color);
  box-shadow: 0 0 0.25em currentColor;
  color: var(--reward-color);

  opacity: 0;
}

/* Sternförmig nach außen – Aufstiege. */
.floating-reward__sparkle--burst {
  left: 50%;
  top: 50%;
  z-index: 0;

  width: 0.12em;
  height: 0.12em;
  margin: -0.06em 0 0 -0.06em;

  transform: rotate(var(--angle)) translateX(0);
  animation: reward-sparkle-burst 820ms ease-out forwards;
  animation-delay: var(--delay);
}

/* Über das ganze Wort verteilt – Zahlen. Liegt vor dem Text, damit die
   Glitzerpunkte auch auf den Buchstaben sichtbar sind. */
.floating-reward__sparkle--spread {
  left: var(--x);
  top: var(--y);
  z-index: 2;

  /* Größe skaliert mit der Hauptzahl-Stufe (`--counter-sparkle-scale`). */
  --sparkle-scale: var(--counter-sparkle-scale, 1);

  width: calc(0.16em * var(--sparkle-scale));
  height: calc(0.16em * var(--sparkle-scale));
  margin: calc(-0.08em * var(--sparkle-scale)) 0 0 calc(-0.08em * var(--sparkle-scale));

  animation: reward-sparkle-spread 900ms ease-out forwards;
  animation-delay: var(--delay);
}

/* Funken-Glow der Hauptzahl wächst ebenfalls mit. */
.floating-counter .floating-reward__sparkle {
  box-shadow: 0 0 calc(0.25em * var(--counter-sparkle-scale, 1)) currentColor;
}

/* --- Bewegungsarten --- */

.floating-reward--float {
  animation: reward-float var(--reward-duration) cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
}

/* Brunnen: einzelne Zahlen schießen in verschiedene Richtungen nach oben. */
.floating-reward--fountain {
  animation: reward-fountain var(--reward-duration) cubic-bezier(0.16, 0.84, 0.32, 1) forwards;
}

.floating-reward--rise {
  animation: reward-rise var(--reward-duration) cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
}

.floating-reward--celebrate {
  animation: reward-celebrate var(--reward-duration) cubic-bezier(0.2, 0.7, 0.3, 1) forwards;
}

.floating-rewards__flash {
  position: absolute;
  inset: 0;
  animation: reward-flash var(--reward-duration, 2600ms) ease-out forwards;
}

/* --- Keyframes --- */

@keyframes reward-float {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.55);
  }

  /* Section 1: Zoom-/Bubble-Pop, ~1 s. */
  10% {
    opacity: 1;
    transform: translate(-50%, -60%) scale(1.22);
  }

  16.7% {
    transform: translate(-50%, -70%) scale(1);
  }

  /* Section 2: Zurückbouncen, nach oben floaten und ~5 s ausfaden. */
  100% {
    opacity: 0;
    transform: translate(calc(-50% + var(--drift)), -240%) scale(0.9);
  }
}

@keyframes reward-fountain {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) translate(0, 0) scale(0.35) rotate(0deg);
  }

  /* Section 1: Bubble-Pop, ~1 s. */
  10% {
    opacity: 1;
    transform:
      translate(-50%, -50%)
      translate(calc(var(--fountain-x) * 0.3), calc(var(--fountain-y) * 0.42))
      scale(1.18)
      rotate(calc(var(--tilt) * 0.5));
  }

  16.7% {
    opacity: 1;
    transform:
      translate(-50%, -50%)
      translate(calc(var(--fountain-x) * 0.9), calc(var(--fountain-y) * 0.95))
      scale(1)
      rotate(var(--tilt));
  }

  /* Section 2: Nach oben wegziehen und ~5 s ausfaden. */
  100% {
    opacity: 0;
    transform:
      translate(-50%, -50%)
      translate(calc(var(--fountain-x) * 1.15), calc(var(--fountain-y) + 26px))
      scale(0.92)
      rotate(calc(var(--tilt) * 1.4));
  }
}

/* Farbiger Halo um die Hauptzahl: sanft auf- und wieder abbauend. */
@keyframes reward-counter-halo {
  0% {
    opacity: 0;
    transform: scale(0.72);
  }

  14% {
    opacity: 1;
    transform: scale(1);
  }

  84% {
    opacity: 0.9;
  }

  100% {
    opacity: 0;
    transform: scale(1.04);
  }
}

/* Hauptzahl: kurz aufpoppen, lange stehen, am Ende ausblenden. */
@keyframes reward-counter {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.55);
  }

  8% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1.06);
  }

  16% {
    transform: translate(-50%, -50%) scale(1);
  }

  88% {
    opacity: 1;
  }

  100% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(1);
  }
}

/* Bubbling: kurzer Aufplopp beim Wechsel der Größen-Stufe. */
@keyframes reward-counter-bubble {
  0% {
    transform: scale(0.72);
  }

  55% {
    transform: scale(1.16);
  }

  100% {
    transform: scale(1);
  }
}

@keyframes reward-rise {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.4);
  }

  /* Section 1: Pop – gleiche absolute Dauer wie vorher (~0,3 s / 0,6 s). */
  6.98% {
    opacity: 1;
    transform: translate(-50%, -55%) scale(1.3);
  }

  13.95% {
    transform: translate(-50%, -58%) scale(1);
  }

  /* Halten – unverändert (~1,35 s). */
  44.19% {
    opacity: 1;
    transform: translate(-50%, -62%) scale(1);
  }

  /* Ausfaden + Aufsteigen: 4× so lang wie vorher (langsames Rausfaden). */
  100% {
    opacity: 0;
    transform: translate(calc(-50% + var(--drift)), -100%) scale(0.95);
  }
}

@keyframes reward-celebrate {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.3);
  }

  /* Pop – gleiche absolute Dauer wie vorher (~0,3 s / 0,35 s). */
  5.19% {
    opacity: 1;
    transform: translate(-50%, -52%) scale(1.16);
  }

  11.69% {
    transform: translate(-50%, -54%) scale(1);
  }

  /* Halten – unverändert. */
  53.24% {
    opacity: 1;
    transform: translate(-50%, -56%) scale(1);
  }

  /* Ausfaden + Aufsteigen: 4× so lang wie vorher (langsames Rausfaden). */
  100% {
    opacity: 0;
    transform: translate(-50%, -72%) scale(1.04);
  }
}

@keyframes reward-level-quiet-in {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.97);
  }

  8% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }

  53.24% {
    opacity: 1;
    transform: translate(-50%, -56%) scale(1);
  }

  100% {
    opacity: 0;
    transform: translate(-50%, -72%) scale(1.04);
  }
}

@keyframes reward-level-anticipation {
  0% {
    opacity: 0;
    transform: translate(-50%, -50%) scale(0.96);
  }

  8% {
    opacity: 0.45;
    transform: translate(-50%, -50%) scale(0.98);
  }

  20% {
    opacity: 1;
    transform: translate(-50%, -50%) scale(1);
  }

  30% {
    opacity: 1;
    transform: translate(-50%, -53%) scale(1);
  }

  53% {
    opacity: 1;
    transform: translate(-50%, -56%) scale(1);
  }

  100% {
    opacity: 0;
    transform: translate(-50%, -72%) scale(1.04);
  }
}

@keyframes reward-level-line-bubble {
  0% {
    transform: scale(0.8);
  }

  45% {
    transform: scale(1.16);
  }

  70% {
    transform: scale(0.97);
  }

  100% {
    transform: scale(1);
  }
}

@keyframes reward-level-roll {
  0% {
    opacity: 0;
    transform: translateY(52%) scale(0.55);
  }

  55% {
    opacity: 1;
    transform: translateY(-9%) scale(1.14);
  }

  78% {
    transform: translateY(3%) scale(0.97);
  }

  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

/* Letzte Stufe: etwas größerer Nachhall, damit der Aufstieg „sitzt". */
@keyframes reward-level-settle {
  0% {
    opacity: 0;
    transform: translateY(40%) scale(0.7);
  }

  40% {
    opacity: 1;
    transform: translateY(-10%) scale(1.28);
  }

  62% {
    transform: translateY(3%) scale(0.97);
  }

  80% {
    transform: translateY(-2%) scale(1.04);
  }

  100% {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes reward-level-ghost {
  0% {
    opacity: 0.5;
    transform: translate(-50%, -50%) scale(1);
  }

  100% {
    opacity: 0;
    transform: translate(-50%, -180%) scale(0.78);
  }
}

@keyframes reward-glow {
  0% {
    opacity: 0;
    transform: scale(0.4);
  }

  10% {
    opacity: 0.55;
    transform: scale(1);
  }

  55% {
    opacity: 0.35;
    transform: scale(1.06);
  }

  100% {
    opacity: 0;
    transform: scale(1.15);
  }
}

@keyframes reward-ring {
  0% {
    opacity: 0;
    transform: scale(0.35);
  }

  12% {
    opacity: 0.7;
    transform: scale(0.6);
  }

  100% {
    opacity: 0;
    transform: scale(2.3);
  }
}

@keyframes reward-flash {
  0% {
    opacity: 0;
  }

  12% {
    opacity: 1;
  }

  100% {
    opacity: 0;
  }
}

@keyframes reward-sparkle-burst {
  0% {
    opacity: 0;
    transform: rotate(var(--angle)) translateX(0.3em) scale(0.5);
  }

  20% {
    opacity: 0.95;
  }

  100% {
    opacity: 0;
    transform: rotate(var(--angle)) translateX(var(--distance)) scale(1.15);
  }
}

@keyframes reward-sparkle-spread {
  0% {
    opacity: 0;
    transform: translateY(0.15em) scale(0.4);
  }

  22% {
    opacity: 0.95;
  }

  100% {
    opacity: 0;
    transform: translateY(calc(-1 * var(--rise))) scale(1.1);
  }
}

@media (prefers-reduced-motion: reduce) {
  .floating-reward,
  .floating-rewards__flash {
    animation-duration: 1200ms;
  }

  /* Ohne Bewegung: Stufenwechsel nur noch ausblenden/einblenden. */
  .floating-reward__number,
  .floating-reward__ghost {
    animation: none;
  }

  .floating-reward__ring,
  .floating-reward__glow,
  .floating-reward__sparkle {
    display: none;
  }
}
</style>
