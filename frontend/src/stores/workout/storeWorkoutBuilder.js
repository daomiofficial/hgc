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

import {getLocalDateKey} from '@/utils/dateUtils'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

export const useStoreWorkoutBuilder = defineStore(
  'storeWorkoutBuilder',
  () => {

    // region STATE

    const workoutId = ref(null)
    const workoutName = ref('')
    const playlist = ref([])
    const savedSnapshot = ref(null)

    // Aktuelle Workout-Session (Checkbox-Tracking). Device-lokal,
    // überlebt App-Reloads, endet spätestens um Mitternacht.
    const sessionId = ref(null)
    const sessionStartedAt = ref(null)

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(
        STORAGE_KEYS.workoutBuilder
      )

      if (!saved) {
        return
      }

      workoutId.value = saved.workoutId ?? null
      workoutName.value = saved.workoutName ?? ''
      playlist.value = saved.playlist ?? []
      savedSnapshot.value = saved.savedSnapshot ?? null
      sessionId.value = saved.sessionId ?? null
      sessionStartedAt.value = saved.sessionStartedAt ?? null
    }

    async function saveStore() {
      await storageService.save(
        STORAGE_KEYS.workoutBuilder,
        {
          workoutId: workoutId.value,
          workoutName: workoutName.value,
          playlist: playlist.value,
          savedSnapshot: savedSnapshot.value,
          sessionId: sessionId.value,
          sessionStartedAt: sessionStartedAt.value
        }
      )
    }

    function resetStore() {
      workoutId.value = null
      workoutName.value = ''
      playlist.value = []
      savedSnapshot.value = null
      sessionId.value = null
      sessionStartedAt.value = null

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

      startSession()
      createSnapshot()
    }

    // endregion WORKOUT


    // region SESSION

    /**
     * Startet eine neue Workout-Session (Checkbox-Tracking).
     * Wird beim Laden/Neu-Anklicken eines Templates, bei "New" und
     * nach Datumswechsel ausgelöst.
     */
    function startSession() {
      sessionId.value = crypto.randomUUID()
      sessionStartedAt.value = Date.now()

      saveStore()

      return sessionId.value
    }

    /**
     * Stellt sicher, dass eine Session für HEUTE existiert.
     * App-Reloads behalten die Session; ein Datumswechsel startet neu.
     */
    function ensureSession() {
      const startedDate = sessionStartedAt.value
        ? getLocalDateKey(new Date(sessionStartedAt.value))
        : null

      if (!sessionId.value || startedDate !== getLocalDateKey()) {
        return startSession()
      }

      return sessionId.value
    }

    // endregion SESSION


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

    // Aufrufer (WorkoutBuilderPage) warten auf `ready`, bevor sie
    // Session/Playlist anfassen – sonst könnte ein Save vor dem Load
    // den gespeicherten Builder-Stand überschreiben.
    const ready = loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      workoutId,
      workoutName,
      playlist,
      savedSnapshot,
      sessionId,
      sessionStartedAt,
      ready,

      loadStore,
      saveStore,
      resetStore,

      hasUnsavedChanges,

      setWorkoutId,
      setWorkoutName,
      setPlaylist,
      newWorkout,

      startSession,
      ensureSession,

      addVideo,
      updateVideo,
      removeVideo,

      createSnapshot
    }

    // endregion PUBLIC API
  }
)
