/**
 * File-Link-Resolver (Phase A)
 *
 * Verbindet die File-Link-Registry mit den bestehenden Asset-Stores.
 * Suche bleibt in den Stores; hier wird nur nachgeschlagen und ein
 * einheitlicher Zustand (`available`/`missing`) geliefert.
 */

import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useStoreSources} from '@/stores/sources/storeSources'
import {useStoreFileLinks} from '@/stores/files/storeFileLinks'
import {assetRefKey} from '@/utils/files/fileLinks'
import {
  assetFingerprint,
  assetKeyFor,
  fingerprintMatches
} from '@/utils/files/assetKeys'
import {extractYouTubeId} from '@/utils/youtube'

function withKey(ref, asset, store) {
  return {
    ...asset,
    assetKey: asset.assetKey || assetKeyFor(store, asset),
    fingerprint: asset.fingerprint || assetFingerprint(asset)
  }
}

function matchByRef(list, ref, store, fields = []) {
  const direct = list.find(item => item.id === ref.id)

  if (direct) {
    return direct
  }

  const byKey = ref.assetKey
    ? list.find(item => item.assetKey === ref.assetKey)
    : null

  if (byKey) {
    return byKey
  }

  const path = String(ref.relativePath || '').replace(/\\/g, '/')

  if (path) {
    const byPath = list.find(item => {
      const value = String(item.localFilePath || item.path || '')
        .replace(/\\/g, '/')

      return value && (value === path || value.endsWith(`/${path}`))
    })

    if (byPath) {
      return byPath
    }
  }

  const fingerprint = ref.fingerprint || null

  if (fingerprint) {
    const byFingerprint = list.find(item =>
      fingerprintMatches(fingerprint, item.fingerprint || assetFingerprint(item))
    )

    if (byFingerprint) {
      return byFingerprint
    }
  }

  return fields.length
    ? list.find(item => fields.every(field => item[field] === ref[field]))
    : null
}

function resolveVideo(ref) {
  const store = useStoreVideoLibrary()
  const videos = store.videos ?? []
  const youtubeId = extractYouTubeId(ref.id)
  const video = matchByRef(videos, ref, 'video') ??
    (youtubeId
      ? videos.find(item => item.youtubeId === youtubeId)
      : null)

  return video
    ? {
      available: true,
      title: video.name || video.originalTitle || ref.title || ref.id,
      asset: withKey(ref, video, 'video')
    }
    : {available: false, title: ref.title || ref.label || ref.id, asset: null}
}

function resolveAudio(ref) {
  const store = useStoreMusicLibrary()
  const track = matchByRef(store.tracks ?? [], ref, 'audio')

  return track
    ? {
      available: true,
      title: track.title || track.fileName || ref.title || ref.id,
      subtitle: track.artist || '',
      asset: withKey(ref, track, 'audio')
    }
    : {available: false, title: ref.title || ref.label || ref.id, asset: null}
}

function resolveSource(ref) {
  const store = useStoreSources()
  const source = matchByRef(store.sources ?? [], ref, 'source')

  return source
    ? {
      available: true,
      title: source.name || source.url || ref.title || ref.id,
      asset: withKey(ref, source, 'source')
    }
    : {available: false, title: ref.title || ref.label || ref.id, asset: null}
}

export function resolveAssetRef(ref) {
  if (!ref?.store || !ref?.id) {
    return {ref, available: false, title: '', asset: null}
  }

  if (ref.store === 'video') {
    return {ref, ...resolveVideo(ref)}
  }

  if (ref.store === 'audio') {
    return {ref, ...resolveAudio(ref)}
  }

  if (ref.store === 'source') {
    return {ref, ...resolveSource(ref)}
  }

  return {
    ref,
    available: false,
    title: ref.label || ref.id,
    asset: null
  }
}

export function resolveFileLink(link) {
  if (!link) {
    return null
  }

  return {
    ...link,
    assets: link.assets.map(resolveAssetRef)
  }
}

export function fileLinkForAsset(store, id, assetKey = '') {
  return useStoreFileLinks().linksForAsset(store, id, assetKey)
}

export function fileLinkById(linkId) {
  return useStoreFileLinks().getLink(linkId)
}

/**
 * Adapter für Altbestände: liefert eine Asset-Referenz aus Content-Node-
 * oder Skill-Content-Feldern. Neue Felder (`assetRef`) haben Vorrang.
 */
export function legacyAssetRef(data) {
  if (data?.assetRef) {
    return data.assetRef
  }

  if (data?.videoId) {
    return {store: 'video', id: String(data.videoId), role: 'video'}
  }

  if (data?.musicTrackId) {
    return {store: 'audio', id: String(data.musicTrackId), role: 'audio'}
  }

  if (data?.sourceId) {
    return {store: 'source', id: String(data.sourceId), role: 'source'}
  }

  return null
}

export function fileLinkForContentData(data) {
  const link = data?.fileLinkId
    ? fileLinkById(data.fileLinkId)
    : null

  if (link) {
    return link
  }

  const ref = legacyAssetRef(data)

  return ref
    ? fileLinkForAsset(ref.store, ref.id)[0] ?? null
    : null
}

export function assetRefMatches(a, b) {
  return assetRefKey(a) === assetRefKey(b)
}

/** Aktuelles Asset eines Content-Nodes (nur Stores, die es gibt). */
export function contentDataAssetRef(data) {
  if (data?.assetRef) {
    return data.assetRef
  }

  if (data?.contentType === 'video') {
    const id = data.videoId || data.videoUrl

    return id
      ? {
        store: 'video',
        id: String(id),
        role: 'video',
        ...(data.videoSource === 'local'
          ? {provider: 'local', relativePath: data.videoId}
          : {provider: 'youtube'})
      }
      : null
  }

  if (data?.contentType === 'music' && data.musicTrackId) {
    return {
      store: 'audio',
      id: String(data.musicTrackId),
      role: 'audio'
    }
  }

  if (data?.contentType === 'link' && data.sourceId) {
    return {
      store: 'source',
      id: String(data.sourceId),
      role: 'source'
    }
  }

  return null
}

/** Setzt die Content-Felder passend zu einem File-Link-Asset. */
export function applyAssetRefToContentData(data, resolvedAsset) {
  const ref = resolvedAsset?.ref
  const asset = resolvedAsset?.asset

  if (!ref || !asset) {
    return data
  }

  if (ref.store === 'video') {
    const youtubeId = asset.youtubeId || ''

    return {
      ...data,
      contentType: 'video',
      videoSource: youtubeId ? 'youtube' : 'local',
      videoId: asset.id,
      videoUrl: youtubeId
        ? `https://www.youtube.com/watch?v=${youtubeId}`
        : (asset.localFilePath || ref.relativePath || '')
    }
  }

  if (ref.store === 'audio') {
    return {
      ...data,
      contentType: 'music',
      musicTrackId: asset.id
    }
  }

  if (ref.store === 'source') {
    return {
      ...data,
      contentType: 'link',
      linkUrl: asset.url || '',
      linkTitle: asset.name || ref.title || ''
    }
  }

  return data
}


/**
 * Trockenlauf für Phase A-2: schlägt File Links aus bestehenden Assets vor,
 * ohne etwas zu schreiben. Nützlich für Migration/Dev-Tests.
 */
export function buildFileLinkCandidates() {
  const fileLinks = useStoreFileLinks()
  const videos = useStoreVideoLibrary().videos ?? []
  const tracks = useStoreMusicLibrary().tracks ?? []
  const sources = useStoreSources().sources ?? []
  const linkedKeys = new Set(
    fileLinks.links.flatMap(link => link.assets.flatMap(ref => [
      assetRefKey(ref),
      `${ref.store}:${ref.id}`
    ]))
  )
  const seenKeys = new Set()
  const candidates = []

  const push = (title, assets, source) => {
    const refs = assets.filter(Boolean).map(ref => {
      const key = assetKeyFor(ref.store, ref.asset)

      return {
        ...ref,
        ...(key ? {assetKey: key} : {}),
        ...(ref.asset ? {fingerprint: assetFingerprint(ref.asset)} : {})
      }
    })
    const key = refs.map(assetRefKey).sort().join('|')
    const allLinked = refs.every(ref =>
      linkedKeys.has(assetRefKey(ref)) ||
      linkedKeys.has(`${ref.store}:${ref.id}`)
    )

    if (!key || seenKeys.has(key) || allLinked) {
      return
    }

    seenKeys.add(key)
    candidates.push({
      title,
      assets: refs.map(ref => {
        const copy = {...ref}
        delete copy.asset
        return copy
      }),
      source
    })
  }

  for (const track of tracks) {
    const assets = [{store: 'audio', id: track.id, role: 'audio', asset: track}]
    const youtubeId = track.video?.youtubeId

    if (youtubeId) {
      const video = videos.find(item => item.youtubeId === youtubeId)

      if (video) {
        assets.push({store: 'video', id: video.id, role: 'video', asset: video})
      }
    }

    push(track.title || track.fileName || 'Audio', assets, 'audio')
  }

  for (const video of videos) {
    push(
      video.name || video.originalTitle || 'Video',
      [{store: 'video', id: video.id, role: 'video', asset: video}],
      'video'
    )
  }

  for (const source of sources) {
    push(
      source.name || source.url || 'Quelle',
      [{store: 'source', id: source.id, role: 'source', asset: source}],
      'source'
    )
  }

  return candidates
}

