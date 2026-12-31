/**
 * Client für die BLS-Suche (Web Worker + Main-Thread-Fallback).
 *
 * - Der Worker wird app-weit einmal gestartet; der Index wird einmal per
 *   `init` übertragen und der Corpus im Worker vorgewärmt (idle/prewarm).
 * - Optionen werden vor `postMessage` in reine JSON-nahe Werte kopiert
 *   (Vue-Reactive-Proxys sind nicht strukturklonbar).
 * - Fällt der Worker aus (kein Support, Fehler, Timeout-Ersatz durch Catch),
 *   läuft dieselbe Suchlogik synchron auf dem Main-Thread weiter; die UI
 *   bekommt immer ein Ergebnis statt zu hängen.
 * - Leere Suche (Pins) läuft direkt leichtgewichtig auf dem Main-Thread,
 *   ohne Worker und ohne Corpus-Bau.
 */

import {
  searchFoods as searchNutritionFoods,
  searchPinnedFoods
} from './nutritionSearch.js'

let worker = null
let workerFailed = false
let workerInit = null
let preparePromise = null
let prepareFoods = null
let nextRequestId = 0
const pendingRequests = new Map()
const WORKER_INIT_TIMEOUT_MS = 10000
const WORKER_SEARCH_TIMEOUT_MS = 6000

function hasWorkerSupport() {
  return typeof Worker !== 'undefined'
}

function createWorker() {
  if (workerFailed || !hasWorkerSupport()) {
    return null
  }

  if (worker) {
    return worker
  }

  try {
    worker = new Worker(
      new URL('./nutritionSearch.worker.js', import.meta.url),
      {type: 'module'}
    )
    worker.addEventListener('message', event => handleMessage(event.data))
    worker.addEventListener('error', event => {
      failWorker(event?.message || 'Nutrition search worker error')
    })
    worker.addEventListener('messageerror', () => {
      failWorker('Nutrition search worker message error')
    })
  } catch (error) {
    workerFailed = true
    worker = null
    console.warn('Nutrition search worker unavailable; using main thread:', error)
  }

  return worker
}

function failWorker(message) {
  workerFailed = true
  const error = new Error(message || 'Nutrition search worker failed')

  for (const entry of pendingRequests.values()) {
    entry.reject(error)
  }

  pendingRequests.clear()

  if (worker) {
    try {
      worker.terminate()
    } catch {
      // Worker kann bereits beendet sein.
    }
    worker = null
  }

  workerInit = null
}

function registerPendingRequest(requestId, resolve, reject, timeoutMs) {
  let timer = null
  const entry = {
    resolve: value => {
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
      resolve(value)
    },
    reject: error => {
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
      reject(error)
    }
  }

  pendingRequests.set(requestId, entry)

  if (timeoutMs > 0) {
    timer = setTimeout(() => {
      timer = null

      if (!pendingRequests.has(requestId)) {
        return
      }

      const timedOut = pendingRequests.get(requestId)
      pendingRequests.delete(requestId)
      timedOut.reject(new Error('Nutrition search worker timeout'))
      failWorker('Nutrition search worker timeout')
    }, timeoutMs)
  }

  return entry
}

function handleMessage(message) {
  if (!message || typeof message !== 'object') {
    return
  }

  const requestId = Number(message.requestId)
  const entry = pendingRequests.get(requestId)

  if (!entry) {
    return
  }

  pendingRequests.delete(requestId)

  if (message.type === 'ready') {
    if (message.ok === false) {
      entry.resolve(false)
      failWorker(message.error || 'Nutrition search worker init failed')
    } else {
      entry.resolve(true)
    }
    return
  }

  if (message.type === 'result') {
    entry.resolve(Array.isArray(message.results) ? message.results : [])
    return
  }

  if (message.type === 'error') {
    entry.reject(new Error(message.error || 'Nutrition search worker failed'))
    return
  }

  entry.reject(new Error('Unknown nutrition search worker response'))
}

function plainBuckets(value) {
  if (!value) {
    return []
  }

  if (Array.isArray(value)) {
    return [...value]
  }

  if (typeof value === 'object' && typeof value[Symbol.iterator] === 'function') {
    return [...value]
  }

  return []
}

function plainTimestampMap(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }

  const result = {}

  for (const [id, rawTimestamp] of Object.entries(value)) {
    const timestamp = Number(rawTimestamp)

    if (
      id.length > 0 &&
      id !== '__proto__' &&
      id !== 'constructor' &&
      id !== 'prototype' &&
      Number.isFinite(timestamp) &&
      timestamp > 0
    ) {
      result[id] = timestamp
    }
  }

  return result
}

function sanitizeSearchOptions(options = {}) {
  return {
    pins: plainTimestampMap(options.pins),
    recent: plainTimestampMap(options.recent),
    includeBuckets: plainBuckets(options.includeBuckets),
    excludeBuckets: plainBuckets(options.excludeBuckets)
  }
}

function ensureWorker(foods) {
  if (
    !Array.isArray(foods) ||
    foods.length === 0 ||
    workerFailed ||
    !hasWorkerSupport()
  ) {
    return Promise.resolve(false)
  }

  if (workerInit && workerInit.foods === foods) {
    return workerInit.promise
  }

  if (worker) {
    // Neuer Index (z. B. Hot-Reload/Test): alten Worker sauber ersetzen.
    try {
      worker.terminate()
    } catch {
      // ignorieren
    }
    worker = null

    for (const entry of pendingRequests.values()) {
      entry.reject(new Error('Nutrition search worker reinitialized'))
    }
    pendingRequests.clear()
  }

  const currentWorker = createWorker()

  if (!currentWorker) {
    return Promise.resolve(false)
  }

  const requestId = ++nextRequestId
  const promise = new Promise(resolve => {
    registerPendingRequest(
      requestId,
      value => resolve(Boolean(value)),
      () => resolve(false),
      WORKER_INIT_TIMEOUT_MS
    )
  })

  workerInit = {foods, promise}

  try {
    currentWorker.postMessage({
      type: 'init',
      requestId,
      foods,
      warm: true
    })
  } catch (error) {
    failWorker(error?.message || 'Nutrition search worker init failed')
    return Promise.resolve(false)
  }

  return promise
}

function requestWorkerSearch(query, options) {
  const currentWorker = worker

  if (!currentWorker || workerFailed) {
    return Promise.reject(new Error('Nutrition search worker unavailable'))
  }

  const requestId = ++nextRequestId

  return new Promise((resolve, reject) => {
    registerPendingRequest(
      requestId,
      resolve,
      reject,
      WORKER_SEARCH_TIMEOUT_MS
    )

    try {
      currentWorker.postMessage({
        type: 'search',
        requestId,
        query,
        options: sanitizeSearchOptions(options)
      })
    } catch (error) {
      const entry = pendingRequests.get(requestId)
      pendingRequests.delete(requestId)
      entry?.reject(error)
    }
  })
}

/**
 * Sucht im BLS-Index (nicht-leere Query im Worker, sonst Main-Thread-Fallback;
 * leere Query direkt als Pin-Liste ohne Corpus).
 *
 * @param {Array<object>} foods Schlanker Index
 * @param {string} query
 * @param {object} [options]
 * @returns {Promise<Array<object>>}
 */
export async function searchCatalogFoods(foods, query, options = {}) {
  if (!Array.isArray(foods) || foods.length === 0) {
    return []
  }

  const trimmed = String(query ?? '').trim()

  // Leere Suche: nur Pins, kein Corpus, kein Worker.
  if (trimmed === '') {
    return searchPinnedFoods(foods, options)
  }

  if (!hasWorkerSupport() || workerFailed) {
    return searchNutritionFoods(foods, query, options)
  }

  const ready = await ensureWorker(foods)

  if (!ready) {
    return searchNutritionFoods(foods, query, options)
  }

  try {
    return await requestWorkerSearch(query, options)
  } catch (error) {
    console.warn('Nutrition search worker failed; using main thread:', error)
    return searchNutritionFoods(foods, query, options)
  }
}

/**
 * Stößt den Worker-Start + Index-Transfer + Corpus-Prewarm im Idle an.
 * Fehler bleiben still; die Suche fällt dann auf den Main-Thread zurück.
 *
 * @param {Array<object>} foods
 * @returns {Promise<boolean>}
 */
export function prepareNutritionSearch(foods) {
  if (
    !Array.isArray(foods) ||
    foods.length === 0 ||
    workerFailed ||
    !hasWorkerSupport()
  ) {
    return Promise.resolve(false)
  }

  if (preparePromise && prepareFoods === foods) {
    return preparePromise
  }

  prepareFoods = foods
  preparePromise = new Promise(resolve => {
    const start = () => {
      resolve(ensureWorker(foods))
    }

    if (
      typeof window !== 'undefined' &&
      typeof window.requestIdleCallback === 'function'
    ) {
      window.requestIdleCallback(start, {timeout: 1500})
      return
    }

    setTimeout(start, 0)
  })

  return preparePromise
}
