/**
 * -------------------------------------------------------------------------
 * Skill Progress
 *
 * Zentrale Definition der Fortschritts-Modi und Level-Schwellen.
 *
 * Wichtig:
 * - Gespeichert werden Zahlen (`mastery`, `xp`), keine Levels.
 * - Levels werden immer abgeleitet. Dadurch können Schwellen später
 *   angepasst werden, ohne Nutzerdaten zu migrieren.
 * - `progressDisplay.mastery = null` bedeutet: Tree-/Global-Default nutzen.
 * -------------------------------------------------------------------------
 */

import {normalizeCharacterPointStat} from '@/data/profile/characterPoints'

// Die vier sichtbaren Fortschritts-Modi.
export const PROGRESS_MODES = Object.freeze([
  'binary',
  'percent',
  'bar',
  'levels'
])

// Mastery kann zusätzlich komplett deaktiviert werden („Deaktiviert“).
export const MASTERY_DISPLAY_MODES = Object.freeze([
  'off',
  ...PROGRESS_MODES
])

// XP kann zusätzlich komplett ausgeblendet werden.
export const XP_DISPLAY_MODES = Object.freeze([
  'off',
  ...PROGRESS_MODES
])

// Per-Skill gespeicherte XP-Overrides. `null` erbt den globalen Default,
// `hidden` blendet XP bewusst nur für diesen Skill aus.
export const XP_OVERRIDE_MODES = Object.freeze([
  'hidden',
  ...PROGRESS_MODES
])

// Level 1-5 werden ab diesen kumulierten XP-Ständen erreicht.
export const XP_LEVEL_THRESHOLDS = Object.freeze([
  600,
  1200,
  1800,
  2400,
  3000
])

// Höchster XP-Stand = Level 5. XP bleibt damit analog zu Mastery eine
// 0-basierte Zahl; Level werden nie gespeichert.
export const XP_MAX = XP_LEVEL_THRESHOLDS[XP_LEVEL_THRESHOLDS.length - 1]

// Mastery-Default bleibt 0-10000; Level 5 entspricht voller Mastery.
// Einzelne Trees dürfen über `masteryMax` (Seed-/Tree-Metadaten) eine
// eigene Skala definieren (z. B. Dance 0-1000) – die Level bleiben immer
// 5 gleich große Stufen.
export const MASTERY_LEVEL_THRESHOLDS = Object.freeze([
  2000,
  4000,
  6000,
  8000,
  10000
])

export const MASTERY_MAX = 10000

// XP-Cap: Default bleibt 3.000; einzelne Trees dürfen eine eigene Skala
// über `xpMax` definieren (100–10.000). Darüber speichert der Store nie.
export const XP_ABSOLUTE_MAX = 10000

export function normalizeXpMax(value) {
  const numeric = Math.round(Number(value) || 0)

  if (numeric < 100) {
    return XP_MAX
  }

  return Math.min(XP_ABSOLUTE_MAX, numeric)
}

/**
 * Fünf gleich große XP-Stufen für einen Cap (Default 600/1200/…/3000).
 *
 * @param {number} max
 * @returns {number[]}
 */
export function xpThresholdsFor(max = XP_MAX) {
  const fixed = normalizeXpMax(max)
  const step = fixed / 5

  return [1, 2, 3, 4, 5].map(index => Math.round(step * index))
}

/**
 * Begrenzt einen tree-eigenen Mastery-Cap auf einen sinnvollen Bereich.
 * Alles unter 100 oder ungültig fällt auf den globalen Default zurück.
 *
 * @param {unknown} value
 * @returns {number}
 */
export function normalizeMasteryMax(value) {
  const numeric = Math.round(Number(value) || 0)

  if (numeric < 100) {
    return MASTERY_MAX
  }

  return Math.min(MASTERY_MAX, numeric)
}

/**
 * Fünf gleich große Stufen für einen Cap (z. B. 1000 → 200/400/…/1000).
 *
 * @param {number} max
 * @returns {number[]}
 */
export function masteryThresholdsFor(max = MASTERY_MAX) {
  const step = normalizeMasteryMax(max) / 5

  return [1, 2, 3, 4, 5].map(index => Math.round(step * index))
}

/**
 * Ergänzt gespeicherte Trees um ihren Mastery-Cap (gespeicherter Wert vor
 * Katalog/Seed). Praktisch für Punkte-/Statistik-Aufrufer, die sonst nur
 * die nackten Tree-Records sehen.
 *
 * @param {Object} trees Tree-ID → gespeicherter Tree
 * @param {Object} catalog Tree-ID → Katalog-Metadaten
 * @returns {Object}
 */
export function withTreeMasteryCaps(trees, catalog = {}) {
  const result = {}

  for (const [id, tree] of Object.entries(trees ?? {})) {
    result[id] = {
      ...tree,
      masteryMax: normalizeMasteryMax(
        tree?.masteryMax ?? catalog?.[id]?.masteryMax
      )
    }
  }

  return result
}

// Namensstile für die 5 Stufen. Dreyfus ist der Default; Gaming nutzt
// die übliche, kürzere Progression aus Spielen.
export const LEVEL_NAMING_STYLES = Object.freeze({
  dreyfus: Object.freeze([
    'Anfänger',
    'Fortgeschrittener Anfänger',
    'Kompetent',
    'Erfahren',
    'Experte'
  ]),
  gaming: Object.freeze([
    'Rookie',
    'Apprentice',
    'Adept',
    'Veteran',
    'Legend'
  ])
})

export const DEFAULT_LEVEL_NAMING_STYLE = 'dreyfus'

export function getLevelLabels(style) {
  return LEVEL_NAMING_STYLES[style] ?? LEVEL_NAMING_STYLES.dreyfus
}

export function clampProgressValue(value, max = MASTERY_MAX) {
  const numeric = Number(value)

  if (!Number.isFinite(numeric)) {
    return 0
  }

  return Math.max(0, Math.min(max, numeric))
}

/**
 * Liefert 0-5. 0 bedeutet: noch kein Meilenstein erreicht.
 *
 * @param {number} value
 * @param {number[]} thresholds
 * @returns {number}
 */
export function levelFromValue(value, thresholds) {
  const numeric = Math.max(0, Number(value) || 0)
  let level = 0

  for (const threshold of thresholds) {
    if (numeric < threshold) {
      break
    }

    level += 1
  }

  return level
}

export function xpLevelFromValue(value, thresholds = XP_LEVEL_THRESHOLDS) {
  return levelFromValue(value, thresholds)
}

export function masteryLevelFromValue(
  value,
  thresholds = MASTERY_LEVEL_THRESHOLDS
) {
  return levelFromValue(value, thresholds)
}

/**
 * Untergrenze einer Stufe. Level 0 beginnt bei 0, Level 1 bei der ersten
 * Schwelle (Default 2000) usw.
 *
 * @param {number} level 0-5
 * @param {number[]} thresholds
 * @returns {number}
 */
export function masteryLevelMinValue(
  level,
  thresholds = MASTERY_LEVEL_THRESHOLDS
) {
  const numeric = Math.max(0, Math.min(5, Number(level) || 0))

  if (numeric <= 0) {
    return 0
  }

  return thresholds[numeric - 1] ?? MASTERY_MAX
}

/**
 * Löst den Mastery-Anzeigemodus auf: Skill-Override vor globalem Default.
 *
 * @param {Object} data Skill-Daten
 * @param {string} globalDefault globaler Default
 * @returns {string} binary/percent/bar/levels
 */
export function resolveMasteryDisplayMode(data, globalDefault) {
  const override = data?.progressDisplay?.mastery

  if (override === 'hidden' || override === 'off') {
    return 'off'
  }

  if (PROGRESS_MODES.includes(override)) {
    return override
  }

  return MASTERY_DISPLAY_MODES.includes(globalDefault) ? globalDefault : 'bar'
}

/**
 * XP-Varianten derselben Helfer. XP (Wissen) und Mastery (Umsetzung)
 * bleiben getrennte Achsen, teilen sich aber die Level-Logik.
 */
export function clampXp(value, max = XP_MAX) {
  return clampProgressValue(value, normalizeXpMax(max))
}

export function xpFromPercent(percent, max = XP_MAX) {
  const numeric = Number(percent)

  if (!Number.isFinite(numeric)) {
    return 0
  }

  return clampXp(
    Math.round((numeric / 100) * normalizeXpMax(max)),
    max
  )
}

export function xpPercentFromValue(value, max = XP_MAX) {
  return Math.round((clampXp(value, max) / normalizeXpMax(max)) * 100)
}

export function xpLevelMinValue(level, thresholds = XP_LEVEL_THRESHOLDS) {
  const numeric = Math.max(0, Math.min(5, Number(level) || 0))

  if (numeric <= 0) {
    return 0
  }

  return thresholds[numeric - 1] ?? thresholds[thresholds.length - 1]
}

export function percentFromMastery(value, max = MASTERY_MAX) {
  return Math.round((clampProgressValue(value, max) / normalizeMasteryMax(max)) * 100)
}

export function masteryFromPercent(percent, max = MASTERY_MAX) {
  const numeric = Number(percent)

  if (!Number.isFinite(numeric)) {
    return 0
  }

  return clampProgressValue(
    Math.round((numeric / 100) * normalizeMasteryMax(max)),
    normalizeMasteryMax(max)
  )
}

export function normalizeProgressDisplay(display) {
  const source =
    display && typeof display === 'object'
      ? display
      : {}

  return {
    mastery: source.mastery === 'hidden' || PROGRESS_MODES.includes(source.mastery)
      ? source.mastery
      : null,
    // 'off' aus Phase 1 bedeutete „nicht gesetzt“ und wird zu null
    // (globaler Default). Explizites Aus heißt jetzt 'hidden'.
    xp: XP_OVERRIDE_MODES.includes(source.xp)
      ? source.xp
      : null
  }
}

export function createDefaultSkillProgress() {
  return {
    xp: 0,
    progressDisplay: {
      mastery: null,
      xp: null
    }
  }
}

export function normalizeSkillProgressData(data) {
  if (!data || typeof data !== 'object') {
    return data
  }

  const numericXp = Number(data.xp)

  return {
    ...data,
    xp: Number.isFinite(numericXp)
      ? Math.min(XP_ABSOLUTE_MAX, Math.max(0, Math.round(numericXp)))
      : 0,
    progressDisplay: normalizeProgressDisplay(data.progressDisplay),
    pointStat: normalizeCharacterPointStat(data.pointStat)
  }
}

/**
 * Repariert den einzigen aus dem Quelltext stammenden Icon-Default, der
 * während der Mojibake-Phase doppelt kodiert gespeichert wurde ("✨").
 * Nutzer-eigene Emoji bleiben unangetastet.
 */
function repairMojibakeIcon(data) {
  if (data?.icon === '\u00E2\u0153\u00A8') {
    return {...data, icon: '✨'}
  }

  return data
}

/**
 * Normalisiert alle Skill-Nodes eines Trees. Header und External Links
 * haben keinen Fortschritt und bleiben unangetastet.
 */
export function normalizeSkillProgressNodes(nodes) {
  return (nodes ?? []).map(node => {
    if (!node || typeof node !== 'object') {
      return node
    }

    const data = repairMojibakeIcon(node.data)

    if (
      node.type === 'header' ||
      node.type === 'externalLink' ||
      node.type === 'text' ||
      node.type === 'content' ||
      node.type === 'class' ||
      node.type === 'teleport'
    ) {
      return data === node.data ? node : {...node, data}
    }

    return {
      ...node,
      data: normalizeSkillProgressData(data)
    }
  })
}
