/**
 * -------------------------------------------------------------------------
 * YouTube Playlist Import
 *
 * Holt eine komplette Playlist über die YouTube Data API v3. Der Key kommt
 * aus `hgc-config.youtubeApiKey` (gerätespezifisch) – ohne Key gibt es
 * keinen Browser-Weg an die Videoliste: Der Atom-Feed liefert keine
 * CORS-Header, die Playlist-Seite ist cross-origin blockiert.
 *
 * Grenzen: API-Quota (10.000 Einheiten/Tag), private/gelöschte Videos
 * werden von der API ausgelassen oder als nicht abspielbar geliefert.
 * -------------------------------------------------------------------------
 */

const API_BASE = 'https://www.googleapis.com/youtube/v3'

async function request(path, params) {
  const query = new URLSearchParams(params)
  const response = await fetch(`${API_BASE}/${path}?${query}`)
  const data = await response.json().catch(() => null)

  if (!response.ok) {
    const message = data?.error?.message ||
      `YouTube-API-Fehler (${response.status}).`
    throw new Error(message)
  }

  return data
}

/**
 * Titel der Playlist.
 *
 * @param {string} playlistId
 * @param {string} apiKey
 * @returns {Promise<{title: string, channel: string}>}
 */
export async function fetchPlaylistMeta(playlistId, apiKey) {
  const data = await request('playlists', {
    part: 'snippet',
    id: playlistId,
    key: apiKey
  })
  const snippet = data.items?.[0]?.snippet

  return {
    title: snippet?.title || 'YouTube Playlist',
    channel: snippet?.channelTitle || ''
  }
}

/**
 * Alle Videos der Playlist, seitenweise (50 pro Request).
 *
 * @param {string} playlistId
 * @param {string} apiKey
 * @returns {Promise<Array<{youtubeId: string, title: string}>>}
 */
export async function fetchPlaylistItems(playlistId, apiKey) {
  const items = []
  let pageToken = ''

  do {
    const data = await request('playlistItems', {
      part: 'snippet,contentDetails',
      playlistId,
      maxResults: '50',
      key: apiKey,
      ...(pageToken ? {pageToken} : {})
    })

    for (const item of data.items || []) {
      const youtubeId = item.contentDetails?.videoId ||
        item.snippet?.resourceId?.videoId

      if (!youtubeId) {
        continue
      }

      items.push({
        youtubeId,
        title: item.snippet?.title || `YouTube ${youtubeId}`
      })
    }

    pageToken = data.nextPageToken || ''
  } while (pageToken)

  return items
}
