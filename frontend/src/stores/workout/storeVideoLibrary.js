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
import {ref, watch} from 'vue'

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
import {matchVideoToLocalFile} from '@/utils/videoMatching'
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

// region PRESETS

const selectedTypePreset = ['short', 'video']
const selectedDurationRangePreset = {
  min: 0,
  max: 180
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

  for (const field of ['name', 'originalTitle', 'youtubeId', 'description', 'duration', 'category', 'type']) {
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

    // region STATE

    const videos = ref([])
    const selectedType = ref([...selectedTypePreset])
    const durationRange = ref({
      ...selectedDurationRangePreset
    })
    const selectedCategory = ref(selectedCategoryPreset)
    const selectedSort = ref(selectedSortOptionPreset)
    const localVideosOnly = ref(false)
    const sortDirection = ref(selectedSortDirectionPreset)

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.videoLibrary)

      if (!saved) {
        await initializeSeedVideos()
        return
      }

      try {
        const state = saved

        // Backwards compatibility:
        // Previously localStorage contained only the video array.
        if (Array.isArray(state)) {
          videos.value = mergeSeedVideos(state)
          selectedType.value = [...selectedTypePreset]
          durationRange.value = { ...selectedDurationRangePreset }
          selectedCategory.value = selectedCategoryPreset
          selectedSort.value = selectedSortOptionPreset
          sortDirection.value = selectedSortDirectionPreset

          applySeedUpdates()

          await saveStore()
          return
        }

        // Save selected types.
        let loadedSelectedType =
          state.selectedType ?? [...selectedTypePreset]

        // Backwards compatibility:
        // Convert the previous single type value into an array.
        if (!Array.isArray(loadedSelectedType)) {
          if (
            !loadedSelectedType ||
            loadedSelectedType === 'ALL'
          ) {
            loadedSelectedType = []
          } else {
            loadedSelectedType = [
              loadedSelectedType
            ]
          }
        }

        // Seeds nach Identität (youtubeId) mergen und Duplikate aus
        // früheren Seed-Versionen aufräumen.
        videos.value = mergeSeedVideos(state.videos ?? [])

        // Neue Seed-Tags in bestehende Library-Einträge übernehmen.
        // Bestehende Tags und sonstige Nutzeränderungen bleiben erhalten.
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

    async function saveStore() {
      await storageService.save(
        STORAGE_KEYS.videoLibrary,
        {
          videos: videos.value,
          selectedType: selectedType.value,
          durationRange: durationRange.value,
          selectedCategory: selectedCategory.value,
          selectedSort: selectedSort.value,
          localVideosOnly: localVideosOnly.value,
          sortDirection: sortDirection.value,
          seedVersion: DATA_VIDEO_LIBRARY_VERSION
        }
      )
    }

    function resetStore() {
      videos.value = [] // TODO: macht das Sinn? Alle videos löschen bei resetStore?
      selectedType.value = [...selectedTypePreset]
      durationRange.value = { ...selectedDurationRangePreset }
      selectedCategory.value = selectedCategoryPreset
      selectedSort.value = selectedSortOptionPreset
      sortDirection.value = selectedSortDirectionPreset

      saveStore()
    }

    /**
     * Merged fehlende Seeds in eine Library-Liste und räumt Duplikate
     * auf. Identität ist die youtubeId – nicht die `id`, die sich
     * zwischen Seed-Versionen geändert hat.
     */
    function mergeSeedVideos(list) {
      const videosList = Array.isArray(list) ? list : []
      const existing = new Set(
        videosList.map(videoIdentity).filter(Boolean)
      )

      const missingSeeds = []

      for (const seed of dataVideoLibrary) {
        const identity = videoIdentity(seed)

        if (!identity || existing.has(identity)) {
          continue
        }

        existing.add(identity)

        missingSeeds.push({
          ...seed,
          duration: parseDuration(seed.duration),
          tags: Array.isArray(seed.tags) ? seed.tags : [],
          createdAt: Date.now(),
          lastUsedAt: null,
          localFilePath: null,
          localFileMatchType: null
        })
      }

      return normalizeLibrary([...videosList, ...missingSeeds])
    }

    /**
     * Übernimmt neue Tags aus den Seed-Daten in bereits vorhandene
     * Library-Einträge. Vorhandene Tags bleiben stehen; Seed-Tags werden
     * nur ergänzt, wenn sie noch nicht vorhanden sind.
     *
     * Wird nur ausgeführt, wenn die gespeicherte Seed-Version älter ist
     * als DATA_VIDEO_LIBRARY_VERSION. Dadurch werden vom Nutzer später
     * entfernte Tags nicht bei jedem Laden wieder hinzugefügt.
     */
    function applySeedUpdates() {
      const seedVideosByIdentity = new Map(
        dataVideoLibrary
          .map(video => [videoIdentity(video), video])
          .filter(([identity]) => Boolean(identity))
      )

      videos.value = videos.value.map(video => {
        const seedVideo = seedVideosByIdentity.get(videoIdentity(video))
        const currentTags = Array.isArray(video.tags)
          ? video.tags
          : []

        if (!seedVideo) {
          return Array.isArray(video.tags)
            ? video
            : { ...video, tags: currentTags }
        }

        const knownTags = new Set(
          currentTags.map(tag => String(tag).toLowerCase())
        )

        const addedTags = (Array.isArray(seedVideo.tags) ? seedVideo.tags : [])
          .map(tag => String(tag ?? '').trim())
          .filter(tag => {
            if (!tag) {
              return false
            }

            const key = tag.toLowerCase()

            if (knownTags.has(key)) {
              return false
            }

            knownTags.add(key)
            return true
          })

        if (addedTags.length === 0 && Array.isArray(video.tags)) {
          return video
        }

        return {
          ...video,
          tags: [...currentTags, ...addedTags]
        }
      })
    }

    async function initializeSeedVideos() {
      videos.value = mergeSeedVideos([])

      await saveStore()
    }

    // endregion FUNCTIONS


    // region FILTER & SORT

    // Sets the selected video types.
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

      durationRange.value = { min, max }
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
      // Schutz gegen Duplikate: gleiche youtubeId = gleiches Video.
      const identity = videoIdentity(video)

      if (identity) {
        const existing = videos.value.find(
          entry => videoIdentity(entry) === identity
        )

        if (existing) {
          return existing
        }
      }

      videos.value.unshift({
        ...video,
        id: crypto.randomUUID(),
        tags: Array.isArray(video.tags) ? video.tags : [],
        createdAt: Date.now(),
        lastUsedAt: null,
        localFilePath: null,
        localFileMatchType: null
      })

      saveStore()
    }

    function updateVideo(updatedVideo) {
      const index = videos.value.findIndex(
        video => video.id === updatedVideo.id
      )

      if (index === -1) {
        return
      }

      videos.value[index] = {
        ...videos.value[index],
        ...updatedVideo
      }

      saveStore()
    }

    function deleteVideo(id) {
      videos.value = videos.value.filter(
        video => video.id !== id
      )

      saveStore()
    }

    // endregion VIDEOS


    // region LOCAL FILES

    const availableLocalPaths = ref(new Set())
    const directoryPermissionGranted = ref(false)

    // Assigns a local file to a library video.
    function setLocalFile(
      id,
      path,
      matchType = 'automatic'
    ) {
      const video = videos.value.find(
        video => video.id === id
      )

      if (!video) {
        return
      }

      video.localFilePath = path
      video.localFileMatchType = matchType

      saveStore()
      refreshLocalAvailability().catch(() => {})
    }

    // Removes the local file assignment from a library video.
    function clearLocalFile(id) {
      const video = videos.value.find(
        video => video.id === id
      )

      if (!video) {
        return
      }

      video.localFilePath = null
      video.localFileMatchType = null

      saveStore()
      refreshLocalAvailability().catch(() => {})
    }

    /**
     * Re-validates directory permissions and verifies existing local files.
     */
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
            videos.value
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

    /**
     * Checks if a video is currently available offline with verified local file access.
     */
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
     * Scans the connected local directory and automatically matches local files with library videos.
     * Can be called with a provided directory handle or will load the persisted handle.
     */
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

        let changed = false

        for (const video of videos.value) {
          // Manuelle Zuordnungen niemals überschreiben
          if (video.localFileMatchType === 'manual') {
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
            if (video.localFilePath !== match.file.path || video.localFileMatchType !== 'automatic') {
              video.localFilePath = match.file.path
              video.localFileMatchType = 'automatic'
              changed = true
            }
          }
        }

        if (changed) {
          saveStore()
        }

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
      const video = videos.value.find(
        video => video.id === id
      )

      if (!video) {
        return
      }

      video.lastUsedAt = Date.now()

      saveStore()
    }

    // endregion USAGE


    // region INITIALIZATION

    // loadStore ist async – das Auto-Matching darf erst danach laufen,
    // damit es mit den tatsächlich geladenen Videos arbeitet.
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

    // Zentraler Offline-Hub: nach Verbinden/Trennen die lokalen Pfade
    // neu prüfen, ohne dass die Seiten selbst Permissions anfragen.
    watch(
      () => localFiles.revision,
      () => {
        if (localFiles.videoConnected) {
          // Nach Verbinden/Neuverbinden den Ordner einmal abgleichen –
          // damit auch Skilltree/Workout Builder ohne Besuch der
          // Video-Library die lokalen Pfade kennen.
          autoMatchLocalFiles().catch(() => {})
        } else {
          availableLocalPaths.value = new Set()
          directoryPermissionGranted.value = false
        }
      }
    )

    // endregion WATCHERS


    // region PUBLIC API

    return {
      videos,
      selectedType,
      durationRange,
      selectedCategory,
      selectedSort,
      localVideosOnly,
      sortDirection,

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
      deleteVideo,

      availableLocalPaths,
      directoryPermissionGranted,
      setLocalFile,
      clearLocalFile,
      refreshLocalAvailability,
      isLocalVideoAvailable,
      autoMatchLocalFiles,

      markVideoAsUsed
    }

    // endregion PUBLIC API
  }
)
