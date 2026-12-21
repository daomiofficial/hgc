/**
 * Import einer YouTube-Playlist als eigener „Import“-Zweig in der Bibliothek.
 *
 * - Holt Titel + Einträge über die YouTube Data API (gemeinsamer Service).
 * - Schreibt pro Playlist eine Marker-Quelle und pro Eintrag eine Item-Quelle
 *   in `hgc-sources` (kein neuer Storage-Key).
 * - Einträge sind normale Quellen und direkt abspielbar; `importOnly` hält
 *   neu importierte Einträge aus normalen Kategorien/Online-Playlists heraus.
 * - Bereits vorhandene Quellen werden per YouTube-ID wiederverwendet und nur
 *   um die Playlist-Zugehörigkeit ergänzt (nichts wird überschrieben).
 */

import {fetchPlaylistItems, fetchPlaylistMeta} from '@/services/music/youtubePlaylist'
import {useStoreSources} from '@/stores/sources/storeSources'
import {
  getSourcePlaylistIds,
  isImportedPlaylistItemSource
} from '@/utils/sources/libraryAdapters'
import {extractYouTubeId, extractYouTubePlaylistId} from '@/utils/youtube'

const SUPPORTED_KINDS = ['video', 'music']

function importError(code) {
  const error = new Error(code)
  error.code = code
  return error
}

function youtubeWatchUrl(youtubeId) {
  return `https://www.youtube.com/watch?v=${youtubeId}`
}

function youtubePlaylistUrl(playlistId) {
  return `https://www.youtube.com/playlist?list=${playlistId}`
}

function normalizePlaylistItems(rawItems) {
  const seen = new Set()
  const items = []

  for (const raw of Array.isArray(rawItems) ? rawItems : []) {
    const youtubeId = String(raw?.youtubeId || '').trim()

    if (!youtubeId || seen.has(youtubeId)) {
      continue
    }

    seen.add(youtubeId)
    items.push({
      youtubeId,
      title: String(raw?.title || '').trim() || `YouTube ${youtubeId}`
    })
  }

  return items
}

/**
 * Lädt Playlist-Metadaten und Einträge für die Vorschau (ohne Schreibzugriff).
 *
 * @param {{playlistUrl: string, apiKey: string}} input
 * @returns {Promise<{playlistId: string, title: string, channel: string, url: string, items: Array<{youtubeId: string, title: string}>}>}
 */
export async function loadYouTubePlaylistPreview({playlistUrl, apiKey} = {}) {
  const playlistId = extractYouTubePlaylistId(playlistUrl)

  if (!playlistId) {
    throw importError('invalid-playlist-url')
  }

  const key = String(apiKey ?? '').trim()

  if (!key) {
    throw importError('api-key-required')
  }

  const [meta, rawItems] = await Promise.all([
    fetchPlaylistMeta(playlistId, key),
    fetchPlaylistItems(playlistId, key)
  ])
  const title = String(meta?.title || '').trim() || `Playlist ${playlistId}`

  return {
    playlistId,
    title,
    channel: String(meta?.channel || '').trim(),
    url: youtubePlaylistUrl(playlistId),
    items: normalizePlaylistItems(rawItems)
  }
}

/**
 * Schreibt eine geladene Playlist idempotent in `hgc-sources`.
 *
 * @param {{kind: 'video'|'music', preview: object}} input
 * @returns {Promise<{playlistId: string, title: string, kind: string, addedCount: number, reusedCount: number, markerId: string}>}
 */
export async function importYouTubePlaylistPreview({kind, preview} = {}) {
  if (!SUPPORTED_KINDS.includes(kind)) {
    throw importError('invalid-kind')
  }

  const playlistId = String(preview?.playlistId || '').trim()

  if (!playlistId) {
    throw importError('invalid-playlist-url')
  }

  const title = String(preview?.title || '').trim() || `Playlist ${playlistId}`
  const playlistUrl = String(preview?.url || '').trim() ||
    youtubePlaylistUrl(playlistId)
  const items = normalizePlaylistItems(preview?.items)
  const sourcesStore = useStoreSources()
  const now = Date.now()
  const additions = []
  const updates = []
  const updateIds = new Set()

  function pushUpdate(patch) {
    if (!patch?.id || updateIds.has(patch.id)) {
      return
    }

    updateIds.add(patch.id)
    updates.push(patch)
  }

  function findMarker() {
    return sourcesStore.sources.find(source =>
      source.kind === kind &&
      source.libraryMeta?.isPlaylist === true &&
      String(source.libraryMeta?.playlistId || source.externalId || '').trim() === playlistId
    ) || null
  }

  function findExistingItem(youtubeId) {
    const candidates = sourcesStore.sources.filter(source =>
      source.kind === kind &&
      source.libraryMeta?.isPlaylist !== true &&
      (
        String(source.externalId || '').trim() === youtubeId ||
        extractYouTubeId(source.url) === youtubeId
      )
    )

    if (!candidates.length) {
      return null
    }

    return candidates.find(source =>
      getSourcePlaylistIds(source).includes(playlistId)
    ) ||
      candidates.find(source => !isImportedPlaylistItemSource(source)) ||
      candidates[0]
  }

  let addedCount = 0
  let reusedCount = 0

  for (const item of items) {
    const existing = findExistingItem(item.youtubeId)

    if (existing) {
      reusedCount += 1

      const existingPlaylistIds = getSourcePlaylistIds(existing)

      if (!existingPlaylistIds.includes(playlistId)) {
        pushUpdate({
          id: existing.id,
          libraryMeta: {
            ...(existing.libraryMeta || {}),
            playlistIds: [...existingPlaylistIds, playlistId]
          }
        })
      }

      continue
    }

    additions.push({
      id: crypto.randomUUID(),
      name: item.title,
      url: youtubeWatchUrl(item.youtubeId),
      description: '',
      kind,
      provider: 'youtube',
      externalId: item.youtubeId,
      category: '',
      tags: [],
      libraryMeta: {
        isPlaylist: false,
        importOnly: true,
        playlistIds: [playlistId],
        playlistTitle: title,
        importedAt: now
      }
    })
    addedCount += 1
  }

  const marker = findMarker()
  const created = !marker
  const markerId = marker?.id || crypto.randomUUID()
  const markerIsNew = created ||
    addedCount > 0 ||
    marker.libraryMeta?.isNew === true

  if (marker) {
    pushUpdate({
      id: marker.id,
      name: title,
      url: marker.url || playlistUrl,
      kind,
      provider: 'youtube',
      externalId: playlistId,
      category: title,
      libraryMeta: {
        ...(marker.libraryMeta || {}),
        isPlaylist: true,
        playlistId,
        playlistTitle: title,
        importedAt: Number(marker.libraryMeta?.importedAt) || now,
        isNew: markerIsNew
      }
    })
  } else {
    additions.push({
      id: markerId,
      name: title,
      url: playlistUrl,
      description: '',
      kind,
      provider: 'youtube',
      externalId: playlistId,
      category: title,
      tags: [],
      libraryMeta: {
        isPlaylist: true,
        playlistId,
        playlistTitle: title,
        importedAt: now,
        isNew: true
      }
    })
  }

  await sourcesStore.applySourceBatch({additions, updates})

  return {
    playlistId,
    title,
    kind,
    addedCount,
    reusedCount,
    markerId,
    created
  }
}

/**
 * Entfernt das "new"-Badge einer importierten Playlist (beim Öffnen im Baum).
 */
export function markYouTubePlaylistSeen(kind, playlistId) {
  const id = String(playlistId || '').trim()

  if (!id) {
    return false
  }

  const sourcesStore = useStoreSources()
  const marker = sourcesStore.sources.find(source =>
    source.kind === kind &&
    source.libraryMeta?.isPlaylist === true &&
    source.libraryMeta?.isNew === true &&
    String(source.libraryMeta?.playlistId || source.externalId || '').trim() === id
  )

  if (!marker) {
    return false
  }

  sourcesStore.updateSource({
    ...marker,
    libraryMeta: {
      ...(marker.libraryMeta || {}),
      isNew: false
    }
  })

  return true
}
