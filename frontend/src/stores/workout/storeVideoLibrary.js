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

const selectedTypePreset = ['short', 'video']

export const useStoreVideoLibrary = defineStore(
  'storeVideoLibrary',
  () => {

    // region STATE

    const videos = ref([])
    const selectedType = ref([...selectedTypePreset])
    const selectedCategory = ref('ALL')
    const selectedSort = ref('Recently added')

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
          selectedCategory.value = 'ALL'
          selectedSort.value = 'Recently added'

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
          state.selectedCategory ?? 'ALL'
        selectedSort.value =
          state.selectedSort ?? 'Recently added'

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
          selectedCategory:
            selectedCategory.value,
          selectedSort: selectedSort.value
        })
      )
    }

    function resetStore() {
      videos.value = []
      selectedType.value = [...selectedTypePreset]
      selectedCategory.value = 'ALL'
      selectedSort.value = 'Recently added'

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

    function setSelectedCategory(category) {
      selectedCategory.value = category
      saveStore()
    }

    function setSelectedSort(sort) {
      selectedSort.value = sort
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
      selectedCategory,
      selectedSort,

      loadStore,
      saveStore,
      resetStore,

      initializeSeedVideos,

      setSelectedType,
      setSelectedCategory,
      setSelectedSort,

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
