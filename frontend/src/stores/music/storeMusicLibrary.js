/**
 * -------------------------------------------------------------------------
 * Music Library Store
 *
 * Beschreibung:
 * Verwaltet die lokale Musikbibliothek. Die Audiodateien selbst bleiben im
 * per File System Access verbundenen Ordner – gespeichert werden nur
 * relative Pfade, Metadaten, User-Tags und Playlists.
 *
 * Identität: `path` (relativ zum verbundenen Musikordner). Ein Abgleich
 * mit dem Ordner legt neue Titel an, aktualisiert Metadaten und markiert
 * verschwundene Dateien als `missing`. Es wird NIE automatisch gelöscht –
 * ein kurz nicht erreichbarer Ordner (z. B. externe Platte) darf die
 * Library nicht leeren. Aufräumen nur explizit über removeMissingTracks().
 *
 * Ordnerstruktur: `folderPath` wird aus `path` abgeleitet und ist die
 * Grundlage für den Ordnerbaum im Library-Dialog. Unterordner sind damit
 * automatisch Kategorien, ohne eigene Playlist-Einträge.
 *
 * Playlists:
 * - `manual`: geordnete `trackIds`
 * - `folder`: live aus `folderPath` aufgelöst (verknüpft)
 * - Kopien einer Ordner-Playlist sind `manual` mit `origin: 'folder'`
 *
 * Metadaten: Beim Sync werden für neue bzw. noch nicht gelesene Tracks
 * (metaVersion < 3) Titel/Artist/Album/Genre/Jahr sowie das native
 * Datei-Rating (POPM/Vorbis/MP4 + Status) gelesen. Cover bleiben lazy in
 * useMusicCover. HGC-`rating` bleibt die Wahrheit; Datei-Tags werden nur
 * auf ausdrückliche Aktion geschrieben.
 *
 * Bewusst NICHT im Sync (wie die Video Library): Pfade sind
 * gerätespezifisch. Im Fullbackup ist der Store über die Key-Registry
 * automatisch enthalten.
 * -------------------------------------------------------------------------
 */

import {computed, ref, watch} from 'vue'
import {defineStore} from 'pinia'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {ensureOnlineLibraryMigration} from '@/services/sources/onlineLibraryMigration'
import {
  getAudioFiles
} from '@/utils/localFileSystem'
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {assetFingerprint, audioAssetKey} from '@/utils/files/assetKeys'
import {readTrackMetadata} from '@/services/music/musicMetadata'
import {
  libraryLoadingService,
  LOAD_PRIORITY
} from '@/services/library/libraryLoadingService'
import {
  FILE_RATING_STATUS,
  MUSIC_METADATA_VERSION,
  normalizeFileRatingStatus
} from '@/services/rating/ratingScales'
import {fileSystemService} from '@/services/files/fileSystemService'
import {
  extractYouTubeId,
  extractYouTubeStartTime,
  normalizeYouTubeStartTime,
  withYouTubeStartTime,
  youtubeWatchUrl
} from '@/utils/youtube'
import {useStoreSources} from '@/stores/sources/storeSources'
import {isMusicSource} from '@/utils/sources/libraryAdapters'

// Schema 6: Online-Titel/Playlists sind in `hgc-sources` umgezogen.
const MUSIC_SCHEMA = 6
const MUSIC_METADATA_OWNER = 'music-metadata'
const MUSIC_META_SCOPE_PREFIX = 'music:meta:'

// Übliche Cover-Namen im Track-Ordner. Der erste Treffer gewinnt.
const COVER_FILE_NAMES = [
  'cover.jpg', 'cover.jpeg', 'cover.png', 'cover.webp',
  'folder.jpg', 'folder.jpeg', 'folder.png', 'folder.webp',
  'front.jpg', 'front.jpeg', 'front.png', 'front.webp',
  'album.jpg', 'album.jpeg', 'album.png', 'album.webp'
]

function deriveTitle(fileName) {
  return String(fileName || '')
  .replace(/\.[^/.]+$/, '')
  .trim()
}

function deriveFolderPath(path) {
  return String(path || '')
  .split('/')
  .slice(0, -1)
  .join('/')
}

function normalizeString(value) {
  return String(value || '').trim()
}

const MAX_TRACK_TAGS = 30

/**
 * Übernimmt gelesene Metadaten nur so weit, wie sie brauchbar sind:
 * - `parseFailed`: Titel/Tags nicht mit Leerwerten überschreiben.
 * - Rating-Fehler: altes `fileRating` behalten, Status `error` zeigen.
 * - `metaVersion` nur bei vollständigem Erfolg (kein parse-/Rating-Fehler)
 *   hochsetzen, damit fehlgeschlagene Reads beim nächsten Sync/Öffnen
 *   erneut versucht werden. `metadata == null` bleibt komplett unverändert.
 */
function applyTrackFileMetadata(track, metadata) {
  if (!track || !metadata) {
    return false
  }

  const ratingStatus = normalizeFileRatingStatus(metadata.fileRatingStatus)
  const parseFailed = Boolean(metadata.parseFailed)
  const ratingFailed = ratingStatus === FILE_RATING_STATUS.error

  if (!parseFailed) {
    if (metadata.title) {
      track.title = metadata.title
    }

    track.artist = metadata.artist
    track.album = metadata.album
    track.genre = metadata.genre
    track.year = metadata.year

    // Nativer Kommentar-Tag wird nur beim ersten Einlesen gelesen und
    // befüllt, solange noch kein HGC-Kommentar existiert (nie schreiben).
    if (!track.comment && metadata.comment) {
      track.comment = metadata.comment
    }

    // Datei ist die Wahrheit, sobald sie einen HGC-TAGS-Frame trägt
    // (auch leer). Ohne Frame bleiben App-Tags erhalten.
    if (metadata.hasHgcTags) {
      track.tags = metadata.tags ?? []
    }
  }

  if (!ratingFailed) {
    track.fileRating = metadata.rating
    track.fileRatingStatus = ratingStatus
  } else {
    track.fileRatingStatus = FILE_RATING_STATUS.error
  }

  if (!parseFailed && !ratingFailed) {
    track.metaVersion = MUSIC_METADATA_VERSION
  }

  return true
}

function normalizeTags(tags) {
  if (!Array.isArray(tags)) {
    return []
  }

  return [...new Set(
    tags
    .map(tag => String(tag).trim())
    .filter(Boolean)
  )].slice(0, MAX_TRACK_TAGS)
}

/**
 * Ein Datensatz hat genau eine `audio`-Quelle (local) und/oder eine
 * `video`-Quelle (YouTube). Beide Felder existieren immer, mindestens
 * eines ist gesetzt.
 */
function normalizeAudio(audio, path, fileName) {
  if (audio?.kind === 'local' && audio.path) {
    return {
      kind: 'local',
      path: audio.path,
      fileName: audio.fileName || fileName
    }
  }

  if (path) {
    return {kind: 'local', path, fileName}
  }

  return null
}

function normalizeVideo(video) {
  const youtubeId = normalizeString(video?.youtubeId)

  if (!youtubeId) {
    return null
  }

  const startTime = normalizeYouTubeStartTime(video?.startTime) ||
    extractYouTubeStartTime(video?.url)
  const rawUrl = normalizeString(video.url) || youtubeWatchUrl(youtubeId, startTime)

  return {
    kind: 'youtube',
    youtubeId,
    url: withYouTubeStartTime(rawUrl, startTime),
    startTime
  }
}

// Bewertung 0–5 (0 = keine). Gilt für HGC-Rating und gelesenes Datei-Rating.
function clampRating(value) {
  const rating = Math.round(Number(value))
  return Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : 0
}

/**
 * Ergänzt fehlende Felder, damit auch ältere/importierte Einträge nutzbar
 * bleiben. Der Pfad ist die Identität und darf nicht leer sein.
 */
function normalizeTrack(track) {
  const now = Date.now()
  const path = normalizeString(track.path)
  const fileName = normalizeString(
    track.fileName || track.name || path.split('/').pop()
  )
  const audio = normalizeAudio(track.audio, path, fileName)
  const video = normalizeVideo(track.video)

  const normalized = {
    id: track.id || crypto.randomUUID(),
    path,
    folderPath: normalizeString(track.folderPath ?? deriveFolderPath(path)),
    fileName,
    audio,
    video,
    title: normalizeString(track.title) || deriveTitle(fileName),
    artist: normalizeString(track.artist),
    album: normalizeString(track.album),
    genre: normalizeString(track.genre),
    year: Number.isFinite(track.year) ? track.year : null,
    comment: normalizeString(track.comment),
    duration: Number.isFinite(track.duration) ? track.duration : null,
    tags: normalizeTags(track.tags),
    rating: clampRating(track.rating),
    fileRating: clampRating(track.fileRating),
    fileRatingStatus: normalizeFileRatingStatus(track.fileRatingStatus),
    metaVersion: Number.isFinite(track.metaVersion) ? track.metaVersion : 0,
    addedAt: Number.isFinite(track.addedAt) ? track.addedAt : now,
    missing: Boolean(track.missing)
  }

  normalized.assetKey = track.assetKey || audioAssetKey(normalized)
  normalized.fingerprint = track.fingerprint || assetFingerprint(normalized)

  return normalized
}

function normalizePlaylist(playlist) {
  const now = Date.now()
  const type = playlist.type === 'folder' ? 'folder' : 'manual'

  return {
    id: playlist.id || crypto.randomUUID(),
    name: normalizeString(playlist.name) || 'Playlist',
    type,
    origin: playlist.origin === 'folder' ? 'folder' : 'manual',
    trackIds: Array.isArray(playlist.trackIds)
      ? playlist.trackIds.filter(Boolean)
      : [],
    folderPath: normalizeString(playlist.folderPath),
    includeSubfolders: playlist.includeSubfolders !== false,
    createdAt: Number.isFinite(playlist.createdAt) ? playlist.createdAt : now,
    updatedAt: Number.isFinite(playlist.updatedAt) ? playlist.updatedAt : now
  }
}

// Natürliche Sortierung: "Track 2" vor "Track 10".
function compareTracks(a, b) {
  return a.path.localeCompare(b.path, 'de', {
    numeric: true,
    sensitivity: 'base'
  })
}

function compareStrings(a, b) {
  return a.localeCompare(b, 'de', {
    numeric: true,
    sensitivity: 'base'
  })
}

export const useStoreMusicLibrary = defineStore(
  'storeMusicLibrary',
  () => {
    const localFiles = useLocalFileAccessStore()
    const sourcesStore = useStoreSources()

    // region STATE

    const tracks = ref([])
    const playlists = ref([])
    const directoryName = ref('')
    const directoryPermissionGranted = ref(false)
    const availablePaths = ref(new Set())
    const isScanning = ref(false)
    const isPreparingMetadata = ref(false)
    const isLoadingMetadata = ref(false)
    const isSyncing = computed(
      () => isScanning.value ||
        isPreparingMetadata.value ||
        isLoadingMetadata.value
    )
    const scanProgress = ref({done: 0, total: 0})
    const syncIssue = ref(null)
    const lastSyncAt = ref(null)
    const localOnly = ref(false)
    const isLoaded = ref(false)
    let metadataChain = Promise.resolve()
    let metadataRuns = 0
    let metadataGeneration = 0
    let metadataPreparation = null
    let lastMetadataSaveAt = 0
    let syncPromise = null
    let syncHandle = null

    // endregion STATE


    // region LIFECYCLE

    // Verhindert, dass ein früher Save den noch nicht geladenen Stand
    // überschreibt (loadStore läuft beim Store-Start asynchron).
    let markReady
    const ready = new Promise(resolve => {
      markReady = resolve
    })

    // Mehrfache loadStore-Aufrufe (z. B. Player + Dialog) teilen sich
    // denselben Ladevorgang.
    let loadPromise = null

    // endregion LIFECYCLE


    // region FUNCTIONS

    // Nur gesetzt, wenn die Quellen-Migration fehlschlägt: dann bleiben die
    // alten Online-Felder beim Speichern erhalten statt still verloren zu gehen.
    let pendingLegacyOnline = null

    function buildStorePayload() {
      const payload = {
        schema: MUSIC_SCHEMA,
        tracks: tracks.value,
        playlists: playlists.value,
        directoryName: directoryName.value,
        lastSyncAt: lastSyncAt.value,
        localOnly: localOnly.value
      }

      if (pendingLegacyOnline) {
        payload.onlineTracks = pendingLegacyOnline.onlineTracks
        payload.onlinePlaylists = pendingLegacyOnline.onlinePlaylists
      }

      return payload
    }

    async function loadStore() {
      if (isLoaded.value) {
        return
      }

      if (!loadPromise) {
        loadPromise = (async () => {
          try {
            const migrated = await ensureOnlineLibraryMigration()
              .catch(() => false)
            await sourcesStore.loadStore()
            const saved = await storageService.load(STORAGE_KEYS.music)

            if (saved) {
              // Zuerst Stammdaten setzen: der Aufräum-Save unten schreibt den
              // kompletten Store und darf Ordner/Zeitstempel nicht leeren.
              directoryName.value = normalizeString(saved.directoryName)
              lastSyncAt.value = Number.isFinite(saved.lastSyncAt)
                ? saved.lastSyncAt
                : null
              localOnly.value = saved.localOnly === true

              tracks.value = Array.isArray(saved.tracks)
                ? saved.tracks
                  .map(normalizeTrack)
                  .filter(track => track.path)
                : []

              playlists.value = Array.isArray(saved.playlists)
                ? saved.playlists.map(normalizePlaylist)
                : []

              const hasLegacyOnline =
                Array.isArray(saved.onlineTracks) ||
                Array.isArray(saved.onlinePlaylists)

              if (hasLegacyOnline && !migrated) {
                pendingLegacyOnline = {
                  onlineTracks: Array.isArray(saved.onlineTracks)
                    ? saved.onlineTracks
                    : [],
                  onlinePlaylists: Array.isArray(saved.onlinePlaylists)
                    ? saved.onlinePlaylists
                    : []
                }
              } else if (hasLegacyOnline) {
                // Migration erfolgreich: Altfelder still aus dem Store entfernen.
                await storageService.save(
                  STORAGE_KEYS.music,
                  buildStorePayload(),
                  null,
                  {silent: true}
                )
              }
            }
          } finally {
            isLoaded.value = true
            markReady()
          }
        })()
      }

      return loadPromise
    }

    async function saveStore({silent = false} = {}) {
      await ready

      await storageService.save(
        STORAGE_KEYS.music,
        buildStorePayload(),
        null,
        {silent}
      )
    }

    function setSyncIssue(code, detail = '') {
      syncIssue.value = {
        code,
        detail: String(detail || '').slice(0, 180)
      }
    }

    // endregion FUNCTIONS


    // region FOLDER CONNECTION

    /**
     * Öffnet den Ordner-Picker und verbindet einen Musikordner.
     * Fehler (z. B. AbortError beim Abbrechen) werden bewusst nach oben
     * gereicht – die UI entscheidet über die Rückmeldung.
     *
     * @returns {Promise<boolean>} true, wenn der Ordner verbunden wurde
     */
    async function connectFolder() {
      if (!localFiles.supported) {
        return false
      }

      const connected = await localFiles.connect('music', {forcePick: true})

      if (!connected) {
        return false
      }

      const directoryHandle = localFiles.musicHandle

      directoryName.value = directoryHandle?.name ?? ''
      directoryPermissionGranted.value = true

      await syncWithFolder(directoryHandle)

      return true
    }

    /**
     * Prüft beim App-Start, ob der gespeicherte Ordner noch erreichbar ist.
     * Scannt bewusst NICHT – das übernimmt syncWithFolder() beim Verbinden
     * oder auf explizite Anfrage.
     *
     * @returns {Promise<boolean>} true, wenn die Berechtigung noch gilt
     */
    async function restoreFolder() {
      try {
        await localFiles.init()

        const directoryHandle = localFiles.musicHandle

        if (!directoryHandle) {
          // Handle fehlt (z. B. IndexedDB geleert): gespeicherten Namen
          // verwerfen, damit die UI "Ordner verbinden" statt "reconnect" zeigt.
          directoryName.value = ''
          directoryPermissionGranted.value = false
          return false
        }

        directoryName.value = directoryHandle.name

        const granted = await localFiles.refreshPermission('music')

        directoryPermissionGranted.value = granted

        return granted
      } catch (error) {
        console.error('Musikordner-Berechtigung konnte nicht geprüft werden:', error)
        directoryPermissionGranted.value = false

        return false
      }
    }

    /**
     * Fordert die Berechtigung erneut an. MUSS aus einer User-Gesture
     * (Button-Klick) aufgerufen werden – sonst verweigern die Browser
     * den Prompt.
     *
     * @returns {Promise<boolean>} true, wenn verbunden und synchronisiert
     */
    async function reconnectFolder() {
      try {
        const connected = await localFiles.connect('music')

        if (!connected) {
          directoryPermissionGranted.value = false
          setSyncIssue('connect')
          return false
        }

        const directoryHandle = localFiles.musicHandle

        directoryName.value = directoryHandle?.name ?? ''
        directoryPermissionGranted.value = true

        return await syncWithFolder(directoryHandle)
      } catch (error) {
        console.error('Musikordner konnte nicht erneut verbunden werden:', error)
        directoryPermissionGranted.value = false
        setSyncIssue('connect', error?.message)

        return false
      }
    }

    /**
     * Leichtgewichtiger Check ohne vollständigen Scan: prüft nur, ob die
     * bereits bekannten Pfade noch existieren. Gut geeignet beim Öffnen
     * des Players.
     */
    async function refreshAvailability(providedHandle = null) {
      try {
        await localFiles.init()

        const directoryHandle = providedHandle || localFiles.musicHandle

        if (!directoryHandle) {
          availablePaths.value = new Set()
          directoryPermissionGranted.value = false
          return false
        }

        const granted = await localFiles.refreshPermission('music')
        directoryPermissionGranted.value = granted

        if (!granted) {
          availablePaths.value = new Set()
          return false
        }

        const verified = new Set()

        for (const track of tracks.value) {
          if (track.missing) {
            continue
          }

          const fileHandle = await fileSystemService.findFile(
            directoryHandle,
            track.path
          )

          if (fileHandle) {
            verified.add(track.path)
          }
        }

        availablePaths.value = verified

        return true
      } catch (error) {
        console.error('Musikdateien konnten nicht geprüft werden:', error)
        availablePaths.value = new Set()
        directoryPermissionGranted.value = false

        return false
      }
    }

    // endregion FOLDER CONNECTION


    // region SYNC

    /**
     * Liest Metadaten für neue bzw. noch nicht gelesene Tracks.
     * Bewusst gedrosselt, damit die UI während des Scans bedienbar bleibt.
     *
     * @param {Array<{track: Object, fileHandle: FileSystemFileHandle}>} entries
     */
    async function parsePendingMetadata(entries, generation) {
      if (!entries.length) {
        return
      }

      const total = entries.length

      scanProgress.value = {done: 0, total}

      const pendingResults = []
      let done = 0
      let lastFlushAt = Date.now()
      let progressSaveTask = Promise.resolve()

      lastMetadataSaveAt = Date.now()

      function applyMetadata(track, metadata) {
        applyTrackFileMetadata(track, metadata)
      }

      async function flushProgress({force = false} = {}) {
        const now = Date.now()
        const batchReady = pendingResults.length >= 24 ||
          now - lastFlushAt >= 250 ||
          done >= total

        if (!force && !batchReady) {
          return
        }

        if (generation !== metadataGeneration) {
          return
        }

        lastFlushAt = now

        const batch = pendingResults.splice(0)

        for (const item of batch) {
          applyMetadata(item.track, item.metadata)
        }

        scanProgress.value = {done, total}

        // Zwischenstände gedrosselt und still sichern: kein voller
        // JSON-/localStorage-Write und kein Auto-Sync-Impuls alle 25 Titel.
        if (done < total && now - lastMetadataSaveAt >= 2500) {
          lastMetadataSaveAt = now
          progressSaveTask = progressSaveTask
            .catch(() => {})
            .then(() => saveStore({silent: true}))
          await progressSaveTask
        }
      }

      const tasks = entries.map(entry => {
        if (generation !== metadataGeneration) {
          return Promise.resolve()
        }

        const path = String(entry.track?.path || '')
        const folderPath = entry.track?.folderPath ||
          deriveFolderPath(path)

        const handle = libraryLoadingService.enqueue({
          owner: MUSIC_METADATA_OWNER,
          kind: 'music-metadata',
          key: path,
          scope: `${MUSIC_META_SCOPE_PREFIX}${folderPath ? `${folderPath}/` : ''}`,
          priority: LOAD_PRIORITY.idle,
          run: () => readTrackMetadata(entry.fileHandle)
        })

        return handle.promise.then(async metadata => {
          if (generation !== metadataGeneration) {
            return
          }

          done += 1
          pendingResults.push({track: entry.track, metadata})
          await flushProgress()
        })
      })

      await Promise.all(tasks)

      if (generation !== metadataGeneration) {
        return
      }

      await flushProgress({force: true})
      await progressSaveTask.catch(() => {})
    }

    /**
     * Falls nach einem früheren Scan noch Metadaten fehlen (z. B. Tab vor
     * Abschluss geschlossen), im Hintergrund nachziehen – Namen/Pfade stehen
     * bereits aus dem Store zur Verfügung.
     */
    function queuePendingMetadataOnOpen() {
      if (metadataPreparation) {
        return metadataPreparation
      }

      if (metadataRuns > 0 || isScanning.value || syncPromise) {
        return Promise.resolve()
      }

      isPreparingMetadata.value = true
      const generationAtStart = metadataGeneration
      metadataPreparation = (async () => {
        await localFiles.init()

        const directoryHandle = localFiles.musicHandle

        if (!directoryHandle) {
          return
        }

        const granted = await localFiles.refreshPermission('music')

        if (!granted) {
          return
        }

        const pendingTracks = tracks.value.filter(track =>
          !track.missing && (track.metaVersion || 0) < MUSIC_METADATA_VERSION
        )

        if (!pendingTracks.length) {
          return
        }

        let files

        try {
          files = await getAudioFiles(directoryHandle)
        } catch (error) {
          console.warn('Musikordner für ausstehende Metadaten nicht lesbar:', error)

          if (error?.code === 'scan-timeout' && generationAtStart === metadataGeneration) {
            setSyncIssue('timeout')
          }

          return
        }

        if (
          isScanning.value ||
          syncPromise ||
          generationAtStart !== metadataGeneration
        ) {
          return
        }

        const handleByPath = new Map(files.map(file => [file.path, file.handle]))
        const entries = pendingTracks
          .map(track => ({
            track,
            fileHandle: handleByPath.get(track.path)
          }))
          .filter(entry => entry.fileHandle)

        if (entries.length) {
          queueMetadataParse(entries)
        }
      })().finally(() => {
        metadataPreparation = null
        isPreparingMetadata.value = false
      })

      return metadataPreparation
    }

    /**
     * Startet die Metadaten-Lesung im Hintergrund, damit Ordner-Scan und
     * sichtbare Liste nicht auf alle Audiodateien warten. Die Baumstruktur
     * braucht nur Namen/Pfade; Titel/Interpret/Genre folgen nach und nach.
     */
    function queueMetadataParse(entries) {
      if (!entries.length) {
        return
      }

      metadataRuns += 1
      isLoadingMetadata.value = true
      const generation = metadataGeneration

      const run = async () => {
        await parsePendingMetadata(entries, generation)

        if (generation !== metadataGeneration) {
          return
        }

        await saveStore()
      }

      metadataChain = metadataChain
        .then(run, run)
        .catch(error => {
          console.warn('Musik-Metadaten konnten nicht geladen werden:', error)

          if (generation === metadataGeneration) {
            setSyncIssue('save', error?.message)
          }
        })
        .finally(() => {
          metadataRuns = Math.max(0, metadataRuns - 1)

          if (metadataRuns === 0) {
            isLoadingMetadata.value = false
            scanProgress.value = {done: 0, total: 0}
          }
        })
    }

    /**
     * Gleicht die Library mit dem Ordnerinhalt ab.
     *
     * - neue Datei  → neuer Track
     * - bekannte Datei → Metadaten aktualisieren, `missing` zurücksetzen
     * - fehlende Datei → `missing: true`, Eintrag bleibt erhalten
     *
     * @param {FileSystemDirectoryHandle|null} providedHandle
     * @returns {Promise<boolean>} true, wenn gescannt wurde
     */
    async function performSyncWithFolder(providedHandle) {
      syncIssue.value = null

      try {
        if (!localFiles.supported) {
          setSyncIssue('unsupported')
          return false
        }

        await localFiles.init()

        const directoryHandle = providedHandle || localFiles.musicHandle
        syncHandle = directoryHandle || syncHandle || null

        if (!directoryHandle) {
          directoryPermissionGranted.value = false
          availablePaths.value = new Set()
          setSyncIssue('no-handle')
          return false
        }

        const granted = await localFiles.refreshPermission('music')
        directoryPermissionGranted.value = granted

        if (!granted) {
          availablePaths.value = new Set()
          setSyncIssue('permission')
          return false
        }

        isScanning.value = true
        scanProgress.value = {done: 0, total: 0}

        let files

        try {
          files = await getAudioFiles(directoryHandle)
        } catch (error) {
          if (error?.code === 'scan-timeout') {
            setSyncIssue('timeout')
          } else {
            setSyncIssue('scan', error?.message)
          }

          console.error('Musikordner konnte nicht gelesen werden:', error)
          return false
        }

        const byPath = new Map(
          tracks.value.map(track => [track.path, track])
        )
        const seenPaths = new Set()
        const nextTracks = []
        const pendingMetadata = []

        for (const file of files) {
          seenPaths.add(file.path)

          const existing = byPath.get(file.path)
          const folderPath = deriveFolderPath(file.path)

          if (existing) {
            existing.fileName = file.name
            existing.folderPath = folderPath
            existing.missing = false
            nextTracks.push(existing)

            if ((existing.metaVersion || 0) < MUSIC_METADATA_VERSION) {
              pendingMetadata.push({
                track: existing,
                fileHandle: file.handle
              })
            }

            continue
          }

          const track = normalizeTrack({
            path: file.path,
            folderPath,
            fileName: file.name,
            addedAt: Date.now()
          })

          nextTracks.push(track)
          pendingMetadata.push({
            track,
            fileHandle: file.handle
          })
        }

        for (const track of tracks.value) {
          if (seenPaths.has(track.path)) {
            continue
          }

          track.missing = true
          nextTracks.push(track)
        }

        // Laufende Metadaten-Läufe alter Bibliothek abbrechen; neue Ziele
        // werden danach auf die reaktiven Track-Objekte gemappt.
        metadataGeneration += 1
        libraryLoadingService.cancelOwner(MUSIC_METADATA_OWNER)
        tracks.value = nextTracks.sort(compareTracks)

        const reactiveByPath = new Map(
          tracks.value.map(track => [track.path, track])
        )

        for (const entry of pendingMetadata) {
          entry.track = reactiveByPath.get(entry.track.path) || entry.track
        }

        availablePaths.value = seenPaths
        directoryName.value = directoryHandle.name
        directoryPermissionGranted.value = true
        lastSyncAt.value = Date.now()

        // Erst die Namens-/Pfadliste sichern; Metadaten laufen danach im
        // Hintergrund, damit Baum und Liste sofort nutzbar sind.
        try {
          await saveStore()
        } catch (error) {
          console.error('Musikbibliothek konnte nicht gespeichert werden:', error)
          setSyncIssue('save', error?.message)
          return false
        }

        queueMetadataParse(pendingMetadata)

        return true
      } catch (error) {
        console.error('Musikordner konnte nicht synchronisiert werden:', error)
        setSyncIssue('unknown', error?.message)
        return false
      } finally {
        isScanning.value = false
      }
    }

    /**
     * Gleicht die Library mit dem Ordnerinhalt ab.
     *
     * - neue Datei  → neuer Track
     * - bekannte Datei → Metadaten aktualisieren, `missing` zurücksetzen
     * - fehlende Datei → `missing: true`, Eintrag bleibt erhalten
     *
     * Parallele Aufrufe für denselben Ordner teilen sich den laufenden Scan,
     * statt fälschlich `false` („nicht möglich") zu melden.
     *
     * @param {FileSystemDirectoryHandle|null} providedHandle
     * @returns {Promise<boolean>} true, wenn gescannt wurde
     */
    function syncWithFolder(providedHandle = null) {
      if (syncPromise) {
        const sameJob = !providedHandle ||
          !syncHandle ||
          providedHandle === syncHandle

        if (sameJob) {
          return syncPromise
        }

        return syncPromise
          .catch(() => false)
          .then(() => syncWithFolder(providedHandle))
      }

      syncHandle = providedHandle || localFiles.musicHandle || null
      syncPromise = performSyncWithFolder(providedHandle)
        .finally(() => {
          syncPromise = null
          syncHandle = null
        })

      return syncPromise
    }

    // endregion SYNC


    // region TRACKS

    /**
     * Liefert das File-Handle für einen Track. Prüft dabei die Berechtigung,
     * weil sie zwischen zwei Aufrufen verloren gehen kann.
     *
     * @returns {Promise<FileSystemFileHandle|null>}
     */
    async function getFileHandleForTrack(track, {requestPermission = false} = {}) {
      if (!track?.path) {
        return null
      }

      try {
        await localFiles.init()

        const directoryHandle = localFiles.musicHandle

        if (!directoryHandle) {
          return null
        }

        let granted = await localFiles.refreshPermission('music')

        // Nur beim expliziten Abspielen (User-Geste) darf der Browser-Prompt
        // für die Ordner-Berechtigung kommen; Preload/Query fragt nur ab.
        if (!granted && requestPermission) {
          granted = await localFiles.connect('music')
        }

        directoryPermissionGranted.value = granted

        if (!granted) {
          return null
        }

        return await fileSystemService.findFile(directoryHandle, track.path)
      } catch (error) {
        console.error('Musikdatei konnte nicht aufgelöst werden:', error)
        directoryPermissionGranted.value = false

        return null
      }
    }

    /**
     * Sucht ein Cover im Ordner des Tracks (cover.jpg, folder.jpg, …).
     * Liefert die Datei oder null – die UI zeigt dann den Fallback.
     *
     * @returns {Promise<File|null>}
     */
    async function getCoverFile(track) {
      if (!track?.path) {
        return null
      }

      try {
        await localFiles.init()

        const directoryHandle = localFiles.musicHandle

        if (!directoryHandle) {
          return null
        }

        const granted = await localFiles.refreshPermission('music')
        directoryPermissionGranted.value = granted

        if (!granted) {
          return null
        }

        const folderHandle = await fileSystemService.findDirectory(
          directoryHandle,
          track.folderPath || deriveFolderPath(track.path)
        )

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
            // Datei fehlt – nächsten Namen probieren.
          }
        }

        return null
      } catch (error) {
        console.error('Cover konnte nicht geladen werden:', error)
        return null
      }
    }

    function isTrackAvailable(track) {
      if (!track?.path || track.missing) {
        return false
      }

      if (!directoryPermissionGranted.value) {
        return false
      }

      return availablePaths.value.has(track.path)
    }

    function setLocalOnly(value) {
      localOnly.value = Boolean(value)
      saveStore()
    }

    function setTrackTags(trackId, tags) {
      const track = tracks.value.find(item => item.id === trackId)

      if (track) {
        track.tags = normalizeTags(tags)
        saveStore()
        return
      }

      // Online-Titel leben in hgc-sources; Tags liegen dort top-level.
      const source = sourcesStore.sources.find(item => item.id === trackId)

      if (source && isMusicSource(source)) {
        sourcesStore.updateSource({
          ...source,
          tags: normalizeTags(tags)
        })
      }
    }

    /**
     * Bearbeitet Titel/Interpret/Genre und die optionale YouTube-Verknüpfung
     * eines lokalen Eintrags. Der lokale Pfad bleibt unangetastet; eine
     * Videoquelle darf entfernt werden, die Audiodatei bleibt die Quelle.
     *
     * @param {string|object} trackOrId Eintrag oder dessen ID
     * @param {{title?: string, artist?: string, genre?: string, youtubeUrl?: string}} patch
     * @returns {Promise<'saved'|'missing'|'no-source'>}
     */
    async function updateTrackMetadata(trackOrId, patch = {}) {
      const isObject = Boolean(trackOrId) && typeof trackOrId === 'object'
      const id = isObject
        ? normalizeString(trackOrId.id)
        : normalizeString(trackOrId)
      const fallbackPath = isObject ? normalizeString(trackOrId.path) : ''
      const fallbackVideoId = isObject
        ? normalizeString(trackOrId.youtubeId || trackOrId.video?.youtubeId)
        : ''

      let track = tracks.value.find(item => item.id === id)

      // Veraltete Kopie (z. B. Queue vor einem Reload): über Pfad suchen.
      if (!track && fallbackPath) {
        track = tracks.value.find(item => item.path === fallbackPath)
      }

      if (!track) {
        // Online-Titel leben in hgc-sources (kind music).
        const source = sourcesStore.sources.find(item =>
          item.id === id ||
          (
            fallbackVideoId &&
            isMusicSource(item) &&
            item.externalId === fallbackVideoId
          )
        )

        if (source && isMusicSource(source)) {
          const nextMeta = {...(source.libraryMeta || {})}

          if (Object.prototype.hasOwnProperty.call(patch, 'artist')) {
            nextMeta.artist = normalizeString(patch.artist)
          }

          if (Object.prototype.hasOwnProperty.call(patch, 'genre')) {
            nextMeta.genre = normalizeString(patch.genre)
          }

          if (Object.prototype.hasOwnProperty.call(patch, 'comment')) {
            nextMeta.comment = normalizeString(patch.comment)
          }

          let nextUrl = source.url
          let nextExternalId = source.externalId
          let nextProvider = source.provider

          if (Object.prototype.hasOwnProperty.call(patch, 'youtubeUrl')) {
            const youtubeId = extractYouTubeId(patch.youtubeUrl)
            const rawYoutubeUrl = normalizeString(patch.youtubeUrl)

            if (!youtubeId && !rawYoutubeUrl) {
              return 'no-source'
            }

            const startTime = extractYouTubeStartTime(rawYoutubeUrl)

            nextExternalId = youtubeId || ''
            nextProvider = youtubeId ? 'youtube' : 'web'
            nextUrl = youtubeId
              ? withYouTubeStartTime(
                rawYoutubeUrl || youtubeWatchUrl(youtubeId),
                startTime
              )
              : (rawYoutubeUrl || source.url)
            nextMeta.startTime = startTime
          }

          sourcesStore.updateSource({
            ...source,
            name: Object.prototype.hasOwnProperty.call(patch, 'title')
              ? (normalizeString(patch.title) || source.name)
              : source.name,
            url: nextUrl,
            provider: nextProvider,
            externalId: nextExternalId,
            libraryMeta: nextMeta
          })

          return 'saved'
        }

        console.warn('[music] updateTrackMetadata: Eintrag nicht gefunden', {
          id,
          fallbackPath
        })

        return 'missing'
      }

      if (Object.prototype.hasOwnProperty.call(patch, 'title')) {
        track.title = normalizeString(patch.title) || track.title
      }

      if (Object.prototype.hasOwnProperty.call(patch, 'artist')) {
        track.artist = normalizeString(patch.artist)
      }

      if (Object.prototype.hasOwnProperty.call(patch, 'genre')) {
        track.genre = normalizeString(patch.genre)
      }

      if (Object.prototype.hasOwnProperty.call(patch, 'comment')) {
        track.comment = normalizeString(patch.comment)
      }

      if (Object.prototype.hasOwnProperty.call(patch, 'youtubeUrl')) {
        const youtubeId = extractYouTubeId(patch.youtubeUrl)
        const rawYoutubeUrl = normalizeString(patch.youtubeUrl)

        if (!youtubeId && !track.audio) {
          console.warn('[music] updateTrackMetadata: Quelle fehlt', {id})
          return 'no-source'
        }

        track.video = normalizeVideo({
          youtubeId,
          url: rawYoutubeUrl,
          startTime: extractYouTubeStartTime(rawYoutubeUrl)
        })
      }

      await saveStore()

      return 'saved'
    }

    /**
     * Setzt die HGC-Bewertung (0–5, 0 = keine). Die Audiodatei bleibt
     * unberührt – das POPM-Rating wird erst in Phase 2 zurückgeschrieben.
     */
    function setTrackRating(trackId, rating) {
      const track = tracks.value.find(item => item.id === trackId)

      if (track) {
        track.rating = clampRating(rating)
        saveStore()
        return
      }

      // Online-Titel: Bewertung additiv in libraryMeta.rating pflegen.
      const source = sourcesStore.sources.find(item => item.id === trackId)

      if (source && isMusicSource(source)) {
        sourcesStore.updateSource({
          ...source,
          libraryMeta: {
            ...(source.libraryMeta || {}),
            rating: clampRating(rating)
          }
        })
      }
    }

    /**
     * Aktualisiert das zuletzt gelesene Datei-Rating, nachdem es erfolgreich
     * in die Datei geschrieben (oder entfernt) wurde.
     */
    function setTrackFileRating(trackId, rating, status = null) {
      const track = tracks.value.find(item => item.id === trackId)

      if (!track) {
        return
      }

      track.fileRating = clampRating(rating)

      if (status !== null && status !== undefined) {
        track.fileRatingStatus = normalizeFileRatingStatus(status)
      }

      saveStore()
    }

    function setTrackFileRatingStatus(trackId, status) {
      const track = tracks.value.find(item => item.id === trackId)

      if (!track) {
        return
      }

      track.fileRatingStatus = normalizeFileRatingStatus(status)
      saveStore()
    }

    /**
     * Aktualisiert Pfad und Dateiname nach einem Rename auf dem Datenträger.
     * Die Track-ID bleibt stabil, Playlists bleiben unberührt.
     *
     * @param {string} trackId
     * @param {string} newFileName
     */
    function renameTrackFile(trackId, newFileName) {
      const track = tracks.value.find(item => item.id === trackId)

      if (!track) {
        return
      }

      const oldPath = track.path
      const oldTitle = deriveTitle(track.fileName)
      const parts = oldPath.split('/')
      parts[parts.length - 1] = newFileName

      track.path = parts.join('/')
      track.fileName = newFileName

      if (track.audio) {
        track.audio.path = track.path
        track.audio.fileName = newFileName
      }

      // Automatisch abgeleiteten Titel mitziehen (Metadaten-Titel bleibt).
      if (track.title === oldTitle) {
        track.title = deriveTitle(newFileName)
      }

      if (availablePaths.value.has(oldPath)) {
        const next = new Set(availablePaths.value)
        next.delete(oldPath)
        next.add(track.path)
        availablePaths.value = next
      }

      saveStore()
    }

    /**
     * Liest die Datei nach einem Rename neu ein (Titel/Interpret/…/POPM)
     * und aktualisiert den Track sofort – die Liste zeigt die neuen Werte.
     *
     * @param {string} trackId
     * @returns {Promise<object|null>}
     */
    async function refreshTrackFromFile(trackId) {
      const track = tracks.value.find(item => item.id === trackId)

      if (!track) {
        return null
      }

      const handle = await getFileHandleForTrack(track)

      if (!handle) {
        return null
      }

      // Expliziter Re-Read nach Rename/Write: volle Rating-Validierung.
      const metadata = await readTrackMetadata(handle, {scan: false})

      if (metadata && applyTrackFileMetadata(track, metadata)) {
        saveStore()
      }

      return track
    }

    /**
     * Entfernt alle als fehlend markierten Einträge und räumt deren
     * Referenzen aus manuellen Playlists. Bewusst nur auf explizite Anfrage.
     *
     * @returns {Promise<number>} Anzahl entfernter Einträge
     */
    async function removeMissingTracks() {
      const removedIds = new Set(
        tracks.value
        .filter(track => track.missing)
        .map(track => track.id)
      )

      if (!removedIds.size) {
        return 0
      }

      tracks.value = tracks.value.filter(track => !track.missing)

      for (const playlist of playlists.value) {
        if (playlist.trackIds.length) {
          playlist.trackIds = playlist.trackIds.filter(
            id => !removedIds.has(id)
          )
        }
      }

      await saveStore()

      return removedIds.size
    }

    // endregion TRACKS


    // region PLAYLISTS

    function createPlaylist({
      name,
      type = 'manual',
      origin = 'manual',
      trackIds = [],
      folderPath = '',
      includeSubfolders = true
    }) {
      const now = Date.now()
      const playlist = normalizePlaylist({
        id: crypto.randomUUID(),
        name,
        type,
        origin,
        trackIds,
        folderPath,
        includeSubfolders,
        createdAt: now,
        updatedAt: now
      })

      playlists.value.push(playlist)
      saveStore()

      return playlist
    }

    function createFolderPlaylist({
      name,
      folderPath,
      includeSubfolders = true,
      copy = false
    }) {
      if (copy) {
        const trackIds = getFolderTracks(folderPath, includeSubfolders)
        .map(track => track.id)

        return createPlaylist({
          name,
          type: 'manual',
          origin: 'folder',
          trackIds,
          folderPath,
          includeSubfolders
        })
      }

      return createPlaylist({
        name,
        type: 'folder',
        origin: 'folder',
        folderPath,
        includeSubfolders
      })
    }

    function updatePlaylist(id, patch) {
      const playlist = playlists.value.find(item => item.id === id)

      if (!playlist) {
        return null
      }

      Object.assign(playlist, patch, {updatedAt: Date.now()})
      saveStore()

      return playlist
    }

    function deletePlaylist(id) {
      playlists.value = playlists.value.filter(item => item.id !== id)
      saveStore()
    }

    function addTracksToPlaylist(id, trackIds) {
      const playlist = playlists.value.find(item => item.id === id)

      if (!playlist || playlist.type !== 'manual') {
        return
      }

      const existing = new Set(playlist.trackIds)

      for (const trackId of trackIds) {
        if (!existing.has(trackId)) {
          playlist.trackIds.push(trackId)
          existing.add(trackId)
        }
      }

      playlist.updatedAt = Date.now()
      saveStore()
    }

    function removePlaylistTrack(id, index) {
      const playlist = playlists.value.find(item => item.id === id)

      if (!playlist || playlist.type !== 'manual') {
        return
      }

      playlist.trackIds.splice(index, 1)
      playlist.updatedAt = Date.now()
      saveStore()
    }

    function movePlaylistTrack(id, from, to) {
      const playlist = playlists.value.find(item => item.id === id)

      if (!playlist || playlist.type !== 'manual') {
        return
      }

      if (to < 0 || to >= playlist.trackIds.length) {
        return
      }

      const [trackId] = playlist.trackIds.splice(from, 1)
      playlist.trackIds.splice(to, 0, trackId)
      playlist.updatedAt = Date.now()
      saveStore()
    }

    function folderMatches(track, folderPath, includeSubfolders = true) {
      if (!folderPath) {
        return includeSubfolders || track.folderPath === ''
      }

      if (track.folderPath === folderPath) {
        return true
      }

      return includeSubfolders &&
        track.folderPath.startsWith(`${folderPath}/`)
    }

    function getFolderTracks(folderPath = '', includeSubfolders = true) {
      return tracks.value.filter(
        track => folderMatches(track, folderPath, includeSubfolders)
      )
    }

    function getPlaylistTracks(playlist) {
      if (!playlist) {
        return []
      }

      if (playlist.type === 'folder') {
        return getFolderTracks(
          playlist.folderPath,
          playlist.includeSubfolders
        )
      }

      const byId = new Map(
        tracks.value.map(track => [track.id, track])
      )

      return playlist.trackIds
      .map(id => byId.get(id))
      .filter(Boolean)
    }

    // endregion PLAYLISTS


    // region COMPUTED

    const trackCount = computed(() => tracks.value.length)

    const availableCount = computed(
      () => tracks.value.filter(track => !track.missing).length
    )

    const missingCount = computed(
      () => tracks.value.filter(track => track.missing).length
    )

    const folderPaths = computed(() => {
      const paths = new Set()

      for (const track of tracks.value) {
        const parts = track.folderPath.split('/').filter(Boolean)
        let current = ''

        for (const part of parts) {
          current = current ? `${current}/${part}` : part
          paths.add(current)
        }
      }

      return [...paths].sort(compareStrings)
    })

    const allGenres = computed(() => {
      const genres = new Set()

      for (const track of tracks.value) {
        for (const genre of track.genre.split(',')) {
          const value = genre.trim()

          if (value) {
            genres.add(value)
          }
        }
      }

      return [...genres].sort(compareStrings)
    })

    const allTags = computed(() => {
      const tags = new Set()

      for (const track of tracks.value) {
        for (const tag of track.tags) {
          tags.add(tag)
        }
      }

      return [...tags].sort(compareStrings)
    })

    const manualPlaylists = computed(
      () => playlists.value.filter(playlist => playlist.type === 'manual')
    )

    /*
     * Menü-Reihenfolge für „Zu Playlist“: zuletzt gepflegte/manuelle Playlist
     * oben (`updatedAt` steigt bei Song hinzufügen/entfernen/umbenennen/
     * sortieren); Fallback `createdAt`, Gleichstand alphabetisch.
     */
    const manualPlaylistsRecent = computed(() => [...manualPlaylists.value]
      .sort((a, b) => {
        const aTime = Number(a.updatedAt) || Number(a.createdAt) || 0
        const bTime = Number(b.updatedAt) || Number(b.createdAt) || 0

        if (aTime !== bTime) {
          return bTime - aTime
        }

        return String(a.name || '').localeCompare(String(b.name || ''))
      }))

    // endregion COMPUTED


    // region INITIALIZATION

    loadStore()

    // Zentraler Offline-Hub: Verbindung kann außerhalb des Music-Tools
    // geändert werden. Nach einem Ordnerwechsel voll scannen, sonst nur
    // die bekannten Pfade prüfen.
    let lastMusicHandle = null

    watch(
      () => localFiles.revision,
      () => {
        const handle = localFiles.musicHandle
        const changed = handle !== lastMusicHandle

        lastMusicHandle = handle

        if (localFiles.musicConnected) {
          directoryName.value = localFiles.musicName

          if (changed) {
            lastSyncAt.value = null
            syncWithFolder().catch(() => {})
          } else {
            refreshAvailability().catch(() => {})
          }
        } else {
          availablePaths.value = new Set()
          directoryPermissionGranted.value = false
        }
      }
    )

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      tracks,
      playlists,
      directoryName,
      directoryPermissionGranted,
      availablePaths,
      isScanning,
      isPreparingMetadata,
      isLoadingMetadata,
      isSyncing,
      syncIssue,
      scanProgress,
      lastSyncAt,
      localOnly,
      isLoaded,

      trackCount,
      availableCount,
      missingCount,
      folderPaths,
      allGenres,
      allTags,
      manualPlaylists,
      manualPlaylistsRecent,

      loadStore,
      saveStore,

      connectFolder,
      restoreFolder,
      reconnectFolder,
      refreshAvailability,
      syncWithFolder,
      resumePendingMetadata: queuePendingMetadataOnOpen,

      getFileHandleForTrack,
      getCoverFile,
      isTrackAvailable,
      setLocalOnly,
      setTrackTags,
      setTrackRating,
      setTrackFileRating,
      setTrackFileRatingStatus,
      updateTrackMetadata,
      renameTrackFile,
      refreshTrackFromFile,
      removeMissingTracks,

      createPlaylist,
      createFolderPlaylist,
      updatePlaylist,
      deletePlaylist,
      addTracksToPlaylist,
      removePlaylistTrack,
      movePlaylistTrack,
      getFolderTracks,
      getPlaylistTracks
    }

    // endregion PUBLIC API
  }
)
