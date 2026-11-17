/**
 * -------------------------------------------------------------------------
 * Workout Share
 *
 * Beschreibung:
 * Snapshot-Erzeugung und Import für geteilte Workouts.
 *
 * Geteilt werden nur die fachlichen Template-Daten:
 * Name, Beschreibung, Playlist-Reihenfolge, Sets/Reps/Trainingstyp und
 * Video-Referenzen. Fortschritt, Checks und Statistiken bleiben lokal.
 *
 * Konzept: `@/services/share/README - Share.md`
 * -------------------------------------------------------------------------
 */

import {parseDuration} from '@/utils/timeUtils'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'

/**
 * Baut den rohen Share-Snapshot aus einem Workout-Template.
 * Die Registry (`shareKinds`) sanitisiert und validiert anschließend.
 *
 * @param {Object} workout
 * @returns {Object}
 */
export function buildWorkoutSharePayload(workout) {
  return {
    name: String(workout?.name ?? '').trim(),
    description: String(workout?.description ?? ''),
    trackingPeriod: workout?.trackingPeriod ?? 'session',
    playlist: (Array.isArray(workout?.playlist) ? workout.playlist : [])
      .map(video => {
        const entry = {...video}

        // IDs sind lokal; der Import vergibt neue.
        delete entry.id

        return entry
      })
  }
}

/**
 * Importiert ein geteiltes Workout als neue Vorlage.
 *
 * @param {Object} payload Sanitisierter Payload
 * @returns {Promise<{message: string, route: string, workoutId: string}>}
 */
export async function importWorkoutShare(payload) {
  const storeWorkouts = useStoreWorkouts()

  const playlist = (Array.isArray(payload?.playlist) ? payload.playlist : [])
    .map(video => ({
      ...video,
      duration: parseDuration(video.duration)
    }))

  const newWorkout = storeWorkouts.addWorkout({
    name: payload?.name || 'Importiertes Workout',
    description: payload?.description ?? '',
    trackingPeriod: payload?.trackingPeriod ?? 'session',
    playlist
  })

  return {
    workoutId: newWorkout.id,
    route: '/builder',
    message: `„${newWorkout.name}“ als Vorlage importiert (${playlist.length} Videos).`
  }
}
