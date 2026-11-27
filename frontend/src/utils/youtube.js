const YOUTUBE_HOSTS = [
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'music.youtube.com'
]

function parseYouTubeUrl(value) {
  const input = String(value || '').trim()

  if (!input) {
    return null
  }

  try {
    return new URL(input.startsWith('http') ? input : `https://${input}`)
  } catch {
    return null
  }
}

export function extractYouTubeId(value) {
  const input = String(value || '').trim()

  // Direct YouTube ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return input
  }

  const url = parseYouTubeUrl(input)

  if (!url) {
    return null
  }

  const hostname = url.hostname.toLowerCase()

  // youtu.be/VIDEO_ID
  if (hostname === 'youtu.be') {
    return url.pathname
    .split('/')
    .filter(Boolean)[0] || null
  }

  // youtube.com/...
  if (YOUTUBE_HOSTS.includes(hostname)) {
    // ?v=VIDEO_ID
    const videoId = url.searchParams.get('v')

    if (videoId) {
      return videoId
    }

    // /shorts/VIDEO_ID
    // /embed/VIDEO_ID
    // /live/VIDEO_ID
    const pathParts = url.pathname
    .split('/')
    .filter(Boolean)

    const supportedPaths = [
      'shorts',
      'embed',
      'live'
    ]

    if (supportedPaths.includes(pathParts[0])) {
      return pathParts[1] || null
    }
  }

  return null
}

/**
 * Erkennt eine YouTube-Playlist an der URL (`list=`-Parameter) oder an einer
 * direkt eingefügten Playlist-ID (PL/UU/LL/OL/RD/FL …).
 *
 * @param {string} value
 * @returns {string|null}
 */
export function extractYouTubePlaylistId(value) {
  const input = String(value || '').trim()

  if (!input) {
    return null
  }

  if (/^(PL|UU|LL|OL|RD|FL)[A-Za-z0-9_-]{10,}$/.test(input)) {
    return input
  }

  const url = parseYouTubeUrl(input)

  if (!url) {
    return null
  }

  const hostname = url.hostname.toLowerCase()

  if (hostname !== 'youtu.be' && !YOUTUBE_HOSTS.includes(hostname)) {
    return null
  }

  const list = url.searchParams.get('list')

  return list && /^[A-Za-z0-9_-]+$/.test(list) ? list : null
}
