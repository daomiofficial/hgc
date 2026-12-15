/**
 * Gemeinsame Inhalts-Items für Modul-Listen (z. B. `today-quote`).
 *
 * Normalform: `{id, kind, title, subtitle, mediaRef, url}`.
 * - quote:  `title` = Spruch/Text
 * - video:  `mediaRef` = Video-Library-ID, `url` optional als Fallback
 * - image:  `url` = Bild-URL, `title` optional
 * - source: `mediaRef` = Source-ID (`hgc-sources`), `url` als Fallback
 *
 * Die Normalisierung ist verlustarm: bekannte Felder werden getrimmt und
 * fehlende Felder als leerer String ergänzt; unbekannte Felder bleiben
 * erhalten, damit Altbestände/Imports nichts verlieren.
 */

export const CONTENT_ITEM_KINDS = Object.freeze([
  'quote',
  'video',
  'image',
  'source'
])

export const CONTENT_DISPLAY_MODES = Object.freeze([
  'cards',
  'list',
  'chips'
])

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function cleanString(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export function isContentItemKind(value) {
  return CONTENT_ITEM_KINDS.includes(value)
}

export function resolveContentDisplay(value) {
  return CONTENT_DISPLAY_MODES.includes(value) ? value : 'cards'
}

export function createContentItemId(prefix = 'item') {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }

  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Normalisiert ein Item in-place (oder auf einer Kopie für Neuobjekte).
 * Gibt `null` zurück, wenn kein gültiges Item erkennbar ist.
 */
export function normalizeContentItem(raw, fallbackId = '') {
  if (!isPlainObject(raw) || !isContentItemKind(raw.kind)) {
    return null
  }

  const item = {
    ...raw,
    id: cleanString(raw.id) || fallbackId || createContentItemId(raw.kind),
    kind: raw.kind,
    title: cleanString(raw.title),
    subtitle: cleanString(raw.subtitle),
    mediaRef: cleanString(raw.mediaRef),
    url: cleanString(raw.url)
  }

  if (item.kind === 'quote' && !item.title) {
    return null
  }

  if (item.kind === 'video' && !item.mediaRef && !item.url) {
    return null
  }

  if (item.kind === 'image' && !item.url) {
    return null
  }

  if (item.kind === 'source' && !item.mediaRef && !item.url) {
    return null
  }

  return item
}

export function normalizeContentItems(value) {
  if (!Array.isArray(value)) {
    return []
  }

  const items = []
  const usedIds = new Set()

  value.forEach((raw, index) => {
    const item = normalizeContentItem(raw, `content-item-${index}-${raw?.kind || 'item'}`)

    if (!item) {
      return
    }

    if (usedIds.has(item.id)) {
      item.id = createContentItemId(item.kind)
    }

    usedIds.add(item.id)
    items.push(item)
  })

  return items
}

export function createQuoteContentItem(text) {
  const title = cleanString(text)

  if (!title) {
    return null
  }

  return normalizeContentItem({
    id: createContentItemId('quote'),
    kind: 'quote',
    title
  })
}

export function createImageContentItem(url, title = '') {
  const cleanUrl = cleanString(url)

  if (!cleanUrl) {
    return null
  }

  return normalizeContentItem({
    id: createContentItemId('image'),
    kind: 'image',
    title,
    url: cleanUrl
  })
}

/**
 * Erstellt ein Video-Item aus einem Treffer aus `fileSearchService`
 * (`store: 'video'`, `asset` = Video-Library-Eintrag).
 */
export function createVideoContentItem(result) {
  if (!result?.id) {
    return null
  }

  const asset = result.asset ?? {}

  return normalizeContentItem({
    id: createContentItemId('video'),
    kind: 'video',
    title: result.title || asset.name || '',
    subtitle: asset.category || '',
    mediaRef: String(result.id),
    url: asset.url || ''
  })
}

/**
 * Erstellt ein Source-Item aus einem Treffer aus `fileSearchService`
 * (`store: 'source'`, `asset` = `hgc-sources`-Eintrag).
 */
export function createSourceContentItem(result) {
  if (!result?.id && !result?.asset?.url) {
    return null
  }

  const asset = result.asset ?? {}
  const subtitle = [asset.category, asset.provider]
    .filter(Boolean)
    .join(' · ')

  return normalizeContentItem({
    id: createContentItemId('source'),
    kind: 'source',
    title: result.title || asset.name || asset.url || '',
    subtitle,
    mediaRef: result.id ? String(result.id) : '',
    url: asset.url || ''
  })
}

/** Erstellt ein Item aus einem Suchtreffer (Video/Source) des File-Search-Service. */
export function createContentItemFromSearchResult(result) {
  if (result?.kind !== 'asset') {
    return null
  }

  if (result.store === 'video') {
    return createVideoContentItem(result)
  }

  if (result.store === 'source') {
    return createSourceContentItem(result)
  }

  return null
}
