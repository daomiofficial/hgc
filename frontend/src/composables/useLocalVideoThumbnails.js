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

const THUMB_WIDTH = 320
const THUMB_HEIGHT = 180
const MAX_CONCURRENT = 2
const META_TIMEOUT = 8000
const SEEK_TIMEOUT = 4000

const thumbnails = reactive(new Map())
const failedPaths = new Set()
const pendingPaths = new Set()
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

async function createThumbnailFromFile(file) {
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
    canvas.width = THUMB_WIDTH
    canvas.height = THUMB_HEIGHT

    const context = canvas.getContext('2d')

    if (!context) {
      return ''
    }

    const targetRatio = THUMB_WIDTH / THUMB_HEIGHT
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
      THUMB_WIDTH,
      THUMB_HEIGHT
    )

    return canvas.toDataURL('image/jpeg', 0.72)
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

    const fileHandle = await fileSystemService.resolveFile(
      directoryHandle,
      path
    )
    const file = await fileSystemService.readFile(fileHandle)

    if (generation !== cacheGeneration) {
      return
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

  function resetThumbnails() {
    cacheGeneration += 1
    thumbnails.clear()
    failedPaths.clear()
    pendingPaths.clear()
    queue.length = 0
    permissionGranted = false
  }

  return {
    requestThumbnail,
    thumbnailFor,
    resetThumbnails
  }
}
