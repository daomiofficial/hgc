import { defineStore } from 'pinia'
import { dataWorkouts } from '@/data/workout/dataWorkouts'

// TODO: alter key
const STORAGE_KEY = 'hgc-workout-templates'

export const useStoreWorkouts = defineStore(
  'storeWorkouts',
  {
    state: () => ({
      workouts: JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '[]'
      )
    }),

    actions: {
      saveToStorage() {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(this.workouts)
        )
      },

      initializeSeedWorkouts() {
        if (localStorage.getItem(STORAGE_KEY) !== null) {
          return
        }

        this.workouts = dataWorkouts.map(workout => ({
          ...workout,
          id: crypto.randomUUID(),
          playlist: workout.playlist.map(video => ({
            ...video,
            id: crypto.randomUUID()
          }))
        }))

        this.saveToStorage()
      },

      addWorkout(workout) {
        const newWorkout = {
          ...workout,
          id: crypto.randomUUID(),
          playlist: workout.playlist.map(video => ({
            ...video,
            id: crypto.randomUUID()
          }))
        }

        this.workouts.push(newWorkout)

        this.saveToStorage()

        return newWorkout
      },

      duplicateWorkout(workout) {
        this.workouts.push({
          ...workout,
          id: crypto.randomUUID(),
          playlist: workout.playlist.map(video => ({
            ...video,
            id: crypto.randomUUID()
          }))
        })

        this.saveToStorage()
      },

      updateWorkout(updatedWorkout) {
        const index = this.workouts.findIndex(
          workout => workout.id === updatedWorkout.id
        )

        if (index !== -1) {
          this.workouts[index] = {
            ...this.workouts[index],
            ...updatedWorkout
          }

          this.saveToStorage()
        }
      },

      getWorkout(id) {
        return this.workouts.find(
          workout => workout.id === id
        )
      },

      deleteWorkout(id) {
        this.workouts = this.workouts.filter(
          workout => workout.id !== id
        )

        this.saveToStorage()
      },

      clearWorkouts() {
        this.workouts = []

        this.saveToStorage()
      }
    }
  }
)
