<script setup>
import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStoreWorkouts } from '@/stores/workout/storeWorkouts'
import { useStoreWorkoutBuilder } from '@/stores/workout/storeWorkoutBuilder'
import { getSharedWorkout } from '@/services/share/shareService'

const route = useRoute()
const router = useRouter()

const workoutsStore = useStoreWorkouts()
const workoutBuilderStore = useStoreWorkoutBuilder()

onMounted(async () => {
  try {
    const sharedWorkout =
      await getSharedWorkout(route.params.id)

    const newWorkout =
      workoutsStore.addWorkout(sharedWorkout)

    workoutBuilderStore.setWorkoutId(newWorkout.id)
    workoutBuilderStore.setWorkoutName(newWorkout.name)

    workoutBuilderStore.setPlaylist(
      newWorkout.playlist.map(video => ({
        ...video,
        id: crypto.randomUUID()
      }))
    )

    workoutBuilderStore.createSnapshot()

    await router.replace('/builder')
  } catch (err) {
    console.error('Failed to load shared workout:', err)
  }
})
</script>
