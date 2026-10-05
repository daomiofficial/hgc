/**
 * -------------------------------------------------------------------------
 * WorkoutBuilder Store
 *
 * Beschreibung:
 * Verwaltet den aktuellen Bearbeitungszustand eines Workouts.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - workout editing
 * - playlist management
 * - snapshot management
 *
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {computed, ref} from 'vue'

const STORAGE_KEY = 'hgc-workout-builder'

export const useStoreWorkoutBuilder = defineStore(
  'storeWorkoutBuilder',
  () => {

    // region STATE

    const workoutId = ref(null)
    const workoutName = ref('')
    const playlist = ref([])
    const savedSnapshot = ref(null)

    // endregion STATE


    // region FUNCTIONS

    function loadStore() {
      const saved = localStorage.getItem(STORAGE_KEY)

      if (!saved) {
        return
      }

      try {
        const state = JSON.parse(saved)

        workoutId.value = state.workoutId ?? null
        workoutName.value = state.workoutName ?? ''
        playlist.value = state.playlist ?? []
        savedSnapshot.value = state.savedSnapshot ?? null
      } catch (error) {
        console.error(
          'Failed to load workout builder:',
          error
        )
      }
    }

    function saveStore() {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          workoutId: workoutId.value,
          workoutName: workoutName.value,
          playlist: playlist.value,
          savedSnapshot: savedSnapshot.value
        })
      )
    }

    function resetStore() {
      workoutId.value = null
      workoutName.value = ''
      playlist.value = []
      savedSnapshot.value = null

      saveStore()
    }

    const hasUnsavedChanges = computed(() => {
      const currentState = {
        workoutId: workoutId.value,
        workoutName: workoutName.value,
        playlist: playlist.value
      }

      return (
        JSON.stringify(currentState) !==
        savedSnapshot.value
      )
    })

    // endregion FUNCTIONS


    // region WORKOUT

    function setWorkoutId(id) {
      workoutId.value = id
      saveStore()
    }

    function setWorkoutName(name) {
      workoutName.value = name
      saveStore()
    }

    function setPlaylist(newPlaylist) {
      playlist.value = newPlaylist
      saveStore()
    }

    function newWorkout() {
      workoutId.value = null
      workoutName.value = ''
      playlist.value = []

      createSnapshot()
    }

    // endregion WORKOUT


    // region PLAYLIST

    function addVideo(video) {
      playlist.value.push({
        ...video,
        id: crypto.randomUUID()
      })

      saveStore()
    }

    function updateVideo(id, changes) {
      const video = playlist.value.find(
        video => video.id === id
      )

      if (video) {
        Object.assign(video, changes)
        saveStore()
      }
    }

    function removeVideo(id) {
      playlist.value = playlist.value.filter(
        video => video.id !== id
      )

      saveStore()
    }

    // endregion PLAYLIST


    // region SNAPSHOT

    /**
     * Create and persist a snapshot of the current workout state.
     */
    function createSnapshot() {
      const currentState = {
        workoutId: workoutId.value,
        workoutName: workoutName.value,
        playlist: playlist.value
      }

      savedSnapshot.value = JSON.stringify(
        currentState
      )

      saveStore()
    }

    // endregion SNAPSHOT


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      workoutId,
      workoutName,
      playlist,
      savedSnapshot,

      loadStore,
      saveStore,
      resetStore,

      hasUnsavedChanges,

      setWorkoutId,
      setWorkoutName,
      setPlaylist,
      newWorkout,

      addVideo,
      updateVideo,
      removeVideo,

      createSnapshot
    }

    // endregion PUBLIC API
  }
)
