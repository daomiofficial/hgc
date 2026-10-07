/**
 * -------------------------------------------------------------------------
 * Workout Store
 *
 * Beschreibung:
 * Verwaltet die gespeicherten Workouts.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - workout CRUD
 * - seed initialization
 *
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from "vue";

import {dataWorkouts} from '@/data/workout/dataWorkouts'
import {parseDuration} from '@/utils/timeUtils'

const STORAGE_KEY = 'hgc-workouts'

export const useStoreWorkouts = defineStore(
  'storeWorkouts',
  () => {

    // region STATE

    const workouts = ref([])

    // endregion STATE


    // region FUNCTIONS

    function loadStore() {
      const stored = localStorage.getItem(STORAGE_KEY)

      if (!stored) {
        return
      }

      try {
        workouts.value = JSON.parse(stored)
      } catch (error) {
        console.error(
          'Failed to load workouts:',
          error
        )
      }
    }

    function saveStore() {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(workouts.value)
      )
    }

    function resetStore() {
      workouts.value = []

      saveStore()
    }

    // endregion FUNCTIONS


    // region WORKOUTS

    function initializeSeedWorkouts() {
      if (localStorage.getItem(STORAGE_KEY) !== null) {
        return
      }

      workouts.value = dataWorkouts.map(
        workout => ({
          ...workout,
          id: crypto.randomUUID(),
          playlist: workout.playlist.map(
            video => ({
              ...video,
              id: crypto.randomUUID(),
              duration: parseDuration(video.duration)
            })
          )
        })
      )

      saveStore()
    }

    function addWorkout(workout) {
      const newWorkout = {
        ...workout,
        id: crypto.randomUUID(),
        playlist: workout.playlist.map(
          video => ({
            ...video,
            id: crypto.randomUUID()
          })
        )
      }

      workouts.value.push(newWorkout)

      saveStore()

      return newWorkout
    }

    function duplicateWorkout(workout) {
      const duplicatedWorkout = {
        ...workout,
        id: crypto.randomUUID(),
        playlist: workout.playlist.map(
          video => ({
            ...video,
            id: crypto.randomUUID()
          })
        )
      }

      workouts.value.push(duplicatedWorkout)

      saveStore()
    }

    function updateWorkout(updatedWorkout) {
      const index = workouts.value.findIndex(
        workout =>
          workout.id === updatedWorkout.id
      )

      if (index === -1) {
        return
      }

      workouts.value[index] = {
        ...workouts.value[index],
        ...updatedWorkout
      }

      saveStore()
    }

    function getWorkout(id) {
      return workouts.value.find(
        workout => workout.id === id
      )
    }

    function deleteWorkout(id) {
      workouts.value = workouts.value.filter(
        workout => workout.id !== id
      )

      saveStore()
    }

    // endregion WORKOUTS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      workouts,

      loadStore,
      saveStore,
      resetStore,

      initializeSeedWorkouts,

      addWorkout,
      duplicateWorkout,
      updateWorkout,
      getWorkout,
      deleteWorkout
    }

    // endregion PUBLIC API
  }
)
