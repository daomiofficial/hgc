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
const DOCS_DIRECTORY_HANDLE_KEY = 'docsDirectory'
const BACKUP_DIRECTORY_HANDLE_KEY = 'backupDirectory'
const LOCAL_SYNC_STATE_KEY = 'localSyncState'

const VIDEO_EXTENSIONS = ['mp4', 'webm', 'ogg', 'mov']
const AUDIO_EXTENSIONS = [
  'mp3', 'm4a', 'm4b', 'aac', 'flac', 'ogg', 'oga', 'opus', 'wav', 'webm'
]

/*
 * Zeitgrenzen für native File-System-Aufrufe. Chrome/Brave kann gespeicherte
 * Handles so zurückgeben, dass jeder Aufruf nie beantwortet wird (Chromium
 * 587468319) – ohne Grenze hängen UI und Stores für immer. Ordner-Scans
 * bekommen eine großzügige Grenze (11-GB-Mediathek), aber keine unbegrenzte.
 */
const SCAN_TIMEOUT = 60000
// Musikordner können sehr groß sein (tausende Titel, ggf. Cloud/Netzlaufwerk);
// ein zu früher Abbruch würde die Bibliothek fälschlich als „leer" werten.
const AUDIO_SCAN_TIMEOUT = 5 * 60 * 1000
const SCAN_TIMED_OUT = Symbol('scan-timed-out')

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

// Saves the connected docs directory handle persistently.
export async function saveDocsDirectoryHandle(handle) {
  return saveDirectoryHandleByKey(DOCS_DIRECTORY_HANDLE_KEY, handle)
}

// Loads the previously connected docs directory handle.
export async function loadDocsDirectoryHandle() {
  return loadDirectoryHandleByKey(DOCS_DIRECTORY_HANDLE_KEY)
}

// Saves the connected local auto-backup directory handle persistently.
export async function saveBackupDirectoryHandle(handle) {
  return saveDirectoryHandleByKey(BACKUP_DIRECTORY_HANDLE_KEY, handle)
}

// Loads the previously connected local auto-backup directory handle.
export async function loadBackupDirectoryHandle() {
  return loadDirectoryHandleByKey(BACKUP_DIRECTORY_HANDLE_KEY)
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

// Removes the connected docs directory handle.
export async function clearDocsDirectoryHandle() {
  return removeDirectoryHandleByKey(DOCS_DIRECTORY_HANDLE_KEY)
}

// Removes the connected local auto-backup directory handle.
export async function clearBackupDirectoryHandle() {
  return removeDirectoryHandleByKey(BACKUP_DIRECTORY_HANDLE_KEY)
}

// Device-localer Zustand des Auto-Sync to Local (Revisionen + Merge-Basis).
export async function loadLocalSyncState() {
  return loadDirectoryHandleByKey(LOCAL_SYNC_STATE_KEY)
}

export async function saveLocalSyncState(state) {
  return saveDirectoryHandleByKey(LOCAL_SYNC_STATE_KEY, state)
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
export async function getAudioFiles(directoryHandle, {timeoutMs = AUDIO_SCAN_TIMEOUT} = {}) {
  const files = await withTimeout(
    getFilesByExtension(directoryHandle, AUDIO_EXTENSIONS),
    timeoutMs,
    SCAN_TIMED_OUT
  )

  if (files === SCAN_TIMED_OUT) {
    const error = new Error('Zeitüberschreitung beim Lesen des Musikordners.')
    error.code = 'scan-timeout'
    throw error
  }

  return files
}
// endregion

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
// endregion
