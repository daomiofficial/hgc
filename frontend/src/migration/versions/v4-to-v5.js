/**
 * -------------------------------------------------------------------------
 * Migration v4 → v5
 *
 * Beschreibung:
 * Hebt die Skill-Fortschrittswerte auf die neue Skala an. Die Envelope
 * selbst bleibt unverändert (schemaVersion wird auf 5 gesetzt).
 *
 * Änderungen in v5 – Skilltrees:
 * - Mastery 0–1000 → 0–10000 (Faktor 10, Schwellen 2000/4000/6000/8000)
 * - XP 0–3750 → 0–3000 (Faktor 0,8, Schwellen 600/1200/1800/2400)
 *
 * Beide Faktoren erhalten die erreichte Stufe exakt (200 → 2000,
 * 750 → 600). In der Statistik werden die gebuchten Skill-Mengen
 * (Snapshot + Einheit, auch in `checks[]`) mit denselben Faktoren
 * skaliert, damit Uncheck/Resync exakt zurückbuchen und der Verlauf
 * weiter zur Skill-Skala passt.
 *
 * Regeln (siehe migration/README):
 * - rein und deterministisch (kein Zugriff auf Stores/UI/Storage)
 * - toleranter Umgang mit fehlenden/ungültigen Teilen
 * -------------------------------------------------------------------------
 */

import {STORAGE_KEYS} from '@/services/storage/storageKeys'

// Historische Zielwerte dieser Migration bewusst als Literale: spätere
// Skalenänderungen dürfen diese Umrechnung nicht rückwirkend verändern.
const MASTERY_SCALE = 10
const MASTERY_TARGET_MAX = 10000
const XP_SCALE = 0.8
const XP_TARGET_MAX = 3000

/**
 * Wendet die v5-Änderungen auf die Envelope an.
 *
 * @param {Object} envelope Envelope in Schema-Version 4
 * @param {{deviceId: string, now: number, key?: string}} context
 * @returns {Object} Envelope in Schema-Version 5
 */
export function migrateV4toV5(envelope, context) {
  if (!isPlainObject(envelope)) {
    return envelope
  }

  const isSkillTrees = context?.key === STORAGE_KEYS.skilltrees
  const isWorkoutStatistics =
    context?.key === STORAGE_KEYS.workoutStatistics

  return {
    ...envelope,
    schemaVersion: 5,
    data: isSkillTrees
      ? migrateSkillTrees(envelope.data)
      : isWorkoutStatistics
        ? migrateWorkoutStatistics(envelope.data)
        : envelope.data
  }
}

/**
 * Skaliert Mastery/XP aller gespeicherten Trees.
 *
 * @param {*} data Store-Daten aus `hgc-skilltrees`
 * @returns {*} Store-Daten in der neuen Skala
 */
function migrateSkillTrees(data) {
  if (!isPlainObject(data) || !isPlainObject(data.trees)) {
    return data
  }

  return {
    ...data,
    trees: Object.fromEntries(
      Object.entries(data.trees).map(([treeId, tree]) => [
        treeId,
        migrateTree(tree)
      ])
    )
  }
}

function migrateTree(tree) {
  if (!isPlainObject(tree) || !Array.isArray(tree.nodes)) {
    return tree
  }

  return {
    ...tree,
    nodes: tree.nodes.map(migrateNode)
  }
}

/**
 * Skaliert die gebuchten Skill-Mengen der Statistik. Nur Einträge mit
 * Skill-Bezug werden angefasst; reine Video-/Quest-Einträge bleiben.
 */
function migrateWorkoutStatistics(data) {
  if (!isPlainObject(data)) {
    return data
  }

  return Object.fromEntries(
    Object.entries(data).map(([date, entries]) => [
      date,
      Array.isArray(entries)
        ? entries.map(migrateStatisticsEntry)
        : entries
    ])
  )
}

function migrateStatisticsEntry(entry) {
  if (!isPlainObject(entry)) {
    return entry
  }

  const isSkillBooking =
    entry.type === 'skill' ||
    Boolean(entry.skillRef?.treeId && entry.skillRef?.nodeId)

  if (!isSkillBooking) {
    return entry
  }

  const migrated = {
    ...entry,
    ...scaleBooking(entry)
  }

  if (Array.isArray(entry.checks)) {
    migrated.checks = entry.checks.map(check =>
      isPlainObject(check)
        ? {...check, ...scaleBooking(check)}
        : check
    )
  }

  return migrated
}

/**
 * Skaliert vorhandene Mengenfelder; fehlende Felder werden nicht ergänzt.
 */
function scaleBooking(source) {
  const next = {}

  ;['mastery', 'masteryUnit'].forEach(key => {
    if (key in source && Number.isFinite(Number(source[key]))) {
      next[key] = clamp(
        Math.round(Number(source[key]) * MASTERY_SCALE),
        MASTERY_TARGET_MAX
      )
    }
  })

  ;['xp', 'xpUnit'].forEach(key => {
    if (key in source && Number.isFinite(Number(source[key]))) {
      next[key] = clamp(
        Math.round(Number(source[key]) * XP_SCALE),
        XP_TARGET_MAX
      )
    }
  })

  return next
}

/**
 * Gespeicherte Nodes tragen ihre Werte unter `data`; Seeds liegen flach.
 * Beide Formen werden unterstützt, ohne fremde Felder zu verändern.
 */
function migrateNode(node) {
  if (!isPlainObject(node)) {
    return node
  }

  if (isPlainObject(node.data)) {
    return {
      ...node,
      data: scaleProgress(node.data)
    }
  }

  return scaleProgress(node)
}

function scaleProgress(data) {
  const next = {...data}

  if ('mastery' in data && Number.isFinite(Number(data.mastery))) {
    next.mastery = clamp(
      Math.round(Number(data.mastery) * MASTERY_SCALE),
      MASTERY_TARGET_MAX
    )
  }

  if ('xp' in data && Number.isFinite(Number(data.xp))) {
    next.xp = clamp(Math.round(Number(data.xp) * XP_SCALE), XP_TARGET_MAX)
  }

  return next
}

function clamp(value, max) {
  return Math.max(0, Math.min(max, value))
}

/**
 * Prüft auf ein einfaches Objekt (kein Array, kein null).
 *
 * @param {*} value
 * @returns {boolean}
 */
function isPlainObject(value) {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
}
