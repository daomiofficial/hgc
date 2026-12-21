/**
 * Gemeinsamer Prioritäts-Scheduler für lokale Datei-Jobs.
 *
 * Mehrere Bibliotheks-Funktionen (Musik-Metadaten, Video-Ratings,
 * Musik-Cover) teilen sich hier eine Queue, damit sichtbare Arbeit zuerst
 * läuft und eine große Bibliothek den Hauptthread nicht überlastet:
 * - feste Prioritäten (visible < prefetch < current < idle), FIFO bei Gleichstand
 * - dynamische Scope-Regeln (exakt oder Präfix) wirken auf wartende Jobs
 * - Worker-Limit 2–4 je hardwareConcurrency; während Medien-Wiedergabe
 *   reduziert und idle-Jobs (Prio 4) pausiert
 * - stornierte wartende Jobs lösen `undefined` auf (keine Rejections);
 *   laufende Jobs laufen zu Ende
 */

export const LOAD_PRIORITY = Object.freeze({
  visible: 1,
  prefetch: 2,
  current: 3,
  idle: 4
})

const MIN_PRIORITY = LOAD_PRIORITY.visible
const MAX_PRIORITY = LOAD_PRIORITY.idle
const MEDIA_EVENTS = ['play', 'playing', 'pause', 'ended', 'emptied']

const waiting = []
const running = new Set()
const scopeRules = new Map()
const playingMedia = new Set()

let nextJobId = 1
let nextSeq = 1
let mediaPlaying = false
let mediaListenersAttached = false

function normalizePriority(priority, fallback = LOAD_PRIORITY.idle) {
  const value = Number(priority)

  if (!Number.isFinite(value)) {
    return fallback
  }

  return Math.min(MAX_PRIORITY, Math.max(MIN_PRIORITY, Math.round(value)))
}

function computeBaseLimit() {
  const cores = typeof navigator !== 'undefined' &&
    Number.isFinite(navigator.hardwareConcurrency)
    ? Math.floor(navigator.hardwareConcurrency)
    : 2

  if (!Number.isFinite(cores) || cores <= 0) {
    return 2
  }

  return Math.max(2, Math.min(4, Math.floor(cores / 2)))
}

function currentLimit() {
  const base = computeBaseLimit()

  if (!mediaPlaying) {
    return base
  }

  // Während Wiedergabe nur noch 1–2 Worker, damit Decoding nicht ruckelt.
  return Math.max(1, Math.min(2, Math.ceil(base / 2)))
}

function ruleKey(scope, prefix, id) {
  const base = `${prefix ? 'prefix' : 'exact'}:${String(scope ?? '')}`

  return id === null || id === undefined || id === ''
    ? base
    : `${base}#${String(id)}`
}

function effectivePriority(job) {
  let value = job.priority
  const scope = String(job.scope ?? '')

  for (const rule of scopeRules.values()) {
    const matches = rule.prefix
      ? scope.startsWith(rule.scope)
      : scope === rule.scope

    if (matches && rule.priority < value) {
      value = rule.priority
    }
  }

  return value
}

function isMediaElement(target) {
  if (!target || typeof target !== 'object') {
    return false
  }

  const tag = String(target.tagName || target.nodeName || '').toUpperCase()

  if (tag === 'AUDIO' || tag === 'VIDEO') {
    return true
  }

  // Test-/Fallback-Objekte ohne tagName, aber mit Media-Charakter.
  return 'paused' in target && typeof target.play === 'function'
}

function updateMediaPlayingState() {
  const next = playingMedia.size > 0

  if (next === mediaPlaying) {
    return
  }

  mediaPlaying = next
  pump()
}

function handleMediaCapture(event) {
  const target = event?.target

  if (!isMediaElement(target)) {
    return
  }

  const type = String(event?.type || '')

  if (type === 'play' || type === 'playing') {
    playingMedia.add(target)
    updateMediaPlayingState()
    return
  }

  if (type === 'pause' || type === 'ended' || type === 'emptied') {
    playingMedia.delete(target)
    updateMediaPlayingState()
  }
}

function seedPlayingMedia() {
  if (typeof document === 'undefined' ||
    typeof document.querySelectorAll !== 'function') {
    return
  }

  try {
    const elements = document.querySelectorAll('audio, video')

    for (const element of elements) {
      if (element && element.paused === false && element.ended !== true) {
        playingMedia.add(element)
      }
    }
  } catch {
    // Kein DOM-Zugriff (Tests/SSR) – Wiedergabe wird nur über Events erkannt.
  }

  if (playingMedia.size) {
    mediaPlaying = true
  }
}

function attachMediaListeners() {
  if (mediaListenersAttached) {
    return
  }

  mediaListenersAttached = true

  if (typeof document === 'undefined' ||
    typeof document.addEventListener !== 'function') {
    return
  }

  for (const type of MEDIA_EVENTS) {
    document.addEventListener(type, handleMediaCapture, true)
  }

  seedPlayingMedia()
}

function findNextJobIndex() {
  let bestIndex = -1
  let bestPriority = Infinity
  let bestSeq = Infinity

  for (let index = 0; index < waiting.length; index += 1) {
    const job = waiting[index]

    if (job.cancelled) {
      continue
    }

    const priority = effectivePriority(job)

    // Idle-Jobs pausieren während Medien-Wiedergabe.
    if (mediaPlaying && priority >= LOAD_PRIORITY.idle) {
      continue
    }

    if (
      priority < bestPriority ||
      (priority === bestPriority && job.seq < bestSeq)
    ) {
      bestIndex = index
      bestPriority = priority
      bestSeq = job.seq
    }
  }

  return bestIndex
}

function settleJob(job, ok, value) {
  if (!running.has(job)) {
    return
  }

  running.delete(job)

  if (job.cancelled) {
    job.resolve(undefined)
  } else if (ok) {
    job.resolve(value)
  } else {
    job.reject(value)
  }

  pump()
}

function startJob(job) {
  job.started = true
  running.add(job)

  Promise.resolve()
    .then(() => job.run())
    .then(
      result => settleJob(job, true, result),
      error => settleJob(job, false, error)
    )
}

function pump() {
  const limit = currentLimit()

  while (running.size < limit) {
    const index = findNextJobIndex()

    if (index < 0) {
      break
    }

    const [job] = waiting.splice(index, 1)
    startJob(job)
  }
}

function summarizeJob(job) {
  return {
    id: job.id,
    seq: job.seq,
    owner: job.owner,
    kind: job.kind,
    key: job.key,
    scope: job.scope,
    priority: job.priority,
    effectivePriority: effectivePriority(job),
    started: Boolean(job.started),
    cancelled: Boolean(job.cancelled)
  }
}

function createHandle(job, promise) {
  return {
    id: job.id,
    promise,
    cancel() {
      if (job.started || job.cancelled) {
        return false
      }

      const index = waiting.indexOf(job)

      if (index >= 0) {
        waiting.splice(index, 1)
      }

      job.cancelled = true
      job.resolve(undefined)

      return true
    },
    setPriority(priority) {
      const next = normalizePriority(priority, job.priority)

      if (next === job.priority || job.cancelled) {
        return
      }

      job.priority = next

      if (!job.started) {
        pump()
      }
    }
  }
}

export function enqueue({
  owner = 'default',
  kind = '',
  key = '',
  scope = '',
  priority = LOAD_PRIORITY.idle,
  run
} = {}) {
  if (typeof run !== 'function') {
    throw new TypeError('libraryLoadingService.enqueue benötigt eine run-Funktion.')
  }

  attachMediaListeners()

  let resolveJob
  let rejectJob

  const promise = new Promise((resolve, reject) => {
    resolveJob = resolve
    rejectJob = reject
  })

  const job = {
    id: nextJobId,
    seq: nextSeq,
    owner: String(owner || 'default'),
    kind: String(kind || ''),
    key: String(key || ''),
    scope: String(scope ?? ''),
    priority: normalizePriority(priority),
    run,
    resolve: resolveJob,
    reject: rejectJob,
    started: false,
    cancelled: false
  }

  nextJobId += 1
  nextSeq += 1

  const handle = createHandle(job, promise)

  waiting.push(job)
  pump()

  return handle
}

export function cancelOwner(owner) {
  const wanted = String(owner || '')
  let cancelled = 0

  for (let index = waiting.length - 1; index >= 0; index -= 1) {
    const job = waiting[index]

    if (job.owner !== wanted) {
      continue
    }

    waiting.splice(index, 1)
    job.cancelled = true
    job.resolve(undefined)
    cancelled += 1
  }

  return cancelled
}

export function setScopePriority(scope, priority, {prefix = false, id = null} = {}) {
  const normalizedScope = String(scope ?? '')
  const key = ruleKey(normalizedScope, Boolean(prefix), id)

  scopeRules.set(key, {
    key,
    scope: normalizedScope,
    prefix: Boolean(prefix),
    priority: normalizePriority(priority)
  })

  pump()

  return key
}

export function clearScopePriority(scope, {prefix = false, id = null} = {}) {
  const normalizedScope = String(scope ?? '')

  if (scope === undefined || scope === null) {
    const hadRules = scopeRules.size > 0
    scopeRules.clear()
    pump()
    return hadRules
  }

  const key = ruleKey(normalizedScope, Boolean(prefix), id)
  const removed = scopeRules.delete(key)

  if (removed) {
    pump()
  }

  return removed
}

export function getStats() {
  const limit = currentLimit()

  const waitingSorted = waiting
    .filter(job => !job.cancelled)
    .map(summarizeJob)
    .sort((a, b) =>
      a.effectivePriority - b.effectivePriority || a.seq - b.seq
    )

  return {
    baseLimit: computeBaseLimit(),
    limit,
    active: running.size,
    running: [...running].map(summarizeJob),
    queued: waiting.length,
    waiting: waitingSorted,
    mediaPlaying,
    idlePaused: mediaPlaying,
    rules: [...scopeRules.values()].map(rule => ({...rule}))
  }
}

export const libraryLoadingService = {
  enqueue,
  cancelOwner,
  setScopePriority,
  clearScopePriority,
  getStats
}
