/**
 * Adapter zwischen dem Sources-Store (Online-Inhalte) und den
 * Bibliotheks-Datenformen von Video Library und Musikbibliothek.
 *
 * Sources ist die einzige Persistenzschicht für Online-Inhalte; die
 * Bibliotheken mappen daraus schreibgeschützte View-Modelle.
 */

import {assetFingerprint, videoAssetKey} from '@/utils/files/assetKeys'
import {extractYouTubeId} from '@/utils/youtube'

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

export function sourceToVideo(source) {
  if (!isVideoSource(source)) {
    return null
  }

  const meta = source.libraryMeta || {}
  const youtubeId = String(source.externalId || '').trim() ||
    (extractYouTubeId(source.url) || '')

  const video = {
    id: source.id,
    sourceId: source.id,
    name: String(source.name || meta.originalTitle || (youtubeId ? `YouTube ${youtubeId}` : source.url)).trim(),
    originalTitle: String(meta.originalTitle || '').trim(),
    youtubeId,
    url: source.url || (youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : ''),
    description: String(source.description || '').trim(),
    duration: Number.isFinite(meta.duration) ? meta.duration : null,
    category: String(source.category || '').trim() || 'Mixed',
    type: String(meta.videoType || '').trim() || 'video',
    tags: Array.isArray(source.tags) ? [...source.tags] : [],
    impact: ['low', 'medium', 'high'].includes(meta.impact) ? meta.impact : 'medium',
    playbackRate: Number.isFinite(meta.playbackRate) && meta.playbackRate > 0 ? meta.playbackRate : 1,
    repetitions: Number.isFinite(meta.repetitions) && meta.repetitions > 0 ? meta.repetitions : 1,
    createdAt: source.createdAt,
    updatedAt: source.updatedAt,
    lastUsedAt: source.lastUsedAt ?? null,
    legacyIds: Array.isArray(meta.legacyIds) ? [...meta.legacyIds] : []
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
  const url = source.url ||
    (youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : '')
  const title = String(source.name || '').trim() ||
    (youtubeId ? `YouTube ${youtubeId}` : url)

  return {
    id: source.id,
    sourceId: source.id,
    youtubeId,
    url,
    title,
    artist: String(meta.artist || '').trim(),
    album: String(meta.album || '').trim(),
    genre: String(meta.genre || '').trim(),
    year: Number.isFinite(meta.year) ? meta.year : null,
    tags: Array.isArray(source.tags) ? [...source.tags] : [],
    rating: Number.isFinite(meta.rating) ? meta.rating : 0,
    fileRating: Number.isFinite(meta.fileRating) ? meta.fileRating : 0,
    folderPath: '',
    missing: false,
    playlistId: String(meta.playlistId || source.category || '').trim(),
    playlistTitle: String(source.category || meta.playlistTitle || '').trim(),
    audio: null,
    video: youtubeId
      ? {
        kind: 'youtube',
        youtubeId,
        url
      }
      : null,
    addedAt: source.createdAt
  }
}

export function buildVideoSourceData(video) {
  const youtubeId = String(video?.youtubeId || extractYouTubeId(video?.url) || '')
    .trim()
  const url = String(video?.url || '').trim() ||
    (youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : '')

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
      duration: video?.duration,
      videoType: video?.type,
      impact: video?.impact,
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
