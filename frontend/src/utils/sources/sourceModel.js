/**
 * Quellen-Datenmodell (normalisieren, URL-/Link-Erkennung).
 *
 * Gemeinsame Basis für den Sources-Store und die Online-Migration der
 * Musik-/Video-Bibliothek (hgc-music / hgc-video-library -> hgc-sources).
 */

import {assetFingerprint, sourceAssetKey} from '@/utils/files/assetKeys'
import {
  extractYouTubeId,
  extractYouTubePlaylistId,
  extractYouTubeStartTime,
  normalizeYouTubeStartTime
} from '@/utils/youtube'

export const SOURCE_KIND_VALUES = ['video', 'music', 'page', 'doc']
export const SOURCE_STORAGE_VALUES = ['online', 'local']
export const SOURCE_PROVIDER_VALUES = ['youtube', 'web', 'local']

export function normalizeKindValue(value) {
  return SOURCE_KIND_VALUES.includes(value) ? value : ''
}

export function normalizeStorageValue(value) {
  return SOURCE_STORAGE_VALUES.includes(value) ? value : ''
}

export function normalizeProviderValue(value) {
  return SOURCE_PROVIDER_VALUES.includes(value) ? value : ''
}

export function isLocalSource(source) {
  return Boolean(
    source &&
    (
      source.storage === 'local' ||
      (source.localPath && !source.url)
    )
  )
}

function normalizeLocalPath(value) {
  return String(value ?? '').trim()
}

export function suggestSourceKindForLocalPath(path) {
  const extension = String(path || '')
    .trim()
    .split(/[?#]/)[0]
    .split('.')
    .pop()
    ?.toLowerCase() || ''

  if (['mp4', 'webm', 'ogg', 'mov', 'mkv', 'avi', 'm4v'].includes(extension)) {
    return 'video'
  }

  if ([
    'mp3', 'm4a', 'm4b', 'aac', 'flac', 'ogg', 'oga', 'opus', 'wav'
  ].includes(extension)) {
    return 'music'
  }

  if ([
    'html', 'htm', 'xhtml'
  ].includes(extension)) {
    return 'page'
  }

  if ([
    'pdf', 'doc', 'docx', 'txt', 'md', 'markdown', 'rtf', 'odt',
    'xls', 'xlsx', 'ppt', 'pptx', 'csv', 'epub', 'json', 'xml'
  ].includes(extension)) {
    return 'doc'
  }

  return 'doc'
}

/**
 * Erkennt Provider + externe ID aus der URL (YouTube-Video/Playlist oder Web).
 * Wird beim Speichern/UI-Auto-Detect genutzt; bestehende Werte bleiben gültig.
 */
export function detectSourceLink(url) {
  const videoId = extractYouTubeId(url)
  const playlistId = extractYouTubePlaylistId(url)
  const provider = videoId || playlistId ? 'youtube' : 'web'

  return {
    provider,
    externalId: provider === 'youtube' ? (playlistId || videoId || '') : '',
    suggestedKind: provider === 'youtube' ? 'video' : 'page',
    startTime: extractYouTubeStartTime(url)
  }
}

function inferSourceKind(source, provider) {
  const category = String(source?.category || '').toLowerCase()

  if (/(musik|music|song|audio|sound)/.test(category)) return 'music'
  if (/(video|film|clip|youtube)/.test(category)) return 'video'
  if (/(doc|dokument|pdf|paper|artikel)/.test(category)) return 'doc'
  if (provider === 'youtube') return 'video'

  return 'page'
}

/**
 * Ergänzt fehlendes Schema, ergänzt "https://" und trimmt Textfelder.
 */
export function normalizeSourceUrl(url) {
  const trimmed = String(url || '').trim()

  if (!trimmed) {
    return ''
  }

  return /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`
}

/**
 * Vergleichs-Schlüssel einer URL für Dedupe: ohne Protokoll, `www.`,
 * Default-Port, Tracking-Parameter und Fragment.
 */
export function sourceUrlKey(url) {
  const normalized = normalizeSourceUrl(url)

  if (!normalized) {
    return ''
  }

  try {
    const parsed = new URL(normalized)
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
    const path = parsed.pathname.replace(/\/+$/, '')
    const query = [...parsed.searchParams.entries()]
      .filter(([key]) => !/^(utm_|fbclid$|gclid$)/i.test(key))
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('&')

    return `${host}${path}${query ? `?${query}` : ''}`
  } catch {
    return normalized.toLowerCase()
  }
}

export function normalizeTimestamp(value, fallback) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const parsed = Date.parse(value)

  return Number.isFinite(parsed) ? parsed : fallback
}

function normalizeTrimmedString(value) {
  return String(value ?? '').trim()
}

function normalizeOptionalNumber(value, integer = false) {
  if (value === null || value === undefined || value === '') {
    return null
  }

  const number = Number(value)

  if (!Number.isFinite(number)) {
    return null
  }

  return integer ? Math.trunc(number) : number
}

function normalizeRating(value) {
  const number = Number(value)

  if (!Number.isFinite(number)) {
    return 0
  }

  return Math.min(5, Math.max(0, number))
}

function normalizeStringList(value) {
  if (!Array.isArray(value)) {
    return []
  }

  return [...new Set(
    value
      .map(item => normalizeTrimmedString(item))
      .filter(Boolean)
  )]
}

/**
 * Bibliotheks-Metadaten aus den alten Online-Beständen (Audio/Video).
 * Rein additiv: Quellen ohne diese Felder bleiben normale Links.
 */
export function normalizeSourceLibraryMeta(meta) {
  const source = meta && typeof meta === 'object' ? meta : {}
  const impact = ['low', 'medium', 'high'].includes(source.impact)
    ? source.impact
    : ''

  return {
    playlistId: normalizeTrimmedString(source.playlistId),
    playlistIds: normalizeStringList(source.playlistIds),
    playlistTitle: normalizeTrimmedString(source.playlistTitle),
    isPlaylist: source.isPlaylist === true,
    // Importierte YouTube-Playlist: Einträge liegen nur im Import-Zweig,
    // nicht in Kategorien/Playlists-Tab; isNew steuert das "new"-Badge.
    importOnly: source.importOnly === true,
    importedAt: normalizeOptionalNumber(source.importedAt),
    isNew: source.isNew === true,
    artist: normalizeTrimmedString(source.artist),
    album: normalizeTrimmedString(source.album),
    genre: normalizeTrimmedString(source.genre),
    year: normalizeOptionalNumber(source.year, true),
    rating: normalizeRating(source.rating),
    fileRating: normalizeRating(source.fileRating),
    comment: normalizeTrimmedString(source.comment),
    originalTitle: normalizeTrimmedString(source.originalTitle),
    duration: normalizeOptionalNumber(source.duration),
    startTime: normalizeYouTubeStartTime(source.startTime),
    videoType: normalizeTrimmedString(source.videoType),
    impact,
    playbackRate: normalizeOptionalNumber(source.playbackRate) || 1,
    repetitions: normalizeOptionalNumber(source.repetitions) || 1,
    legacyIds: normalizeStringList(source.legacyIds)
  }
}

function normalizeCategory(value) {
  return String(value || '').trim()
}

function normalizeSubLink(subLink) {
  return {
    name: String(subLink.name || subLink.title || '').trim(),
    url: normalizeSourceUrl(subLink.url),
    description: String(subLink.description || '').trim()
  }
}

/**
 * Alte/importierte Unterlinks können Duplikate enthalten; gleiche
 * Name+URL werden zusammengeführt, vorhandene Beschreibung bleibt.
 */
function normalizeSubLinkList(value) {
  if (!Array.isArray(value)) {
    return []
  }

  const byKey = new Map()

  for (const raw of value) {
    if (!raw || typeof raw !== 'object') {
      continue
    }

    const subLink = normalizeSubLink(raw)

    if (!subLink.name || !subLink.url) {
      continue
    }

    const key = `${subLink.name.toLowerCase()}|${subLink.url}`

    if (!byKey.has(key)) {
      byKey.set(key, subLink)
      continue
    }

    const existing = byKey.get(key)

    if (!existing.description && subLink.description) {
      existing.description = subLink.description
    }
  }

  return [...byKey.values()]
}

function normalizeOptionalTimestamp(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const raw = normalizeTrimmedString(value)

  if (!raw) {
    return null
  }

  const parsed = Date.parse(raw)

  return Number.isFinite(parsed) ? parsed : null
}

export function normalizeSource(source) {
  const now = Date.now()
  const input = source && typeof source === 'object' ? source : {}
  const rawLocalPath = normalizeLocalPath(input.localPath) ||
    normalizeLocalPath(input.path) ||
    (
      input.storage === 'local' && !/^https?:\/\//i.test(String(input.url || ''))
        ? normalizeLocalPath(input.url)
        : ''
    )
  const storage = (
    normalizeStorageValue(input.storage) === 'local' ||
    input.provider === 'local' ||
    (rawLocalPath && !normalizeTrimmedString(input.url))
  )
    ? 'local'
    : 'online'
  const url = storage === 'local' ? '' : normalizeSourceUrl(input.url)
  const localPath = storage === 'local' ? rawLocalPath : ''
  const detected = storage === 'local'
    ? {
      provider: 'local',
      externalId: '',
      suggestedKind: suggestSourceKindForLocalPath(localPath)
    }
    : detectSourceLink(url)
  const rawProvider = normalizeProviderValue(input.provider)
  const provider = storage === 'local'
    ? 'local'
    : (
      rawProvider && rawProvider !== 'local'
        ? rawProvider
        : detected.provider
    )
  const kind = normalizeKindValue(input.kind) ||
    (
      storage === 'local'
        ? detected.suggestedKind
        : inferSourceKind(input, provider)
    )
  const externalId = storage === 'local'
    ? ''
    : String(
      input.externalId ?? (
        provider === 'youtube' ? detected.externalId : ''
      )
    ).trim()
  const receivedFrom = normalizeTrimmedString(input.receivedFrom)
  const receivedAt = normalizeOptionalTimestamp(input.receivedAt)

  const normalized = {
    id: input.id || crypto.randomUUID(),
    name: String(input.name || '').trim(),
    storage,
    url,
    localPath,
    description: String(input.description || '').trim(),
    kind,
    provider,
    externalId,
    category: normalizeCategory(input.category),
    tags: normalizeStringList(input.tags),
    // 'skill' = aus einem Skill-Inhalt entstanden und darf mit ihm gehen.
    // 'external' = aus einem externen Teilen-/Öffnen-Flow übernommen.
    // 'manual' = im Quellen-Tool angelegt und bleibt immer bestehen.
    origin: ['skill', 'external'].includes(input.origin)
      ? input.origin
      : 'manual',
    subLinks: normalizeSubLinkList(input.subLinks),
    libraryMeta: normalizeSourceLibraryMeta(input.libraryMeta),
    createdAt: normalizeTimestamp(input.createdAt, now),
    updatedAt: normalizeTimestamp(input.updatedAt, now),
    lastUsedAt: Number.isFinite(input.lastUsedAt)
      ? input.lastUsedAt
      : null
  }

  if (receivedFrom) {
    normalized.receivedFrom = receivedFrom
  }

  if (receivedAt !== null) {
    normalized.receivedAt = receivedAt
  }

  // Startzeitpunkt aus der URL übernehmen, falls noch kein Wert im Meta steht
  // (ältere Quellen mit `?t=...` bleiben so direkt nutzbar).
  if (storage === 'online' && !normalized.libraryMeta.startTime) {
    const urlStartTime = extractYouTubeStartTime(url)

    if (urlStartTime > 0) {
      normalized.libraryMeta.startTime = urlStartTime
    }
  }

  normalized.assetKey = sourceAssetKey(normalized)
  normalized.fingerprint = assetFingerprint(normalized)

  return normalized
}

/**
 * Stabile Schlüssel für den Abgleich von Online-Quellen:
 * YouTube-Quellen werden über kind+provider+externalId gefunden, sonst über URL.
 */
export function sourceExternalKey(source) {
  const kind = source?.kind || ''
  const provider = source?.provider || ''
  const externalId = String(source?.externalId || '').trim().toLowerCase()

  return kind && provider && externalId
    ? `${kind}|${provider}|${externalId}`
    : ''
}
