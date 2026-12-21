/**
 * Einmalige, idempotente Migration der alten Online-Bestände in `hgc-sources`.
 *
 * Alt:
 * - hgc-music.onlineTracks / onlinePlaylists (Audio-Online-Library)
 * - hgc-video-library.videos mit YouTube-URL/ID (Video-Online-Library)
 *
 * Neu:
 * - Quellen mit kind music/video, provider youtube, externalId + libraryMeta
 * - Die Musik-/Video-Stores speichern danach nur noch lokale Daten.
 *
 * Sicherheit:
 * - Quellen werden über ID, URL-Schlüssel und kind/provider/externalId
 *   dedupliziert; mehrfaches Ausführen erzeugt keine Duplikate.
 * - Erst wenn `hgc-sources` erfolgreich geschrieben wurde, gilt die
 *   Migration als abgeschlossen; die Stores räumen ihre Altfelder danach auf.
 */

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {parseDuration} from '@/utils/timeUtils'
import {
  normalizeSource,
  normalizeSourceUrl,
  sourceExternalKey,
  sourceUrlKey
} from '@/utils/sources/sourceModel'
import {extractYouTubeId} from '@/utils/youtube'

let migrationPromise = null

function normalizeString(value) {
  return String(value ?? '').trim()
}

function normalizeTags(tags) {
  if (!Array.isArray(tags)) {
    return []
  }

  return [...new Set(
    tags
      .map(tag => normalizeString(tag))
      .filter(Boolean)
  )]
}

function unionTags(...lists) {
  return normalizeTags(lists.flat())
}

function normalizeDurationValue(value) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const raw = normalizeString(value)

  if (!raw) {
    return null
  }

  const parsed = parseDuration(raw)

  return Number.isFinite(parsed) ? parsed : null
}

function isMeaningfulMetaValue(value) {
  return value !== undefined &&
    value !== null &&
    value !== '' &&
    value !== false
}

function mergeLibraryMeta(existing, incoming) {
  const base = existing && typeof existing === 'object' ? existing : {}
  const next = incoming && typeof incoming === 'object' ? incoming : {}
  const merged = {...base}

  for (const [key, value] of Object.entries(next)) {
    if (key === 'legacyIds') {
      continue
    }

    const current = merged[key]
    const currentIsDefault = !isMeaningfulMetaValue(current) ||
      (key === 'rating' || key === 'fileRating' ? current === 0 : false) ||
      (key === 'playbackRate' || key === 'repetitions' ? current === 1 : false)

    if (currentIsDefault && isMeaningfulMetaValue(value)) {
      merged[key] = value
    }
  }

  merged.legacyIds = [...new Set([
    ...(Array.isArray(base.legacyIds) ? base.legacyIds : []),
    ...(Array.isArray(next.legacyIds) ? next.legacyIds : [])
  ])]

  return merged
}

function mergeSourceInto(existing, payload) {
  const base = existing
  const next = payload

  return normalizeSource({
    ...base,
    ...next,
    id: base.id,
    name: base.name || next.name,
    description: base.description || next.description,
    storage: base.storage || next.storage || 'online',
    url: base.url || next.url,
    localPath: base.localPath || next.localPath || '',
    kind: base.kind || next.kind,
    provider: base.provider || next.provider,
    externalId: base.externalId || next.externalId,
    category: base.category || next.category,
    tags: unionTags(base.tags, next.tags),
    subLinks: [...(base.subLinks ?? []), ...(next.subLinks ?? [])],
    origin: base.origin || next.origin || 'manual',
    receivedFrom: base.receivedFrom || next.receivedFrom || '',
    receivedAt: base.receivedAt ?? next.receivedAt ?? null,
    libraryMeta: mergeLibraryMeta(base.libraryMeta, next.libraryMeta),
    createdAt: Math.min(base.createdAt, next.createdAt),
    updatedAt: Math.max(base.updatedAt, next.updatedAt),
    lastUsedAt: Math.max(base.lastUsedAt ?? 0, next.lastUsedAt ?? 0) || null
  })
}

function buildSourceIndex(list) {
  const byId = new Map()
  const byUrl = new Map()
  const byExternal = new Map()

  for (const source of list) {
    byId.set(source.id, source)

    const urlKey = sourceUrlKey(source.url)

    if (urlKey && !byUrl.has(urlKey)) {
      byUrl.set(urlKey, source)
    }

    const externalKey = sourceExternalKey(source)

    if (externalKey && !byExternal.has(externalKey)) {
      byExternal.set(externalKey, source)
    }
  }

  return {byId, byUrl, byExternal}
}

/**
 * Reine Migrationslogik ohne Storage-Zugriff (gut prüfbar).
 *
 * @param {{sources?: Array, music?: Object, video?: Object|Array, now?: number}} input
 * @returns {{sources: Array, changed: boolean}}
 */
export function migrateLegacyOnlineData({
  sources = [],
  music = null,
  video = null,
  now = Date.now()
} = {}) {
  const previousSources = Array.isArray(sources) ? sources : []
  const normalizedSources = previousSources.map(normalizeSource)
  const index = buildSourceIndex(normalizedSources)
  const result = [...normalizedSources]

  const musicOnlineTracks = Array.isArray(music?.onlineTracks)
    ? music.onlineTracks
    : []
  const musicOnlinePlaylists = Array.isArray(music?.onlinePlaylists)
    ? music.onlinePlaylists
    : []
  const rawVideos = Array.isArray(video)
    ? video
    : (Array.isArray(video?.videos) ? video.videos : [])
  const videoOnline = rawVideos.filter(item =>
    item &&
    typeof item === 'object' &&
    (
      normalizeString(item.youtubeId) ||
      Boolean(extractYouTubeId(item.url || item.youtubeId)) ||
      normalizeString(item.url)
    )
  )

  function upsert(payload, {legacyId = '', matchCategory = null} = {}) {
    const probe = normalizeSource(payload)
    const urlKey = sourceUrlKey(probe.url)
    const externalKey = sourceExternalKey(probe)

    let existing = payload.id ? index.byId.get(payload.id) : null

    if (!existing && matchCategory !== null) {
      // Musik-Tracks: gleiche URL darf in mehreren Playlist-Kategorien stehen.
      existing = result.find(source =>
        source.kind === 'music' &&
        !source.libraryMeta?.isPlaylist &&
        String(source.category || '') === matchCategory &&
        (
          (probe.externalId && source.externalId === probe.externalId) ||
          (urlKey && sourceUrlKey(source.url) === urlKey)
        )
      ) || null
    }

    if (!existing && matchCategory === null) {
      existing = (externalKey && index.byExternal.get(externalKey)) || null

      if (!existing && urlKey) {
        const sameUrl = index.byUrl.get(urlKey)

        // Gleiche URL in anderer Art (z. B. page vs video/music) bleibt
        // eine eigene Quelle, damit der Bibliothekseintrag sichtbar wird.
        if (sameUrl && sameUrl.kind === probe.kind) {
          existing = sameUrl
        }
      }
    }

    if (existing) {
      const legacyIds = legacyId && legacyId !== existing.id
        ? [legacyId]
        : []
      const merged = mergeSourceInto(existing, {
        ...probe,
        libraryMeta: {
          ...probe.libraryMeta,
          legacyIds: [
            ...probe.libraryMeta.legacyIds,
            ...legacyIds
          ]
        }
      })
      const position = result.findIndex(item => item.id === existing.id)

      if (position >= 0) {
        result[position] = merged
      }

      index.byId.set(merged.id, merged)

      if (urlKey) {
        index.byUrl.set(urlKey, merged)
      }

      if (externalKey) {
        index.byExternal.set(externalKey, merged)
      }

      const mergedUrlKey = sourceUrlKey(merged.url)
      const mergedExternalKey = sourceExternalKey(merged)

      if (mergedUrlKey) {
        index.byUrl.set(mergedUrlKey, merged)
      }

      if (mergedExternalKey) {
        index.byExternal.set(mergedExternalKey, merged)
      }

      return merged
    }

    const created = normalizeSource({
      ...probe,
      libraryMeta: {
        ...probe.libraryMeta,
        legacyIds: [
          ...probe.libraryMeta.legacyIds,
          ...(legacyId && legacyId !== probe.id ? [legacyId] : [])
        ]
      }
    })

    result.push(created)
    index.byId.set(created.id, created)

    if (urlKey) {
      index.byUrl.set(urlKey, created)
    }

    if (externalKey) {
      index.byExternal.set(externalKey, created)
    }

    return created
  }

  // 1) Alte Audio-Playlists als Marker-Quellen sichern (auch leere Listen).
  const playlistByLegacyId = new Map()
  const playlistByExternalId = new Map()

  for (const playlist of musicOnlinePlaylists) {
    if (!playlist || typeof playlist !== 'object') {
      continue
    }

    const playlistId = normalizeString(playlist.playlistId)
    const title = normalizeString(playlist.title) || 'YouTube Playlist'
    const addedAt = Number.isFinite(playlist.addedAt)
      ? playlist.addedAt
      : now

    if (!playlistId) {
      continue
    }

    const source = upsert({
      id: playlist.id || undefined,
      name: title,
      url: `https://www.youtube.com/playlist?list=${playlistId}`,
      kind: 'music',
      provider: 'youtube',
      externalId: playlistId,
      category: title,
      tags: [],
      createdAt: addedAt,
      updatedAt: addedAt,
      libraryMeta: {
        isPlaylist: true,
        playlistId,
        playlistTitle: title
      }
    }, {legacyId: playlist.id})

    const meta = {
      playlistId,
      playlistTitle: title,
      sourceId: source.id
    }

    if (playlist.id) {
      playlistByLegacyId.set(playlist.id, meta)
    }

    playlistByExternalId.set(playlistId, meta)
  }

  // 2) Alte Audio-Online-Tracks übernehmen.
  for (const entry of musicOnlineTracks) {
    if (!entry || typeof entry !== 'object') {
      continue
    }

    const youtubeId = normalizeString(entry.youtubeId) ||
      normalizeString(extractYouTubeId(entry.url))
    const url = normalizeString(entry.url) ||
      (youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : '')

    if (!url) {
      continue
    }

    const playlistMeta = playlistByLegacyId.get(entry.playlistId) ||
      playlistByExternalId.get(entry.playlistId) ||
      null
    const addedAt = Number.isFinite(entry.addedAt)
      ? entry.addedAt
      : now
    const title = normalizeString(entry.title) ||
      (youtubeId ? `YouTube ${youtubeId}` : url)
    const category = playlistMeta?.playlistTitle || ''

    upsert({
      id: entry.id || undefined,
      name: title,
      url,
      kind: 'music',
      provider: youtubeId ? 'youtube' : 'web',
      externalId: youtubeId,
      category,
      tags: normalizeTags(entry.tags),
      description: '',
      createdAt: addedAt,
      updatedAt: addedAt,
      libraryMeta: {
        artist: entry.artist,
        album: entry.album,
        genre: entry.genre,
        year: entry.year,
        rating: entry.rating,
        fileRating: entry.fileRating,
        comment: entry.comment,
        playlistId: playlistMeta?.playlistId || '',
        playlistTitle: playlistMeta?.playlistTitle || ''
      }
    }, {legacyId: entry.id, matchCategory: category})
  }

  // 3) Alte Video-Library-Einträge mit YouTube-URL/ID übernehmen.
  for (const item of videoOnline) {
    if (!item || typeof item !== 'object') {
      continue
    }

    const youtubeId = normalizeString(item.youtubeId) ||
      normalizeString(extractYouTubeId(item.url))
    const url = normalizeSourceUrl(item.url) ||
      (youtubeId ? `https://www.youtube.com/watch?v=${youtubeId}` : '')

    if (!url) {
      continue
    }

    const createdAt = Number.isFinite(item.createdAt)
      ? item.createdAt
      : now
    const updatedAt = Number.isFinite(item.updatedAt)
      ? item.updatedAt
      : createdAt
    const title = normalizeString(item.name) ||
      normalizeString(item.originalTitle) ||
      (youtubeId ? `YouTube ${youtubeId}` : url)

    const created = upsert({
      id: item.id || undefined,
      name: title,
      url,
      description: normalizeString(item.description),
      kind: 'video',
      provider: youtubeId ? 'youtube' : 'web',
      externalId: youtubeId,
      category: normalizeString(item.category),
      tags: normalizeTags(item.tags),
      createdAt,
      updatedAt,
      lastUsedAt: Number.isFinite(item.lastUsedAt) ? item.lastUsedAt : null,
      libraryMeta: {
        originalTitle: item.originalTitle,
        comment: item.comment,
        duration: normalizeDurationValue(item.duration),
        videoType: item.type,
        impact: item.impact,
        playbackRate: item.playbackRate,
        repetitions: item.repetitions,
        legacyIds: Array.isArray(item.legacyIds) ? item.legacyIds : []
      }
    }, {legacyId: item.id})

    // Alte IDs aus Duplikaten bleiben auflösbar.
    if (Array.isArray(item.legacyIds)) {
      for (const legacyId of item.legacyIds) {
        upsert({
          ...created,
          id: created.id
        }, {legacyId})
      }
    }
  }

  const nextSources = result.map(normalizeSource)
  // Gegen den ROHEN Ausgangsstand vergleichen: Auch ohne Altfelder müssen
  // alte Quellen (fehlende Schema-Felder, Duplikate, fehlende Stempel) einmal
  // normalisiert gespeichert werden, sonst bleibt der Altstand im Storage
  // und würde später unnormalisiert gepusht/synchronisiert.
  const changed = JSON.stringify(nextSources) !== JSON.stringify(previousSources)

  return {sources: nextSources, changed}
}

async function runMigration() {
  const [sourcesData, musicData, videoData] = await Promise.all([
    storageService.load(STORAGE_KEYS.sources),
    storageService.load(STORAGE_KEYS.music),
    storageService.load(STORAGE_KEYS.videoLibrary)
  ])

  const existingSources = Array.isArray(sourcesData) ? sourcesData : []
  const music = musicData && typeof musicData === 'object' ? musicData : null
  const video = videoData && typeof videoData === 'object' ? videoData : null
  const videoIsLegacy = Array.isArray(videoData) ||
    (video && Number(video.schemaVersion || 0) < 2)
  const normalizedVideo = videoIsLegacy
    ? (Array.isArray(video) ? {videos: video} : video)
    : {videos: []}

  const {sources, changed} = migrateLegacyOnlineData({
    sources: existingSources,
    music,
    video: normalizedVideo
  })

  if (!changed) {
    return true
  }

  await storageService.save(STORAGE_KEYS.sources, sources)

  // Schreibprüfung: erst danach dürfen die Altfelder aufgeräumt werden.
  const verify = await storageService.load(STORAGE_KEYS.sources)

  return Array.isArray(verify) &&
    verify.length >= existingSources.length &&
    JSON.stringify(verify) === JSON.stringify(sources)
}

/**
 * Führt die Online-Quellen-Migration einmal pro App-Start aus.
 * Fehler werden geloggt und führen zu `false`, damit Stores ihre
 * Altfelder in diesem Lauf nicht verwerfen.
 */
export function ensureOnlineLibraryMigration() {
  if (!migrationPromise) {
    migrationPromise = runMigration()
      .catch(error => {
        console.error(
          'Online-Bibliotheken konnten nicht in Quellen migriert werden:',
          error
        )

        migrationPromise = null

        return false
      })
  }

  return migrationPromise
}
