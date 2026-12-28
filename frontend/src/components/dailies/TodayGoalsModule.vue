<!--
  `today-goals` – abhakbare Tagesziele (Dailies + offene Quests).

  Liest Dailies aus allen `dailies`-Modulen und offene Top-Level-Quests des
  Haupt-Questlogs (plus heute erledigte Quests, damit der Haken sichtbar
  bleibt). Aktionen laufen über die gemeinsamen Helfer aus
  `useDayGoalActions`; es gibt keine Kopie der Einträge und keinen neuen
  Store. Konfiguration liegt in `data[0]`.
-->
<template>
  <q-card class="rlg-module today-card today-goals">
    <q-card-section class="today-card__head row items-center no-wrap">
      <q-icon
        name="mdi-format-list-checks"
        size="18px"
        class="today-card__head-icon"
      />

      <div class="today-card__title">
        {{ moduleData?.title || $t('Dailies.todayGoals.title') }}
      </div>

      <q-space/>

      <BtnWrapper
        icon="mdi-cog-outline"
        :size="32"
        :aria-label="$t('global.label.settings')"
        @click="settingsOpen = !settingsOpen"
      >
        <q-tooltip :delay="500">{{ $t('global.label.settings') }}</q-tooltip>

        <QMenuWrapper
          v-model="settingsOpen"
          no-parent-event
          anchor="bottom right"
          self="top right"
        >
          <div class="today-card__menu q-pa-sm">
            <div class="today-card__menu-title">
              {{ $t('Dailies.todayGoals.settingsTitle') }}
            </div>

            <div class="today-goals__menu-label">
              {{ $t('Dailies.todayGoals.sources') }}
            </div>

            <q-list dense>
              <q-item tag="label" class="today-card__menu-row">
                <q-item-section side>
                  <q-checkbox
                    dense
                    :model-value="config.sources.dailies"
                    @update:model-value="toggleSource('dailies')"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>
                    {{ $t('Dailies.todayGoals.dailies') }}
                  </q-item-label>
                </q-item-section>
              </q-item>

              <q-item tag="label" class="today-card__menu-row">
                <q-item-section side>
                  <q-checkbox
                    dense
                    :model-value="config.sources.quests"
                    @update:model-value="toggleSource('quests')"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>
                    {{ $t('Dailies.todayGoals.quests') }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>

            <q-separator class="q-my-xs"/>

            <q-list dense>
              <q-item tag="label" class="today-card__menu-row">
                <q-item-section side>
                  <q-checkbox
                    dense
                    :model-value="config.multiOpen"
                    @update:model-value="toggleMultiOpen"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>
                    {{ $t('Dailies.todayGoals.multiOpen') }}
                  </q-item-label>
                </q-item-section>
              </q-item>

              <q-item tag="label" class="today-card__menu-row">
                <q-item-section side>
                  <q-checkbox
                    dense
                    :model-value="config.feedback"
                    @update:model-value="toggleFeedback"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>
                    {{ $t('Dailies.todayGoals.feedback') }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </div>
        </QMenuWrapper>
      </BtnWrapper>
    </q-card-section>

    <q-card-section class="q-pt-none today-card__body">
      <div v-if="rows.length" class="today-goals__rows">
        <div
          v-for="row in rows"
          :key="row.key"
          class="today-goals__row"
        >
          <button
            type="button"
            class="today-goals__row-head"
            :class="{'today-goals__row-head--done': row.isComplete}"
            :aria-expanded="isRowOpen(row.key)"
            @click="toggleRow(row.key)"
          >
            <q-icon
              :name="row.icon"
              size="16px"
              class="today-goals__row-icon"
            />

            <span class="today-goals__row-label">{{ row.label }}</span>
            <span class="today-goals__row-count">{{ row.countLabel }}</span>

            <q-icon
              :name="isRowOpen(row.key) ? 'mdi-chevron-up' : 'mdi-chevron-down'"
              size="18px"
              class="today-goals__row-chevron"
            />
          </button>

          <div
            v-if="isRowOpen(row.key)"
            class="today-goals__list"
          >
            <div v-if="!row.entries.length" class="today-goals__empty">
              {{ row.emptyText }}
            </div>

            <template v-else>
              <q-item
                v-for="entry in visibleEntries(row)"
                :key="entry.key"
                clickable
                dense
                class="today-goals__item"
                :class="{'today-goals__item--done': entry.done}"
                @click="onEntryClick(entry, $event)"
              >
                <q-item-section side class="today-goals__check">
                  <q-checkbox
                    v-if="entry.interactive"
                    dense
                    :model-value="entry.done"
                    @click.stop="onEntryToggle(entry, $event)"
                  />

                  <q-icon
                    v-else
                    :name="entry.done ? 'mdi-check-circle' : 'mdi-open-in-new'"
                    size="18px"
                    :class="{'today-goals__open-icon--done': entry.done}"
                  />
                </q-item-section>

                <q-item-section class="today-goals__item-main">
                  <div class="today-goals__item-title">{{ entry.title }}</div>
                  <div v-if="entry.meta" class="today-goals__item-meta">
                    {{ entry.meta }}
                  </div>
                </q-item-section>

                <q-item-section
                  v-if="entry.trailing"
                  side
                  class="today-goals__item-trailing"
                >
                  {{ entry.trailing }}
                </q-item-section>
              </q-item>

              <div
                v-if="row.entries.length > config.showAllLimit"
                class="today-goals__more"
              >
                <q-btn
                  flat
                  dense
                  no-caps
                  class="toolbar-btn today-goals__more-btn"
                  :label="showAll[row.key]
                    ? $t('Dailies.todayGoals.showLess')
                    : $t('Dailies.todayGoals.showAll', {
                      count: row.entries.length
                    })"
                  @click="toggleShowAll(row.key)"
                />
              </div>
            </template>
          </div>
        </div>
      </div>

      <div v-else class="today-card__empty">
        {{ $t('Dailies.todayGoals.allHidden') }}
      </div>

      <div class="today-goals__footer">
        <BtnWrapper
          icon="mdi-book-open-page-variant-outline"
          :label="$t('Dailies.todayGoals.review')"
          :size="30"
          class="today-goals__review-btn"
          :aria-label="$t('Dailies.todayGoals.reviewOpen')"
          @click="openTodayReview"
        />
      </div>
    </q-card-section>
  </q-card>

  <QuestDifficultyMenu
    v-model="difficultyMenuOpen"
    :target="difficultyTarget"
    :choices="difficultyChoices"
    @select="chooseDifficulty"
  />
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'
import {useRouter} from 'vue-router'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import QuestDifficultyMenu from '@/components/RLG/modules/QuestDifficultyMenu.vue'

import {useModuleInstance} from '@/composables/useModuleInstance'
import {useDayGoalActions} from '@/composables/useDayGoalActions'
import {useQuestLogs} from '@/composables/useQuestLogs'
import {useFloatingRewards} from '@/composables/useFloatingRewards'

import {useDailiesPageStore} from '@/stores/dailiesPageStore'
import {useRLGPagesStore} from '@/stores/RLG/page-store'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {useStoreSleep} from '@/stores/RLG/storeSleep'
import {useStoreActivities} from '@/stores/activities/storeActivities'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useStoreStoryline} from '@/stores/storyline/storeStoryline'
import {useStoreQuestlineRunner} from '@/stores/questlines/storeQuestlineRunner'

import {
  normalizeTodayGoalsData,
  resolveTodayGoalsConfig
} from '@/data/dailies/dailiesPageLayout'
import {
  collectCharacterXpToday,
  getSleepForDay
} from '@/data/dailies/todayMetrics'
import {getLocalDateKey} from '@/utils/dateUtils'
import {showNotification} from '@/utils/notificationHelper'

const props = defineProps({
  id: {
    type: [String, Number],
    required: true
  }
})

const {t} = useI18n()
const router = useRouter()

const instance = useModuleInstance(props.id)
const dailiesPageStore = useDailiesPageStore()
const rlgPagesStore = useRLGPagesStore()
const {mainQuestLog} = useQuestLogs()
const questStatisticsStore = useStoreQuestStatistics()
const workoutStatisticsStore = useStoreWorkoutStatistics()
const nutritionStore = useStoreNutrition()
const sleepStore = useStoreSleep()
const activitiesStore = useStoreActivities()
const skillTreeSettings = useSkillTreeSettingsStore()
const storylineStore = useStoreStoryline()
const questlineRunner = useStoreQuestlineRunner()
const {spawn} = useFloatingRewards()

const {
  isDailyCompleted,
  toggleDailyCompletion,
  setQuestChecked,
  needsQuestDifficultyPrompt,
  chooseQuestDifficulty,
  difficultyChoices
} = useDayGoalActions()

const todayKey = getLocalDateKey()
const settingsOpen = ref(false)
const showAll = ref({})
const openKeys = ref([])
const pendingToggle = ref('')
const difficultyMenuOpen = ref(false)
const difficultyTarget = ref(null)
const pendingQuest = ref(null)
const pendingCheckEvent = ref(null)
let feedbackIndex = 0

const moduleData = computed(() => instance.data.value ?? {})
const config = computed(() => resolveTodayGoalsConfig(moduleData.value))

const questEntry = computed(() => {
  const log = mainQuestLog.value

  return log?.id === undefined || log?.id === null
    ? null
    : rlgPagesStore.findModule(log.id)
})

const dailyEntries = computed(() => {
  const entries = []
  const seenModules = new Set()
  const modules = [
    ...(rlgPagesStore.allModules ?? []),
    ...(dailiesPageStore.modules ?? [])
  ]

  for (const module of modules) {
    if (!module || module.type !== 'dailies') {
      continue
    }

    const moduleKey = `${module.id ?? ''}`
    const signature = moduleKey || `${module.type}:${module.data?.[0]?.title ?? ''}`

    if (seenModules.has(signature)) {
      continue
    }

    seenModules.add(signature)

    const dailyQuests = module.data?.[0]?.dailyQuests

    if (!Array.isArray(dailyQuests)) {
      continue
    }

    const source = (dailiesPageStore.modules ?? []).includes(module)
      ? 'dailies'
      : 'rlg'

    dailyQuests.forEach((daily, index) => {
      if (!daily || typeof daily !== 'object') {
        return
      }

      const done = isDailyCompleted(daily, todayKey)
      const isValueDaily = daily.valueInputActive === true
      const value = Math.max(0, Number(daily.values?.[todayKey]) || 0)
      const target = Math.max(1, Number(daily.dailyTarget) || 1)
      const unit = String(daily.valueType || '').trim()

      entries.push({
        key: `daily:${module.id ?? moduleKey}:${daily.id ?? index}`,
        kind: 'daily',
        source,
        moduleId: module.id ?? '',
        daily,
        done,
        interactive: !isValueDaily,
        title: String(daily.name || ''),
        meta: isValueDaily
          ? t('Dailies.todayGoals.valueDailyHint')
          : '',
        trailing: isValueDaily
          ? `${value} / ${target}${unit ? ` ${unit}` : ''}`
          : ''
      })
    })
  }

  return sortEntries(entries)
})

const doneQuestIdsToday = computed(() => {
  const entries = questStatisticsStore.statistics?.[todayKey]
  const ids = new Set()

  if (!Array.isArray(entries)) {
    return ids
  }

  for (const entry of entries) {
    if (entry?.source === 'daily' || !entry?.questId) {
      continue
    }

    ids.add(String(entry.questId))
  }

  return ids
})

function countChildProgress(quest) {
  let done = 0
  let total = 0

  const walk = children => {
    for (const child of children ?? []) {
      if (!child || typeof child !== 'object') {
        continue
      }

      total += 1

      if (child.checked === true) {
        done += 1
      }

      walk(child.children)
    }
  }

  walk(quest?.children)

  return {done, total}
}

const questEntries = computed(() => {
  const log = mainQuestLog.value
  const quests = questEntry.value?.data?.[0]?.quests
  const doneIds = doneQuestIdsToday.value

  if (!log || !Array.isArray(quests)) {
    return []
  }

  const entries = []

  for (const quest of quests) {
    if (!quest || typeof quest !== 'object') {
      continue
    }

    const isDone = quest.checked === true

    // Quellen-Vorgabe: offene Top-Level-Quests; heute erledigte bleiben
    // sichtbar (gedimmt), damit der Haken und der Fortschritt nachvollziehbar
    // sind – alte erledigte Quests bleiben außen vor.
    if (isDone && !doneIds.has(String(quest.id))) {
      continue
    }

    const isValueQuest = quest.valueInputActive === true
    const childProgress = countChildProgress(quest)
    const metaParts = []

    if (isValueQuest) {
      metaParts.push(t('Dailies.todayGoals.valueQuestHint'))
    }

    if (childProgress.total > 0) {
      metaParts.push(t('Dailies.todayGoals.subquests', {
        done: childProgress.done,
        total: childProgress.total
      }))
    }

    entries.push({
      key: `quest:${log.value ?? log.id}:${quest.id}`,
      kind: 'quest',
      source: 'rlg',
      quest,
      done: isDone,
      interactive: !isValueQuest,
      title: String(quest.name || ''),
      meta: metaParts.join(' · '),
      trailing: isValueQuest
        ? String(Math.max(0, Number(quest.value) || 0))
        : (childProgress.total > 0
          ? `${childProgress.done} / ${childProgress.total}`
          : '')
    })
  }

  return sortEntries(entries)
})

function sortEntries(entries) {
  return entries.slice().sort((a, b) => Number(a.done) - Number(b.done))
}

const rows = computed(() => {
  const result = []

  if (config.value.sources.dailies) {
    const entries = dailyEntries.value
    const done = entries.filter(entry => entry.done).length

    result.push({
      key: 'dailies',
      icon: 'mdi-format-list-checks',
      label: t('Dailies.todayGoals.dailies'),
      entries,
      done,
      total: entries.length,
      isComplete: entries.length > 0 && done === entries.length,
      countLabel: entries.length > 0 ? `${done} / ${entries.length}` : '–',
      emptyText: t('Dailies.todayGoals.emptyDailies')
    })
  }

  if (config.value.sources.quests) {
    const entries = questEntries.value
    const done = entries.filter(entry => entry.done).length

    result.push({
      key: 'quests',
      icon: 'mdi-checkbox-marked-circle-auto-outline',
      label: t('Dailies.todayGoals.quests'),
      entries,
      done,
      total: entries.length,
      isComplete: entries.length > 0 && done === entries.length,
      countLabel: entries.length > 0 ? `${done} / ${entries.length}` : '–',
      emptyText: t('Dailies.todayGoals.emptyQuests')
    })
  }

  return result
})

const goalSummary = computed(() => {
  let done = 0
  let total = 0

  for (const row of rows.value) {
    done += row.done
    total += row.total
  }

  return {
    done,
    total,
    complete: total > 0 && done === total
  }
})

function isRowOpen(key) {
  if (config.value.multiOpen) {
    return openKeys.value.includes(key)
  }

  return config.value.openKey === key
}

function updateConfig(mutator) {
  const data = instance.data.value

  if (!data) {
    return
  }

  const normalized = normalizeTodayGoalsData(data)

  mutator(normalized)
  instance.save()
}

function toggleSource(key) {
  updateConfig(data => {
    data.sources[key] = !data.sources[key]
  })
}

function toggleMultiOpen() {
  updateConfig(data => {
    data.multiOpen = !data.multiOpen

    if (data.multiOpen) {
      openKeys.value = data.openKey ? [data.openKey] : []
    } else if (!data.openKey && openKeys.value.length) {
      data.openKey = openKeys.value[openKeys.value.length - 1]
    }
  })
}

function toggleFeedback() {
  updateConfig(data => {
    data.feedback = !data.feedback
  })
}

function toggleRow(key) {
  if (config.value.multiOpen) {
    openKeys.value = openKeys.value.includes(key)
      ? openKeys.value.filter(item => item !== key)
      : [...openKeys.value, key]
    return
  }

  updateConfig(data => {
    data.openKey = data.openKey === key ? '' : key
  })
}

function visibleEntries(row) {
  if (showAll.value[row.key]) {
    return row.entries
  }

  return row.entries.slice(0, config.value.showAllLimit)
}

function toggleShowAll(key) {
  showAll.value = {
    ...showAll.value,
    [key]: !showAll.value[key]
  }
}

function captureProgress() {
  const byRow = {}

  for (const row of rows.value) {
    byRow[row.key] = {
      done: row.done,
      total: row.total,
      complete: row.isComplete
    }
  }

  return {
    byRow,
    complete: goalSummary.value.complete
  }
}

function notifyRowComplete() {
  if (!config.value.feedback || questlineRunner.visible) {
    return
  }

  const messages = [
    t('Dailies.todayGoals.rowDone1'),
    t('Dailies.todayGoals.rowDone2'),
    t('Dailies.todayGoals.rowDone3')
  ]
  const message = messages[feedbackIndex % messages.length]

  feedbackIndex += 1
  showNotification('positive', message, 1800, 'top')
}

function celebrateAllDone() {
  if (!config.value.feedback || config.value.celebratedDate === todayKey) {
    return
  }

  updateConfig(data => {
    data.celebratedDate = todayKey
  })

  if (!questlineRunner.visible) {
    showNotification(
      'positive',
      t('Dailies.todayGoals.allDoneToast'),
      2600,
      'top'
    )
  }

  const reducedMotion = typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches

  if (!reducedMotion) {
    spawn({
      type: 'skill-mastered',
      text: t('Dailies.todayGoals.allDoneTitle'),
      subtitle: t('Dailies.todayGoals.allDoneSubtitle'),
      track: false
    })
  }
}

function handleFeedbackAfterChange(before, rowKey) {
  const row = rows.value.find(item => item.key === rowKey)
  const wasRowComplete = before.byRow[rowKey]?.complete === true

  if (!row?.isComplete || wasRowComplete) {
    return
  }

  if (goalSummary.value.complete && !before.complete) {
    celebrateAllDone()
    return
  }

  notifyRowComplete()
}

function saveForEntry(entry) {
  return entry.source === 'dailies'
    ? dailiesPageStore.saveStore()
    : rlgPagesStore.saveStore()
}

function goToSource(entry) {
  if (entry.kind === 'daily') {
    if (entry.source === 'dailies' && entry.moduleId) {
      router.push({
        path: '/dailies',
        query: {module: String(entry.moduleId)}
      }).catch(() => {})
      return
    }

    router.push('/rlg').catch(() => {})
    return
  }

  router.push('/quests').catch(() => {})
}

async function toggleDailyEntry(entry, event) {
  if (pendingToggle.value === entry.key) {
    return
  }

  const before = captureProgress()

  pendingToggle.value = entry.key

  try {
    toggleDailyCompletion(entry.daily, todayKey, {event})
    await saveForEntry(entry)
    handleFeedbackAfterChange(before, 'dailies')
  } finally {
    pendingToggle.value = ''
  }
}

async function toggleQuestEntry(entry, event) {
  if (pendingToggle.value === entry.key) {
    return
  }

  if (entry.quest.checked) {
    pendingToggle.value = entry.key

    try {
      setQuestChecked(entry.quest, false)
      await rlgPagesStore.saveStore()
    } finally {
      pendingToggle.value = ''
    }

    return
  }

  if (needsQuestDifficultyPrompt(entry.quest)) {
    pendingQuest.value = entry
    pendingCheckEvent.value = event
    difficultyTarget.value = event?.currentTarget ?? null
    difficultyMenuOpen.value = true
    return
  }

  const before = captureProgress()

  pendingToggle.value = entry.key

  try {
    setQuestChecked(entry.quest, true, {event})
    await rlgPagesStore.saveStore()
    handleFeedbackAfterChange(before, 'quests')
  } finally {
    pendingToggle.value = ''
  }
}

async function chooseDifficulty(level) {
  const entry = pendingQuest.value
  const event = pendingCheckEvent.value

  difficultyMenuOpen.value = false
  pendingQuest.value = null
  pendingCheckEvent.value = null
  difficultyTarget.value = null

  if (!entry || pendingToggle.value === entry.key) {
    return
  }

  const before = captureProgress()

  pendingToggle.value = entry.key

  try {
    chooseQuestDifficulty(entry.quest, level, {event})
    await rlgPagesStore.saveStore()
    handleFeedbackAfterChange(before, 'quests')
  } finally {
    pendingToggle.value = ''
  }
}

function onEntryClick(entry, event) {
  if (!entry.interactive) {
    goToSource(entry)
    return
  }

  if (entry.kind === 'daily') {
    toggleDailyEntry(entry, event)
    return
  }

  if (entry.kind === 'quest') {
    toggleQuestEntry(entry, event)
  }
}

function onEntryToggle(entry, event) {
  if (entry.kind === 'daily') {
    toggleDailyEntry(entry, event)
    return
  }

  if (entry.kind === 'quest') {
    toggleQuestEntry(entry, event)
  }
}

function openTodayReview() {
  const summary = goalSummary.value
  const dailiesRow = rows.value.find(row => row.key === 'dailies')
  const questsRow = rows.value.find(row => row.key === 'quests')
  const sleep = getSleepForDay(sleepStore.sessions, todayKey)
  const xp = collectCharacterXpToday({
    workoutStatistics: workoutStatisticsStore.statistics,
    questStatistics: questStatisticsStore.statistics,
    nutritionDays: nutritionStore.days,
    activityEntries: activitiesStore.getEntriesForDay(todayKey),
    dateKey: todayKey,
    pointsPerMinute: skillTreeSettings.trackingPointsPerMinute,
    pointsPerRep: skillTreeSettings.trackingPointsPerRep
  })

  storylineStore.upsertTodayReview({
    dateKey: todayKey,
    xp,
    goalsDone: summary.done,
    goalsTotal: summary.total,
    dailiesDone: dailiesRow?.done ?? 0,
    dailiesTotal: dailiesRow?.total ?? 0,
    questsDone: questsRow?.done ?? 0,
    questsTotal: questsRow?.total ?? 0,
    sleepMinutes: Math.round(Math.max(0, sleep.durationMs) / 60000)
  })

  router.push('/storyline').catch(() => {})
}
</script>

<style scoped lang="scss">
.today-goals {
  overflow: hidden;
}

.today-card {
  overflow: hidden;
}

.today-card__head {
  gap: 8px;
  padding: 8px 12px;
  min-height: 44px;
}

.today-card__head-icon {
  flex: none;
  opacity: 0.75;
  color: var(--q-primary);
}

.today-card__title {
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-card__body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 0 12px 12px;
}

.today-card__menu {
  min-width: 240px;
}

.today-card__menu-title {
  margin-bottom: 4px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.65;
}

.today-goals__menu-label {
  margin: 6px 0 2px;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  opacity: 0.55;
}

.today-card__menu-row {
  padding: 2px 0;
  min-height: 30px;
}

.today-goals__rows {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.today-goals__row {
  border: 1px solid color-mix(in srgb, currentColor 10%, transparent);
  border-radius: 8px;
  background: color-mix(in srgb, currentColor 3%, transparent);
  overflow: hidden;
}

.today-goals__row-head {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 42px;
  padding: 0 10px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}

.today-goals__row-head:hover,
.today-goals__row-head:focus-visible {
  background: color-mix(in srgb, var(--q-primary) 8%, transparent);
}

.today-goals__row-head:focus-visible {
  outline: 2px solid var(--q-primary);
  outline-offset: -2px;
}

.today-goals__row-icon {
  flex: none;
  color: var(--q-primary);
  opacity: 0.8;
}

.today-goals__row-label {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  font-size: 13px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-goals__row-count {
  flex: none;
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  opacity: 0.8;
}

.today-goals__row-head--done .today-goals__row-label,
.today-goals__row-head--done .today-goals__row-count {
  color: var(--q-positive);
}

.today-goals__row-head--done .today-goals__row-icon {
  color: var(--q-positive);
  opacity: 1;
}

.today-goals__row-chevron {
  flex: none;
  opacity: 0.55;
}

.today-goals__list {
  padding: 0 4px 4px;
  border-top: 1px solid color-mix(in srgb, currentColor 8%, transparent);
}

.today-goals__item {
  min-height: 40px;
  padding: 0 6px;
  border-radius: 6px;
}

.today-goals__item:hover {
  background: color-mix(in srgb, var(--q-primary) 7%, transparent);
}

.today-goals__check {
  min-width: 32px;
  padding-right: 4px;
}

.today-goals__item-main {
  min-width: 0;
  padding: 4px 0;
}

.today-goals__item-title {
  overflow: hidden;
  font-size: 12px;
  line-height: 1.3;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-goals__item-meta {
  margin-top: 1px;
  overflow: hidden;
  font-size: 10px;
  line-height: 1.25;
  opacity: 0.6;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-goals__item-trailing {
  flex: none;
  padding-left: 8px;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
  opacity: 0.65;
  white-space: nowrap;
}

.today-goals__item--done .today-goals__item-title {
  opacity: 0.55;
  text-decoration: line-through;
}

.today-goals__item--done .today-goals__check,
.today-goals__item--done .today-goals__item-trailing {
  opacity: 0.65;
}

.today-goals__open-icon--done {
  color: var(--q-positive);
}

.today-goals__empty {
  padding: 10px 8px;
  font-size: 11px;
  text-align: center;
  opacity: 0.62;
}

.today-goals__more {
  display: flex;
  justify-content: center;
  padding: 2px 0 2px;
}

.today-goals__more-btn {
  font-size: 11px;
}

.today-goals__footer {
  display: flex;
  justify-content: flex-end;
  padding-top: 2px;
  border-top: 1px solid color-mix(in srgb, currentColor 8%, transparent);
}

.today-goals__review-btn {
  margin-top: 4px;
}

@media (max-width: 600px) {
  .today-card__head {
    padding: 8px 12px;
  }

  .today-card__body {
    padding: 0 12px 12px;
  }
}
</style>
