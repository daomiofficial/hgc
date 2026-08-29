import { defineStore } from 'pinia'

const STORAGE_KEY = 'workoutBuilder'

export const useStoreWorkoutBuilder = defineStore(
  'storeWorkoutBuilder',
  {
    state: () => {
      const saved = localStorage.getItem(STORAGE_KEY)

      if (saved) {
        try {
          return JSON.parse(saved)
        } catch (error) {
          console.error('Failed to load workout builder:', error)
        }
      }

      return {
        workoutId: null,
        workoutName: '',
        playlist: []
      }
    },

    actions: {
      saveToStorage() {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            workoutId: this.workoutId,
            workoutName: this.workoutName,
            playlist: this.playlist
          })
        )
      },

      setWorkoutId(id) {
        this.workoutId = id
        this.saveToStorage()
      },

      setWorkoutName(name) {
        this.workoutName = name
        this.saveToStorage()
      },

      setPlaylist(playlist) {
        this.playlist = playlist
        this.saveToStorage()
      },

      addVideo(video) {
        this.playlist.push({
          ...video,
          id: crypto.randomUUID()
        })

        this.saveToStorage()
      },

      updateVideo(id, changes) {
        const video = this.playlist.find(
          video => video.id === id
        )

        if (video) {
          Object.assign(video, changes)
          this.saveToStorage()
        }
      },

      removeVideo(id) {
        this.playlist = this.playlist.filter(
          video => video.id !== id
        )

        this.saveToStorage()
      },

      clearPlaylist() {
        this.playlist = []
        this.saveToStorage()
      },

      reorderPlaylist(playlist) {
        this.playlist = playlist
        this.saveToStorage()
      },

      newWorkout() {
        this.workoutId = null
        this.workoutName = ''
        this.playlist = []

        this.saveToStorage()
      }
    }
  }
)
