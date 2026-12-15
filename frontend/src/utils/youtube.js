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
const YOUTUBE_THUMBNAIL_FILES = {
  mq: 'mqdefault.jpg',
  hq: 'hqdefault.jpg',
  sd: 'sddefault.jpg',
  hq720: 'hq720.jpg',
  max: 'maxresdefault.jpg'
}

/**
 * YouTube-Thumbnail-URL in der gewünschten Auflösung.
 * Liste nutzt bewusst `mq` (320×180, 16:9), Vorschau lädt `max`/`hq720` nach.
 */
export function youtubeThumbnailUrl(youtubeId, quality = 'mq') {
  const id = String(youtubeId || '').trim()

  if (!id) {
    return ''
  }

  const file = YOUTUBE_THUMBNAIL_FILES[quality] || YOUTUBE_THUMBNAIL_FILES.mq

  return `https://i.ytimg.com/vi/${id}/${file}`
}

const fullYoutubeThumbCache = new Map()

function probeImage(url, timeoutMs = 8000) {
  return new Promise((resolve, reject) => {
    const image = new Image()
    let settled = false

    const finish = (error, value) => {
      if (settled) {
        return
      }

      settled = true
      clearTimeout(timer)
      image.onload = null
      image.onerror = null
      image.src = ''

      if (error) {
        reject(error)
      } else {
        resolve(value)
      }
    }

    const timer = setTimeout(
      () => finish(new Error('thumbnail timeout')),
      timeoutMs
    )

    image.decoding = 'async'
    image.onload = () => finish(
      null,
      image.naturalWidth > 0 ? url : null
    )
    image.onerror = () => finish(new Error('thumbnail error'))
    image.src = url
  })
}

/**
 * Lädt die größte verfügbare YouTube-Vorschau (max → hq720 → sd → hq).
 * Fällt auf `mq` zurück, wenn keine höhere Auflösung verfügbar ist.
 */
export function loadYouTubeFullThumbnail(youtubeId) {
  const id = String(youtubeId || '').trim()

  if (!id) {
    return Promise.resolve('')
  }

  if (fullYoutubeThumbCache.has(id)) {
    return fullYoutubeThumbCache.get(id)
  }

  const promise = (async () => {
    for (const quality of ['max', 'hq720', 'sd', 'hq']) {
      const url = youtubeThumbnailUrl(id, quality)

      try {
        await probeImage(url)

        return url
      } catch {
        // Nächste Auflösung versuchen.
      }
    }

    return youtubeThumbnailUrl(id, 'mq')
  })()

  fullYoutubeThumbCache.set(id, promise)

  if (fullYoutubeThumbCache.size > 120) {
    fullYoutubeThumbCache.delete(fullYoutubeThumbCache.keys().next().value)
  }

  return promise
}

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
