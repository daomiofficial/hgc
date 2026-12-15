/**
 * Sitzungsweite Vorschlags-Historie für `today-random` (nur Memory).
 *
 * Regeln:
 * - „Überrasch mich“ wählt zufällig aus dem aktiven Pool, nie denselben
 *   Eintrag wie zuletzt; noch nicht gezeigte Einträge werden bevorzugt,
 *   bevor der Pool für eine neue Runde freigegeben wird.
 * - Prev/Next blättern durch die Historie (nur Einträge, die im aktuellen
 *   Pool noch vorhanden sind); Next würfelt am Ende der Historie neu.
 * - Die Historie lebt modulweit in der SPA-Session und überlebt damit
 *   Seitenwechsel/Unmount des Moduls; nichts wird gespeichert.
 */

import {computed, ref} from 'vue'

const HISTORY_LIMIT = 60

const history = ref([])
const cursor = ref(-1)
const seenKeys = new Set()

const currentItem = computed(
  () => history.value[cursor.value] ?? null
)

function pickRandom(pool, excludeKey = '') {
  const list = Array.isArray(pool) ? pool : []

  if (!list.length) {
    return null
  }

  const candidates = excludeKey
    ? list.filter(item => item.key !== excludeKey)
    : list
  const base = candidates.length ? candidates : list
  const fresh = base.filter(item => !seenKeys.has(item.key))

  if (!fresh.length) {
    // Runde abgeschlossen: neu freigeben, aber den aktuellen Eintrag
    // weiter ausnehmen, damit keine direkte Wiederholung entsteht.
    seenKeys.clear()

    if (excludeKey) {
      seenKeys.add(excludeKey)
    }
  }

  const source = fresh.length ? fresh : base
  const item = source[Math.floor(Math.random() * source.length)]

  if (!item) {
    return null
  }

  seenKeys.add(item.key)
  return item
}

function appendToHistory(item) {
  if (!item) {
    return false
  }

  if (cursor.value < history.value.length - 1) {
    history.value = history.value.slice(0, cursor.value + 1)
  }

  history.value = [...history.value, item]

  if (history.value.length > HISTORY_LIMIT) {
    history.value = history.value.slice(history.value.length - HISTORY_LIMIT)
  }

  cursor.value = history.value.length - 1
  return true
}

function poolKeySet(pool) {
  return new Set((Array.isArray(pool) ? pool : []).map(item => item.key))
}

function findPreviousIndex(pool) {
  const keys = poolKeySet(pool)

  for (let index = cursor.value - 1; index >= 0; index--) {
    if (keys.has(history.value[index]?.key)) {
      return index
    }
  }

  return -1
}

function findNextIndex(pool) {
  const keys = poolKeySet(pool)
  const currentKey = currentItem.value?.key

  for (let index = cursor.value + 1; index < history.value.length; index++) {
    const item = history.value[index]

    if (keys.has(item?.key) && item.key !== currentKey) {
      return index
    }
  }

  return -1
}

export function useTodayRandom() {
  /** Neue Zufallswahl („Überrasch mich“) aus dem aktiven Pool. */
  function surprise(pool) {
    const currentKey = currentItem.value?.key || ''
    const item = pickRandom(pool, currentKey)

    if (item) {
      appendToHistory(item)
    }

    return item
  }

  /** Nächster Eintrag: Historie vorwärts, sonst neue Zufallswahl. */
  function next(pool) {
    if (!Array.isArray(pool) || !pool.length) {
      return null
    }

    const historyIndex = findNextIndex(pool)

    if (historyIndex >= 0) {
      cursor.value = historyIndex
      return history.value[historyIndex]
    }

    const currentKey = currentItem.value?.key || ''
    const item = pickRandom(pool, currentKey)

    if (item) {
      appendToHistory(item)
    }

    return item
  }

  /** Vorheriger Eintrag aus der Historie (nur im aktuellen Pool). */
  function prev(pool) {
    if (!Array.isArray(pool) || !pool.length) {
      return null
    }

    const historyIndex = findPreviousIndex(pool)

    if (historyIndex < 0) {
      return null
    }

    cursor.value = historyIndex
    return history.value[historyIndex]
  }

  function canPrev(pool) {
    return Boolean(Array.isArray(pool) && pool.length) &&
      findPreviousIndex(pool) >= 0
  }

  return {
    currentItem,
    surprise,
    next,
    prev,
    canPrev
  }
}
