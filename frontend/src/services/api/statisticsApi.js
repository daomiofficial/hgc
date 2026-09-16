import {supabase} from '@/services/supabase'

export async function getStatistics() {
  const {data, error} = await supabase
  .from('workout_statistics')
  .select('*')
  .order('date', {ascending: true})
  .order('position', {ascending: true})

  if (error) {
    throw error
  }

  return data
}
