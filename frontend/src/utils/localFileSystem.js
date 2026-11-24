// region IndexedDB
const DATABASE_NAME = 'hgc'
const STORE_NAME = 'fileSystem'

/*
 * Getrennte Ordner pro Domäne: Videos und Musik werden unabhängig
 * voneinander verbunden. Beide Handles liegen im selben IndexedDB-Store,
 * nur unter unterschiedlichen Keys – dafür ist keine Schema-Änderung nötig.
 */
const VIDEO_DIRECTORY_HANDLE_KEY = 'videoDirectory'
const MUSIC_DIRECTORY_HANDLE_KEY = 'musicDirectory'

const VIDEO_EXTENSIONS = ['mp4', 'webm', 'ogg', 'mov']
const AUDIO_EXTENSIONS = [
  'mp3', 'm4a', 'm4b', 'aac', 'flac', 'ogg', 'oga', 'opus', 'wav', 'webm'
]

/*
 * Zeitgrenzen für native File-System-Aufrufe. Chrome/Brave kann gespeicherte
 * Handles so zurückgeben, dass jeder Aufruf nie beantwortet wird (Chromium
 * 587468319) – ohne Grenze hängen UI und Stores für immer.
 * Abfragen müssen sofort antworten, der Berechtigungs-Prompt darf auf den
 * Nutzer warten, Datei-Zugriffe liegen dazwischen. Ordner-Scans bekommen
 * eine großzügige Grenze (11-GB-Mediathek), aber keine unbegrenzte.
 */
const PERMISSION_QUERY_TIMEOUT = 3000
const PERMISSION_REQUEST_TIMEOUT = 30000
const FILE_HANDLE_TIMEOUT = 10000
const SCAN_TIMEOUT = 60000

// Markiert „keine Antwort innerhalb der Grenze" (nicht verwechseln mit Fehler).
export const FS_TIMEOUT = Symbol('fs-timeout')

// Löst mit dem Ergebnis oder nach `ms` mit `fallback` auf. Fehler laufen weiter.
export function withTimeout(promise, ms, fallback = null) {
  let timer = null

  const guard = new Promise(resolve => {
    timer = setTimeout(() => resolve(fallback), ms)
  })

  return Promise.race([promise, guard])
  .finally(() => {
    if (timer) {
      clearTimeout(timer)
    }
  })
}

// Opens the IndexedDB database used for local file system handles.
function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1)

    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE_NAME)
    }

    request.onsuccess = () => {
      resolve(request.result)
    }

    request.onerror = () => {
      reject(request.error)
    }
  })
}
// endregion

// region Directory Handle
// Saves a directory handle persistently under the given IndexedDB key.
async function saveDirectoryHandleByKey(key, handle) {
  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    const store = transaction.objectStore(STORE_NAME)

    store.put(handle, key)

    transaction.oncomplete = () => {
      database.close()
      resolve()
    }

    transaction.onerror = () => {
      database.close()
      reject(transaction.error)
    }
  })
}

// Loads a persisted directory handle from the given IndexedDB key.
async function loadDirectoryHandleByKey(key) {
  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly')
    const store = transaction.objectStore(STORE_NAME)
    const request = store.get(key)

    request.onsuccess = () => {
      database.close()
      resolve(request.result ?? null)
    }

    request.onerror = () => {
      database.close()
      reject(request.error)
    }
  })
}

// Saves the connected video directory handle persistently.
export async function saveDirectoryHandle(handle) {
  return saveDirectoryHandleByKey(VIDEO_DIRECTORY_HANDLE_KEY, handle)
}

// Loads the previously connected video directory handle.
export async function loadDirectoryHandle() {
  return loadDirectoryHandleByKey(VIDEO_DIRECTORY_HANDLE_KEY)
}

// Saves the connected music directory handle persistently.
export async function saveMusicDirectoryHandle(handle) {
  return saveDirectoryHandleByKey(MUSIC_DIRECTORY_HANDLE_KEY, handle)
}

// Loads the previously connected music directory handle.
export async function loadMusicDirectoryHandle() {
  return loadDirectoryHandleByKey(MUSIC_DIRECTORY_HANDLE_KEY)
}

// Removes a persisted directory handle from IndexedDB.
async function removeDirectoryHandleByKey(key) {
  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    const store = transaction.objectStore(STORE_NAME)

    store.delete(key)

    transaction.oncomplete = () => {
      database.close()
      resolve()
    }

    transaction.onerror = () => {
      database.close()
      reject(transaction.error)
    }
  })
}

// Removes the connected video directory handle.
export async function clearDirectoryHandle() {
  return removeDirectoryHandleByKey(VIDEO_DIRECTORY_HANDLE_KEY)
}

// Removes the connected music directory handle.
export async function clearMusicDirectoryHandle() {
  return removeDirectoryHandleByKey(MUSIC_DIRECTORY_HANDLE_KEY)
}

// Checks whether access to the directory is currently available.
export async function verifyDirectoryPermission(directoryHandle) {
  if (!directoryHandle) {
    return false
  }

  const permission = await directoryHandle.queryPermission({
    mode: 'read'
  })

  return permission === 'granted'
}

// Returns the raw permission state ('granted' | 'prompt' | 'denied' | 'timeout').
export async function getDirectoryPermissionState(directoryHandle) {
  if (!directoryHandle) {
    return 'unavailable'
  }

  try {
    const state = await withTimeout(
      directoryHandle.queryPermission({mode: 'read'}),
      PERMISSION_QUERY_TIMEOUT,
      FS_TIMEOUT
    )

    return state === FS_TIMEOUT ? 'timeout' : state
  } catch {
    return 'unknown'
  }
}

// Fragt die Berechtigung an und liefert den Zustand ('timeout' = keine Antwort).
export async function requestDirectoryPermissionState(directoryHandle) {
  if (!directoryHandle) {
    return 'unavailable'
  }

  try {
    const state = await withTimeout(
      directoryHandle.requestPermission({mode: 'read'}),
      PERMISSION_REQUEST_TIMEOUT,
      FS_TIMEOUT
    )

    return state === FS_TIMEOUT ? 'timeout' : state
  } catch (error) {
    // Kein User-Gesture / nicht erlaubter Kontext: retry-fähig bleiben.
    console.warn('[LocalFiles] Berechtigung nicht anfragbar:', error)

    return 'prompt'
  }
}

export async function requestDirectoryPermission(directoryHandle) {
  const state = await requestDirectoryPermissionState(directoryHandle)

  return state === 'granted'
}

// Returns all files with one of the given extensions, recursively.
async function getFilesByExtension(directoryHandle, extensions) {
  const files = []
  const allowedExtensions = new Set(extensions)

  async function scanDirectory(handle, path = '') {
    for await (const [name, entry] of handle.entries()) {
      const entryPath = path ? `${path}/${name}` : name

      if (entry.kind === 'directory') {
        await scanDirectory(entry, entryPath)
        continue
      }

      const extension = name.split('.').pop()?.toLowerCase()

      if (!allowedExtensions.has(extension)) {
        continue
      }

      files.push({
        name,
        path: entryPath,
        handle: entry
      })
    }
  }

  await scanDirectory(directoryHandle)

  return files
}

// Returns all video files contained in the directory and its subdirectories.
export async function getVideoFiles(directoryHandle) {
  return withTimeout(
    getFilesByExtension(directoryHandle, VIDEO_EXTENSIONS),
    SCAN_TIMEOUT,
    []
  )
}

// Returns all audio files contained in the directory and its subdirectories.
export async function getAudioFiles(directoryHandle) {
  return withTimeout(
    getFilesByExtension(directoryHandle, AUDIO_EXTENSIONS),
    SCAN_TIMEOUT,
    []
  )
}

// Resolves a relative directory path to its handle (empty path = root).
async function walkToDirectoryHandle(directoryHandle, parts) {
  let currentHandle = directoryHandle

  for (const part of parts) {
    try {
      currentHandle = await currentHandle.getDirectoryHandle(part)
    } catch {
      return null
    }
  }

  return currentHandle
}

export async function getDirectoryHandleByPath(directoryHandle, path) {
  const parts = String(path || '').split('/').filter(Boolean)

  return withTimeout(
    walkToDirectoryHandle(directoryHandle, parts),
    FILE_HANDLE_TIMEOUT,
    null
  )
}

// Resolves a relative video path to its local file handle.
async function walkToFileHandle(directoryHandle, parts) {
  let currentHandle = directoryHandle

  for (let index = 0; index < parts.length; index++) {
    const part = parts[index]
    const isLastPart = index === parts.length - 1

    try {
      if (isLastPart) {
        return await currentHandle.getFileHandle(part)
      }

      currentHandle = await currentHandle.getDirectoryHandle(part)
    } catch {
      return null
    }
  }

  return null
}

export async function getFileHandleByPath(directoryHandle, path) {
  const parts = String(path || '').split('/').filter(Boolean)

  if (parts.length === 0) {
    return null
  }

  return withTimeout(
    walkToFileHandle(directoryHandle, parts),
    FILE_HANDLE_TIMEOUT,
    null
  )
}

// Creates an index for quickly finding local videos by filename.
export function createVideoFileIndex(videoFiles) {
  const index = new Map()

  for (const videoFile of videoFiles) {
    const filename = videoFile.name
    .replace(/\.[^/.]+$/, '')
    .trim()
    .toLowerCase()

    index.set(filename, videoFile)
  }

  return index
}

// Finds a local video matching a library video by name or original title.
export function findMatchingVideoFile(video, videoFileIndex) {
  const names = [
    video.name,
    video.originalTitle
  ]

  for (const name of names) {
    const normalizedName = name?.trim().toLowerCase()

    if (!normalizedName) {
      continue
    }

    const match = videoFileIndex.get(normalizedName)

    if (match) {
      return match
    }
  }

  return null
}

// Creates a temporary browser URL for a local video file.
export async function createVideoUrl(fileHandle) {
  const file = await withTimeout(
    fileHandle.getFile(),
    FILE_HANDLE_TIMEOUT,
    null
  )

  if (!file) {
    throw new Error('Lokale Datei antwortet nicht (Timeout).')
  }

  const url = URL.createObjectURL(file)

  return url
}
// endregion
