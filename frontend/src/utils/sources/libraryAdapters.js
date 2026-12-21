/**
 * Adapter zwischen dem Sources-Store (Online-Inhalte) und den
 * Bibliotheks-Datenformen von Video Library und Musikbibliothek.
 *
 * Sources ist die einzige Persistenzschicht für Online-Inhalte; die
 * Bibliotheken mappen daraus schreibgeschützte View-Modelle.
 */

import {assetFingerprint, videoAssetKey} from '@/utils/files/assetKeys'
import {
  extractYouTubeId,
  extractYouTubeStartTime,
  normalizeYouTubeStartTime,
  withYouTubeStartTime,
  youtubeWatchUrl
} from '@/utils/youtube'

function normalizeVideoRating(value) {
  const rating = Math.round(Number(value))

  return Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : 0
}

function sourceHasYoutubeId(source) {
  return Boolean(
    String(source?.externalId || '').trim() ||
    extractYouTubeId(source?.url)
  )
}

export function isVideoSource(source) {
  return Boolean(
    source &&
    source.kind === 'video' &&
    !source.libraryMeta?.isPlaylist &&
    sourceHasYoutubeId(source)
  )
}

export function isMusicSource(source) {
  return Boolean(
    source &&
    source.kind === 'music' &&
    !source.libraryMeta?.isPlaylist &&
    sourceHasYoutubeId(source)
  )
}

export function isMusicPlaylistSource(source) {
  return Boolean(
    source &&
    source.kind === 'music' &&
    source.libraryMeta?.isPlaylist
  )
}

/**
 * YouTube-Playlist-IDs, zu denen ein Eintrag gehört. `playlistIds` ist die
 * neue additive Liste (Mehrfachzugehörigkeit); das alte `playlistId` bleibt
 * als Fallback für bestehende Musik-Importe erhalten.
 */
export function getSourcePlaylistIds(source) {
  const meta = source?.libraryMeta || {}
  const raw = [
    ...(Array.isArray(meta.playlistIds) ? meta.playlistIds : []),
    meta.playlistId
  ]

  return [...new Set(
    raw
      .map(value => String(value ?? '').trim())
      .filter(Boolean)
  )]
}

/**
 * Eintrag, der aus einem YouTube-Playlist-Import stammt (nicht der Marker).
 * Nur diese Quellen werden aus normalen Kategorien/Online-Playlists
 * herausgehalten und ausschließlich im Import-Zweig geführt.
 */
export function isImportedPlaylistItemSource(source) {
  if (!source || source.libraryMeta?.isPlaylist === true) {
    return false
  }

  const meta = source.libraryMeta || {}

  return meta.importOnly === true ||
    Boolean(String(meta.playlistId || '').trim())
}

/**
 * Startzeitpunkt (Sekunden) einer Quelle: explizit in `libraryMeta.startTime`
 * oder als Fallback aus der gespeicherten YouTube-URL (`t`/`start`).
 */
export function getSourceStartTime(source) {
  const meta = source?.libraryMeta || {}
  const explicit = normalizeYouTubeStartTime(meta.startTime)

  if (explicit > 0) {
    return explicit
  }

  return extractYouTubeStartTime(source?.url)
}

export function sourceToVideo(source) {
  if (!isVideoSource(source)) {
    return null
  }

  const meta = source.libraryMeta || {}
  const youtubeId = String(source.externalId || '').trim() ||
    (extractYouTubeId(source.url) || '')
  const startTime = getSourceStartTime(source)
  const rawUrl = source.url ||
    (youtubeId ? youtubeWatchUrl(youtubeId, startTime) : '')
  const url = youtubeId
    ? withYouTubeStartTime(rawUrl, startTime)
    : rawUrl

  const video = {
    id: source.id,
    sourceId: source.id,
    name: String(source.name || meta.originalTitle || (youtubeId ? `YouTube ${youtubeId}` : source.url)).trim(),
    originalTitle: String(meta.originalTitle || '').trim(),
    youtubeId,
    url,
    startTime,
    description: String(source.description || '').trim(),
    comment: String(meta.comment || '').trim(),
    duration: Number.isFinite(meta.duration) ? meta.duration : null,
    category: String(source.category || '').trim() || 'Mixed',
    type: String(meta.videoType || '').trim() || 'video',
    tags: Array.isArray(source.tags) ? [...source.tags] : [],
    impact: ['low', 'medium', 'high'].includes(meta.impact) ? meta.impact : 'medium',
    rating: normalizeVideoRating(meta.rating),
    playbackRate: Number.isFinite(meta.playbackRate) && meta.playbackRate > 0 ? meta.playbackRate : 1,
    repetitions: Number.isFinite(meta.repetitions) && meta.repetitions > 0 ? meta.repetitions : 1,
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
    lastUsedAt: source.lastUsedAt ?? null,
    legacyIds: Array.isArray(meta.legacyIds) ? [...meta.legacyIds] : [],
    playlistIds: getSourcePlaylistIds(source),
    importedFromPlaylist: isImportedPlaylistItemSource(source)
  }

  video.assetKey = videoAssetKey(video)
  video.fingerprint = assetFingerprint(video)

  return video
}

export function sourceToOnlineTrack(source) {
  if (!isMusicSource(source)) {
    return null
  }

  const meta = source.libraryMeta || {}
  const youtubeId = String(source.externalId || '').trim() ||
    (extractYouTubeId(source.url) || '')
  const startTime = getSourceStartTime(source)
  const rawUrl = source.url ||
    (youtubeId ? youtubeWatchUrl(youtubeId, startTime) : '')
  const url = youtubeId
    ? withYouTubeStartTime(rawUrl, startTime)
    : rawUrl
  const title = String(source.name || '').trim() ||
    (youtubeId ? `YouTube ${youtubeId}` : url)

  const playlistIds = getSourcePlaylistIds(source)

  return {
    id: source.id,
    sourceId: source.id,
    youtubeId,
    url,
    startTime,
    title,
    artist: String(meta.artist || '').trim(),
    album: String(meta.album || '').trim(),
    genre: String(meta.genre || '').trim(),
    year: Number.isFinite(meta.year) ? meta.year : null,
    comment: String(meta.comment || '').trim(),
    tags: Array.isArray(source.tags) ? [...source.tags] : [],
    rating: Number.isFinite(meta.rating) ? meta.rating : 0,
    fileRating: Number.isFinite(meta.fileRating) ? meta.fileRating : 0,
    folderPath: '',
    missing: false,
    playlistId: String(meta.playlistId || playlistIds[0] || source.category || '').trim(),
    playlistTitle: String(source.category || meta.playlistTitle || '').trim(),
    playlistIds,
    importedFromPlaylist: isImportedPlaylistItemSource(source),
    audio: null,
    video: youtubeId
      ? {
        kind: 'youtube',
        youtubeId,
        url,
        startTime
      }
      : null,
    addedAt: source.createdAt
  }
}

export function buildVideoSourceData(video) {
  const youtubeId = String(video?.youtubeId || extractYouTubeId(video?.url) || '')
    .trim()
  const rawUrl = String(video?.url || '').trim()
  const startTime = normalizeYouTubeStartTime(video?.startTime) ||
    extractYouTubeStartTime(rawUrl)
  const url = rawUrl
    ? (youtubeId ? withYouTubeStartTime(rawUrl, startTime) : rawUrl)
    : (youtubeId ? youtubeWatchUrl(youtubeId, startTime) : '')

  return {
    name: String(video?.name || video?.originalTitle || (youtubeId ? `YouTube ${youtubeId}` : url)).trim(),
    url,
    description: String(video?.description || '').trim(),
    kind: 'video',
    provider: youtubeId ? 'youtube' : 'web',
    externalId: youtubeId,
    category: String(video?.category || '').trim(),
    tags: Array.isArray(video?.tags) ? [...video.tags] : [],
    libraryMeta: {
      originalTitle: video?.originalTitle,
      comment: String(video?.comment || '').trim(),
      duration: video?.duration,
      startTime,
      videoType: video?.type,
      impact: video?.impact,
      rating: normalizeVideoRating(video?.rating),
      playbackRate: video?.playbackRate,
      repetitions: video?.repetitions,
      legacyIds: Array.isArray(video?.legacyIds) ? video.legacyIds : []
    }
  }
}

export function applyVideoPatchToSource(source, patch) {
  const data = buildVideoSourceData({
    ...sourceToVideo(source),
    ...patch
  })

  return {
    ...source,
    name: data.name,
    url: data.url,
    description: data.description,
    kind: 'video',
    provider: data.provider,
    externalId: data.externalId,
    category: data.category || source.category || '',
    tags: data.tags,
    libraryMeta: {
      ...(source.libraryMeta || {}),
      ...data.libraryMeta
    }
  }
}
