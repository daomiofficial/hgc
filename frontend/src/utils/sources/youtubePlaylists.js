/**
 * Gemeinsame Baum-/Selektionshelfer für importierte YouTube-Playlists.
 *
 * Importierte Playlists liegen als Marker-Quellen in `hgc-sources` und
 * erscheinen in Video- und Musikbibliothek als eigener Zweig unter
 * „Online Library“ → „Import“ → Playlist-Ordner.
 */

export const YOUTUBE_PLAYLIST_IMPORT_NODE_ID = 'youtube-import'
const YOUTUBE_PLAYLIST_NODE_PREFIX = `${YOUTUBE_PLAYLIST_IMPORT_NODE_ID}:`

export function youtubePlaylistNodeId(playlistId) {
  const id = String(playlistId || '').trim()

  return id ? `${YOUTUBE_PLAYLIST_NODE_PREFIX}${encodeURIComponent(id)}` : ''
}

export function parseYoutubePlaylistNodeId(nodeId) {
  const value = String(nodeId || '')

  if (!value.startsWith(YOUTUBE_PLAYLIST_NODE_PREFIX)) {
    return ''
  }

  const raw = value.slice(YOUTUBE_PLAYLIST_NODE_PREFIX.length)

  try {
    return decodeURIComponent(raw)
  } catch {
    return raw
  }
}

export function isYoutubePlaylistSelection(nodeId) {
  const value = String(nodeId || '')

  return value === YOUTUBE_PLAYLIST_IMPORT_NODE_ID ||
    value.startsWith(YOUTUBE_PLAYLIST_NODE_PREFIX)
}

/**
 * Marker-Quellen importierter YouTube-Playlists einer Bibliothek.
 * Neueste Importe stehen oben; bestehende Importe ohne `importedAt`
 * fallen auf `createdAt` zurück.
 */
export function getYoutubePlaylistMarkers(sources, kind) {
  const seen = new Set()

  return (Array.isArray(sources) ? sources : [])
    .filter(source =>
      source &&
      source.kind === kind &&
      source.libraryMeta?.isPlaylist === true
    )
    .map(source => {
      const meta = source.libraryMeta || {}
      const playlistId = String(meta.playlistId || source.externalId || '').trim()
      const title = String(meta.playlistTitle || source.name || '').trim() || 'Playlist'

      return {
        markerId: source.id,
        playlistId,
        title,
        isNew: meta.isNew === true,
        importedAt: Number(meta.importedAt) || Number(source.createdAt) || 0
      }
    })
    .filter(marker => {
      if (!marker.playlistId || seen.has(marker.playlistId)) {
        return false
      }

      seen.add(marker.playlistId)
      return true
    })
    .sort((a, b) =>
      b.importedAt - a.importedAt ||
      a.title.localeCompare(b.title, 'de', {
        numeric: true,
        sensitivity: 'base'
      })
    )
}
