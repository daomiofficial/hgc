/**
 * MB-begrenzter LRU-Cache für hochauflösende Listen-Thumbnails (HQ).
 *
 * HQ-Thumbnails werden erst für sichtbare Zeilen bei Bedarf (Zoom oder
 * Ruhe-Debounce) geladen. Damit die Bildspeicher nicht unbegrenzt wachsen,
 * hält der Cache höchstens 64 MB (geschätzt nach Pixeln) und entfernt die
 * ältesten Einträge; eigene Blob-URLs werden dabei per `revokeObjectURL`
 * freigegeben.
 */

const MAX_BYTES = 64 * 1024 * 1024
const entries = new Map()
let totalBytes = 0

function revokeEntry(entry) {
  if (entry?.revoke && String(entry.url || '').startsWith('blob:')) {
    try {
      URL.revokeObjectURL(entry.url)
    } catch {
      // ignorieren
    }
  }
}

function removeEntry(key, entry) {
  if (!entry) {
    return
  }

  entries.delete(key)
  totalBytes = Math.max(0, totalBytes - (Number(entry.bytes) || 0))
  revokeEntry(entry)
}

export function getHqCached(key) {
  const entry = entries.get(String(key || ''))

  if (!entry) {
    return ''
  }

  // LRU: zuletzt genutzt nach hinten schieben.
  entries.delete(key)
  entries.set(key, entry)

  return entry.url
}

export function setHqCached(key, {url, bytes = 0, revoke = false} = {}) {
  const cacheKey = String(key || '')

  if (!cacheKey || !url) {
    return ''
  }

  if (entries.has(cacheKey)) {
    removeEntry(cacheKey, entries.get(cacheKey))
  }

  const entry = {
    url: String(url),
    bytes: Math.max(0, Number(bytes) || 0),
    revoke: Boolean(revoke)
  }

  entries.set(cacheKey, entry)
  totalBytes += entry.bytes

  while (totalBytes > MAX_BYTES && entries.size > 1) {
    const oldestKey = entries.keys().next().value

    if (oldestKey === cacheKey) {
      break
    }

    removeEntry(oldestKey, entries.get(oldestKey))
  }

  return entry.url
}

export function clearHqCache(prefix = '') {
  const wanted = String(prefix || '')

  for (const [key, entry] of [...entries]) {
    if (!wanted || key.startsWith(wanted)) {
      removeEntry(key, entry)
    }
  }
}

export function getHqCacheStats() {
  return {
    bytes: totalBytes,
    maxBytes: MAX_BYTES,
    size: entries.size
  }
}
