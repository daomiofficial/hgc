import { defineStore } from 'pinia'
import { dataVideoLibrary } from '@/data/workout/dataVideoLibrary'

const STORAGE_KEY = 'hgc-video-library'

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
              selectedType: 'ALL',
              selectedCategory: 'ALL',
              selectedSort: 'Recently added'
            }
          }

          return {
            videos: state.videos ?? [],
            selectedType: state.selectedType ?? 'ALL',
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
        id: crypto.randomUUID(),
        createdAt: Date.now(),
        lastUsedAt: null
      }))

      return {
        videos,
        selectedType: 'ALL',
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

      setSelectedType(type) {
        this.selectedType = type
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
          lastUsedAt: null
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
