export function extractYouTubeId(value) {
  const input = value.trim()

  // Direct YouTube ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(input)) {
    return input
  }

  try {
    const url = new URL(
      input.startsWith('http')
        ? input
        : `https://${input}`
    )

    const hostname = url.hostname.toLowerCase()

    // youtu.be/VIDEO_ID
    if (hostname === 'youtu.be') {
      return url.pathname
      .split('/')
      .filter(Boolean)[0] || null
    }

    // youtube.com/...
    if (
      hostname === 'youtube.com' ||
      hostname === 'www.youtube.com' ||
      hostname === 'm.youtube.com'
    ) {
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

      if (
        supportedPaths.includes(pathParts[0])
      ) {
        return pathParts[1] || null
      }
    }
  } catch {
    return null
  }

  return null
}
