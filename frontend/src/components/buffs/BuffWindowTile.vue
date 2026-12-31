<!--
  Einzelne Buff-Kachel im HUD: quadratisch, Icon + Akzent, abgerundeter
  SVG-Rahmen läuft im Uhrzeigersinn mit der Restzeit ab.
-->
<template>
  <div
    class="buff-window-tile"
    :class="[
      {
        'buff-window-tile--ending': isEnding,
        'buff-window-tile--swap': swapping
      },
      swapping ? `buff-window-tile--swap-tier-${boomTier}` : ''
    ]"
    :style="{
      '--buff-accent': buff.accent,
      '--buff-icon-size': `${buff.iconSize || 26}px`
    }"
    role="listitem"
    :aria-label="ariaLabel"
    tabindex="0"
    @contextmenu.prevent="deactivateBuff"
  >
    <span class="buff-window-tile__glow" aria-hidden="true"/>
    <span class="buff-window-tile__burst" aria-hidden="true"/>

    <span class="buff-window-tile__inner">
      <q-icon
        :name="buff.icon"
        class="buff-window-tile__icon"
      />
    </span>

    <svg
      class="buff-window-tile__ring"
      viewBox="0 0 56 56"
      aria-hidden="true"
    >
      <rect
        class="buff-window-tile__ring-track"
        x="2"
        y="2"
        width="52"
        height="52"
        rx="13"
        ry="13"
        pathLength="100"
      />
      <rect
        class="buff-window-tile__ring-progress"
        x="2"
        y="2"
        width="52"
        height="52"
        rx="13"
        ry="13"
        pathLength="100"
        :style="{strokeDashoffset: dashOffset}"
      />
    </svg>

    <QTooltipWrapper
      :delay="350"
      anchor="top right"
      self="bottom right"
      click-to-persist
    >
      <div
        class="buff-window-tip"
        :style="{'--buff-tip-accent': buff.accent || 'var(--q-primary)'}"
      >
        <div class="buff-window-tip__head">
          <div class="buff-window-tip__title">{{ title }}</div>
          <span class="buff-window-tip__tier">
            <span
              class="buff-window-tip__tier-label"
              :class="`buff-window-tip__tier-num--${tier}`"
            >{{ tierPrefix }}</span>
            <span
              class="buff-window-tip__tier-num"
              :class="`buff-window-tip__tier-num--${tier}`"
            >{{ tier }}</span>
            <span class="buff-window-tip__tier-num buff-window-tip__tier-num--max">/</span>
            <span class="buff-window-tip__tier-num buff-window-tip__tier-num--max">{{ tierMax }}</span>
          </span>
        </div>
        <div class="buff-window-tip__meta">
          <span
            class="buff-window-tip__tier-num buff-window-tip__meta-category"
            :class="`buff-window-tip__tier-num--${tier}`"
          >{{ category }}</span>
          <span class="buff-window-tip__meta-rest"> · {{ remainingLabel }}</span>
        </div>
        <div
          v-if="effectLabel"
          class="buff-window-tip__effect"
        >{{ effectLabel }}</div>
        <div class="buff-window-tip__desc">{{ description }}</div>
        <div class="buff-window-tip__hint">{{ removeHint }}</div>
      </div>
    </QTooltipWrapper>
  </div>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'

import QTooltipWrapper from '@/components/general/QTooltipWrapper.vue'
import {useStoreBuffRuntime} from '@/stores/buffs/storeBuffRuntime'
import {getGlobalLanguage} from '@/utils/browserUtils'

const props = defineProps({
  buff: {
    type: Object,
    required: true
  },
  entry: {
    type: Object,
    required: true
  }
})

const runtime = useStoreBuffRuntime()
const isGerman = computed(() => getGlobalLanguage() === 'de')

// Stufenwechsel derselben Gruppe (gleiche Kachel-Key): kurzer Boom-Pop
// statt Fade-out/Fade-in. Intensität folgt der Zielstufe (1 klein, 2 mittel,
// 3 groß); auch der erstmalige Start aus dem Nichts boomt passend.
const swapping = ref(false)
let swapTimer = null

const boomTier = computed(() => {
  const tier = Number(props.buff?.tier ?? props.entry?.tier) || 1

  return Math.min(3, Math.max(1, tier))
})

const boomDuration = computed(() => ({
  1: 500,
  2: 680,
  3: 880
}[boomTier.value] || 600))

function triggerBoom() {
  if (swapTimer !== null) {
    clearTimeout(swapTimer)
    swapTimer = null
  }

  swapping.value = false

  nextTick(() => {
    swapping.value = true
    swapTimer = setTimeout(() => {
      swapping.value = false
      swapTimer = null
    }, boomDuration.value + 40)
  })
}

watch(
  () => props.entry.id,
  (next, previous) => {
    if (!previous || previous === next) {
      return
    }

    triggerBoom()
  }
)

onMounted(triggerBoom)

onBeforeUnmount(() => {
  if (swapTimer !== null) {
    clearTimeout(swapTimer)
    swapTimer = null
  }
})

const remainingMs = computed(() => runtime.remainingMs(props.entry))
const progress = computed(() => runtime.progress(props.entry))
const dashOffset = computed(() => 100 - (progress.value * 100))
const isEnding = computed(() => remainingMs.value > 0 && remainingMs.value <= 5000)

const title = computed(() => text(props.buff.title))
const category = computed(() => text(props.buff.category))
const description = computed(() => text(props.buff.description))
const effectLabel = computed(() => (
  props.buff.effect ? text(props.buff.effect) : ''
))
const BUFF_TIER_MAX = 3

const tier = computed(() => Math.max(
  1,
  Math.min(
    BUFF_TIER_MAX,
    Math.round(Number(props.buff?.tier ?? props.entry?.tier) || 1)
  )
))

const tierMax = BUFF_TIER_MAX

const tierPrefix = computed(() => text({
  de: 'Stufe',
  en: 'Tier'
}))

const remainingClock = computed(() => {
  const totalSeconds = Math.max(0, Math.ceil(remainingMs.value / 1000))

  if (totalSeconds >= 60) {
    const minutes = Math.floor(totalSeconds / 60)
    const seconds = String(totalSeconds % 60).padStart(2, '0')

    return `${minutes}:${seconds}`
  }

  return `${totalSeconds} s`
})

const remainingLabel = computed(() => text({
  de: `Noch ${remainingClock.value}`,
  en: `${remainingClock.value} left`
}))

const ariaLabel = computed(() => text({
  de: `${title.value}, ${category.value}, noch ${remainingClock.value}`,
  en: `${title.value}, ${category.value}, ${remainingClock.value} left`
}))

const removeHint = computed(() => text({
  de: 'Rechtsklick: Buff beenden',
  en: 'Right-click: remove buff'
}))

function text(entry) {
  return isGerman.value ? entry.de : entry.en
}

function deactivateBuff() {
  runtime.deactivate(props.buff.id)
}
</script>

<style scoped lang="scss">
.buff-window-tile {
  position: relative;
  width: 56px;
  height: 56px;
  flex: none;
  border-radius: 14px;
  pointer-events: auto;
  outline: none;
  filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.34));
  transition: transform 180ms ease;
}

.buff-window-tile:hover,
.buff-window-tile:focus-visible {
  transform: translateY(-2px);
}

.buff-window-tile:focus-visible {
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--buff-accent) 65%, transparent);
}

.buff-window-tile__inner {
  position: absolute;
  inset: 4px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border-radius: 11px;
  background:
    radial-gradient(
      circle at 34% 24%,
      color-mix(in srgb, var(--buff-accent) 34%, transparent),
      transparent 68%
    ),
    linear-gradient(145deg, rgba(36, 40, 52, 0.94), rgba(14, 16, 24, 0.95));
  box-shadow:
    inset 0 0 0 1px color-mix(in srgb, var(--buff-accent) 24%, transparent),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.buff-window-tile__glow {
  position: absolute;
  inset: 4px;
  z-index: 1;
  border-radius: 11px;
  background: radial-gradient(
    circle at 30% 20%,
    color-mix(in srgb, var(--buff-accent) 42%, transparent),
    transparent 62%
  );
  opacity: 0.55;
  pointer-events: none;
}

.buff-window-tile__burst {
  position: absolute;
  inset: -1px;
  z-index: 0;

  border: 2px solid var(--buff-accent);
  border-radius: 15px;

  box-shadow: 0 0 18px color-mix(in srgb, var(--buff-accent) 65%, transparent);

  opacity: 0;
  pointer-events: none;
  transform: scale(1);
}

.buff-window-tile__icon {
  position: relative;
  z-index: 1;
  font-size: var(--buff-icon-size, 26px);
  color: var(--buff-accent);
  filter: drop-shadow(
    0 0 7px color-mix(in srgb, var(--buff-accent) 58%, transparent)
  );
}

.buff-window-tile__ring {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
}

.buff-window-tile__ring rect {
  fill: none;
  stroke-width: 2.5;
}

.buff-window-tile__ring-track {
  stroke: color-mix(in srgb, currentColor 20%, transparent);
}

.buff-window-tile__ring-progress {
  stroke: var(--buff-accent);
  stroke-linecap: round;
  stroke-dasharray: 100;
  transition: stroke-dashoffset 220ms linear;
  filter: drop-shadow(
    0 0 3px color-mix(in srgb, var(--buff-accent) 55%, transparent)
  );
}

.buff-window-tile--ending .buff-window-tile__ring-progress {
  animation: buff-window-tile-pulse 1s ease-in-out infinite;
}

@keyframes buff-window-tile-pulse {
  0%,
  100% {
    opacity: 1;
  }

  50% {
    opacity: 0.55;
  }
}

// Stufenwechsel: eindrucksvoller „Boom“-Pop der Kachel + Glow/Icon-Impuls.
// Stufe 1 = klein, Stufe 2 = mittel, Stufe 3 = groß; bewusst langsam genug,
// dass der Wechsel als eigene Szene wahrgenommen wird.
.buff-window-tile--swap-tier-1 {
  --boom-scale: 1.14;
  --boom-duration: 460ms;
  --boom-glow-scale: 1.2;
  --boom-glow-opacity: 0.8;
  --boom-icon-scale: 1.1;
  --boom-burst-scale: 1.5;
  --boom-burst-opacity: 0.35;
}

.buff-window-tile--swap-tier-2 {
  --boom-scale: 1.3;
  --boom-duration: 640ms;
  --boom-glow-scale: 1.42;
  --boom-glow-opacity: 0.95;
  --boom-icon-scale: 1.24;
  --boom-burst-scale: 1.85;
  --boom-burst-opacity: 0.55;
}

.buff-window-tile--swap-tier-3 {
  --boom-scale: 1.52;
  --boom-duration: 840ms;
  --boom-glow-scale: 1.68;
  --boom-glow-opacity: 1;
  --boom-icon-scale: 1.4;
  --boom-burst-scale: 2.25;
  --boom-burst-opacity: 0.75;
}

.buff-window-tile--swap {
  animation: buff-window-tile-boom var(--boom-duration, 640ms)
    cubic-bezier(0.18, 0.82, 0.24, 1);
}

.buff-window-tile--swap .buff-window-tile__glow {
  animation: buff-window-tile-boom-glow var(--boom-duration, 640ms) ease-out;
}

.buff-window-tile--swap .buff-window-tile__burst {
  animation: buff-window-tile-boom-burst var(--boom-duration, 640ms) ease-out;
}

.buff-window-tile--swap .buff-window-tile__inner {
  animation: buff-window-tile-boom-inner var(--boom-duration, 640ms) ease-out;
}

.buff-window-tile--swap .buff-window-tile__icon {
  animation: buff-window-tile-boom-icon var(--boom-duration, 640ms) ease-out;
}

@keyframes buff-window-tile-boom {
  0% {
    transform: scale(0.96);
  }

  18% {
    transform: scale(1.04);
  }

  46% {
    transform: scale(var(--boom-scale, 1.3));
  }

  72% {
    transform: scale(0.98);
  }

  100% {
    transform: scale(1);
  }
}

@keyframes buff-window-tile-boom-glow {
  0% {
    opacity: 0.55;
    transform: scale(1);
  }

  42% {
    opacity: var(--boom-glow-opacity, 1);
    transform: scale(var(--boom-glow-scale, 1.42));
  }

  100% {
    opacity: 0.55;
    transform: scale(1);
  }
}

@keyframes buff-window-tile-boom-burst {
  0% {
    opacity: 0;
    transform: scale(0.82);
  }

  24% {
    opacity: var(--boom-burst-opacity, 0.55);
    transform: scale(1.02);
  }

  100% {
    opacity: 0;
    transform: scale(var(--boom-burst-scale, 1.85));
  }
}

@keyframes buff-window-tile-boom-inner {
  0% {
    filter: brightness(1);
  }

  42% {
    filter: brightness(1.34);
  }

  100% {
    filter: brightness(1);
  }
}

@keyframes buff-window-tile-boom-icon {
  0% {
    transform: scale(1);
  }

  44% {
    transform: scale(var(--boom-icon-scale, 1.24));
  }

  100% {
    transform: scale(1);
  }
}

.buff-window-tip__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.buff-window-tip__title {
  min-width: 0;

  font-size: 12px;
  font-weight: 600;
}

.buff-window-tip__tier {
  display: inline-flex;
  align-items: baseline;
  gap: 2px;
  flex: 0 0 auto;

  padding: 1px 6px;

  border: 1px solid color-mix(in srgb, var(--buff-tip-accent) 45%, transparent);
  border-radius: 999px;

  background: color-mix(in srgb, var(--buff-tip-accent) 14%, transparent);
  color: inherit;

  font-size: 9px;
  line-height: 1.5;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  white-space: nowrap;
}

.buff-window-tip__tier-label {
  color: var(--buff-tip-accent);
}

.buff-window-tip__tier-num {
  color: var(--buff-tip-accent);
}

/* Stufe 1 → 3 wie auf der Tools-Test-Konzeptseite: schwach → stark. */
.buff-window-tip__tier-num--1 {
  opacity: 0.5;
  font-weight: 500;
}

.buff-window-tip__tier-num--2 {
  opacity: 0.75;
  font-weight: 600;
}

.buff-window-tip__tier-num--3,
.buff-window-tip__tier-num--max {
  opacity: 1;
  font-weight: 700;
}

.buff-window-tip__meta {
  margin-top: 2px;
  font-size: 10px;
}

.buff-window-tip__meta-rest {
  opacity: 0.7;
}

.buff-window-tip__effect {
  margin-top: 4px;

  color: var(--q-primary);

  font-size: 11px;
  font-weight: 700;
}

.buff-window-tip__desc {
  max-width: 220px;
  margin-top: 4px;
  font-size: 11px;
  line-height: 1.35;
  opacity: 0.8;
  white-space: normal;
}

.buff-window-tip__hint {
  margin-top: 5px;
  font-size: 10px;
  opacity: 0.55;
}

@media (prefers-reduced-motion: reduce) {
  .buff-window-tile,
  .buff-window-tile__ring-progress {
    transition: none;
  }

  .buff-window-tile--ending .buff-window-tile__ring-progress,
  .buff-window-tile--swap,
  .buff-window-tile--swap .buff-window-tile__glow,
  .buff-window-tile--swap .buff-window-tile__burst,
  .buff-window-tile--swap .buff-window-tile__inner,
  .buff-window-tile--swap .buff-window-tile__icon {
    animation: none;
  }
}

@media (max-width: 600px) {
  .buff-window-tile {
    width: 48px;
    height: 48px;
    border-radius: 12px;
  }

  .buff-window-tile__inner,
  .buff-window-tile__glow {
    border-radius: 9px;
  }

  .buff-window-tile__icon {
    font-size: calc(var(--buff-icon-size, 26px) * 0.86);
  }
}
</style>
