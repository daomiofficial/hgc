/**
 * -------------------------------------------------------------------------
 * Skilltree History Patch
 *
 * Kleine, pure Diff-/Patch-Helfer fuer die RAM-History:
 * - Objekte werden rekursiv auf Feldebene diffed (nur geaenderte Felder).
 * - Arrays gelten als atomare Werte (vorher/nachher als ein Op).
 * - Strings (z. B. Data-URL-Bilder) werden per Referenz weitergereicht,
 *   nicht per JSON kopiert; ein Patch enthaelt nur geaenderte Felder.
 *
 * Patch-Format: Array von Ops
 *   {path: string[], beforeExists, before, afterExists, after}
 * Pfade laufen ausschliesslich durch Plain-Objekte; Arrays sind Endpunkte.
 * -------------------------------------------------------------------------
 */

export function isPlainHistoryObject(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return false
  }

  const proto = Object.getPrototypeOf(value)

  return proto === Object.prototype || proto === null
}

export function cloneHistoryValue(value) {
  if (Array.isArray(value)) {
    return value.map(item => (
      item === undefined ? null : cloneHistoryValue(item)
    ))
  }

  if (isPlainHistoryObject(value)) {
    const result = {}

    for (const key of Object.keys(value)) {
      const item = value[key]

      if (item === undefined) {
        continue
      }

      result[key] = cloneHistoryValue(item)
    }

    return result
  }

  return value
}

function historyValuesEqual(a, b) {
  if (a === b) {
    return true
  }

  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) {
      return false
    }

    for (let index = 0; index < a.length; index += 1) {
      if (!historyValuesEqual(a[index], b[index])) {
        return false
      }
    }

    return true
  }

  if (isPlainHistoryObject(a) && isPlainHistoryObject(b)) {
    const aKeys = Object.keys(a)
    const bKeys = Object.keys(b)

    if (aKeys.length !== bKeys.length) {
      return false
    }

    for (const key of aKeys) {
      if (
        !Object.prototype.hasOwnProperty.call(b, key) ||
        !historyValuesEqual(a[key], b[key])
      ) {
        return false
      }
    }

    return true
  }

  return false
}

function collectHistoryOps(before, after, path, ops) {
  if (before === after) {
    return
  }

  if (isPlainHistoryObject(before) && isPlainHistoryObject(after)) {
    for (const key of Object.keys(before)) {
      if (!Object.prototype.hasOwnProperty.call(after, key)) {
        ops.push({
          path: [...path, key],
          beforeExists: true,
          before: cloneHistoryValue(before[key]),
          afterExists: false,
          after: undefined
        })
      } else {
        collectHistoryOps(before[key], after[key], [...path, key], ops)
      }
    }

    for (const key of Object.keys(after)) {
      if (Object.prototype.hasOwnProperty.call(before, key)) {
        continue
      }

      ops.push({
        path: [...path, key],
        beforeExists: false,
        before: undefined,
        afterExists: true,
        after: cloneHistoryValue(after[key])
      })
    }

    return
  }

  if (historyValuesEqual(before, after)) {
    return
  }

  ops.push({
    path,
    beforeExists: true,
    before: cloneHistoryValue(before),
    afterExists: true,
    after: cloneHistoryValue(after)
  })
}

export function createHistoryPatch(before, after) {
  const ops = []
  collectHistoryOps(before, after, [], ops)
  return ops
}

/**
 * Wendet einen Patch in-place auf ein Plain-Objekt an.
 * direction = 'before' fuer Undo, 'after' fuer Redo.
 */
export function applyHistoryPatch(target, patch, direction = 'after') {
  if (!target || !Array.isArray(patch)) {
    return target
  }

  const useBefore = direction === 'before'

  for (const op of patch) {
    if (!Array.isArray(op.path) || op.path.length === 0) {
      continue
    }

    let cursor = target

    for (let index = 0; index < op.path.length - 1; index += 1) {
      const key = op.path[index]

      if (
        !cursor ||
        typeof cursor !== 'object' ||
        !Object.prototype.hasOwnProperty.call(cursor, key)
      ) {
        cursor = null
        break
      }

      cursor = cursor[key]
    }

    if (!cursor || typeof cursor !== 'object') {
      continue
    }

    const lastKey = op.path[op.path.length - 1]
    const exists = useBefore ? op.beforeExists : op.afterExists
    const value = useBefore ? op.before : op.after

    if (exists) {
      cursor[lastKey] = cloneHistoryValue(value)
    } else {
      delete cursor[lastKey]
    }
  }

  return target
}

export function historyPatchChangedFields(patch) {
  const fields = new Set()

  if (!Array.isArray(patch)) {
    return fields
  }

  for (const op of patch) {
    if (Array.isArray(op.path) && op.path.length > 0) {
      fields.add(String(op.path[0]))
    }
  }

  return fields
}

function estimateValueBytes(value, seenObjects) {
  if (value === null || value === undefined) {
    return 8
  }

  const type = typeof value

  if (type === 'string') {
    // UTF-16-konservative Schaetzung fuer Data-URLs/Text.
    return 16 + value.length * 2
  }

  if (type !== 'object') {
    return 16
  }

  if (seenObjects.has(value)) {
    return 0
  }

  seenObjects.add(value)

  if (Array.isArray(value)) {
    let bytes = 24

    for (const item of value) {
      bytes += estimateValueBytes(item, seenObjects)
    }

    return bytes
  }

  let bytes = 24

  for (const key of Object.keys(value)) {
    bytes += 16 + key.length * 2
    bytes += estimateValueBytes(value[key], seenObjects)
  }

  return bytes
}

export function estimateHistoryPatchBytes(patch) {
  if (!Array.isArray(patch)) {
    return 0
  }

  const seenObjects = new WeakSet()
  let bytes = 32

  for (const op of patch) {
    bytes += 64

    if (Array.isArray(op.path)) {
      for (const key of op.path) {
        bytes += 16 + String(key).length * 2
      }
    }

    if (op.beforeExists) {
      bytes += estimateValueBytes(op.before, seenObjects)
    }

    if (op.afterExists) {
      bytes += estimateValueBytes(op.after, seenObjects)
    }
  }

  return bytes
}
