/**
 * Stabile Asset-Identität (Phase B0).
 *
 * `assetKey` beschreibt, WELCHE Datei gemeint ist (portabel über Geräte).
 * `storeId` bleibt der lokale Zeiger. `fingerprint` dient als Fallback,
 * wenn Pfad/ID nach Umbenennen nicht mehr passen.
 */

function normalizePath(value) {
  return String(value || '')
    .replace(/\\/g, '/')
    .replace(/^\.?\//, '')
    .replace(/\/+/g, '/')
    .trim()
}

function normalizeUrlKey(value) {
  const raw = String(value || '').trim()

  if (!raw) {
    return ''
  }

  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`)
    const host = url.hostname.toLowerCase().replace(/^www\./, '')
    const path = url.pathname.replace(/\/+$/, '')
    const query = [...url.searchParams.entries()]
      .filter(([key]) => !/^(utm_|fbclid$|gclid$)/i.test(key))
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('&')

    return `${host}${path}${query ? `?${query}` : ''}`
  } catch {
    return raw.toLowerCase()
  }
}

export function assetFingerprint(asset) {
  return {
    name: String(asset?.name || asset?.fileName || asset?.title || '').trim(),
    path: normalizePath(asset?.localFilePath || asset?.localPath || asset?.path),
    duration: Number(asset?.duration) || null,
    size: Number(asset?.fileSize || asset?.size) || null,
    lastModified: Number(asset?.lastModified || asset?.fileModifiedAt) || null,
    youtubeId: String(asset?.youtubeId || '').trim()
  }
}

export function videoAssetKey(video) {
  const youtubeId = String(video?.youtubeId || '').trim()

  if (youtubeId) {
    return `youtube:${youtubeId}`
  }

  const path = normalizePath(video?.localFilePath)

  return path ? `local:video:${path}` : `video:${video?.id || ''}`
}

export function audioAssetKey(track) {
  const path = normalizePath(track?.path || track?.audio?.path)

  if (path) {
    return `local:audio:${path}`
  }

  const youtubeId = String(track?.video?.youtubeId || track?.youtubeId || '').trim()

  return youtubeId ? `youtube:${youtubeId}` : `audio:${track?.id || ''}`
}

export function sourceAssetKey(source) {
  const urlKey = normalizeUrlKey(source?.url)

  if (urlKey) {
    return `source:${urlKey}`
  }

  const localPath = normalizePath(source?.localPath)

  return localPath
    ? `source:local:${localPath}`
    : `source:${source?.id || ''}`
}

export function assetKeyFor(store, asset) {
  if (store === 'video') {
    return videoAssetKey(asset)
  }

  if (store === 'audio') {
    return audioAssetKey(asset)
  }

  if (store === 'source') {
    return sourceAssetKey(asset)
  }

  return ''
}

export function fingerprintMatches(left, right) {
  if (!left || !right) {
    return false
  }

  const fields = ['name', 'path', 'duration', 'size', 'lastModified', 'youtubeId']
  const compared = fields.filter(field =>
    left[field] !== null &&
    left[field] !== undefined &&
    left[field] !== '' &&
    right[field] !== null &&
    right[field] !== undefined &&
    right[field] !== ''
  )

  return compared.length > 0 &&
    compared.every(field => String(left[field]) === String(right[field]))
}
