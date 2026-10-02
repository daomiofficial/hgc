import {defineStore} from 'pinia'
import {dataVideoLibrary} from '@/data/workout/dataVideoLibrary'
import {parseDuration} from '@/utils/timeUtils'

const STORAGE_KEY = 'hgc-video-library'

const selectedTypePreset = ['short', 'video']

export const useStoreVideoLibrary = defineStore(
  'storeVideoLibrary',
  {
    state: () => {
      const saved = localStorage.getItem(STORAGE_KEY)

      if (saved) {
        try {
          const state = JSON.parse(saved)

          // Backwards compatibility:
          // Previously localStorage contained only the video array.
          if (Array.isArray(state)) {
            return {
              videos: state,
              selectedType: [...selectedTypePreset],
              selectedCategory: 'ALL',
              selectedSort: 'Recently added'
            }
          }

          // save selected types (if undefined = save preset)
          let selectedType = state.selectedType ?? [...selectedTypePreset]

          // Backwards compatibility:
          // Convert the previous single type value into an array.
          if (!Array.isArray(selectedType)) {
            if (!selectedType || selectedType === 'ALL') {
              selectedType = []
            } else {
              selectedType = [selectedType]
            }
          }

          return {
            videos: state.videos ?? [],
            selectedType,
            selectedCategory: state.selectedCategory ?? 'ALL',
            selectedSort: state.selectedSort ?? 'Recently added'
          }
        } catch (error) {
          console.error(
            'Failed to load video library:',
            error
          )
        }
      }

      const videos = dataVideoLibrary.map(video => ({
        ...video,
        duration: parseDuration(video.duration),
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        lastUsedAt: null,
        localFilePath: null,
        localFileMatchType: null
      }))

      return {
        videos,
        selectedType: [...selectedTypePreset],
        selectedCategory: 'ALL',
        selectedSort: 'Recently added'
      }
    },

    actions: {
      saveToStorage() {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            videos: this.videos,
            selectedType: this.selectedType,
            selectedCategory: this.selectedCategory,
            selectedSort: this.selectedSort
          })
        )
      },

      // Sets the selected video types.
      setSelectedType(types) {
        this.selectedType = Array.isArray(types)
          ? types
          : []

        this.saveToStorage()
      },

      setSelectedCategory(category) {
        this.selectedCategory = category
        this.saveToStorage()
      },

      setSelectedSort(sort) {
        this.selectedSort = sort
        this.saveToStorage()
      },

      addVideo(video) {
        this.videos.unshift({
          ...video,
          id: crypto.randomUUID(),
          createdAt: Date.now(),
          lastUsedAt: null,
          localFilePath: null,
          localFileMatchType: null
        })

        this.saveToStorage()
      },

      updateVideo(updatedVideo) {
        const index = this.videos.findIndex(
          video => video.id === updatedVideo.id
        )

        if (index !== -1) {
          this.videos[index] = {
            ...this.videos[index],
            ...updatedVideo
          }

          this.saveToStorage()
        }
      },

      // Assigns a local file to a library video.
      setLocalFile(id, path, matchType = 'automatic') {
        const video = this.videos.find(
          video => video.id === id
        )

        if (!video) {
          return
        }

        video.localFilePath = path
        video.localFileMatchType = matchType

        this.saveToStorage()
      },

      // Removes the local file assignment from a library video.
      clearLocalFile(id) {
        const video = this.videos.find(
          video => video.id === id
        )

        if (!video) {
          return
        }

        video.localFilePath = null
        video.localFileMatchType = null

        this.saveToStorage()
      },

      deleteVideo(id) {
        this.videos = this.videos.filter(
          video => video.id !== id
        )

        this.saveToStorage()
      },

      markVideoAsUsed(id) {
        const video = this.videos.find(
          video => video.id === id
        )

        if (video) {
          video.lastUsedAt = Date.now()
          this.saveToStorage()
        }
      },

      clearLibrary() {
        this.videos = []

        this.saveToStorage()
      }
    }
  }
)
