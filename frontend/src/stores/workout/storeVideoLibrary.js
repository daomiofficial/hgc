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
import {ref} from 'vue'

import {dataVideoLibrary} from '@/data/workout/dataVideoLibrary'
import {parseDuration} from '@/utils/timeUtils'

const STORAGE_KEY = 'hgc-video-library'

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

export const useStoreVideoLibrary = defineStore(
  'storeVideoLibrary',
  () => {

    // region STATE

    const videos = ref([])
    const selectedType = ref([...selectedTypePreset])
    const durationRange = ref({
      ...selectedDurationRangePreset
    })
    const selectedCategory = ref(selectedCategoryPreset)
    const selectedSort = ref(selectedSortOptionPreset)
    const sortDirection = ref(selectedSortDirectionPreset)

    // endregion STATE


    // region FUNCTIONS

    function loadStore() {
      const saved = localStorage.getItem(STORAGE_KEY)

      if (!saved) {
        initializeSeedVideos()
        return
      }

      try {
        const state = JSON.parse(saved)

        // Backwards compatibility:
        // Previously localStorage contained only the video array.
        if (Array.isArray(state)) {
          videos.value = state
          selectedType.value = [...selectedTypePreset]
          durationRange.value = { ...selectedDurationRangePreset }
          selectedCategory.value = selectedCategoryPreset
          selectedSort.value = selectedSortOptionPreset
          sortDirection.value = selectedSortDirectionPreset

          saveStore()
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

        videos.value = state.videos ?? []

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

        sortDirection.value =
          state.sortDirection ?? selectedSortDirectionPreset

        saveStore()
      } catch (error) {
        console.error(
          'Failed to load video library:',
          error
        )

        initializeSeedVideos()
      }
    }

    function saveStore() {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          videos: videos.value,
          selectedType: selectedType.value,
          durationRange: durationRange.value,
          selectedCategory:
            selectedCategory.value,
          selectedSort: selectedSort.value,
          sortDirection: sortDirection.value
        })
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

    function initializeSeedVideos() {
      videos.value = dataVideoLibrary.map(
        video => ({
          ...video,
          duration: parseDuration(video.duration),
          id: crypto.randomUUID(),
          createdAt: Date.now(),
          lastUsedAt: null,
          localFilePath: null,
          localFileMatchType: null
        })
      )

      saveStore()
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

    function setSortDirection(direction) {
      sortDirection.value = direction
      saveStore()
    }

    // endregion FILTER & SORT


    // region VIDEOS

    function addVideo(video) {
      videos.value.unshift({
        ...video,
        id: crypto.randomUUID(),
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

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      videos,
      selectedType,
      durationRange,
      selectedCategory,
      selectedSort,
      sortDirection,

      loadStore,
      saveStore,
      resetStore,

      initializeSeedVideos,

      setSelectedType,
      setDurationRange,
      setSelectedCategory,
      setSelectedSort,
      setSortDirection,

      addVideo,
      updateVideo,
      deleteVideo,

      setLocalFile,
      clearLocalFile,

      markVideoAsUsed
    }

    // endregion PUBLIC API
  }
)
