/**
 * Hilfen für den gemeinsamen Bibliotheks-Eintragsdialog (Video/Audio).
 * Rein darstellend – Persistenz bleibt in den Stores.
 */

/** Ist ein Metafeld in der Ansicht sichtbar? Fehlende/neue Felder: sichtbar. */
export function isLibraryEntryFieldVisible(visibility, key) {
  return visibility?.[key] !== false
}

/** Dateigröße lesbar formatieren (z. B. „1,2 MB“). */
export function formatFileSize(bytes) {
  const value = Number(bytes)

  if (!Number.isFinite(value) || value < 0) {
    return ''
  }

  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let amount = value
  let unit = 0

  while (amount >= 1024 && unit < units.length - 1) {
    amount /= 1024
    unit++
  }

  const digits = unit === 0 ? 0 : (amount < 10 ? 1 : 0)
  const formatted = new Intl.NumberFormat(undefined, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(amount)

  return `${formatted} ${units[unit]}`
}

/** Zeitstempel als lokale Datums-/Zeitangabe formatieren. */
export function formatFileTimestamp(timestamp) {
  if (timestamp === null || timestamp === undefined || timestamp === '') {
    return ''
  }

  const value = Number(timestamp)

  if (!Number.isFinite(value) || value <= 0) {
    return ''
  }

  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  return date.toLocaleString()
}

/** Normalisiert einen beliebigen Textwert für Vergleiche/Snapshots. */
export function normalizeEntryText(value) {
  return String(value ?? '').trim()
}

/** Normalisiert eine Tag-Liste (getrimmt, eindeutig, Reihenfolge stabil). */
export function normalizeEntryList(values) {
  const seen = new Set()
  const result = []

  for (const raw of Array.isArray(values) ? values : []) {
    const label = String(raw ?? '').trim()

    if (!label) {
      continue
    }

    const key = label.toLowerCase()

    if (seen.has(key)) {
      continue
    }

    seen.add(key)
    result.push(label)
  }

  return result
}

function canonicalEntryValue(value) {
  if (Array.isArray(value)) {
    return value.map(canonicalEntryValue)
  }

  if (value && typeof value === 'object') {
    const sorted = {}

    for (const key of Object.keys(value).sort()) {
      sorted[key] = canonicalEntryValue(value[key])
    }

    return sorted
  }

  return value
}

/** Stabiler Snapshot-Vergleich für Dirty-Erkennung (inkl. Arrays/Objekte). */
export function entryValuesEqual(a, b) {
  return JSON.stringify(canonicalEntryValue(a)) ===
    JSON.stringify(canonicalEntryValue(b))
}
