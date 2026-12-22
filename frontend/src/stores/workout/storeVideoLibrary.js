/**
 * -------------------------------------------------------------------------
 * Video Library Store
 *
 * Beschreibung:
 * Verwaltet die Video Library und ihre Filter-/Sortiereinstellungen.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - video CRUD
 * - local file assignments
 * - filter & sort settings
 * - seed initialization
 * - backwards compatibility
 *
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {computed, ref, watch} from 'vue'

import {
  dataVideoLibrary,
  DATA_VIDEO_LIBRARY_VERSION
} from '@/data/workout/dataVideoLibrary'
import {parseDuration} from '@/utils/timeUtils'
import {getVideoKey} from '@/utils/videoIdentity'
import {
  getVideoFiles
} from '@/utils/localFileSystem'
import {fileSystemService} from '@/services/files/fileSystemService'
import {
  readHandleFileRating,
  writeFileRating
} from '@/services/rating/fileRatingService'
import {
  libraryLoadingService,
  LOAD_PRIORITY
} from '@/services/library/libraryLoadingService'
import {
  FILE_RATING_STATUS,
  normalizeFileRatingStatus,
  normalizeHygRating
} from '@/services/rating/ratingScales'
import {matchVideoToLocalFile} from '@/utils/videoMatching'
import {assetFingerprint, videoAssetKey} from '@/utils/files/assetKeys'
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {ensureOnlineLibraryMigration} from '@/services/sources/onlineLibraryMigration'
import {useStoreSources} from '@/stores/sources/storeSources'
import {
  applyVideoPatchToSource,
  buildVideoSourceData,
  isVideoSource,
  sourceToVideo
} from '@/utils/sources/libraryAdapters'

// region PRESETS

const selectedTypePreset = ['short', 'video']
const selectedDurationRangePreset = {
  min: 0,
  max: 180
}
const VIDEO_METADATA_VERSION = 1
const VIDEO_METADATA_OWNER = 'video-metadata'
const VIDEO_META_SCOPE_PREFIX = 'video:meta:'

function normalizeLocalPath(value) {
  return String(value || '').replace(/\\/g, '/')
}

function deriveVideoFolderPath(value) {
  const parts = normalizeLocalPath(value).split('/')
  parts.pop()
  return parts.join('/')
}

const selectedCategoryPreset = 'ALL'
const selectedSortOptionPreset = 'Category'
const selectedSortDirectionPreset = 'desc'

// endregion


// region IDENTITY & REPAIR

/**
 * Stabile Identität eines Library-Eintrags (siehe utils/videoIdentity).
 *
 * YouTube-Videos werden über ihre `youtubeId` identifiziert. Grund: Die
 * `id` war früher die YouTube-ID und wurde mit Seed-Version 3 auf feste
 * UUIDs umgestellt. Der Merge verglich aber nur `id` – dadurch wurden
 * alle bestehenden Einträge beim nächsten Laden erneut als Seed
 * angelegt (jedes Video doppelt/dreifach in der Library).
 */
const videoIdentity = getVideoKey

/**
 * Tags zusammenführen: case-insensitiv, Reihenfolge und Schreibweise
 * des Basis-Eintrags bleiben erhalten.
 */
function unionTags(...lists) {
  const seen = new Set()
  const result = []

  for (const list of lists) {
    for (const tag of Array.isArray(list) ? list : []) {
      const label = String(tag ?? '').trim()

      if (!label) {
        continue
      }

      const key = label.toLowerCase()

      if (seen.has(key)) {
        continue
      }

      seen.add(key)
      result.push(label)
    }
  }

  return result
}

/**
 * IDs zusammenführen (für `legacyIds`): alte IDs bleiben auflösbar,
 * damit SkillTree-Referenzen auf einen entfernten Duplikat-Eintrag
 * weiterhin auf das vorhandene Video zeigen.
 */
function unionIds(...values) {
  const seen = new Set()
  const result = []

  for (const value of values) {
    const items = Array.isArray(value) ? value : [value]

    for (const item of items) {
      const id = String(item ?? '').trim()

      if (!id || seen.has(id)) {
        continue
      }

      seen.add(id)
      result.push(id)
    }
  }

  return result
}

/**
 * Vereinigt zwei Einträge desselben Videos. Der erste Eintrag bleibt
 * die Basis (Reihenfolge, ID, Nutzerdaten); fehlende Felder, Tags und
 * eine lokale Dateizuordnung werden aus dem Duplikat ergänzt.
 */
function mergeDuplicateVideos(base, duplicate) {
  const merged = {...base}

  merged.tags = unionTags(base.tags, duplicate.tags)

  for (const field of ['name', 'originalTitle', 'description', 'comment', 'youtubeId', 'duration', 'category', 'type']) {
    const current = merged[field]

    if ((current === undefined || current === null || current === '') && duplicate[field]) {
      merged[field] = duplicate[field]
    }
  }

  // Lokale Dateizuordnung: manuelle Zuordnung gewinnt, sonst die erste.
  if (
    duplicate.localFilePath &&
    (
      !merged.localFilePath ||
      (merged.localFileMatchType !== 'manual' && duplicate.localFileMatchType === 'manual')
    )
  ) {
    merged.localFilePath = duplicate.localFilePath
    merged.localFileMatchType = duplicate.localFileMatchType ?? merged.localFileMatchType ?? null
  }

  if (!merged.createdAt || (duplicate.createdAt && duplicate.createdAt < merged.createdAt)) {
    merged.createdAt = duplicate.createdAt
  }

  if (Number(duplicate.lastUsedAt) > Number(merged.lastUsedAt ?? 0)) {
    merged.lastUsedAt = duplicate.lastUsedAt
  }

  const legacyIds = unionIds(merged.legacyIds, duplicate.legacyIds, duplicate.id)
    .filter(id => id !== merged.id)

  if (legacyIds.length) {
    merged.legacyIds = legacyIds
  }

  return merged
}

/**
 * Entfernt doppelte Videos (gleiche Identität) und repariert
 * kollidierende IDs. Läuft bei jedem Laden; das Ergebnis wird direkt
 * gespeichert. Kollidierende IDs entstehen z. B. durch doppelt
 * vergebene Seed-IDs – die UI würde sonst immer nur den ersten
 * Eintrag bearbeiten/löschen.
 */
function normalizeLibrary(list) {
  const byIdentity = new Map()
  const usedIds = new Set()
  const result = []

  for (const video of Array.isArray(list) ? list : []) {
    if (!video || typeof video !== 'object') {
      continue
    }

    const identity = videoIdentity(video)
    const existingIndex = identity ? byIdentity.get(identity) : undefined

    if (existingIndex !== undefined) {
      result[existingIndex] = mergeDuplicateVideos(result[existingIndex], video)
      continue
    }

    const entry = {...video}

    entry.assetKey = entry.assetKey || videoAssetKey(entry)
    entry.fingerprint = entry.fingerprint || assetFingerprint(entry)

    // Workout-Impact pro Video: Default medium, alte Stände bleiben gültig.
    entry.impact = ['low', 'medium', 'high'].includes(entry.impact)
      ? entry.impact
      : 'medium'

    if (!entry.id || usedIds.has(entry.id)) {
      entry.id = crypto.randomUUID()
    }

    usedIds.add(entry.id)

    if (identity) {
      byIdentity.set(identity, result.length)
    }

    result.push(entry)
  }

  return result
}

// endregion

export const useStoreVideoLibrary = defineStore(
  'storeVideoLibrary',
  () => {
    const localFiles = useLocalFileAccessStore()
    const sourcesStore = useStoreSources()

    // region STATE

    // Persistiert werden nur lokale Zuordnungen/lokale Einträge.
    // Online-Videos leben vollständig in hgc-sources (kind video).
    const localVideos = ref([])
    const pendingLegacyVideos = ref([])
    const playlists = ref([])
    const selectedType = ref([...selectedTypePreset])
    const durationRange = ref({
      ...selectedDurationRangePreset
    })
    const selectedCategory = ref(selectedCategoryPreset)
    const selectedSort = ref(selectedSortOptionPreset)
    const localVideosOnly = ref(false)
    const sortDirection = ref(selectedSortDirectionPreset)
    const isLoaded = ref(false)
    let ratingReadRun = null

    // endregion STATE


    // region HELPERS

    function normalizeLocalEntry(entry) {
      const next = {...entry}

      next.assetKey = videoAssetKey(next)
      next.fingerprint = assetFingerprint(next)
      next.impact = ['low', 'medium', 'high'].includes(next.impact)
        ? next.impact
        : 'medium'

      next.rating = normalizeHygRating(next.rating)
      next.fileRating = normalizeHygRating(next.fileRating)
      next.comment = String(next.comment || '').trim()
      next.fileRatingStatus = normalizeFileRatingStatus(next.fileRatingStatus)
      next.metaVersion = Number.isFinite(Number(next.metaVersion))
        ? Number(next.metaVersion)
        : 0

      return next
    }

    /**
     * Kombiniert Quellen (Online-Videos) mit lokalen Zuordnungen.
     * Lokale Einträge mit youtubeId wirken als Overlay (localFilePath) auf
     * das Quellen-Video; lokale Videos ohne Quelle bleiben eigenständig.
     */
    function buildCombinedVideos() {
      const localList = [...localVideos.value, ...pendingLegacyVideos.value]
      const localById = new Map()
      const localByYoutube = new Map()

      for (const local of localList) {
        localById.set(local.id, local)

        const youtubeId = String(local.youtubeId || '').trim().toLowerCase()

        if (youtubeId) {
          localByYoutube.set(youtubeId, local)
        }
      }

      const result = []
      const seenIdentities = new Set()
      const seenIds = new Set()

      for (const source of sourcesStore.sources) {
        if (!isVideoSource(source)) {
          continue
        }

        const video = sourceToVideo(source)

        if (!video) {
          continue
        }

        const identity = videoIdentity(video)

        if (identity && seenIdentities.has(identity)) {
          continue
        }

        const youtubeId = String(video.youtubeId || '').trim().toLowerCase()
        const overlay = localById.get(source.id) ||
          (youtubeId ? localByYoutube.get(youtubeId) : null)

        if (overlay) {
          video.localFilePath = overlay.localFilePath ?? null
          video.localFileMatchType = overlay.localFileMatchType ?? null

          if (overlay.localFilePath) {
            video.fileRating = normalizeHygRating(overlay.fileRating)
            video.fileRatingStatus = normalizeFileRatingStatus(overlay.fileRatingStatus)
          }
        }

        if (identity) {
          seenIdentities.add(identity)
        }

        seenIds.add(video.id)
        result.push(video)
      }

      // Lokale Einträge ohne passende Quelle (lokale Dateien oder Altbestand).
      for (const local of localList) {
        const identity = videoIdentity(local)

        if (identity && seenIdentities.has(identity)) {
          continue
        }

        if (seenIds.has(local.id)) {
          continue
        }

        if (identity) {
          seenIdentities.add(identity)
        }

        seenIds.add(local.id)
        result.push(normalizeLocalEntry(local))
      }

      return result
    }

    const videos = computed(() => buildCombinedVideos())

    function findVideoById(id) {
      return videos.value.find(video => video.id === id) || null
    }

    function resolveVideoId(id) {
      const match = videos.value.find(video =>
        video.id === id || video.legacyIds?.includes(id)
      )

      return match?.id || id
    }

    function findLocalIndex(video) {
      const youtubeId = String(video?.youtubeId || '').trim().toLowerCase()

      return localVideos.value.findIndex(entry =>
        entry.id === video?.id ||
        (youtubeId && String(entry.youtubeId || '').trim().toLowerCase() === youtubeId)
      )
    }

    function writeLocalBinding(video, localFilePath, localFileMatchType) {
      const index = findLocalIndex(video)

      if (index >= 0) {
        const existing = localVideos.value[index]

        if (
          existing.localFilePath === localFilePath &&
          existing.localFileMatchType === localFileMatchType
        ) {
          return false
        }

        const next = {
          ...existing,
          localFilePath,
          localFileMatchType
        }

        // Neuer Pfad = Datei-Rating neu lesen (Meta-Version zurücksetzen).
        if (normalizeLocalPath(existing.localFilePath) !== normalizeLocalPath(localFilePath)) {
          next.fileRating = 0
          next.fileRatingStatus = 'none'
          next.metaVersion = 0
        }

        localVideos.value[index] = normalizeLocalEntry(next)

        return true
      }

      localVideos.value.push(normalizeLocalEntry({
        ...video,
        localFilePath,
        localFileMatchType,
        fileRating: 0,
        fileRatingStatus: 'none',
        metaVersion: 0
      }))

      return true
    }

    function seedToSource(seed) {
      const duration = parseDuration(seed.duration)
      const data = buildVideoSourceData({
        ...seed,
        duration
      })

      return {
        ...data,
        id: seed.id || crypto.randomUUID(),
        createdAt: Date.now(),
        lastUsedAt: null
      }
    }

    function mergeSeedTagsInto(currentTags, seedVideo) {
      const current = Array.isArray(currentTags) ? currentTags : []
      const known = new Set(current.map(tag => String(tag).toLowerCase()))
      const added = (Array.isArray(seedVideo?.tags) ? seedVideo.tags : [])
        .map(tag => String(tag ?? '').trim())
        .filter(tag => {
          if (!tag) {
            return false
          }

          const key = tag.toLowerCase()

          if (known.has(key)) {
            return false
          }

          known.add(key)
          return true
        })

      return added.length ? [...current, ...added] : current
    }

    // endregion HELPERS


    // region FUNCTIONS

    async function loadStore() {
      try {
        await loadStoreState()
      } finally {
        isLoaded.value = true
      }
    }

    async function loadStoreState() {
      const migrated = await ensureOnlineLibraryMigration()
        .catch(() => false)

      await sourcesStore.loadStore()

      const saved = await storageService.load(STORAGE_KEYS.videoLibrary)

      if (!saved) {
        await initializeSeedVideos()
        return
      }

      try {
        const state = Array.isArray(saved)
          ? {videos: saved}
          : saved
        const normalized = normalizeLibrary(state.videos ?? [])

        localVideos.value = normalized
          .filter(video => Boolean(video.localFilePath) || !video.youtubeId)
          .map(normalizeLocalEntry)

        // Nur wenn die Quellen-Migration fehlschlug, bleiben Online-Einträge
        // vorerst im Video-Store erhalten (kein stiller Datenverlust).
        pendingLegacyVideos.value = migrated
          ? []
          : normalized
            .filter(video =>
              Boolean(video.youtubeId) && !video.localFilePath
            )
            .map(normalizeLocalEntry)

        sourcesStore.addLibrarySources(dataVideoLibrary.map(seedToSource))
        await sourcesStore.saveStore()

        let loadedSelectedType =
          state.selectedType ?? [...selectedTypePreset]

        if (!Array.isArray(loadedSelectedType)) {
          if (
            !loadedSelectedType ||
            loadedSelectedType === 'ALL'
          ) {
            loadedSelectedType = []
          } else {
            loadedSelectedType = [loadedSelectedType]
          }
        }

        playlists.value = Array.isArray(state.playlists)
          ? state.playlists
            .filter(playlist => playlist?.id)
            .map(playlist => ({
              id: playlist.id,
              name: playlist.name || 'Playlist',
              videoIds: Array.isArray(playlist.videoIds)
                ? [...new Set(playlist.videoIds.map(resolveVideoId))]
                : []
            }))
          : []

        const storedSeedVersion = Number(state.seedVersion) || 0

        if (storedSeedVersion < DATA_VIDEO_LIBRARY_VERSION) {
          applySeedUpdates()
        }

        selectedType.value = loadedSelectedType
        selectedCategory.value =
          state.selectedCategory ?? selectedCategoryPreset
        selectedSort.value =
          state.selectedSort ?? selectedSortOptionPreset
        durationRange.value = {
          min: state.durationRange?.min
            ?? selectedDurationRangePreset.min,
          max: state.durationRange?.max
            ?? selectedDurationRangePreset.max
        }
        localVideosOnly.value = state.localVideosOnly ?? false
        sortDirection.value =
          state.sortDirection ?? selectedSortDirectionPreset

        await saveStore()
      } catch (error) {
        console.error(
          'Failed to load video library:',
          error
        )

        await initializeSeedVideos()
      }
    }

    async function saveStore({silent = false} = {}) {
      await storageService.save(
        STORAGE_KEYS.videoLibrary,
        {
          // Schema 2: Online-Videos liegen in hgc-sources; hier bleiben nur
          // lokale Einträge/Zuordnungen. Bei fehlgeschlagener Migration bleibt
          // Schema 1 stehen, damit der nächste Start erneut migriert.
          schemaVersion: pendingLegacyVideos.value.length ? 1 : 2,
          videos: [...localVideos.value, ...pendingLegacyVideos.value],
          playlists: playlists.value,
          selectedType: selectedType.value,
          durationRange: durationRange.value,
          selectedCategory: selectedCategory.value,
          selectedSort: selectedSort.value,
          localVideosOnly: localVideosOnly.value,
          sortDirection: sortDirection.value,
          seedVersion: DATA_VIDEO_LIBRARY_VERSION
        },
        null,
        {silent}
      )
    }

    function resetStore() {
      localVideos.value = []
      pendingLegacyVideos.value = []
      playlists.value = []
      selectedType.value = [...selectedTypePreset]
      durationRange.value = {...selectedDurationRangePreset}
      selectedCategory.value = selectedCategoryPreset
      selectedSort.value = selectedSortOptionPreset
      localVideosOnly.value = false
      sortDirection.value = selectedSortDirectionPreset

      sourcesStore.sources = sourcesStore.sources.filter(
        source => source.kind !== 'video'
      )
      sourcesStore.saveStore()

      saveStore()
    }

    /**
     * Übernimmt neue Seed-Tags in vorhandene Library-Einträge (Quellen).
     * Vorhandene Tags bleiben stehen; nur fehlende Seed-Tags kommen dazu.
     */
    function applySeedUpdates() {
      const seedByIdentity = new Map(
        dataVideoLibrary
          .map(video => [videoIdentity(video), video])
          .filter(([identity]) => Boolean(identity))
      )

      let sourcesChanged = false

      sourcesStore.sources = sourcesStore.sources.map(source => {
        if (!isVideoSource(source)) {
          return source
        }

        const video = sourceToVideo(source)
        const seed = seedByIdentity.get(videoIdentity(video))

        if (!seed) {
          return source
        }

        const nextTags = mergeSeedTagsInto(source.tags, seed)

        if (nextTags.length === (source.tags?.length ?? 0)) {
          return source
        }

        sourcesChanged = true

        return {
          ...source,
          tags: nextTags,
          updatedAt: Date.now()
        }
      })

      if (sourcesChanged) {
        sourcesStore.saveStore()
      }

      localVideos.value = localVideos.value.map(video => {
        const seed = seedByIdentity.get(videoIdentity(video))

        if (!seed) {
          return Array.isArray(video.tags)
            ? video
            : {...video, tags: []}
        }

        const nextTags = mergeSeedTagsInto(video.tags, seed)

        return nextTags === video.tags
          ? video
          : {...video, tags: nextTags}
      })
    }

    async function initializeSeedVideos() {
      localVideos.value = []
      pendingLegacyVideos.value = []
      sourcesStore.addLibrarySources(dataVideoLibrary.map(seedToSource))
      await sourcesStore.saveStore()
      await saveStore()
    }

    // endregion FUNCTIONS


    // region FILTER & SORT

    function setSelectedType(types) {
      selectedType.value = Array.isArray(types)
        ? types
        : []

      saveStore()
    }

    function setDurationRange(range) {
      const min = Number(range?.min)
      const max = Number(range?.max)

      if (
        !Number.isFinite(min) ||
        !Number.isFinite(max) ||
        min < 0 ||
        max > selectedDurationRangePreset.max ||
        min > max
      ) {
        return
      }

      durationRange.value = {min, max}
      saveStore()
    }

    function setSelectedCategory(category) {
      selectedCategory.value = category
      saveStore()
    }

    function setSelectedSort(sort) {
      selectedSort.value = sort
      saveStore()
    }

    function setLocalVideosOnly(value) {
      localVideosOnly.value = Boolean(value)
      saveStore()
    }

    function setSortDirection(direction) {
      sortDirection.value = direction
      saveStore()
    }

    // endregion FILTER & SORT


    // region VIDEOS

    function addVideo(video) {
      const identity = videoIdentity(video)

      if (identity) {
        const existing = videos.value.find(
          entry => videoIdentity(entry) === identity
        )

        if (existing) {
          return existing
        }
      }

      if (video.youtubeId || video.url) {
        const source = sourcesStore.addSource({
          ...buildVideoSourceData(video),
          tags: Array.isArray(video.tags) ? [...video.tags] : []
        })

        return sourceToVideo(source)
      }

      const entry = normalizeLocalEntry({
        ...video,
        id: crypto.randomUUID(),
        tags: Array.isArray(video.tags) ? video.tags : [],
        createdAt: Date.now(),
        lastUsedAt: null,
        localFilePath: null,
        localFileMatchType: null
      })

      localVideos.value.unshift(entry)
      saveStore()
      return entry
    }

    function updateVideo(updatedVideo) {
      const current = findVideoById(updatedVideo.id)

      if (!current) {
        return
      }

      if (current.sourceId) {
        const source = sourcesStore.getSource(current.sourceId)

        if (source) {
          sourcesStore.updateSource(
            applyVideoPatchToSource(source, updatedVideo)
          )
        }
      }

      const localIndex = findLocalIndex(current)

      if (localIndex >= 0) {
        localVideos.value[localIndex] = normalizeLocalEntry({
          ...localVideos.value[localIndex],
          ...updatedVideo
        })
        saveStore()
      } else if (!current.sourceId) {
        return
      }
    }

    function setVideoRating(id, rating) {
      const video = findVideoById(id)

      if (!video) {
        return
      }

      const nextRating = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)))
      updateVideo({...video, rating: nextRating})
    }

    function deleteVideo(id) {
      const video = findVideoById(id)

      if (!video) {
        return
      }

      if (video.sourceId) {
        sourcesStore.deleteSource(video.sourceId)
      }

      const youtubeId = String(video.youtubeId || '').trim().toLowerCase()

      localVideos.value = localVideos.value.filter(entry =>
        entry.id !== id &&
        !(youtubeId && String(entry.youtubeId || '').trim().toLowerCase() === youtubeId)
      )

      pendingLegacyVideos.value = pendingLegacyVideos.value.filter(
        entry => entry.id !== id
      )

      playlists.value = playlists.value.map(playlist => ({
        ...playlist,
        videoIds: playlist.videoIds.filter(videoId => videoId !== id)
      }))

      saveStore()
    }

    // endregion VIDEOS


    // region LOCAL FILES

    const availableLocalPaths = ref(new Set())
    const directoryPermissionGranted = ref(false)

    function setLocalFile(
      id,
      path,
      matchType = 'automatic'
    ) {
      const video = findVideoById(id)

      if (!video) {
        return
      }

      const changed = writeLocalBinding(video, path, matchType)

      if (changed) {
        saveStore()
        void (async () => {
          try {
            const handle = await getFileHandleForVideo(video)
            if (!handle) {
              return
            }

            const fileName = normalizeLocalPath(path).split('/').pop()
            const result = await readHandleFileRating(handle, fileName, 'video', {scan: true})
            setVideoLocalFileRating(video.id, result.rating, result.status)
          } catch (error) {
            console.warn('Datei-Rating des lokalen Videos nicht lesbar:', error)
          }
        })()
      }

      refreshLocalAvailability().catch(() => {})
    }

    function clearLocalFile(id) {
      const video = findVideoById(id)

      if (!video) {
        return
      }

      const index = findLocalIndex(video)

      if (index >= 0) {
        const entry = localVideos.value[index]

        if (entry.youtubeId) {
          localVideos.value.splice(index, 1)
        } else {
          localVideos.value[index] = normalizeLocalEntry({
            ...entry,
            localFilePath: null,
            localFileMatchType: null,
            fileRating: 0,
            fileRatingStatus: 'none',
            metaVersion: 0
          })
        }
      }

      saveStore()
      refreshLocalAvailability().catch(() => {})
    }

    async function refreshLocalAvailability(providedHandle = null) {
      if (!localFiles.supported) {
        availableLocalPaths.value = new Set()
        directoryPermissionGranted.value = false
        return false
      }

      try {
        await localFiles.init()

        const directoryHandle = providedHandle || localFiles.videoHandle

        if (!directoryHandle) {
          availableLocalPaths.value = new Set()
          directoryPermissionGranted.value = false
          return false
        }

        const hasPermission = await localFiles.refreshPermission('video')
        directoryPermissionGranted.value = hasPermission

        if (!hasPermission) {
          availableLocalPaths.value = new Set()
          return false
        }

        const paths = [
          ...new Set(
            [...localVideos.value, ...pendingLegacyVideos.value]
              .map(video => video.localFilePath)
              .filter(Boolean)
          )
        ]

        const verified = new Set()
        for (const path of paths) {
          try {
            const fileHandle = await fileSystemService.findFile(directoryHandle, path)
            if (fileHandle) {
              verified.add(path)
            }
          } catch (err) {
            console.warn('Local file verification failed for path:', path, err)
          }
        }

        availableLocalPaths.value = verified
        return true
      } catch (error) {
        console.error('Failed to refresh local availability:', error)
        availableLocalPaths.value = new Set()
        directoryPermissionGranted.value = false
        return false
      }
    }

    function isLocalVideoAvailable(video) {
      if (!video || !video.localFilePath) {
        return false
      }
      if (!directoryPermissionGranted.value) {
        return false
      }
      return availableLocalPaths.value.has(video.localFilePath)
    }

    /**
     * Liefert das File-Handle zum lokalen Video. `request: true` ist nur
     * aus einer User-Geste (Schreib-Aktion) erlaubt und erneuert die
     * Schreibberechtigung; sonst wird nur der aktuelle Stand geprüft.
     */
    async function getFileHandleForVideo(videoOrId, {request = false} = {}) {
      const video = typeof videoOrId === 'string'
        ? findVideoById(videoOrId)
        : videoOrId
      const path = normalizeLocalPath(video?.localFilePath)

      if (!path) {
        return null
      }

      try {
        await localFiles.init()

        const directoryHandle = localFiles.videoHandle
        if (!directoryHandle) {
          return null
        }

        const granted = request
          ? await fileSystemService
            .ensurePermission(directoryHandle, {mode: 'readwrite'})
            .catch(() => false)
          : await localFiles.refreshPermission('video')

        if (!granted) {
          return null
        }

        return await fileSystemService.findFile(directoryHandle, path)
      } catch (error) {
        console.warn('Lokales Video-Handle nicht auflösbar:', error)
        return null
      }
    }

    /**
     * Übernimmt ein gelesenes/geschriebenes Datei-Rating. Nur bei brauchbarem
     * Status (`ok`/`none`/`unsupported`) wird `metaVersion` hochgesetzt; bei
     * `error` bleiben altes `fileRating` und `metaVersion` stehen, damit der
     * nächste Sync/Öffnen erneut liest.
     */
    function setVideoLocalFileRating(videoId, rating, status = null) {
      const video = findVideoById(videoId)
      if (!video) {
        return false
      }

      const index = findLocalIndex(video)
      if (index < 0) {
        return false
      }

      const existing = localVideos.value[index]
      const nextStatus = status === null
        ? normalizeFileRatingStatus(existing.fileRatingStatus)
        : normalizeFileRatingStatus(status)
      const failed = nextStatus === FILE_RATING_STATUS.error

      localVideos.value[index] = normalizeLocalEntry({
        ...existing,
        fileRating: failed
          ? normalizeHygRating(existing.fileRating)
          : normalizeHygRating(rating),
        fileRatingStatus: nextStatus,
        metaVersion: failed
          ? Number(existing.metaVersion) || 0
          : VIDEO_METADATA_VERSION
      })

      saveStore()
      return true
    }

    /**
     * Schreibt die HGC-Bewertung explizit in die lokale Videodatei
     * (MP4/MOV; 0 entfernt das native Rating). Aktualisiert danach
     * `fileRating`/`fileRatingStatus` aus dem verifizierten Re-Read.
     */
    async function writeVideoFileRating(videoOrId, rating) {
      const video = typeof videoOrId === 'string'
        ? findVideoById(videoOrId)
        : findVideoById(videoOrId?.id) || videoOrId

      if (!video) {
        return {ok: false, reason: 'missing'}
      }

      const localPath = normalizeLocalPath(video.localFilePath)
      if (!localPath) {
        return {ok: false, reason: 'no-local'}
      }

      const fileName = localPath.split('/').pop()
      const handle = await getFileHandleForVideo(video, {request: true})

      if (!handle) {
        // Kein Handle (fehlende Berechtigung/Datei): Status sichtbar machen,
        // metaVersion bleibt für einen späteren Leseversuch unverändert.
        setVideoLocalFileRating(video.id, video.fileRating || 0, 'error')
        return {ok: false, reason: 'missing'}
      }

      const result = await writeFileRating(handle, rating, {
        fileName,
        kind: 'video',
        queueKey: localPath
      })

      if (result.ok) {
        setVideoLocalFileRating(
          video.id,
          result.rating,
          result.status || (result.rating > 0 ? 'ok' : 'none')
        )
      } else if (result.reason === 'unsupported') {
        // Format nicht schreib-/lesbar: final, kein erneuter Leseversuch.
        setVideoLocalFileRating(video.id, video.fileRating || 0, 'unsupported')
      } else {
        setVideoLocalFileRating(video.id, video.fileRating || 0, 'error')
      }

      return result
    }

    async function readPendingLocalRatings(videoFiles) {
      const handleByPath = new Map()

      for (const file of Array.isArray(videoFiles) ? videoFiles : []) {
        const key = normalizeLocalPath(file?.path)
        if (key && file?.handle) {
          handleByPath.set(key, file)
        }
      }

      if (!handleByPath.size) {
        return false
      }

      const targets = []

      for (const entry of localVideos.value) {
        if (
          !entry?.localFilePath ||
          (entry.metaVersion || 0) >= VIDEO_METADATA_VERSION
        ) {
          continue
        }

        const file = handleByPath.get(normalizeLocalPath(entry.localFilePath))
        if (file) {
          targets.push({entryId: entry.id, file})
        }
      }

      if (!targets.length) {
        return false
      }

      const cache = new Map()
      let changed = false

      function readOne(target) {
        const key = normalizeLocalPath(target.file.path)
        if (!cache.has(key)) {
          cache.set(
            key,
            readHandleFileRating(target.file.handle, target.file.name, 'video', {scan: true})
              .catch(() => ({rating: 0, status: 'error'}))
          )
        }

        return cache.get(key)
      }

      const jobs = targets.map(target => {
        const path = normalizeLocalPath(target.file.path)
        const folderPath = deriveVideoFolderPath(path)

        const handle = libraryLoadingService.enqueue({
          owner: VIDEO_METADATA_OWNER,
          kind: 'video-rating',
          key: path,
          scope: `${VIDEO_META_SCOPE_PREFIX}${folderPath ? `${folderPath}/` : ''}`,
          priority: LOAD_PRIORITY.idle,
          run: () => readOne(target)
        })

        return handle.promise.then(result => {
          if (result === undefined) {
            return
          }

          const current = localVideos.value.find(item => item.id === target.entryId)

          if (!current) {
            return
          }

          const status = normalizeFileRatingStatus(result?.status)

          if (status === FILE_RATING_STATUS.error) {
            // Fehler: altes fileRating behalten, metaVersion unverändert,
            // damit der nächste Sync/Öffnen erneut liest.
            current.fileRatingStatus = status
            changed = true
            return
          }

          current.fileRating = normalizeHygRating(result?.rating)
          current.fileRatingStatus = status
          current.metaVersion = VIDEO_METADATA_VERSION
          changed = true
        })
      })

      await Promise.all(jobs)

      if (changed) {
        await saveStore({silent: true})
      }

      return changed
    }

    function queuePendingLocalRatings(videoFiles) {
      if (ratingReadRun) {
        return ratingReadRun
      }

      ratingReadRun = readPendingLocalRatings(videoFiles)
        .catch(error => {
          console.warn('Video-Datei-Bewertungen konnten nicht gelesen werden:', error)
          return false
        })
        .finally(() => {
          ratingReadRun = null
        })

      return ratingReadRun
    }

    async function autoMatchLocalFiles(providedHandle = null) {
      if (!localFiles.supported) {
        availableLocalPaths.value = new Set()
        directoryPermissionGranted.value = false
        return false
      }

      try {
        await localFiles.init()

        const directoryHandle = providedHandle || localFiles.videoHandle

        if (!directoryHandle) {
          availableLocalPaths.value = new Set()
          directoryPermissionGranted.value = false
          return false
        }

        const hasPermission = await localFiles.refreshPermission('video')
        directoryPermissionGranted.value = hasPermission

        if (!hasPermission) {
          availableLocalPaths.value = new Set()
          return false
        }

        const videoFiles = await getVideoFiles(directoryHandle)
        if (!videoFiles || videoFiles.length === 0) {
          availableLocalPaths.value = new Set()
          return false
        }

        const existingLocalPaths = new Set(
          localVideos.value
            .map(entry => normalizeLocalPath(entry.localFilePath))
            .filter(Boolean)
        )
        const matchedPaths = new Set()
        let changed = false

        for (const video of videos.value) {
          if (video.localFileMatchType === 'manual' || !video.youtubeId) {
            continue
          }

          const match = videoFiles
            .map(localFile => matchVideoToLocalFile(video, localFile))
            .filter(Boolean)
            .reduce(
              (best, current) =>
                !best || current.score > best.score ? current : best,
              null
            )

          if (match && match.score >= 80) {
            const matchedPath = normalizeLocalPath(match.file.path)
            matchedPaths.add(matchedPath)

            if (writeLocalBinding(video, match.file.path, 'automatic')) {
              changed = true
            }

            // Falls dieselbe Datei vorher als lokaler Einzeleintrag stand,
            // durch die Bibliotheks-Zuordnung ersetzen (kein Doppel-Eintrag).
            const duplicateIndex = localVideos.value.findIndex(entry =>
              !entry.youtubeId &&
              normalizeLocalPath(entry.localFilePath) === matchedPath
            )

            if (duplicateIndex >= 0) {
              localVideos.value.splice(duplicateIndex, 1)
              changed = true
            }
          }
        }

        // Nicht gematchte Dateien trotzdem als lokale Videos aufnehmen,
        // damit der FSA-Ordner vollständig im lokalen Baum auftaucht.
        for (const file of videoFiles) {
          const filePath = normalizeLocalPath(file.path)

          if (!filePath || matchedPaths.has(filePath) || existingLocalPaths.has(filePath)) {
            continue
          }

          existingLocalPaths.add(filePath)
          localVideos.value.push(normalizeLocalEntry({
            id: crypto.randomUUID(),
            name: file.name.replace(/\.[^.]+$/, ''),
            localFilePath: file.path,
            localFileMatchType: 'automatic',
            category: 'Mixed',
            type: 'video',
            tags: [],
            duration: null,
            description: '',
            createdAt: Date.now(),
            lastUsedAt: null,
            rating: 0,
            fileRating: 0,
            fileRatingStatus: 'none',
            metaVersion: 0
          }))
          changed = true
        }

        if (changed) {
          saveStore()
        }

        // Native Ratings nur für neue/ungelesene lokale Dateien (metaVersion).
        void queuePendingLocalRatings(videoFiles)

        await refreshLocalAvailability(directoryHandle)

        return true
      } catch (error) {
        console.error('Failed to auto-match local files:', error)
        availableLocalPaths.value = new Set()
        directoryPermissionGranted.value = false
        return false
      }
    }

    // endregion LOCAL FILES


    // region USAGE

    function markVideoAsUsed(id) {
      const video = findVideoById(id)

      if (!video) {
        return
      }

      if (video.sourceId) {
        sourcesStore.markSourceUsed(video.sourceId)
        return
      }

      const index = findLocalIndex(video)

      if (index >= 0) {
        localVideos.value[index] = {
          ...localVideos.value[index],
          lastUsedAt: Date.now()
        }
        saveStore()
      }
    }

    // endregion USAGE


    // region INITIALIZATION

    async function initializeStore() {
      await loadStore()
      await autoMatchLocalFiles().catch(() => {})
    }

    initializeStore().catch(() => {})

    if (typeof window !== 'undefined') {
      window.addEventListener('focus', () => {
        refreshLocalAvailability().catch(() => {})
      })
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          refreshLocalAvailability().catch(() => {})
        }
      })
    }

    // endregion INITIALIZATION


    // region WATCHERS

    watch(
      () => localFiles.revision,
      () => {
        if (localFiles.videoConnected) {
          autoMatchLocalFiles().catch(() => {})
        } else {
          availableLocalPaths.value = new Set()
          directoryPermissionGranted.value = false
        }
      }
    )

    // endregion WATCHERS


    // region PUBLIC API

    function createPlaylist(name = 'Neue Playlist') {
      const playlist = {
        id: crypto.randomUUID(),
        name: String(name || 'Neue Playlist').trim() || 'Neue Playlist',
        videoIds: []
      }

      playlists.value = [...playlists.value, playlist]
      saveStore()

      return playlist
    }

    function renamePlaylist(id, name) {
      playlists.value = playlists.value.map(playlist =>
        playlist.id === id
          ? {...playlist, name: String(name || '').trim() || playlist.name}
          : playlist
      )
      saveStore()
    }

    function deletePlaylist(id) {
      playlists.value = playlists.value.filter(playlist => playlist.id !== id)
      saveStore()
    }

    function toggleVideoInPlaylist(playlistId, videoId) {
      playlists.value = playlists.value.map(playlist => {
        if (playlist.id !== playlistId) {
          return playlist
        }

        const hasVideo = playlist.videoIds.includes(videoId)

        return {
          ...playlist,
          videoIds: hasVideo
            ? playlist.videoIds.filter(id => id !== videoId)
            : [...playlist.videoIds, videoId]
        }
      })
      saveStore()
    }

    return {
      videos,
      playlists,
      selectedType,
      durationRange,
      selectedCategory,
      selectedSort,
      localVideosOnly,
      sortDirection,
      isLoaded,

      loadStore,
      saveStore,
      resetStore,

      initializeSeedVideos,

      setSelectedType,
      setDurationRange,
      setSelectedCategory,
      setSelectedSort,
      setLocalVideosOnly,
      setSortDirection,

      addVideo,
      updateVideo,
      setVideoRating,
      deleteVideo,
      createPlaylist,
      renamePlaylist,
      deletePlaylist,
      toggleVideoInPlaylist,

      availableLocalPaths,
      directoryPermissionGranted,
      setLocalFile,
      clearLocalFile,
      refreshLocalAvailability,
      isLocalVideoAvailable,
      autoMatchLocalFiles,
      getFileHandleForVideo,
      setVideoLocalFileRating,
      writeVideoFileRating,
      queuePendingLocalRatings,

      markVideoAsUsed
    }

    // endregion PUBLIC API
  }
)
