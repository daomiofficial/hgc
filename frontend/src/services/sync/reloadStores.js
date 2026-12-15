/**
 * Lädt In-Memory-Pinia-Stores nach, deren Daten durch einen lokalen
 * File-Sync (Auto-Sync to Local) aus localStorage geändert wurden.
 * Bewusst best effort pro Store; unbekannte Keys bleiben bis zum Reload.
 */

import {STORAGE_KEYS} from '@/services/storage/storageKeys'

import {useStoreLanguageTexts} from '@/stores/i18n/storeLanguageTexts'
import {useStoreIconLibrary} from '@/stores/icons/storeIconLibrary'
import {useRLGPagesStore} from '@/stores/RLG/page-store'
import {useDailiesPageStore} from '@/stores/dailiesPageStore'
import {useRLGSettingsStore} from '@/stores/RLG/settings-store'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useStoreSleep} from '@/stores/RLG/storeSleep'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'
import {useStoreWorkoutBuilder} from '@/stores/workout/storeWorkoutBuilder'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {useCharacterProfileStore} from '@/stores/profile/storeCharacterProfile'
import {useStoreQuestlines} from '@/stores/questlines/storeQuestlines'
import {useStoreSources} from '@/stores/sources/storeSources'
import {useStoreFileLinks} from '@/stores/files/storeFileLinks'
import {useStoreStoryline} from '@/stores/storyline/storeStoryline'
import {useStoreJournal} from '@/stores/journal/storeJournal'
import {useStoreFocusTriplet} from '@/stores/focus/storeFocusTriplet'
import {useStoreActivities} from '@/stores/activities/storeActivities'
import {useStoreEvents} from '@/stores/events/storeEvents'
import {useStoreStatisticsGoals} from '@/stores/storeStatisticsGoals'
import {useStoreStatisticsUi} from '@/stores/storeStatisticsUi'
import {useChallengePageStore} from '@/stores/challenges/storeChallengePage'

export async function reloadStoresForKeys(keys) {
  const pending = new Set(keys)
  const tasks = []

  const add = (storeKey, fn) => {
    if (pending.has(storeKey)) {
      pending.delete(storeKey)
      tasks.push(fn)
    }
  }

  add(STORAGE_KEYS.languageTexts, () => useStoreLanguageTexts().loadStore())
  add(STORAGE_KEYS.iconLibrary, () => useStoreIconLibrary().loadStore())
  add(STORAGE_KEYS.rlgPage, () => useRLGPagesStore().loadStore())
  add(STORAGE_KEYS.rlgPages, () => useRLGPagesStore().loadStore())
  add(STORAGE_KEYS.dailiesPage, () => useDailiesPageStore().loadStore())
  add(STORAGE_KEYS.rlgSettings, () => useRLGSettingsStore().loadStore())
  add(STORAGE_KEYS.questStatistics, () => useStoreQuestStatistics().loadStore())
  add(STORAGE_KEYS.sleep, () => useStoreSleep().loadStore())
  add(STORAGE_KEYS.skilltrees, () => useSkillTreeStore().loadStore())
  add(STORAGE_KEYS.skilltreeSettings, () => useSkillTreeSettingsStore().loadStore())
  add(STORAGE_KEYS.videoLibrary, () => useStoreVideoLibrary().loadStore())
  add(STORAGE_KEYS.workouts, () => useStoreWorkouts().loadStore())
  add(STORAGE_KEYS.workoutBuilder, () => useStoreWorkoutBuilder().loadStore())
  add(STORAGE_KEYS.workoutStatistics, () => useStoreWorkoutStatistics().loadStore())
  add(STORAGE_KEYS.music, () => useStoreMusicLibrary().loadStore())
  add(STORAGE_KEYS.nutrition, () => useStoreNutrition().loadStore())
  add(STORAGE_KEYS.characterProfile, () => useCharacterProfileStore().loadStore())
  add(STORAGE_KEYS.questlines, () => useStoreQuestlines().loadStore())
  add(STORAGE_KEYS.sources, () => useStoreSources().loadStore())
  add(STORAGE_KEYS.fileLinks, () => useStoreFileLinks().reloadStore())
  add(STORAGE_KEYS.storyline, () => useStoreStoryline().loadStore())
  add(STORAGE_KEYS.journal, () => useStoreJournal().loadStore())
  add(STORAGE_KEYS.focusTriplet, () => useStoreFocusTriplet().loadStore())
  add(STORAGE_KEYS.activities, () => useStoreActivities().loadStore())
  add(STORAGE_KEYS.events, () => useStoreEvents().loadStore())
  add(STORAGE_KEYS.statisticsGoals, () => useStoreStatisticsGoals().loadStore())
  add(STORAGE_KEYS.statisticsUi, () => useStoreStatisticsUi().loadStore())
  add(STORAGE_KEYS.challenges, () => useChallengePageStore().loadStore())

  await Promise.allSettled(tasks.map(task => task()))
}
