<template>
  <!--
    Globale Belohnungs-Animation (XP, Mastery, Level).

    Rendert selbst nichts; ruft beim Mount und bei `trigger` die zentrale
    `useFloatingRewards`-API. Damit gibt es zwei gleichwertige Einstiege:
    - deklarativ: diese Komponente mit Props (Koordinaten, Typ, Menge),
    - imperativ: `spawn`/`spawnSkillReward`/`spawnLevelUp` direkt.

    Beide nutzen dieselbe Layer (`FloatingRewardLayer.vue`, global in
    `MainLayout`) und dieselben Daten (`data/rewardStyles.js`).
  -->
  <span class="reward-animation" aria-hidden="true"/>
</template>

<script setup>
import {onMounted, watch} from 'vue'

import {useFloatingRewards} from '@/composables/useFloatingRewards'

const props = defineProps({
  // Eintrag aus `data/rewardStyles.js` (xp, mastery, skill-level, …)
  type: {type: String, default: 'xp'},
  amount: {type: Number, default: 1},

  // Zielkoordinate in px. Ohne x/y: Bildschirmmitte.
  x: {type: Number, default: null},
  y: {type: Number, default: null},

  // Überschreibt Label/Subtitle aus der Registry (optional).
  text: {type: String, default: ''},
  subtitle: {type: String, default: ''},

  // Skillpunkte einzeln: hochzählende Hauptzahl ohne Einzelzahlen.
  individually: {type: Boolean, default: false},

  // Level-Up: von/bis (statt amount).
  levelFrom: {type: Number, default: null},
  levelTo: {type: Number, default: null},

  // Optionales Farb-Override der Animation (nur XP/Mastery). Leer = Registry.
  xpColor: {type: String, default: ''},
  masteryColor: {type: String, default: ''},

  // false = nicht automatisch beim Mount, nur über `play()`.
  trigger: {type: Boolean, default: true}
})

const {spawn, spawnSkillReward, spawnLevelUp} = useFloatingRewards()

function resolveOrigin() {
  return {
    x: Number.isFinite(props.x) ? props.x : Math.round(window.innerWidth / 2),
    y: Number.isFinite(props.y) ? props.y : Math.round(window.innerHeight / 2)
  }
}

/**
 * Farb-Override aus den Props (nur XP/Mastery; sonst keine Farbe).
 *
 * @returns {string|undefined}
 */
function resolveColor () {
  if (props.type === 'xp' && props.xpColor) {
    return props.xpColor
  }

  if (props.type === 'mastery' && props.masteryColor) {
    return props.masteryColor
  }

  return undefined
}

/**
 * Startet die Animation mit den aktuellen Props.
 */
function play() {
  if (Number.isFinite(props.levelFrom) && Number.isFinite(props.levelTo)) {
    spawnLevelUp({from: props.levelFrom, to: props.levelTo})

    return
  }

  const color = resolveColor()

  if (props.individually) {
    spawnSkillReward({
      type: props.type,
      amount: props.amount,
      individually: true,
      color
    })

    return
  }

  const {x, y} = resolveOrigin()

  spawn({
    type: props.type,
    amount: props.amount,
    x,
    y,
    text: props.text || undefined,
    subtitle: props.subtitle || undefined,
    color
  })
}

onMounted(() => {
  if (props.trigger) {
    play()
  }
})

watch(
  () => props.trigger,
  value => {
    if (value) {
      play()
    }
  }
)

defineExpose({play})
</script>

<style scoped>
/* Die Komponente ist unsichtbar; alles Visuelle lebt in der Layer. */
.reward-animation {
  display: none;
}
</style>
