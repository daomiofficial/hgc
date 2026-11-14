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

// Returns the raw permission state ('granted' | 'prompt' | 'denied').
export async function getDirectoryPermissionState(directoryHandle) {
  if (!directoryHandle) {
    return 'unavailable'
  }

  try {
    return await directoryHandle.queryPermission({mode: 'read'})
  } catch {
    return 'unknown'
  }
}

export async function requestDirectoryPermission(directoryHandle) {
  if (!directoryHandle) {
    return false
  }

  const permission = await directoryHandle.requestPermission({
    mode: 'read'
  })

  return permission === 'granted'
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
  return getFilesByExtension(directoryHandle, VIDEO_EXTENSIONS)
}

// Returns all audio files contained in the directory and its subdirectories.
export async function getAudioFiles(directoryHandle) {
  return getFilesByExtension(directoryHandle, AUDIO_EXTENSIONS)
}

// Resolves a relative directory path to its handle (empty path = root).
export async function getDirectoryHandleByPath(directoryHandle, path) {
  const parts = String(path || '').split('/').filter(Boolean)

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

// Resolves a relative video path to its local file handle.
export async function getFileHandleByPath(directoryHandle, path) {
  const parts = path.split('/').filter(Boolean)

  if (parts.length === 0) {
    return null
  }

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
  const file = await fileHandle.getFile()

  console.log('LOCAL: FILE OBJECT', {
    name: file.name,
    size: file.size,
    type: file.type
  })

  const url = URL.createObjectURL(file)

  console.log('LOCAL: BLOB URL CREATED', {
    url
  })

  return url
}
// endregion
