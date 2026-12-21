/**
 * Lokale Video-Thumbnails für die Video Library.
 *
 * Liest die per FSA verbundene Videodatei, zieht ein Frame per
 * `<video>` + Canvas (16:9, gecropped) und cached das Ergebnis als
 * Data-URL im Speicher (Map path -> dataUrl). Die Arbeit läuft in einer
 * kleinen Queue (max. 2 parallel), damit die Liste beim Scrollen nicht
 * durch viele gleichzeitige Dateizugriffe blockiert.
 */

import {reactive} from 'vue'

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

const THUMB_WIDTH = 320
const THUMB_HEIGHT = 180
const FULL_WIDTH = 1280
const FULL_HEIGHT = 720
const HQ_QUALITY = 0.84
const MAX_CONCURRENT = 2
const MAX_FULL_CACHE = 5
const META_TIMEOUT = 8000
const SEEK_TIMEOUT = 4000

const thumbnails = reactive(new Map())
const fullThumbnails = new Map()
const failedPaths = new Set()
const pendingPaths = new Set()
const fileHandlePromises = new Map()
const queue = []
let activeCount = 0
let permissionGranted = false
let fileAccessStore = null
let cacheGeneration = 0

function waitForMediaEvent(media, eventName, timeoutMs) {
  return new Promise((resolve, reject) => {
    let settled = false

    const finish = error => {
      if (settled) {
        return
      }

      settled = true
      clearTimeout(timer)
      media.removeEventListener(eventName, onEvent)
      media.removeEventListener('error', onError)

      if (error) {
        reject(error)
      } else {
        resolve()
      }
    }

    const onEvent = () => finish()
    const onError = () => finish(new Error('video media error'))
    const timer = setTimeout(
      () => finish(new Error('video media timeout')),
      timeoutMs
    )

    media.addEventListener(eventName, onEvent, {once: true})
    media.addEventListener('error', onError, {once: true})
  })
}

async function createThumbnailFromFile(
  file,
  width = THUMB_WIDTH,
  height = THUMB_HEIGHT,
  quality = 0.72
) {
  const objectUrl = URL.createObjectURL(file)
  const video = document.createElement('video')

  video.muted = true
  video.playsInline = true
  video.preload = 'auto'
  video.src = objectUrl
  video.load()

  try {
    if (video.readyState < 2) {
      await waitForMediaEvent(video, 'loadeddata', META_TIMEOUT)
    }

    const duration = Number.isFinite(video.duration) ? video.duration : 0
    const targetTime = duration > 1
      ? Math.min(Math.max(duration * 0.08, 0.1), 5)
      : 0

    if (
      targetTime > 0 &&
      Math.abs(video.currentTime - targetTime) > 0.01
    ) {
      video.currentTime = targetTime
      await waitForMediaEvent(video, 'seeked', SEEK_TIMEOUT)
    }

    const sourceWidth = video.videoWidth || 0
    const sourceHeight = video.videoHeight || 0

    if (!sourceWidth || !sourceHeight) {
      return ''
    }

    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')

    if (!context) {
      return ''
    }

    const targetRatio = width / height
    const sourceRatio = sourceWidth / sourceHeight
    let sx = 0
    let sy = 0
    let sw = sourceWidth
    let sh = sourceHeight

    if (sourceRatio > targetRatio) {
      sw = sourceHeight * targetRatio
      sx = (sourceWidth - sw) / 2
    } else if (sourceRatio < targetRatio) {
      sh = sourceWidth / targetRatio
      sy = (sourceHeight - sh) / 2
    }

    context.drawImage(
      video,
      sx,
      sy,
      sw,
      sh,
      0,
      0,
      width,
      height
    )

    return canvas.toDataURL('image/jpeg', quality)
  } finally {
    video.removeAttribute('src')
    video.load?.()
    URL.revokeObjectURL(objectUrl)
  }
}

async function ensureDirectoryHandle() {
  if (!fileAccessStore) {
    return null
  }

  await fileAccessStore.init()

  const handle = fileAccessStore.videoHandle

  if (!handle) {
    return null
  }

  if (!permissionGranted) {
    permissionGranted = await fileAccessStore.refreshPermission('video')
  }

  return permissionGranted ? handle : null
}

async function resolveVideoHandle(path, directoryHandle) {
  if (!fileHandlePromises.has(path)) {
    fileHandlePromises.set(path, (async () => {
      const fileHandle = await fileSystemService.resolveFile(
        directoryHandle,
        path
      )

      return await fileSystemService.readFile(fileHandle)
    })().catch(() => null))
  }

  return fileHandlePromises.get(path)
}

async function processThumbnail(path) {
  const generation = cacheGeneration

  try {
    const directoryHandle = await ensureDirectoryHandle()

    if (!directoryHandle) {
      throw new Error('Kein Videoordner verbunden.')
    }

    if (generation !== cacheGeneration) {
      return
    }

    const file = await resolveVideoHandle(path, directoryHandle)

    if (!file || generation !== cacheGeneration) {
      throw new Error('Videodatei nicht verfügbar.')
    }

    const dataUrl = await createThumbnailFromFile(file)

    if (generation !== cacheGeneration) {
      return
    }

    if (dataUrl) {
      thumbnails.set(path, dataUrl)
    } else {
      failedPaths.add(path)
    }
  } catch {
    if (generation === cacheGeneration) {
      failedPaths.add(path)
    }
  }
}

async function loadFullThumbnail(path) {
  const key = String(path || '')

  if (!key) {
    return ''
  }

  if (fullThumbnails.has(key)) {
    return fullThumbnails.get(key)
  }

  const generation = cacheGeneration

  try {
    const directoryHandle = await ensureDirectoryHandle()

    if (!directoryHandle) {
      return ''
    }

    const file = await resolveVideoHandle(key, directoryHandle)

    if (!file || generation !== cacheGeneration) {
      return ''
    }

    const dataUrl = await createThumbnailFromFile(
      file,
      FULL_WIDTH,
      FULL_HEIGHT,
      0.86
    )

    if (!dataUrl || generation !== cacheGeneration) {
      return ''
    }

    fullThumbnails.set(key, dataUrl)

    if (fullThumbnails.size > MAX_FULL_CACHE) {
      fullThumbnails.delete(fullThumbnails.keys().next().value)
    }

    return dataUrl
  } catch {
    return ''
  }
}

function pumpQueue() {
  while (activeCount < MAX_CONCURRENT && queue.length) {
    const path = queue.shift()
    const generation = cacheGeneration

    activeCount += 1

    processThumbnail(path)
      .finally(() => {
        activeCount -= 1

        if (generation === cacheGeneration) {
          pendingPaths.delete(path)
        }

        pumpQueue()
      })
  }
}

export function useLocalVideoThumbnails() {
  fileAccessStore = useLocalFileAccessStore()
  const hqJobs = new Map()

  function requestThumbnail(path) {
    const key = String(path || '')

    if (
      !key ||
      thumbnails.has(key) ||
      failedPaths.has(key) ||
      pendingPaths.has(key)
    ) {
      return
    }

    pendingPaths.add(key)
    queue.push(key)
    pumpQueue()
  }

  function thumbnailFor(path) {
    return thumbnails.get(String(path || '')) || ''
  }

  /**
   * HQ-Listenthumbnail (1280×720) für sichtbare Zeilen bei Zoom/Ruhe.
   * Läuft über den gemeinsamen libraryLoadingService (Prio visible) und den
   * MB-begrenzten HQ-Cache; pro Pfad wird nur ein Job gleichzeitig gehalten.
   */
  function requestHqThumbnail(path) {
    const key = String(path || '')

    if (!key) {
      return Promise.resolve('')
    }

    const cacheKey = `video:${key}`
    const cached = getHqCached(cacheKey)

    if (cached) {
      return Promise.resolve(cached)
    }

    const existing = hqJobs.get(key)

    if (existing) {
      return existing.promise
    }

    const generation = cacheGeneration
    const folderPath = key.split('/').slice(0, -1).join('/')
    const handle = libraryLoadingService.enqueue({
      owner: 'video-thumbnail-hq',
      kind: 'video-thumb-hq',
      key,
      scope: `video:thumb:${folderPath}`,
      priority: LOAD_PRIORITY.visible,
      run: async () => {
        const directoryHandle = await ensureDirectoryHandle()

        if (!directoryHandle) {
          throw new Error('Kein Videoordner verbunden.')
        }

        const file = await resolveVideoHandle(key, directoryHandle)

        if (!file || generation !== cacheGeneration) {
          return ''
        }

        return await createThumbnailFromFile(
          file,
          FULL_WIDTH,
          FULL_HEIGHT,
          HQ_QUALITY
        )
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
          bytes: FULL_WIDTH * FULL_HEIGHT * 4,
          revoke: false
        })
      })
      .catch(() => '')
      .finally(() => {
        if (hqJobs.get(key) === entry) {
          hqJobs.delete(key)
        }
      })

    hqJobs.set(key, entry)

    return entry.promise
  }

  function cancelHqThumbnail(path) {
    const key = String(path || '')
    const entry = hqJobs.get(key)

    if (!entry) {
      return
    }

    entry.handle?.cancel()

    if (hqJobs.get(key) === entry) {
      hqJobs.delete(key)
    }
  }

  function resetThumbnails() {
    cacheGeneration += 1

    for (const entry of hqJobs.values()) {
      entry.handle?.cancel()
    }

    hqJobs.clear()
    clearHqCache('video:')
    libraryLoadingService.cancelOwner('video-thumbnail-hq')
    thumbnails.clear()
    fullThumbnails.clear()
    failedPaths.clear()
    pendingPaths.clear()
    fileHandlePromises.clear()
    queue.length = 0
    permissionGranted = false
  }

  return {
    requestThumbnail,
    thumbnailFor,
    loadFullThumbnail,
    requestHqThumbnail,
    cancelHqThumbnail,
    resetThumbnails
  }
}
