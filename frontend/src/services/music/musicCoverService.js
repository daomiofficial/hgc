/**
 * Lazy Cover-/Thumbnail-Service für die Musikbibliothek.
 *
 * - liest lokale Cover nur für sichtbare Zeilen bzw. Listen-Prefetch
 * - teilt Ordner-Cover (cover.jpg & Co.) zwischen allen Titeln eines Ordners
 * - läuft über den gemeinsamen libraryLoadingService (Prio visible/prefetch,
 *   Medien-Drosselung, Abbruch wartender Jobs)
 * - Listen-Thumb 256×144: zuerst Ordner-Cover (geteilt/gecacht), nur wenn
 *   keins vorhanden Embedded-Cover als Fallback (ganze Audiodatei vermeiden)
 * - Vollbild/Player: weiter Embedded zuerst, Ordner-Cover als Fallback
 * - LRU-begrenzte Caches; Reset storniert Service-Jobs und räumt alles auf
 */
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {fileSystemService} from '@/services/files/fileSystemService'
import {
  libraryLoadingService,
  LOAD_PRIORITY
} from '@/services/library/libraryLoadingService'
import {
  clearHqCache,
  getHqCached,
  setHqCached
} from '@/services/library/thumbnailHqCache'

const COVER_FILE_NAMES = [
  'cover.jpg', 'cover.jpeg', 'cover.png', 'cover.webp',
  'folder.jpg', 'folder.jpeg', 'folder.png', 'folder.webp',
  'front.jpg', 'front.jpeg', 'front.png', 'front.webp',
  'album.jpg', 'album.jpeg', 'album.png', 'album.webp'
]

const THUMB_WIDTH = 256
const THUMB_HEIGHT = 144
const THUMB_QUALITY = 0.78
const HQ_WIDTH = 1024
const HQ_HEIGHT = 576
const HQ_QUALITY = 0.82

const COVER_OWNER = 'music-cover'
const COVER_SCOPE_PREFIX = 'music:cover:'

const MAX_TRACK_THUMB_ENTRIES = 800
// Hysterese: erst oberhalb Limit + Puffer trimmen. Ein normales Prefetch-
// Fenster (≤120) läuft damit nie gegen das Limit und jeder Enqueue bleibt O(1)
// statt pro Eintrag die ganze Map zu scannen.
const TRACK_THUMB_TRIM_BUFFER = 100
// Defensiver Guard pro prefetchTrackCoverThumbs-Aufruf (auch für Altaufrufer).
const MAX_PREFETCH_TRACKS_PER_CALL = 160
const MAX_FOLDER_COVER_BLOBS = 80
const MAX_FOLDER_THUMBS = 120
const MAX_FILE_HANDLES = 400
const MAX_FOLDER_HANDLES = 80

const trackThumbEntries = new Map()
const trackHqEntries = new Map()
const folderCoverBlobs = new Map()
const folderThumbPromises = new Map()
const folderThumbUrls = new Set()
const fileHandlePromises = new Map()
const folderHandlePromises = new Map()
const createdObjectUrls = new Set()

let rootPromise = null
let parseBlobPromise = null
let activeFullPreviewUrl = ''
let cacheGeneration = 0

function getLocalFilesStore() {
  return useLocalFileAccessStore()
}

function touchMapEntry(map, key) {
  if (!map.has(key)) {
    return
  }

  const value = map.get(key)
  map.delete(key)
  map.set(key, value)
}

function setLimitedMapEntry(map, key, value, limit) {
  if (map.has(key)) {
    map.delete(key)
  }

  map.set(key, value)

  while (map.size > limit) {
    const oldest = map.keys().next().value

    if (oldest === key) {
      break
    }

    map.delete(oldest)
  }
}

function ensureMusicRoot() {
  if (!rootPromise) {
    rootPromise = (async () => {
      const localFiles = getLocalFilesStore()

      await localFiles.init()

      const handle = localFiles.musicHandle

      if (!handle) {
        return null
      }

      const granted = await localFiles.refreshPermission('music')

      return granted ? handle : null
    })().catch(() => null)
  }

  return rootPromise
}

function getFolderHandle(folderPath) {
  const key = String(folderPath || '')

  if (folderHandlePromises.has(key)) {
    touchMapEntry(folderHandlePromises, key)
    return folderHandlePromises.get(key)
  }

  const promise = (async () => {
    const root = await ensureMusicRoot()

    if (!root) {
      return null
    }

    return await fileSystemService.findDirectory(root, key)
  })().catch(() => null)

  setLimitedMapEntry(
    folderHandlePromises,
    key,
    promise,
    MAX_FOLDER_HANDLES
  )

  return promise
}

function getTrackFileHandle(path) {
  const key = String(path || '')

  if (!key) {
    return Promise.resolve(null)
  }

  if (fileHandlePromises.has(key)) {
    touchMapEntry(fileHandlePromises, key)
    return fileHandlePromises.get(key)
  }

  const promise = (async () => {
    const root = await ensureMusicRoot()

    if (!root) {
      return null
    }

    return await fileSystemService.findFile(root, key)
  })().catch(() => null)

  setLimitedMapEntry(fileHandlePromises, key, promise, MAX_FILE_HANDLES)

  return promise
}

async function readEmbeddedPicture(file) {
  try {
    if (!parseBlobPromise) {
      parseBlobPromise = import('music-metadata')
        .then(module => module.parseBlob)
    }

    const parseBlob = await parseBlobPromise
    const metadata = await parseBlob(file, {duration: false})
    const picture = metadata.common.picture?.[0]

    if (!picture?.data?.length) {
      return null
    }

    return new Blob([picture.data], {
      type: picture.format || 'image/jpeg'
    })
  } catch {
    return null
  }
}

function rememberObjectUrl(url) {
  if (url) {
    createdObjectUrls.add(url)
  }

  return url
}

async function createThumbnailUrl(blob, generation) {
  if (!blob) {
    return ''
  }

  try {
    const bitmap = await createImageBitmap(blob)
    const canvas = document.createElement('canvas')

    canvas.width = THUMB_WIDTH
    canvas.height = THUMB_HEIGHT

    const context = canvas.getContext('2d')

    if (!context) {
      bitmap.close?.()
      return rememberObjectUrl(URL.createObjectURL(blob))
    }

    const targetRatio = THUMB_WIDTH / THUMB_HEIGHT
    const sourceRatio = bitmap.width / bitmap.height
    let sx = 0
    let sy = 0
    let sw = bitmap.width
    let sh = bitmap.height

    if (sourceRatio > targetRatio) {
      sw = bitmap.height * targetRatio
      sx = (bitmap.width - sw) / 2
    } else if (sourceRatio < targetRatio) {
      sh = bitmap.width / targetRatio
      sy = (bitmap.height - sh) / 2
    }

    context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, THUMB_WIDTH, THUMB_HEIGHT)
    bitmap.close?.()

    const thumbBlob = await new Promise(resolve => {
      canvas.toBlob(resolve, 'image/jpeg', THUMB_QUALITY)
    })

    if (generation !== cacheGeneration) {
      return ''
    }

    return rememberObjectUrl(
      URL.createObjectURL(thumbBlob || blob)
    )
  } catch {
    if (generation !== cacheGeneration) {
      return ''
    }

    return rememberObjectUrl(URL.createObjectURL(blob))
  }
}

async function createHqThumbnailUrl(blob, generation) {
  if (!blob) {
    return ''
  }

  try {
    const bitmap = await createImageBitmap(blob)

    if (generation !== cacheGeneration) {
      bitmap.close?.()
      return ''
    }

    const canvas = document.createElement('canvas')

    canvas.width = HQ_WIDTH
    canvas.height = HQ_HEIGHT

    const context = canvas.getContext('2d')

    if (!context) {
      bitmap.close?.()
      return URL.createObjectURL(blob)
    }

    const targetRatio = HQ_WIDTH / HQ_HEIGHT
    const sourceRatio = bitmap.width / bitmap.height
    let sx = 0
    let sy = 0
    let sw = bitmap.width
    let sh = bitmap.height

    if (sourceRatio > targetRatio) {
      sw = bitmap.height * targetRatio
      sx = (bitmap.width - sw) / 2
    } else if (sourceRatio < targetRatio) {
      sh = bitmap.width / targetRatio
      sy = (bitmap.height - sh) / 2
    }

    context.drawImage(bitmap, sx, sy, sw, sh, 0, 0, HQ_WIDTH, HQ_HEIGHT)
    bitmap.close?.()

    const hqBlob = await new Promise(resolve => {
      canvas.toBlob(resolve, 'image/jpeg', HQ_QUALITY)
    })

    if (generation !== cacheGeneration) {
      return ''
    }

    return URL.createObjectURL(hqBlob || blob)
  } catch {
    if (generation !== cacheGeneration) {
      return ''
    }

    return URL.createObjectURL(blob)
  }
}

/**
 * Ordner-Cover inklusive Fehltreffer cachen (Promise bleibt im Map-Eintrag,
 * damit jeder Ordner nur einmal gesucht wird – auch wenn er kein Cover hat).
 */
function getFolderCoverBlob(folderPath) {
  const key = String(folderPath || '')

  if (folderCoverBlobs.has(key)) {
    touchMapEntry(folderCoverBlobs, key)
    return folderCoverBlobs.get(key)
  }

  const promise = (async () => {
    const folderHandle = await getFolderHandle(key)

    if (!folderHandle) {
      return null
    }

    for (const fileName of COVER_FILE_NAMES) {
      try {
        const fileHandle = await fileSystemService.findFile(
          folderHandle,
          fileName
        )

        if (!fileHandle) {
          continue
        }

        return await fileSystemService.readFile(fileHandle)
      } catch {
        // Nächsten Dateinamen probieren.
      }
    }

    return null
  })().catch(() => null)

  setLimitedMapEntry(
    folderCoverBlobs,
    key,
    promise,
    MAX_FOLDER_COVER_BLOBS
  )

  return promise
}

function getFolderCoverThumb(folderPath) {
  const key = String(folderPath || '')

  if (folderThumbPromises.has(key)) {
    touchMapEntry(folderThumbPromises, key)
    return folderThumbPromises.get(key)
  }

  const generation = cacheGeneration
  const promise = (async () => {
    const blob = await getFolderCoverBlob(key)

    if (!blob) {
      return ''
    }

    const url = await createThumbnailUrl(blob, generation)

    if (url) {
      folderThumbUrls.add(url)
    }

    return url
  })().catch(() => '')

  setLimitedMapEntry(
    folderThumbPromises,
    key,
    promise,
    MAX_FOLDER_THUMBS
  )

  return promise
}

function rememberFolderUrl(url) {
  if (url) {
    folderThumbUrls.add(url)
  }

  return url
}

async function loadTrackCoverThumb(track, entry, generation) {
  const path = String(track?.path || '')

  if (!path || track?.missing) {
    return ''
  }

  // 1. Ordner-Cover zuerst: geteilt und gecacht, ohne die Audiodatei zu lesen.
  const folderThumb = await getFolderCoverThumb(String(track.folderPath || ''))

  if (generation !== cacheGeneration) {
    return ''
  }

  if (folderThumb) {
    // Nicht gelesen: das Vollbild prüft Embedded weiterhin zuerst.
    entry.hasEmbedded = null
    return rememberFolderUrl(folderThumb)
  }

  // 2. Fallback nur ohne Ordner-Cover: eingebettetes Cover lesen.
  const fileHandle = await getTrackFileHandle(path)
  let embedded = null

  if (fileHandle) {
    try {
      const file = await fileSystemService.readFile(fileHandle)
      embedded = await readEmbeddedPicture(file)
    } catch {
      embedded = null
    }
  }

  if (generation !== cacheGeneration) {
    return ''
  }

  entry.hasEmbedded = Boolean(embedded)

  if (embedded) {
    return await createThumbnailUrl(embedded, generation)
  }

  return ''
}

function removeThumbEntry(key, entry) {
  if (entry?.thumbUrl && !folderThumbUrls.has(entry.thumbUrl)) {
    URL.revokeObjectURL(entry.thumbUrl)
    createdObjectUrls.delete(entry.thumbUrl)
  }

  trackThumbEntries.delete(key)
}

function trimTrackThumbEntries(keepKey) {
  if (trackThumbEntries.size <= MAX_TRACK_THUMB_ENTRIES + TRACK_THUMB_TRIM_BUFFER) {
    return
  }

  // Zuerst abgeschlossene Einträge (älteste zuerst) entfernen.
  for (const [key, entry] of [...trackThumbEntries]) {
    if (trackThumbEntries.size <= MAX_TRACK_THUMB_ENTRIES) {
      return
    }

    if (key === keepKey) {
      continue
    }

    if (entry.status === 'done' || entry.status === 'empty') {
      removeThumbEntry(key, entry)
    }
  }

  // Danach alte wartende Prefetch-Einträge abbrechen (sichtbare bleiben).
  for (const [key, entry] of [...trackThumbEntries]) {
    if (trackThumbEntries.size <= MAX_TRACK_THUMB_ENTRIES) {
      return
    }

    if (key === keepKey || entry.priority < LOAD_PRIORITY.prefetch) {
      continue
    }

    // Laufende Jobs nicht stornieren/entfernen – sie cachen ihr Ergebnis noch.
    if (!entry.handle?.cancel()) {
      continue
    }

    entry.cancelled = true
    trackThumbEntries.delete(key)
  }
}

function scheduleTrackThumb(track, {priority, prefetched}) {
  const key = String(track?.path || '')

  if (!key || track?.missing) {
    return Promise.resolve('')
  }

  const existing = trackThumbEntries.get(key)

  if (existing) {
    touchMapEntry(trackThumbEntries, key)

    if (priority < existing.priority) {
      existing.priority = priority
      existing.handle?.setPriority(priority)
    }

    if (!prefetched) {
      existing.prefetched = false
    }

    return existing.promise
  }

  const generation = cacheGeneration
  const entry = {
    path: key,
    status: 'queued',
    thumbUrl: '',
    hasEmbedded: null,
    cancelled: false,
    prefetched: Boolean(prefetched),
    priority,
    handle: null,
    promise: null
  }

  const handle = libraryLoadingService.enqueue({
    owner: COVER_OWNER,
    kind: 'music-cover-thumb',
    key,
    scope: `${COVER_SCOPE_PREFIX}${String(track.folderPath || '')}`,
    priority,
    run: () => loadTrackCoverThumb(track, entry, generation)
  })

  entry.handle = handle
  entry.promise = handle.promise

  trackThumbEntries.set(key, entry)
  trimTrackThumbEntries(key)

  handle.promise.then(
    url => {
      if (entry.cancelled) {
        return
      }

      entry.thumbUrl = url || ''
      entry.status = url ? 'done' : 'empty'
    },
    () => {
      if (!entry.cancelled) {
        entry.thumbUrl = ''
        entry.status = 'empty'
      }
    }
  )

  return entry.promise
}

export function requestTrackCoverThumb(track) {
  return scheduleTrackThumb(track, {
    priority: LOAD_PRIORITY.visible,
    prefetched: false
  })
}

/**
 * Lädt die Cover der aktuellen Liste im Hintergrund vor (Prio 3).
 * Sichtbare Zeilen stufen denselben Job später auf Prio 1 hoch.
 */
export function prefetchTrackCoverThumbs(tracks) {
  const list = Array.isArray(tracks) ? tracks : []
  const promises = []
  // Defensiver Service-Guard: höchstens ein kleines Fenster pro Aufruf
  // anlegen (Aufrufer übergibt bereits ein gefenstertes Array).
  const scanLimit = Math.min(list.length, MAX_PREFETCH_TRACKS_PER_CALL * 2)
  let scheduled = 0

  for (
    let index = 0;
    index < scanLimit && scheduled < MAX_PREFETCH_TRACKS_PER_CALL;
    index += 1
  ) {
    const track = list[index]
    const key = String(track?.path || '')

    if (!key || track?.missing) {
      continue
    }

    scheduled += 1
    promises.push(scheduleTrackThumb(track, {
      priority: LOAD_PRIORITY.current,
      prefetched: true
    }))
  }

  return Promise.allSettled(promises)
}

export function cancelTrackCoverThumb(track) {
  const key = String(track?.path || '')
  const entry = trackThumbEntries.get(key)

  if (!entry || entry.thumbUrl || entry.cancelled) {
    return
  }

  // Nur wartende Jobs stornieren; laufende dürfen fertig werden und cachen.
  const cancelled = entry.handle?.cancel()

  if (!cancelled) {
    return
  }

  entry.cancelled = true
  trackThumbEntries.delete(key)
}

export function cancelPrefetchedTrackCovers(keepKeys = null) {
  const keep = keepKeys
    ? new Set(Array.from(keepKeys, key => String(key)))
    : null

  for (const [key, entry] of [...trackThumbEntries]) {
    if (!entry.prefetched || entry.cancelled) {
      continue
    }

    if (entry.status === 'done' || entry.status === 'empty') {
      continue
    }

    // Beim Scrollen bleiben Prefetch-Jobs im neuen Fenster stehen.
    if (keep?.has(key)) {
      continue
    }

    const cancelled = entry.handle?.cancel()

    if (cancelled) {
      entry.cancelled = true
      trackThumbEntries.delete(key)
    }
  }
}

/**
 * Lädt eine HQ-Listen-Version (max. 1024×576, 16:9) für sichtbare Zeilen
 * bei Zoom/Ruhe-Debounce. Quelle wie beim Low-Res-Thumb: Ordner-Cover zuerst,
 * sonst eingebettetes Cover. MB-LRU-Cache über `thumbnailHqCache`.
 */
export function requestTrackCoverHq(track) {
  const path = String(track?.path || '')

  if (!path || track?.missing) {
    return Promise.resolve('')
  }

  const cacheKey = `music:${path}`
  const cached = getHqCached(cacheKey)

  if (cached) {
    return Promise.resolve(cached)
  }

  const existing = trackHqEntries.get(path)

  if (existing) {
    touchMapEntry(trackHqEntries, path)
    return existing.promise
  }

  const generation = cacheGeneration
  const handle = libraryLoadingService.enqueue({
    owner: COVER_OWNER,
    kind: 'music-cover-hq',
    key: path,
    scope: `${COVER_SCOPE_PREFIX}${String(track.folderPath || '')}`,
    priority: LOAD_PRIORITY.visible,
    run: async () => {
      let blob = await getFolderCoverBlob(String(track.folderPath || ''))

      if (generation !== cacheGeneration || !blob) {
        blob = null
      }

      if (!blob) {
        const fileHandle = await getTrackFileHandle(path)

        if (fileHandle) {
          try {
            const file = await fileSystemService.readFile(fileHandle)
            blob = await readEmbeddedPicture(file)
          } catch {
            blob = null
          }
        }
      }

      if (!blob || generation !== cacheGeneration) {
        return ''
      }

      return await createHqThumbnailUrl(blob, generation)
    }
  })

  const entry = {handle, promise: null}
  entry.promise = handle.promise
    .then(url => {
      if (!url || generation !== cacheGeneration) {
        return ''
      }

      return setHqCached(cacheKey, {
        url,
        bytes: HQ_WIDTH * HQ_HEIGHT * 4,
        revoke: true
      })
    })
    .catch(() => '')
    .finally(() => {
      if (trackHqEntries.get(path) === entry) {
        trackHqEntries.delete(path)
      }
    })

  setLimitedMapEntry(trackHqEntries, path, entry, 400)

  return entry.promise
}

export function cancelTrackCoverHq(track) {
  const path = String(track?.path || '')
  const entry = trackHqEntries.get(path)

  if (!entry) {
    return
  }

  entry.handle?.cancel()

  if (trackHqEntries.get(path) === entry) {
    trackHqEntries.delete(path)
  }
}

/**
 * Lädt das Original-Cover erst beim Öffnen der Großansicht.
 * Reihenfolge: eingebettetes Cover, dann Ordner-Cover (wie bisher).
 */
export async function loadTrackCoverFull(track) {
  const path = String(track?.path || '')

  if (!path || track?.missing) {
    return ''
  }

  const generation = cacheGeneration
  const entry = trackThumbEntries.get(path)
  let blob = null

  if (entry?.hasEmbedded !== false) {
    const fileHandle = await getTrackFileHandle(path)

    if (fileHandle) {
      try {
        const file = await fileSystemService.readFile(fileHandle)
        blob = await readEmbeddedPicture(file)
      } catch {
        blob = null
      }
    }
  }

  if (!blob) {
    blob = await getFolderCoverBlob(String(track.folderPath || ''))
  }

  if (!blob || generation !== cacheGeneration) {
    return ''
  }

  if (activeFullPreviewUrl) {
    URL.revokeObjectURL(activeFullPreviewUrl)
    activeFullPreviewUrl = ''
  }

  activeFullPreviewUrl = URL.createObjectURL(blob)

  return activeFullPreviewUrl
}

export function resetMusicCoverCache() {
  cacheGeneration += 1

  for (const entry of trackHqEntries.values()) {
    entry.handle?.cancel()
  }

  for (const entry of trackThumbEntries.values()) {
    entry.cancelled = true
    entry.handle?.cancel()
  }

  libraryLoadingService.cancelOwner(COVER_OWNER)
  clearHqCache('music:')

  trackThumbEntries.clear()
  trackHqEntries.clear()
  folderCoverBlobs.clear()
  folderThumbPromises.clear()
  folderThumbUrls.clear()
  fileHandlePromises.clear()
  folderHandlePromises.clear()

  for (const url of createdObjectUrls) {
    URL.revokeObjectURL(url)
  }

  createdObjectUrls.clear()

  if (activeFullPreviewUrl) {
    URL.revokeObjectURL(activeFullPreviewUrl)
    activeFullPreviewUrl = ''
  }

  rootPromise = null
}
