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

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {getSessionEmail} from '@/services/sync/syncService'

export const useStoreWorkouts = defineStore(
  'storeWorkouts',
  () => {

    // region STATE

    const workouts = ref([])

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const stored = await storageService.load(STORAGE_KEYS.workouts)

      if (!stored) {
        return
      }

      workouts.value = stored
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.workouts, workouts.value)
    }

    function resetStore() {
      workouts.value = []

      saveStore()
    }

    // endregion FUNCTIONS


    // region WORKOUTS

    async function initializeSeedWorkouts() {
      const stored = await storageService.load(STORAGE_KEYS.workouts)

      if (stored !== null) {
        return
      }

      // Mit angemeldetem Sync-Konto kommen die Templates vom Server.
      // Würden wir hier Seed-Daten anlegen, hätten beim ersten Sync
      // beide Seiten Daten → Erst-Sync-Dialog statt automatischem Pull.
      const syncEmail = await getSessionEmail()

      if (syncEmail) {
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

      await saveStore()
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
