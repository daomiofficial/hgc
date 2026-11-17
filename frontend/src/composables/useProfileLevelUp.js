/**
 * -------------------------------------------------------------------------
 * useProfileLevelUp
 *
 * Globaler Wächter für Profil-Level-Ups: Das Charakter-Level wird aus den
 * vorhandenen Stores abgeleitet (siehe `useCharacterStats`), nicht
 * gespeichert. Deshalb genügt ein Watcher auf den berechneten Wert – egal
 * auf welcher Seite die XP dazukommen (Quests, Reps, Sessions, Skills …).
 *
 * Beim Anstieg spawnt die Belohnungs-Ebene eine große Animation mit einer
 * Zahl, die sichtbar von der alten auf die neue Stufe springt.
 * -------------------------------------------------------------------------
 */

import {onMounted, watch} from 'vue'

import {useCharacterStats} from '@/composables/useCharacterStats'
import {useFloatingRewards} from '@/composables/useFloatingRewards'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'

export function useProfileLevelUp () {
  const {stats} = useCharacterStats()
  const {spawnLevelUp} = useFloatingRewards()

  const workoutStatisticsStore = useStoreWorkoutStatistics()
  const questStatisticsStore = useStoreQuestStatistics()
  const nutritionStore = useStoreNutrition()
  const skillTreeStore = useSkillTreeStore()
  const skillTreeSettingsStore = useSkillTreeSettingsStore()

  // Erst nach dem Laden der Stores ist der Ausgangsstand vollständig.
  // Sonst würde jeder Seitenaufbau einen Aufstieg von 1 auf X melden.
  let previousLevel = null

  onMounted(async () => {
    await Promise.all([
      workoutStatisticsStore.loadStore(),
      questStatisticsStore.loadStore(),
      nutritionStore.loadStore(),
      skillTreeStore.loadStore(),
      skillTreeSettingsStore.loadStore()
    ])

    previousLevel = stats.value.level
  })

  watch(
    () => stats.value.level,
    level => {
      if (previousLevel === null) {
        return
      }

      const from = previousLevel
      previousLevel = level

      // Abstiege (z. B. Eintrag gelöscht) nur still nachziehen.
      if (level > from) {
        spawnLevelUp({from, to: level})
      }
    }
  )
}
