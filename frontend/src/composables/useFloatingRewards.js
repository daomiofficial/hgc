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
import {useStoreStorylineSession} from '@/stores/storyline/storeStorylineSession'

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
 * Dunkelt eine Hex-Farbe ab (für den Verlauf der Animation, wenn nur
 * eine Wunschfarbe übergeben wurde).
 *
 * @param {string} hex Farbe als `#rrggbb`
 * @param {number} ratio Faktor 0–1 (0,55 = 55 % Helligkeit)
 * @returns {string|undefined}
 */
function shadeHex (hex, ratio = 0.55) {
  const clean = String(hex || '').replace('#', '')

  if (!/^[0-9a-f]{6}$/i.test(clean)) {
    return undefined
  }

  const num = parseInt(clean, 16)
  const r = Math.round(((num >> 16) & 0xff) * ratio)
  const g = Math.round(((num >> 8) & 0xff) * ratio)
  const b = Math.round((num & 0xff) * ratio)

  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`
}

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
  source = '',
  fountain = false,
  fountainIndex = 0,
  lifetime: lifetimeOverride,
  color,
  colorDark,
  design = 'v1',
  track = true,
  surface = 'app',
  tag = null
} = {}) {
  const style = rewardStyles[type] ?? rewardStyles.xp
  const german = getGlobalLanguage() === 'de'
  const id = ++sequence
  const isFountain = fountain === true

  // Startpunkt: Bildschirmmitte, Klickpunkt oder bewusst zentriert.
  // Explizite Koordinaten gewinnen (Testbühne braucht Bühnen-Positionen).
  const hasCoords = Number.isFinite(x) && Number.isFinite(y)
  const originX = style.centered && !hasCoords
    ? window.innerWidth / 2
    : (x ?? window.innerWidth / 2)
  const originY = style.centered && !hasCoords
    ? window.innerHeight * 0.42
    : (y ?? window.innerHeight / 2)

  // Brunnen: immer senkrecht nach oben. Die Zahlen unterscheiden sich nur
  // in der Höhe (und im Staffel-Timing), nicht seitlich.
  let distance = 0

  if (isFountain) {
    const index = Math.max(0, Math.floor(Number(fountainIndex) || 0))

    distance = 120 + (index % 4) * 26 + Math.random() * 18
  }

  const fountainX = 0
  const fountainY = -Math.round(distance) - (isFountain ? 30 : 0)
  const tilt = 0
  const lifetime = isFountain
    ? 6000
    : (Number(lifetimeOverride) || style.lifetime)

  // Minimaler Startversatz, damit die Zahlen nicht exakt aus einem Punkt kommen.
  const jitterX = 0
  const jitterY = isFountain ? (Math.random() - 0.5) * 10 : 0

  items.value.push({
    id,
    type,
    design,
    surface,
    tag,

    text: text ?? style.label(amount, german),
    subtitle: subtitle ?? (style.subtitle ? style.subtitle(german) : null),

    // Darstellung aus der Registry – der Layer setzt nur noch CSS-Variablen.
    color: color || style.color,
    colorDark: colorDark || (color ? shadeHex(color, 0.55) : style.colorDark),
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

    // Kein seitlicher Drift: XP/Mastery floaten gerade nach oben.
    drift: 0
  })

  // Ausflug-Sammlung: XP/Mastery außerhalb der Storyline summieren.
  if (track) {
    useStoreStorylineSession().addReward({type, amount, label: source})
  }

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
// LU1-2-4: längerer Vorlauf – Label fadet langsam ein, dann folgt der Wechsel.
const LEVEL_PRE_ROLL_ANTICIPATION = 2400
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
 * gesammelt eine Zahl oder einzeln als hochzählende Hauptzahl – immer unten
 * mittig.
 *
 * @param {Object} options
 * @param {'xp'|'mastery'} options.type
 * @param {number} [options.amount]
 * @param {boolean} [options.individually] Hauptzahl zählt auf (1 → N) statt
 *   einer festen Gesamtzahl; keine Einzelzahlen/Partikel
 * @returns {number} sichtbare Animationsdauer in ms
 */
function spawnSkillSequence ({
  type = 'xp',
  amount = 1,
  individually = false,
  x,
  y,
  source = '',
  color,
  colorDark,
  design = 'v1',
  track = true,
  surface = 'app',
  tag = null
} = {}) {
  const total = Math.max(1, Math.floor(Number(amount) || 1))
  const origin = Number.isFinite(x) && Number.isFinite(y)
    ? {x, y}
    : getRewardOrigin()
  const originX = origin.x
  const originY = origin.y

  if (!individually) {
    spawn({type, amount: total, x: originX, y: originY, source, color, colorDark, design, track, surface, tag})

    return (rewardStyles[type] ?? rewardStyles.xp).lifetime
  }

  // Einzelmodus: Die Hauptzahl lädt sich auf und wächst bei den Stufen
  // 10/20/50/100 mit Bubbling; Icon, Glow, Halo und Sparkles wie bei der
  // Summary-Animation (keine Einzelzahlen mehr).
  const count = total

  // 120 Schritte in ~3 s, 20 weiterhin gemütlich in 1,6 s.
  const stagger = Math.max(
    REWARD_INDIVIDUAL_STAGGER_MIN,
    Math.min(
      REWARD_INDIVIDUAL_STAGGER,
      Math.floor(REWARD_INDIVIDUAL_SPAWN_MS / count)
    )
  )

  if (track) {
    useStoreStorylineSession().addReward({type, amount: count, label: source})
  }

  clearCounterTimers()
  const counterId = startCounter(type, count, stagger, color, colorDark, design, {x: originX, y: originY}, surface, tag)

  for (let index = 0; index < count; index += 1) {
    const value = index + 1

    counterTimers.push(setTimeout(() => {
      bumpCounter(counterId, value)
    }, index * stagger))
  }

  // Gleiche Lebensdauer wie `startCounter` (für den Aktiv-Glow der Test-Buttons).
  return Math.max(0, count - 1) * stagger + 1900
}

/**
 * Profil-Level-Up: die Zahl springt sichtbar von der alten auf die neue
 * Stufe. Bewusst langsam getaktet – ein Level-Up soll sich groß anfühlen.
 *
 * @param {Object} options
 * @param {number} options.from Alte Profilstufe
 * @param {number} options.to Neue Profilstufe
 * @returns {number} sichtbare Lebensdauer/Dauer in ms
 */
function spawnLevelUp ({from, to, color, colorDark, design = 'v1', x, y, track = true, surface = 'app', tag = null} = {}) {
  const start = Math.max(1, Math.floor(Number(from) || 1))
  const target = Math.max(start, Math.floor(Number(to) || start))
  const steps = target - start
  const style = rewardStyles['profile-level'] ?? rewardStyles.xp

  // Einzelschritt: großzügig, bei mehreren Stufen schneller, aber nie hektisch.
  const stepDelay = steps <= 1
    ? LEVEL_STEP_MAX
    : Math.max(
      LEVEL_STEP_MIN,
      Math.min(LEVEL_STEP_MAX, Math.round(LEVEL_ROLL_MAX_TOTAL / steps))
    )

  const isAnticipation = design === 'v20'
  const preRoll = isAnticipation ? LEVEL_PRE_ROLL_ANTICIPATION : LEVEL_PRE_ROLL

  // Die Zahl bleibt nach dem letzten Sprung noch stehen, dann ausblenden.
  const lifetime = Math.max(
    style.lifetime + (preRoll - LEVEL_PRE_ROLL),
    preRoll + steps * stepDelay + LEVEL_HOLD
  )

  const id = spawn({
    type: 'profile-level',
    amount: target,
    text: `Level ${start}`,
    lifetime,
    color,
    colorDark,
    design,
    x,
    y,
    track,
    surface,
    tag
  })

  // Layer rendert Zahl und Präfix getrennt, damit nur die Zahl springt.
  patchItem(id, {
    prefix: 'Level',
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
    }, preRoll + (index - 1) * stepDelay)
  }

  return lifetime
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
function startCounter (type, total, stagger = REWARD_INDIVIDUAL_STAGGER, color, colorDark, design = 'v1', origin = null, surface = 'app', tag = null) {
  const style = rewardStyles[type] ?? rewardStyles.xp
  const point = origin ?? getRewardOrigin()
  const id = ++counterSequence
  const lifetime =
    Math.max(0, total - 1) * stagger + 1900

  counter.value = {
    id,
    surface,
    tag,
    text: '+0',
    value: 0,
    tier: 0,
    label: type === 'mastery' ? 'Mastery' : 'XP',
    color: color || style.color,
    colorDark: colorDark || (color ? shadeHex(color, 0.55) : style.colorDark),
    icon: style.icon,
    sparkles: style.sparkles ?? 0,
    sparkleMode: style.sparkleMode ?? 'spread',
    sparkleSpread: style.sparkleSpread ?? 14,
    design,
    x: point.x,
    y: point.y,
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

/**
 * Entfernt alle laufenden Animationen einer Design-Version (Testbühne).
 *
 * @param {string} design z. B. `'v5'`
 */
function clearDesign (design) {
  items.value = items.value.filter(
    item => (item.design || 'v1') !== design
  )
}

/**
 * Entfernt alle laufenden Belohnungen einer Surface (z. B. Testseite).
 *
 * @param {string} [surface]
 */
function clearSurface (surface = 'app') {
  const target = surface || 'app'

  items.value = items.value.filter(
    item => (item.surface || 'app') !== target
  )

  if ((counter.value?.surface || 'app') === target) {
    clearCounterTimers()
    counter.value = null
  }
}

/**
 * Entfernt alle laufenden Belohnungen einer Surface + eines Tags.
 *
 * @param {string} surface
 * @param {string} tag
 */
function clearTag (surface, tag) {
  if (!tag) {
    return
  }

  const target = surface || 'app'

  items.value = items.value.filter(
    item => !((item.surface || 'app') === target && item.tag === tag)
  )

  if (
    (counter.value?.surface || 'app') === target &&
    counter.value?.tag === tag
  ) {
    clearCounterTimers()
    counter.value = null
  }
}

export function useFloatingRewards () {
  return {
    items,
    counter,
    spawn,
    spawnSkillReward: spawnSkillSequence,
    spawnLevelUp,
    getRewardOrigin,
    clearDesign,
    clearSurface,
    clearTag
  }
}
