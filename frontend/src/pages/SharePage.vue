<script setup>
/*
 * Share-Seite.
 *
 * Aktuell: Legacy-Import eines statischen Workout-JSONs.
 * Zielarchitektur (generische Vorschau + Kind-Registry + Import):
 * siehe `@/services/share/README - Share.md`.
 */
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStoreWorkouts } from '@/stores/workout/storeWorkouts'
import { useStoreWorkoutBuilder } from '@/stores/workout/storeWorkoutBuilder'
import { getSharedWorkout } from '@/services/share/shareService'

const route = useRoute()
const router = useRouter()

const storeWorkouts = useStoreWorkouts()
const storeWorkoutBuilder = useStoreWorkoutBuilder()

onMounted(async () => {
  try {
    const sharedWorkout =
      await getSharedWorkout(route.params.id)

    const newWorkout =
      storeWorkouts.addWorkout(sharedWorkout)

    storeWorkoutBuilder.setWorkoutId(newWorkout.id)
    storeWorkoutBuilder.setWorkoutName(newWorkout.name)

    storeWorkoutBuilder.setPlaylist(
      newWorkout.playlist.map(video => ({
        ...video,
        id: crypto.randomUUID()
      }))
    )

    storeWorkoutBuilder.createSnapshot()

    await router.replace('/builder')
  } catch (err) {
    console.error('Failed to load shared workout:', err)
  }
})
</script>
