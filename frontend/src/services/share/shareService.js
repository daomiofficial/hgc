// shareService to share workouts
// connections:
// frontend/public/share/*data* -> holds to be shared data (currently static)
// frontend/src/pages/*data*

export async function getSharedWorkout(id) {
  const response = await fetch(`/share/${id}.json`)

  if (!response.ok) {
    throw new Error(`Shared workout not found: ${id}`)
  }

  return await response.json()
}
