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
          return {
            videos: JSON.parse(saved)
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
        id: crypto.randomUUID()
      }))

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(videos)
      )

      return {
        videos
      }
    },

    actions: {
      saveToStorage() {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(this.videos)
        )
      },

      addVideo(video) {
        this.videos.push({
          ...video,
          id: crypto.randomUUID()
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

      clearLibrary() {
        this.videos = []

        this.saveToStorage()
      }
    }
  }
)
