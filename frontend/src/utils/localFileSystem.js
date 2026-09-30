// region IndexedDB
const DATABASE_NAME = 'hgc'
const STORE_NAME = 'fileSystem'
const DIRECTORY_HANDLE_KEY = 'videoDirectory'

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
// Saves the connected video directory handle persistently.
export async function saveDirectoryHandle(handle) {
  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')
    const store = transaction.objectStore(STORE_NAME)

    store.put(handle, DIRECTORY_HANDLE_KEY)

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

// Loads the previously connected video directory handle.
export async function loadDirectoryHandle() {
  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readonly')
    const store = transaction.objectStore(STORE_NAME)
    const request = store.get(DIRECTORY_HANDLE_KEY)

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

// Checks whether access to the directory is currently available.
export async function verifyDirectoryPermission(directoryHandle) {
  if (!directoryHandle) {
    console.log('PERMISSION: NO HANDLE')
    return false
  }

  const permission = await directoryHandle.queryPermission({
    mode: 'read'
  })

  console.log('PERMISSION: QUERY RESULT', permission)

  return permission === 'granted'
}

export async function requestDirectoryPermission(directoryHandle) {
  if (!directoryHandle) {
    console.log('PERMISSION: NO HANDLE')
    return false
  }

  const permission = await directoryHandle.requestPermission({
    mode: 'read'
  })

  console.log('PERMISSION: REQUEST RESULT', permission)

  return permission === 'granted'
}

// Returns all video files contained in the directory and its subdirectories.
export async function getVideoFiles(directoryHandle) {
  const videoFiles = []

  async function scanDirectory(handle, path = '') {
    for await (const [name, entry] of handle.entries()) {
      const entryPath = path ? `${path}/${name}` : name

      if (entry.kind === 'directory') {
        await scanDirectory(entry, entryPath)
        continue
      }

      const extension = name.split('.').pop()?.toLowerCase()

      if (!['mp4', 'webm', 'ogg', 'mov'].includes(extension)) {
        continue
      }

      videoFiles.push({
        name,
        path: entryPath,
        handle: entry
      })
    }
  }

  await scanDirectory(directoryHandle)

  return videoFiles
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
