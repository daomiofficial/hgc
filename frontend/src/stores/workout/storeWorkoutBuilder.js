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

    // Flüchtiger Navigationswunsch: Ein Questline-Button öffnet den Builder
    // und soll dort direkt ein Template auswählen. Nicht persistiert.
    const pendingTemplateId = ref(null)

    // Aktuelle Workout-Session (Checkbox-Tracking). Device-lokal,
    // überlebt App-Reloads, endet spätestens um Mitternacht.
    const sessionId = ref(null)
    const sessionStartedAt = ref(null)

    // Session-lokaler Trainingsfortschritt pro Playlist-Item
    // ({ [id]: { sets: number[], reps: number } }). Wird bewusst NICHT
    // in die Statistik geschrieben – erst der Checkbox-Commit tut das.
    const sessionProgress = ref({})

    // endregion STATE


    // region FUNCTIONS

    function normalizeProgress(value) {
      return value && typeof value === 'object' && !Array.isArray(value)
        ? value
        : {}
    }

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
      sessionProgress.value = normalizeProgress(saved.sessionProgress)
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
          sessionStartedAt: sessionStartedAt.value,
          sessionProgress: sessionProgress.value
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
      sessionProgress.value = {}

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

    /**
     * Merkt ein Template, das beim nächsten Öffnen/Aufruf des Builders
     * direkt geladen werden soll (Questline-Antwort „Seite X + Subsection“).
     */
    function requestTemplate(id) {
      pendingTemplateId.value = String(id || '').trim() || null
    }

    function consumePendingTemplate() {
      const id = pendingTemplateId.value

      pendingTemplateId.value = null

      return id
    }

    // endregion WORKOUT


    // region SESSION

    /**
     * Startet eine neue Workout-Session (Checkbox-Tracking).
     * Wird beim Laden/Neu-Anklicken eines Templates, bei "New" und
     * nach Datumswechsel ausgelöst. Der lokale Fortschritt (Sätze/
     * Reps) gehört zur Session und startet daher ebenfalls leer.
     */
    function startSession() {
      sessionId.value = crypto.randomUUID()
      sessionStartedAt.value = Date.now()
      sessionProgress.value = {}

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


    // region SESSION PROGRESS

    /**
     * Lokaler Fortschritt eines Playlist-Items. Fehlende Werte werden
     * als „nichts erledigt" gelesen (kein Schreibzugriff).
     */
    function getProgress(videoId) {
      const entry = sessionProgress.value[videoId]

      return {
        sets: Array.isArray(entry?.sets) ? [...entry.sets] : [],
        reps: Math.max(0, Math.trunc(Number(entry?.reps) || 0))
      }
    }

    function ensureProgress(videoId) {
      if (!sessionProgress.value[videoId]) {
        sessionProgress.value[videoId] = {sets: [], reps: 0}
      }

      return sessionProgress.value[videoId]
    }

    /**
     * Satz-Chip an/aus (nur Builder, keine Statistik).
     */
    function toggleSetProgress(videoId, index) {
      if (!videoId) {
        return []
      }

      const normalized = Math.max(0, Math.trunc(Number(index) || 0))
      const entry = ensureProgress(videoId)

      entry.sets = entry.sets.includes(normalized)
        ? entry.sets.filter(value => value !== normalized)
        : [...entry.sets, normalized].sort((a, b) => a - b)

      saveStore()

      return entry.sets
    }

    /**
     * Setzt den lokalen Satz-Stand komplett (z. B. als Basis nach einem
     * Checkbox-Commit, damit spätere Änderungen als Delta wirken).
     */
    function setSetProgress(videoId, indexes) {
      if (!videoId) {
        return []
      }

      const entry = ensureProgress(videoId)

      entry.sets = [
        ...new Set(
          (Array.isArray(indexes) ? indexes : [])
            .map(index => Math.max(0, Math.trunc(Number(index) || 0)))
        )
      ].sort((a, b) => a - b)

      saveStore()

      return entry.sets
    }

    /**
     * Reps loggen (+/-, min 0) – ebenfalls nur Builder-lokal.
     */
    function adjustProgressReps(videoId, delta) {
      if (!videoId) {
        return 0
      }

      const amount = Math.trunc(Number(delta) || 0)

      if (amount === 0) {
        return getProgress(videoId).reps
      }

      const entry = ensureProgress(videoId)

      entry.reps = Math.max(
        0,
        (Number(entry.reps) || 0) + amount
      )

      saveStore()

      return entry.reps
    }

    /**
     * Setzt die lokal geloggten Reps absolut (Tutorial-Counter).
     */
    function setProgressReps(videoId, value) {
      if (!videoId) {
        return 0
      }

      const entry = ensureProgress(videoId)

      entry.reps = Math.max(0, Math.trunc(Number(value) || 0))

      saveStore()

      return entry.reps
    }

    function clearProgress(videoId) {
      if (!videoId || !sessionProgress.value[videoId]) {
        return
      }

      delete sessionProgress.value[videoId]
      saveStore()
    }

    // endregion SESSION PROGRESS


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

    /**
     * Schreibt nur den Workout-Namen in den geladenen Snapshot
     * (Dirty-Basis), z. B. nach dem Umbenennen des aktiven Templates
     * in der Builder-Liste. Die Umbenennung ist sofort gespeichert und
     * soll nicht als ungespeicherte Änderung gelten; Playlist/ID
     * bleiben unangetastet.
     */
    function syncSnapshotName(name) {
      if (!savedSnapshot.value) {
        return
      }

      try {
        const parsed = JSON.parse(savedSnapshot.value)

        parsed.workoutName = name
        savedSnapshot.value = JSON.stringify(parsed)
      } catch {
        // Beschädigter Snapshot: unangetastet lassen (Dirty-Check
        // bleibt dann konservativ).
      }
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
      sessionProgress,
      pendingTemplateId,
      ready,

      loadStore,
      saveStore,
      resetStore,

      hasUnsavedChanges,

      setWorkoutId,
      setWorkoutName,
      setPlaylist,
      newWorkout,
      requestTemplate,
      consumePendingTemplate,

      startSession,
      ensureSession,

      getProgress,
      toggleSetProgress,
      setSetProgress,
      adjustProgressReps,
      setProgressReps,
      clearProgress,

      addVideo,
      updateVideo,
      removeVideo,

      createSnapshot,
      syncSnapshotName
    }

    // endregion PUBLIC API
  }
)
