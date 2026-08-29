import { defineStore } from 'pinia'
import { dataVideoLibrary } from '@/data/workout/dataVideoLibrary'

export const useStoreVideoLibrary = defineStore('storeVideoLibrary', {
  state: () => ({
    videos: [...dataVideoLibrary]
  }),

  actions: {
    addVideo(video) {
      this.videos.push({
        ...video,
        id: crypto.randomUUID()
      })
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
      }
    },

    deleteVideo(id) {
      this.videos = this.videos.filter(
        video => video.id !== id
      )
    }
  }
})
