/**
 * -------------------------------------------------------------------------
 * Floating Rewards
 *
 * WoW-artige aufsteigende Zahlen für Belohnungen (XP, Mastery) sowie
 * Stufen-Aufstiege (Skill-Stufe, Profil-Level, „Gemeistert"). Rein visuell:
 * hier wird nichts gebucht, nichts gespeichert, nichts berechnet.
 *
 * Verwendung:
 *   const {spawn} = useFloatingRewards()
 *   spawn({type: 'xp', amount: 12, x, y})
 *   spawn({type: 'profile-level', amount: 7})
 *
 * Design und Texte stehen gebündelt in `data/rewardStyles.js`; dieser
 * Composable baut daraus das fertige Item. Der Layer rendert nur noch.
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'

import {getGlobalLanguage} from '@/utils/browserUtils'
import {rewardStyles} from '@/data/rewardStyles'

const items = ref([])

// Hochzählende Hauptzahl für den Einzel-Modus.
const counter = ref(null)
let counterSequence = 0
let counterTimers = []

function clearCounterTimers () {
  counterTimers.forEach(timer => clearTimeout(timer))
  counterTimers = []
}

let sequence = 0

/**
 * Erzeugt eine neue schwebende Anzeige.
 *
 * @param {Object} options
 * @param {string} [options.type] Eintrag aus `rewardStyles`
 * @param {number} [options.amount] Menge/Stufe (nur für den Text)
 * @param {number} [options.x] Bildschirm-X in px
 * @param {number} [options.y] Bildschirm-Y in px
 * @param {string} [options.text] Überschreibt die Hauptzeile
 * @param {boolean} [options.fountain] Springt wie ein Brunnen nach oben weg
 */
function spawn ({
  type = 'xp',
  amount = 1,
  x,
  y,
  text,
  subtitle,
  fountain = false,
  fountainIndex = 0,
  fountainTotal = 1,
  lifetime: lifetimeOverride
} = {}) {
  const style = rewardStyles[type] ?? rewardStyles.xp
  const german = getGlobalLanguage() === 'de'
  const id = ++sequence
  const isFountain = fountain === true

  // Startpunkt: Bildschirmmitte, Klickpunkt oder bewusst zentriert.
  const originX = style.centered ? window.innerWidth / 2 : (x ?? window.innerWidth / 2)
  const originY = style.centered
    ? window.innerHeight * 0.42
    : (y ?? window.innerHeight / 2)

  // Brunnen: Fächer über ±70° ab der Senkrechten, damit sich die Zahlen
  // verteilen statt übereinanderzukleben; Distanz leicht variiert.
  let angle = 0
  let distance = 0

  if (isFountain) {
    const total = Math.max(1, Math.floor(Number(fountainTotal) || 1))
    const index = Math.max(0, Math.floor(Number(fountainIndex) || 0))
    const half = Math.max(1, (total - 1) / 2)

    // Symmetrisch um die Mitte: 0°, dann abwechselnd links/rechts.
    const offset = index % 2 === 0 ? index / 2 : -(index + 1) / 2

    angle = (offset / half) * 70 + (Math.random() * 10 - 5)
    distance = 85 + (index % 3) * 30 + Math.random() * 35
  }

  const radians = (angle * Math.PI) / 180
  const rawX = Math.round(Math.sin(radians) * distance)

  // Nicht aus dem Viewport schießen (Buttons sitzen oft am Rand).
  const edge = 110
  const fountainX = Math.max(
    -originX + edge,
    Math.min(window.innerWidth - originX - edge, rawX)
  )
  const fountainY =
    -Math.round(Math.cos(radians) * distance) - (isFountain ? 30 : 0)
  const tilt = isFountain ? Math.round(angle * 0.45) : 0
  const lifetime = isFountain
    ? 1900
    : (Number(lifetimeOverride) || style.lifetime)

  // Minimaler Startversatz, damit die Zahlen nicht exakt aus einem Punkt kommen.
  const jitterX = isFountain ? (Math.random() - 0.5) * 36 : 0
  const jitterY = isFountain ? (Math.random() - 0.5) * 20 : 0

  items.value.push({
    id,
    type,

    text: text ?? style.label(amount, german),
    subtitle: subtitle ?? (style.subtitle ? style.subtitle(german) : null),

    // Darstellung aus der Registry – der Layer setzt nur noch CSS-Variablen.
    color: style.color,
    colorDark: style.colorDark,
    icon: style.icon,
    size: isFountain ? '1.45rem' : style.size,
    motion: isFountain ? 'fountain' : style.motion,
    lifetime,
    fx: Boolean(style.fx),
    flash: Boolean(style.flash),
    uppercase: Boolean(style.uppercase),
    sparkles: isFountain ? 3 : (style.sparkles ?? 0),
    sparkleMode: style.sparkleMode ?? 'burst',
    sparkleSpread: style.sparkleSpread ?? 0,

    // Brunnen-Vektor (Startpunkt bleibt der Klickpunkt).
    fountainX,
    fountainY,
    tilt,

    x: originX + jitterX,
    y: originY + jitterY,

    // Etwas Streuung, damit mehrere Zahlen nicht exakt übereinander liegen.
    drift: (style.centered || isFountain)
      ? 0
      : Math.round((Math.random() - 0.5) * 80)
  })

  setTimeout(() => {
    items.value = items.value.filter(item => item.id !== id)
  }, lifetime)

  return id
}

/**
 * Ändert ein bereits erzeugtes Item reaktiv (Array-Index neu setzen, damit
 * die Tiefen-Reaktivität des Refs sicher greift).
 *
 * @param {number} id
 * @param {Object} patch
 */
function patchItem (id, patch) {
  const index = items.value.findIndex(item => item.id === id)

  if (index === -1) {
    return
  }

  items.value[index] = {...items.value[index], ...patch}
}

// Fester Startpunkt aller Skill-Belohnungen: unten mittig.
const REWARD_BOTTOM_OFFSET = 150
const REWARD_EDGE_SAFE = 120

// Einzelzahlen werden NICHT gedeckelt. Nur die Staffelung wird bei
// großen Mengen gestaucht, damit die Sequenz nicht minutenlang läuft.
const REWARD_INDIVIDUAL_STAGGER = 80
const REWARD_INDIVIDUAL_STAGGER_MIN = 12
const REWARD_INDIVIDUAL_SPAWN_MS = 3200

// Profil-Level-Up: erst steht die alte Stufe, dann springt die Zahl weiter.
const LEVEL_PRE_ROLL = 900
const LEVEL_STEP_MAX = 900
const LEVEL_STEP_MIN = 160
const LEVEL_ROLL_MAX_TOTAL = 2400
const LEVEL_HOLD = 1500
const LEVEL_FLASH_MAX = 2600

/**
 * @returns {{x: number, y: number}} Bildschirmpunkt unten mittig
 */
export function getRewardOrigin () {
  return {
    x: Math.round(window.innerWidth / 2),
    y: Math.round(Math.max(
      REWARD_EDGE_SAFE,
      window.innerHeight - REWARD_BOTTOM_OFFSET
    ))
  }
}

/**
 * Einheitlicher Weg für Skill-Belohnungen (Skilltree UND Tools-Testpage):
 * gesammelt eine Zahl oder einzeln als Brunnen – immer unten mittig.
 *
 * @param {Object} options
 * @param {'xp'|'mastery'} options.type
 * @param {number} [options.amount]
 * @param {boolean} [options.individually] 20 XP → 20 × „+1 XP"
 */
function spawnSkillSequence ({
  type = 'xp',
  amount = 1,
  individually = false
} = {}) {
  const total = Math.max(1, Math.floor(Number(amount) || 1))
  const {x, y} = getRewardOrigin()

  if (!individually || total <= 1) {
    spawn({type, amount: total, x, y})

    return
  }

  const count = total

  // 120 Zahlen in ~3 s, 20 weiterhin gemütlich in 1,6 s.
  const stagger = Math.max(
    REWARD_INDIVIDUAL_STAGGER_MIN,
    Math.min(
      REWARD_INDIVIDUAL_STAGGER,
      Math.floor(REWARD_INDIVIDUAL_SPAWN_MS / count)
    )
  )

  clearCounterTimers()
  const counterId = startCounter(type, count, stagger)

  for (let index = 0; index < count; index += 1) {
    const value = index + 1

    counterTimers.push(setTimeout(() => {
      bumpCounter(counterId, value)

      spawn({
        type,
        amount: 1,
        x,
        y: y - 34 - counterTier(value) * 12,
        fountain: true,
        fountainIndex: index,
        fountainTotal: count
      })
    }, index * stagger))
  }
}

/**
 * Profil-Level-Up: die Zahl springt sichtbar von der alten auf die neue
 * Stufe. Bewusst langsam getaktet – ein Level-Up soll sich groß anfühlen.
 *
 * @param {Object} options
 * @param {number} options.from Alte Profilstufe
 * @param {number} options.to Neue Profilstufe
 */
function spawnLevelUp ({from, to} = {}) {
  const start = Math.max(1, Math.floor(Number(from) || 1))
  const target = Math.max(start, Math.floor(Number(to) || start))
  const steps = target - start
  const german = getGlobalLanguage() === 'de'
  const style = rewardStyles['profile-level'] ?? rewardStyles.xp

  // Einzelschritt: großzügig, bei mehreren Stufen schneller, aber nie hektisch.
  const stepDelay = steps <= 1
    ? LEVEL_STEP_MAX
    : Math.max(
      LEVEL_STEP_MIN,
      Math.min(LEVEL_STEP_MAX, Math.round(LEVEL_ROLL_MAX_TOTAL / steps))
    )

  // Die Zahl bleibt nach dem letzten Sprung noch stehen, dann ausblenden.
  const lifetime = Math.max(
    style.lifetime,
    LEVEL_PRE_ROLL + steps * stepDelay + LEVEL_HOLD
  )

  const id = spawn({
    type: 'profile-level',
    amount: target,
    text: `${german ? 'Stufe' : 'Level'} ${start}`,
    lifetime
  })

  // Layer rendert Zahl und Präfix getrennt, damit nur die Zahl springt.
  patchItem(id, {
    prefix: german ? 'Stufe' : 'Level',
    number: start,
    pulse: 0,
    final: false,
    flashDuration: Math.min(lifetime, LEVEL_FLASH_MAX)
  })

  for (let index = 1; index <= steps; index += 1) {
    setTimeout(() => {
      patchItem(id, {
        number: start + index,
        pulse: index,
        final: index === steps
      })
    }, LEVEL_PRE_ROLL + (index - 1) * stepDelay)
  }
}

/**
 * Größen-Stufe der Hauptzahl: ab 10, 20, 50 und 100.
 *
 * @param {number} value Aktueller Zählerstand
 * @returns {0|1|2|3|4} Stufe
 */
function counterTier (value) {
  if (value >= 100) {
    return 4
  }

  if (value >= 50) {
    return 3
  }

  if (value >= 20) {
    return 2
  }

  return value >= 10 ? 1 : 0
}

/**
 * Startet die hochzählende Hauptzahl unten mittig.
 *
 * @param {'xp'|'mastery'} type
 * @param {number} total Anzahl der Einzelzahlen
 * @param {number} stagger Millisekunden zwischen zwei Zahlen
 * @returns {number} Kennung des aktuellen Zählers
 */
function startCounter (type, total, stagger = REWARD_INDIVIDUAL_STAGGER) {
  const style = rewardStyles[type] ?? rewardStyles.xp
  const {x, y} = getRewardOrigin()
  const id = ++counterSequence
  const lifetime =
    Math.max(0, total - 1) * stagger + 1900

  counter.value = {
    id,
    text: '+0',
    value: 0,
    tier: 0,
    label: type === 'mastery' ? 'Mastery' : 'XP',
    color: style.color,
    colorDark: style.colorDark,
    x,
    y,
    lifetime
  }

  setTimeout(() => {
    if (counter.value?.id === id) {
      counter.value = null
    }
  }, lifetime)

  return id
}

function bumpCounter (id, value) {
  if (counter.value?.id !== id) {
    return
  }

  counter.value = {
    ...counter.value,
    text: `+${value}`,
    value,
    tier: counterTier(value)
  }
}

export function useFloatingRewards () {
  return {
    items,
    counter,
    spawn,
    spawnSkillReward: spawnSkillSequence,
    spawnLevelUp,
    getRewardOrigin
  }
}
