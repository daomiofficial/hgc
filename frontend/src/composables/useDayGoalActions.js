/**
 * -------------------------------------------------------------------------
 * Gemeinsame Tagesziel-Aktionen
 *
 * Einzige Quelle für Abhaken/Rückbuchen von Dailies und Quests. QuestRow,
 * DailiesModule und das Heute-Modul `today-goals` nutzen dieselben Wege,
 * damit Originaldaten, Statistik und XP-Animation identisch bleiben.
 * Gespeichert wird über den Store, der das Quellmodul hält (save-Callback).
 * -------------------------------------------------------------------------
 */

import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useRLGSettingsStore} from '@/stores/RLG/settings-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useFloatingRewards} from '@/composables/useFloatingRewards'
import {questRewardXp} from '@/data/RLG/questDifficultyRewards'
import {isDailyCompletedForDate} from '@/data/dailies/todayMetrics'

export function useDayGoalActions() {
  const {t} = useI18n()
  const questStatisticsStore = useStoreQuestStatistics()
  const rlgSettingsStore = useRLGSettingsStore()
  const skillTreeSettings = useSkillTreeSettingsStore()
  const {spawn} = useFloatingRewards()

  const trackingRate = computed(
    () => Number(skillTreeSettings.trackingPointsPerMinute) || 0
  )

  function spawnXp(amount, source, event = null) {
    const value = Math.max(0, Math.round(Number(amount) || 0))

    if (value <= 0) {
      return
    }

    spawn({
      type: 'xp',
      amount: value,
      source,
      x: event?.clientX,
      y: event?.clientY
    })
  }

  // region DAILIES

  function dailyXpAmount(daily) {
    if (daily?.xpMode === 'duration') {
      return Math.round(
        Math.max(0, Number(daily.xpMinutes) || 0) * trackingRate.value
      )
    }

    if (daily?.xpMode === 'difficulty') {
      return questRewardXp(daily.xpDifficulty, trackingRate.value)
    }

    return 0
  }

  function isDailyCompleted(daily, dateKey) {
    return isDailyCompletedForDate(daily, dateKey)
  }

  /** Bucht das Ziel in die ToDo-Statistik; ohne XP wird eine Altbuchung entfernt. */
  function bookDailyXp(daily, dateKey, event = null) {
    const xp = dailyXpAmount(daily)

    if (xp <= 0) {
      questStatisticsStore.untrackDaily(daily.id, dateKey)
      return
    }

    questStatisticsStore.trackDaily(daily, dateKey, {
      xp,
      difficulty: String(daily.xpDifficulty || '')
    })
    spawnXp(xp, 'Daily', event)
  }

  function toggleDailyCompletion(daily, dateKey, {event = null, save = null} = {}) {
    if (!daily) {
      return
    }

    if (!Array.isArray(daily.completedDates)) {
      daily.completedDates = []
    }

    const index = daily.completedDates.indexOf(dateKey)

    if (index === -1) {
      daily.completedDates.push(dateKey)
      bookDailyXp(daily, dateKey, event)
    } else {
      daily.completedDates.splice(index, 1)
      questStatisticsStore.untrackDaily(daily.id, dateKey)
    }

    save?.()
  }

  /**
   * Setzt den Tageswert einer Wert-Daily und bucht/entbucht die Statistik
   * genau wie im Dailies-Modul (ab Zielwert erledigt).
   */
  function setDailyValue(daily, dateKey, value, {event = null, save = null} = {}) {
    if (!daily) {
      return
    }

    if (!daily.values || typeof daily.values !== 'object') {
      daily.values = {}
    }

    if (!Array.isArray(daily.completedDates)) {
      daily.completedDates = []
    }

    const wasCompleted = isDailyCompleted(daily, dateKey)

    daily.values[dateKey] = Math.max(0, Number(value) || 0)

    const index = daily.completedDates.indexOf(dateKey)

    if (isDailyCompleted(daily, dateKey)) {
      if (index === -1) {
        daily.completedDates.push(dateKey)
      }
    } else if (index !== -1) {
      daily.completedDates.splice(index, 1)
    }

    const isCompleted = isDailyCompleted(daily, dateKey)

    if (!wasCompleted && isCompleted) {
      bookDailyXp(daily, dateKey, event)
    } else if (wasCompleted && !isCompleted) {
      questStatisticsStore.untrackDaily(daily.id, dateKey)
    }

    save?.()
  }

  // endregion DAILIES

  // region QUESTS

  function questXpAmount(quest) {
    return questRewardXp(quest?.difficulty, trackingRate.value)
  }

  /** „Keine“ fragt nie; „Unklar“ immer; der Default nur mit der Einstellung. */
  function needsQuestDifficultyPrompt(quest) {
    const level = String(quest?.difficulty || '')

    if (!level) {
      return false
    }

    if (level === 'unclear') {
      return true
    }

    return Boolean(rlgSettingsStore.settings.askDifficultyOnCheck) &&
      quest.difficultyConfirmed === false
  }

  const difficultyChoices = computed(() => (
    ['trivial', 'easy', 'normal', 'hard', 'veryHard'].map(value => ({
      value,
      label: t(`RLGPage.quests.classification.difficulty.${value}`),
      xp: questRewardXp(value, trackingRate.value)
    }))
  ))

  function spawnQuestReward(quest, event = null) {
    spawnXp(questXpAmount(quest), 'Quest', event)
  }

  function setQuestChecked(quest, value, {event = null, save = null} = {}) {
    if (!quest) {
      return
    }

    quest.checked = value

    if (value) {
      questStatisticsStore.trackQuest(quest)
      spawnQuestReward(quest, event)
    } else {
      questStatisticsStore.untrackQuest(quest.id)
    }

    save?.()
  }

  function chooseQuestDifficulty(quest, level, {event = null, save = null} = {}) {
    if (!quest) {
      return
    }

    quest.difficulty = level
    quest.difficultyConfirmed = true
    setQuestChecked(quest, true, {event, save})
  }

  // endregion QUESTS

  return {
    trackingRate,
    dailyXpAmount,
    isDailyCompleted,
    bookDailyXp,
    toggleDailyCompletion,
    setDailyValue,
    questXpAmount,
    needsQuestDifficultyPrompt,
    difficultyChoices,
    spawnXp,
    setQuestChecked,
    chooseQuestDifficulty
  }
}
