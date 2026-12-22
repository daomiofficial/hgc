/**
 * MB-begrenzter LRU-Cache für hochauflösende Listen-Thumbnails (HQ).
 *
 * HQ-Thumbnails werden erst für sichtbare Zeilen bei Bedarf (Zoom oder
 * Ruhe-Debounce) geladen. Damit die Bildspeicher nicht unbegrenzt wachsen,
 * hält der Cache höchstens 64 MB (geschätzt nach Pixeln) und entfernt die
 * ältesten Einträge; eigene Blob-URLs werden dabei per `revokeObjectURL`
 * freigegeben.
 *
 * Pinning: Sichtbare Zeilen pinnen ihren HQ-Key (`pinHqCached`/`unpinHqCached`,
 * Refcount pro Key). Gepinnte Einträge werden bei der LRU-Eviction
 * übersprungen (auch wenn `totalBytes` dadurch temporär über `MAX_BYTES`
 * liegt) und nie widerrufen, solange sie gepinnt sind. Ein expliziter
 * `clearHqCache(prefix)` räumt auch gepinnte Einträge und Pins ab.
 */

const MAX_BYTES = 64 * 1024 * 1024
const entries = new Map()
// key -> Refcount (Anzahl sichtbarer Nutzungen)
const pins = new Map()
// key -> alte, noch gepinnte Einträge, die auf ihren Unpin warten
const retiredEntries = new Map()
let totalBytes = 0

function normalizeKey(key) {
  return key == null ? '' : String(key)
}

function pinCount(key) {
  return pins.get(key) || 0
}

function revokeEntry(entry) {
  if (!entry || entry.revoked) {
    return
  }

  entry.revoked = true

  if (entry.revoke && String(entry.url || '').startsWith('blob:')) {
    try {
      URL.revokeObjectURL(entry.url)
    } catch {
      // ignorieren
    }
  }
}

/**
 * Entfernt den aktiven Eintrag eines Keys. Gepinnte Einträge bleiben
 * standardmäßig stehen (`force` nur für explizite Resets).
 */
function removeEntry(key, {force = false} = {}) {
  const entry = entries.get(key)

  if (!entry) {
    return false
  }

  if (!force && pinCount(key) > 0) {
    return false
  }

  entries.delete(key)
  totalBytes = Math.max(0, totalBytes - (Number(entry.bytes) || 0))
  revokeEntry(entry)

  return true
}

function releaseRetired(key) {
  const list = retiredEntries.get(key)

  if (!list) {
    return
  }

  retiredEntries.delete(key)

  for (const entry of list) {
    revokeEntry(entry)
  }
}

function evictOverflow(protectedKey) {
  if (totalBytes <= MAX_BYTES) {
    return
  }

  // Map-Reihenfolge = LRU-Reihenfolge (älteste zuerst). Pinned Einträge und
  // der gerade eingefügte Eintrag werden übersprungen.
  for (const [key, entry] of entries) {
    if (totalBytes <= MAX_BYTES) {
      break
    }

    if (key === protectedKey || pinCount(key) > 0) {
      continue
    }

    entries.delete(key)
    totalBytes = Math.max(0, totalBytes - (Number(entry.bytes) || 0))
    revokeEntry(entry)
  }
}

export function getHqCached(key) {
  const cacheKey = normalizeKey(key)
  const entry = entries.get(cacheKey)

  if (!entry) {
    return ''
  }

  // LRU: zuletzt genutzt nach hinten schieben.
  entries.delete(cacheKey)
  entries.set(cacheKey, entry)

  return entry.url
}

export function setHqCached(key, {url, bytes = 0, revoke = false} = {}) {
  const cacheKey = normalizeKey(key)

  if (!cacheKey || !url) {
    return ''
  }

  const nextUrl = String(url)
  const nextBytes = Math.max(0, Number(bytes) || 0)
  const existing = entries.get(cacheKey)

  if (existing) {
    // Gleiche URL: Eintrag behalten und die laufende URL nie widerrufen.
    if (existing.url === nextUrl) {
      totalBytes = Math.max(
        0,
        totalBytes - (Number(existing.bytes) || 0) + nextBytes
      )
      existing.bytes = nextBytes
      existing.revoke = existing.revoke || Boolean(revoke)
      entries.delete(cacheKey)
      entries.set(cacheKey, existing)
      evictOverflow(cacheKey)

      return existing.url
    }

    entries.delete(cacheKey)
    totalBytes = Math.max(0, totalBytes - (Number(existing.bytes) || 0))

    if (pinCount(cacheKey) > 0) {
      // Gepinnter Alt-Eintrag wird evtl. noch angezeigt: Pin-Zustand bleibt
      // auf dem Key (schützt nun den neuen Eintrag) und der alte Eintrag wird
      // erst widerrufen, wenn der letzte Pin des Keys gelöst ist.
      const list = retiredEntries.get(cacheKey) || []
      list.push(existing)
      retiredEntries.set(cacheKey, list)
    } else {
      revokeEntry(existing)
    }
  }

  const entry = {
    url: nextUrl,
    bytes: nextBytes,
    revoke: Boolean(revoke),
    revoked: false
  }

  entries.set(cacheKey, entry)
  totalBytes += entry.bytes

  evictOverflow(cacheKey)

  return entry.url
}

/**
 * Pinnt den aktuellen Cache-Eintrag eines Keys (idempotenter Refcount).
 * Keys ohne existierenden Eintrag werden ignoriert (kein Pin-Leak).
 * Rückgabe: neuer Refcount (0 = nicht gepinnt/nicht vorhanden).
 */
export function pinHqCached(key) {
  const cacheKey = normalizeKey(key)

  if (!cacheKey || !entries.has(cacheKey)) {
    return 0
  }

  const next = pinCount(cacheKey) + 1
  pins.set(cacheKey, next)

  return next
}

/**
 * Löst einen Pin. Beim letzten Pin werden zurückgehaltene Alt-Einträge
 * widerrufen und der Cache wieder auf `MAX_BYTES` getrimmt.
 * Rückgabe: verbleibender Refcount (0 = vollständig gelöst).
 */
export function unpinHqCached(key) {
  const cacheKey = normalizeKey(key)

  if (!cacheKey) {
    return 0
  }

  const count = pinCount(cacheKey)

  if (count <= 0) {
    return 0
  }

  const next = count - 1

  if (next > 0) {
    pins.set(cacheKey, next)

    return next
  }

  pins.delete(cacheKey)
  releaseRetired(cacheKey)
  evictOverflow('')

  return 0
}

export function clearHqCache(prefix = '') {
  const wanted = normalizeKey(prefix)
  const matches = key => !wanted || key.startsWith(wanted)

  for (const key of [...entries.keys()]) {
    if (!matches(key)) {
      continue
    }

    removeEntry(key, {force: true})
    pins.delete(key)
    releaseRetired(key)
  }

  // Etwaige Waisen-Pins/-Retired ohne aktiven Eintrag mit aufräumen.
  for (const key of [...pins.keys()]) {
    if (matches(key)) {
      pins.delete(key)
    }
  }

  for (const key of [...retiredEntries.keys()]) {
    if (matches(key)) {
      releaseRetired(key)
    }
  }
}

export function getHqCacheStats() {
  let pinned = 0

  for (const count of pins.values()) {
    if (count > 0) {
      pinned += 1
    }
  }

  return {
    bytes: totalBytes,
    maxBytes: MAX_BYTES,
    size: entries.size,
    pinned
  }
}
