/**
 * A function that returns a random choice from a given array
 */
export function randomChoice (array) {
  // Generate a random index
  const index = Math.floor(Math.random() * array.length)
  // Return the option at that index
  return array[index]
}
