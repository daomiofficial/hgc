import {defineStore} from 'pinia'

const STORAGE_KEY = 'workoutBuilder'

export const useStoreWorkoutBuilder = defineStore(
  'storeWorkoutBuilder',
  {
    state: () => {
      const saved = localStorage.getItem(STORAGE_KEY)

      if (saved) {
        try {
          const state = JSON.parse(saved)

          return {
            workoutId: state.workoutId ?? null,
            workoutName: state.workoutName ?? '',
            playlist: state.playlist ?? [],
            savedSnapshot: state.savedSnapshot ?? null
          }
        } catch (error) {
          console.error('Failed to load workout builder:', error)
        }
      }

      return {
        workoutId: null,
        workoutName: '',
        playlist: [],
        savedSnapshot: null
      }
    },

    getters: {
      hasUnsavedChanges: (state) => {
        const currentState = {
          workoutId: state.workoutId,
          workoutName: state.workoutName,
          playlist: state.playlist
        }

        return JSON.stringify(currentState) !== state.savedSnapshot
      }
    },

    actions: {
      saveToStorage() {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({
            workoutId: this.workoutId,
            workoutName: this.workoutName,
            playlist: this.playlist,
            savedSnapshot: this.savedSnapshot
          })
        )
      },

      /**
       * Create and persist a snapshot of the current workout state.
       */
      createSnapshot() {
        const currentState = {
          workoutId: this.workoutId,
          workoutName: this.workoutName,
          playlist: this.playlist
        }

        this.savedSnapshot = JSON.stringify(currentState)
        this.saveToStorage()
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

        this.createSnapshot()
      },

      removeVideoProperty(id, property) {
        const video = this.playlist.find(
          video => video.id === id
        )

        if (video) {
          delete video[property]
          this.saveToStorage()
        }
      }
    }
  }
)
