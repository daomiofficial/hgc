/**
 * Lazy Cover-/Thumbnail-Service für die Musikbibliothek.
 *
 * - liest lokale Cover nur für tatsächlich sichtbare Zeilen
 * - teilt Ordner-Cover (cover.jpg & Co.) zwischen allen Titeln eines Ordners
 * - drosselt Dateizugriffe über eine kleine Queue (max. 2 parallel)
 * - erzeugt kleine 320×180-JPEG-Thumbnails für die Liste; das Vollbild wird
 *   erst beim Klick in den Vorschau-Dialog geladen
 * - cached aufgelöste Handles, Ordner-Cover und Thumb-URLs bis zum Ordnerwechsel
 */
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {fileSystemService} from '@/services/files/fileSystemService'

const COVER_FILE_NAMES = [
  'cover.jpg', 'cover.jpeg', 'cover.png', 'cover.webp',
  'folder.jpg', 'folder.jpeg', 'folder.png', 'folder.webp',
  'front.jpg', 'front.jpeg', 'front.png', 'front.webp',
  'album.jpg', 'album.jpeg', 'album.png', 'album.webp'
]

const THUMB_WIDTH = 320
const THUMB_HEIGHT = 180
const THUMB_QUALITY = 0.78
const MAX_CONCURRENT = 2

const trackThumbEntries = new Map()
const folderCoverBlobs = new Map()
const folderThumbPromises = new Map()
const fileHandlePromises = new Map()
const folderHandlePromises = new Map()
const createdObjectUrls = new Set()

const highQueue = []
const lowQueue = []
let activeCount = 0
let rootPromise = null
let parseBlobPromise = null
let activeFullPreviewUrl = ''
let cacheGeneration = 0

function getLocalFilesStore() {
  return useLocalFileAccessStore()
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

  if (!folderHandlePromises.has(key)) {
    folderHandlePromises.set(key, (async () => {
      const root = await ensureMusicRoot()

      if (!root) {
        return null
      }

      return await fileSystemService.findDirectory(root, key)
    })().catch(() => null))
  }

  return folderHandlePromises.get(key)
}

function getTrackFileHandle(path) {
  const key = String(path || '')

  if (!key) {
    return Promise.resolve(null)
  }

  if (!fileHandlePromises.has(key)) {
    fileHandlePromises.set(key, (async () => {
      const root = await ensureMusicRoot()

      if (!root) {
        return null
      }

      return await fileSystemService.findFile(root, key)
    })().catch(() => null))
  }

  return fileHandlePromises.get(key)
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

function getFolderCoverBlob(folderPath) {
  const key = String(folderPath || '')

  if (!folderCoverBlobs.has(key)) {
    folderCoverBlobs.set(key, (async () => {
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
    })().catch(() => null))

    if (folderCoverBlobs.size > 80) {
      const oldest = folderCoverBlobs.keys().next().value

      if (oldest !== key) {
        folderCoverBlobs.delete(oldest)
      }
    }
  }

  return folderCoverBlobs.get(key)
}

function getFolderCoverThumb(folderPath) {
  const key = String(folderPath || '')

  if (!folderThumbPromises.has(key)) {
    folderThumbPromises.set(key, (async () => {
      const generation = cacheGeneration
      const blob = await getFolderCoverBlob(key)

      if (!blob) {
        return ''
      }

      return await createThumbnailUrl(blob, generation)
    })().catch(() => ''))
  }

  return folderThumbPromises.get(key)
}

async function loadTrackCoverThumb(track, entry, generation) {
  const path = String(track?.path || '')

  if (!path || track?.missing) {
    return ''
  }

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

  if (embedded) {
    entry.hasEmbedded = true
    return await createThumbnailUrl(embedded, generation)
  }

  entry.hasEmbedded = false

  return await getFolderCoverThumb(
    String(track.folderPath || '')
  )
}

function pumpQueue() {
  while (activeCount < MAX_CONCURRENT) {
    const job = highQueue.length
      ? highQueue.shift()
      : lowQueue.shift()

    if (!job) {
      break
    }

    if (job.cancelled) {
      continue
    }

    job.started = true
    activeCount += 1

    Promise.resolve()
      .then(job.run)
      .then(
        result => {
          if (job.cancelled || job.generation !== cacheGeneration) {
            job.resolve('')
            return
          }

          job.resolve(result)
        },
        error => {
          job.reject(error)
        }
      )
      .finally(() => {
        activeCount -= 1
        pumpQueue()
      })
  }
}

function scheduleJob(run, {priority = 'low'} = {}) {
  let resolveJob
  let rejectJob

  const promise = new Promise((resolve, reject) => {
    resolveJob = resolve
    rejectJob = reject
  })

  const job = {
    run,
    resolve: resolveJob,
    reject: rejectJob,
    generation: cacheGeneration,
    started: false,
    cancelled: false
  }

  if (priority === 'high') {
    highQueue.push(job)
  } else {
    lowQueue.push(job)
  }

  pumpQueue()

  return {promise, job}
}

function cancelJob(job) {
  if (!job || job.started || job.cancelled) {
    return
  }

  job.cancelled = true
  job.resolve('')
}

export function requestTrackCoverThumb(track) {
  const key = String(track?.path || '')

  if (!key || track?.missing) {
    return Promise.resolve('')
  }

  const existing = trackThumbEntries.get(key)

  if (existing) {
    return existing.promise
  }

  const entry = {
    path: key,
    status: 'queued',
    thumbUrl: '',
    hasEmbedded: null,
    cancelled: false,
    job: null,
    promise: null
  }

  const generation = cacheGeneration
  const {promise, job} = scheduleJob(
    () => loadTrackCoverThumb(track, entry, generation),
    {priority: 'low'}
  )

  entry.job = job
  entry.promise = promise
  trackThumbEntries.set(key, entry)

  promise.then(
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

  return promise
}

export function cancelTrackCoverThumb(track) {
  const key = String(track?.path || '')
  const entry = trackThumbEntries.get(key)

  if (!entry || entry.thumbUrl) {
    return
  }

  const job = entry.job

  if (job && !job.started && !job.cancelled) {
    entry.cancelled = true
    cancelJob(job)
    trackThumbEntries.delete(key)
  }
}

/**
 * Lädt das Original-Cover erst beim Öffnen der Großansicht.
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

  for (const job of [...highQueue, ...lowQueue]) {
    job.cancelled = true
    job.resolve('')
  }

  highQueue.length = 0
  lowQueue.length = 0

  trackThumbEntries.clear()
  folderCoverBlobs.clear()
  folderThumbPromises.clear()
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
