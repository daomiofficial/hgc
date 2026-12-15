/**
 * File-Link-Grundlagen (Phase A).
 *
 * Ein File Link gruppiert bestehende Assets aus den Asset-Stores. Er hält
 * selbst keine Dateien und keine Ordner-Handles — nur stabile Referenzen
 * `{store, id}` plus Anzeige-Metadaten.
 */

export const FILE_LINKS_SCHEMA_VERSION = 2
export const FILE_LINK_TOMBSTONE_TTL_MS = 30 * 24 * 60 * 60 * 1000

export const FILE_LINK_ASSET_STORES = ['video', 'audio', 'source', 'docs']
export const FILE_LINK_ASSET_ROLES = [
  'video',
  'audio',
  'image',
  'doc',
  'source'
]

export function assetRefKey(ref) {
  const store = String(ref?.store || '').trim()
  const id = String(ref?.id || '').trim()
  const assetKey = String(ref?.assetKey || '').trim()

  if (assetKey) {
    return assetKey
  }

  return store && id ? `${store}:${id}` : ''
}

export function normalizeAssetRef(ref) {
  const store = String(ref?.store || '').trim()
  const id = String(ref?.id || '').trim()

  if (!FILE_LINK_ASSET_STORES.includes(store) || !id) {
    return null
  }

  const role = FILE_LINK_ASSET_ROLES.includes(ref?.role)
    ? ref.role
    : null

  return {
    store,
    id,
    ...(role ? {role} : {}),
    ...(ref?.assetKey ? {assetKey: String(ref.assetKey).trim()} : {}),
    ...(ref?.relativePath
      ? {relativePath: String(ref.relativePath).replace(/\\/g, '/').trim()}
      : {}),
    ...(ref?.title ? {title: String(ref.title).trim()} : {}),
    ...(ref?.provider ? {provider: String(ref.provider).trim()} : {}),
    ...(ref?.fingerprint && typeof ref.fingerprint === 'object'
      ? {fingerprint: {...ref.fingerprint}}
      : {}),
    ...(ref?.label ? {label: String(ref.label).trim()} : {})
  }
}

function normalizeTimestamp(value, fallback) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const parsed = Date.parse(value)

  return Number.isFinite(parsed) ? parsed : fallback
}

export function normalizeFileLink(link) {
  const now = Date.now()
  const assets = []
  const seen = new Set()

  for (const raw of Array.isArray(link?.assets) ? link.assets : []) {
    const ref = normalizeAssetRef(raw)

    if (!ref) {
      continue
    }

    const key = assetRefKey(ref)
    const legacyKey = `${ref.store}:${ref.id}`

    if (seen.has(key) || seen.has(legacyKey)) {
      continue
    }

    seen.add(key)
    seen.add(legacyKey)
    assets.push(ref)
  }

  const coverAssetId = String(link?.coverAssetId || '').trim()
  const coverExists = assets.some(
    ref => ref.id === coverAssetId || assetRefKey(ref) === coverAssetId
  )

  return {
    id: String(link?.id || crypto.randomUUID()),
    title: String(link?.title || '').trim(),
    tags: Array.isArray(link?.tags)
      ? [...new Set(link.tags.map(tag => String(tag).trim()).filter(Boolean))]
      : [],
    coverAssetId: coverExists ? coverAssetId : null,
    assets,
    createdAt: normalizeTimestamp(link?.createdAt, now),
    updatedAt: normalizeTimestamp(link?.updatedAt, now)
  }
}

export function normalizeFileLinks(value) {
  const list = Array.isArray(value)
    ? value
    : (Array.isArray(value?.links) ? value.links : [])
  const byId = new Map()

  for (const raw of list) {
    const link = normalizeFileLink(raw)
    const existing = byId.get(link.id)

    if (existing) {
      const mergedAssets = [
        ...existing.assets,
        ...link.assets.filter(ref =>
          !existing.assets.some(item =>
            assetRefKey(item) === assetRefKey(ref) ||
            (item.store === ref.store && item.id === ref.id)
          )
        )
      ]

      byId.set(link.id, {
        ...existing,
        ...link,
        coverAssetId: link.coverAssetId || existing.coverAssetId,
        assets: mergedAssets,
        tags: [...new Set([...existing.tags, ...link.tags])],
        createdAt: Math.min(existing.createdAt, link.createdAt),
        updatedAt: Math.max(existing.updatedAt, link.updatedAt)
      })
    } else {
      byId.set(link.id, link)
    }
  }

  return [...byId.values()]
}

/**
 * Normalisiert Grabsteine gelöschter File Links:
 * `{ [linkId]: { deletedAt, deviceId } }`.
 * Alte/ungültige Einträge und abgelaufene Grabsteine (TTL 30 Tage)
 * werden verworfen.
 */
export function normalizeFileLinkTombstones(value, now = Date.now()) {
  if (!isPlainObject(value)) {
    return {}
  }

  const result = {}
  const cutoff = now - FILE_LINK_TOMBSTONE_TTL_MS

  for (const [rawId, rawEntry] of Object.entries(value)) {
    const id = String(rawId || '').trim()
    const deletedAt = Number(rawEntry?.deletedAt)

    if (!id || !Number.isFinite(deletedAt) || deletedAt <= cutoff) {
      continue
    }

    result[id] = {
      deletedAt,
      deviceId: String(rawEntry?.deviceId || '').trim()
    }
  }

  return result
}

/**
 * Normalisiert einen kompletten File-Link-Datenstand (Schema v1 oder v2)
 * auf v2:
 * - Links + Grabsteine normalisieren, abgelaufene Grabsteine entfernen
 * - Grabstein gewinnt gegen gleich alte/ältere Links desselben IDs
 * - ein neuerer lebender Link verdrängt einen älteren Grabstein
 *
 * @param {*} value Store-Daten (`{schemaVersion, links, tombstones}`) oder
 *   Altbestand (Array / `{links}`)
 * @param {{now?: number}} [options]
 * @returns {{schemaVersion: number, links: object[], tombstones: object}}
 */
export function normalizeFileLinksPayload(value, {now = Date.now()} = {}) {
  const tombstones = normalizeFileLinkTombstones(value?.tombstones, now)
  const links = normalizeFileLinks(value)
  const resultLinks = []
  const keptTombstones = {...tombstones}

  for (const link of links) {
    const tombstone = keptTombstones[link.id]

    if (!tombstone) {
      resultLinks.push(link)
      continue
    }

    if (tombstone.deletedAt >= (Number(link.updatedAt) || 0)) {
      // Löschen gewinnt gegen gleich alte/ältere Links.
      continue
    }

    // Neuerer lebender Link hebt den alten Grabstein auf.
    delete keptTombstones[link.id]
    resultLinks.push(link)
  }

  return {
    schemaVersion: FILE_LINKS_SCHEMA_VERSION,
    links: resultLinks,
    tombstones: keptTombstones
  }
}

function isPlainObject(value) {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
}

export function createFileLinkId() {
  return `fl_${crypto.randomUUID()}`
}
