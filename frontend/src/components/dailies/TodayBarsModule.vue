<!--
  `today-bars` – Tagesziel-Bars (read-only Aggregator).

  Liest Dailies/Quests, Workout-Statistik, Ernährung, Schlaf und die
  Statistik-Ziele aus den bestehenden Stores. Gespeichert wird hier nur die
  Konfiguration, welche Bars sichtbar sind (`data[0].bars`).
-->
<template>
  <q-card class="rlg-module today-card">
    <q-card-section class="today-card__head row items-center no-wrap">
      <q-icon
        name="mdi-target"
        size="18px"
        class="today-card__head-icon"
      />

      <div class="today-card__title">
        {{ moduleData?.title || $t('Dailies.todayBars.title') }}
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
              {{ $t('Dailies.todayBars.settingsTitle') }}
            </div>

            <q-list dense>
              <q-item
                v-for="key in TODAY_BARS_KEYS"
                :key="key"
                tag="label"
                class="today-card__menu-row"
              >
                <q-item-section side>
                  <q-checkbox
                    dense
                    :model-value="config.bars[key]"
                    @update:model-value="toggleBar(key)"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>
                    {{ $t(`Dailies.todayBars.items.${key}`) }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </div>
        </QMenuWrapper>
      </BtnWrapper>
    </q-card-section>

    <q-card-section class="q-pt-none today-card__body">
      <TodayJumpArea
        v-for="bar in bars"
        :key="bar.key"
        class="today-bar-host"
        :target="bar.target"
        :tooltip="$t('Dailies.jump.openNamed', {name: bar.label})"
        :aria-label="$t('Dailies.jump.openNamed', {name: bar.label})"
      >
        <div
          class="today-bar"
          :class="{'today-bar--empty': bar.ratio === null}"
          :style="{'--today-bar-color': `var(--q-${bar.color})`}"
        >
          <div
            v-if="bar.ratio !== null"
            class="today-bar__fill"
            :style="{width: `${clampedRatio(bar.ratio) * 100}%`}"
          />

          <div class="today-bar__content">
            <span class="today-bar__label">
              <q-icon :name="bar.icon" size="14px" class="today-bar__icon"/>
              {{ bar.label }}
            </span>

            <span class="today-bar__value">{{ bar.valueLabel }}</span>
          </div>
        </div>
      </TodayJumpArea>

      <div v-if="!bars.length" class="today-card__empty">
        {{ $t('Dailies.todayBars.allHidden') }}
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
import {computed, onMounted, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import TodayJumpArea from '@/components/dailies/TodayJumpArea.vue'

import {useModuleInstance} from '@/composables/useModuleInstance'
import {useRLGPagesStore} from '@/stores/RLG/page-store'
import {useDailiesPageStore} from '@/stores/dailiesPageStore'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {useStoreSleep} from '@/stores/RLG/storeSleep'
import {useStoreStatisticsGoals} from '@/stores/storeStatisticsGoals'

import {
  TODAY_BARS_KEYS,
  normalizeTodayBarsData,
  resolveTodayBarsConfig
} from '@/data/dailies/dailiesPageLayout'
import {resolveTodayBarTarget} from '@/data/dailies/todayTargets'
import {
  SLEEP_TARGET_HOURS,
  collectDailiesProgress,
  collectQuestsToday,
  collectWorkoutToday,
  countNutritionEntriesForDay,
  getSleepForDay
} from '@/data/dailies/todayMetrics'

import {getLocalDateKey} from '@/utils/dateUtils'
import {formatDuration} from '@/utils/timeUtils'

const props = defineProps({
  id: {
    type: [String, Number],
    required: true
  }
})

const {t} = useI18n()

const instance = useModuleInstance(props.id)
const todayKey = getLocalDateKey()

const rlgPagesStore = useRLGPagesStore()
const dailiesPageStore = useDailiesPageStore()
const questStatisticsStore = useStoreQuestStatistics()
const workoutStatisticsStore = useStoreWorkoutStatistics()
const nutritionStore = useStoreNutrition()
const sleepStore = useStoreSleep()
const goalsStore = useStoreStatisticsGoals()

const settingsOpen = ref(false)

const moduleData = computed(() => instance.data.value ?? {})
const config = computed(() => resolveTodayBarsConfig(moduleData.value))

const nutritionEntriesCount = computed(() =>
  countNutritionEntriesForDay(nutritionStore.days, todayKey)
)
const nutritionCalories = ref(null)
let nutritionRequest = 0

async function refreshNutritionTotals() {
  const request = ++nutritionRequest

  if (nutritionEntriesCount.value <= 0) {
    nutritionCalories.value = 0
    return
  }

  try {
    await nutritionStore.loadCatalog()
    const totals = await nutritionStore.getTotals(todayKey)

    if (request === nutritionRequest) {
      nutritionCalories.value = Math.max(0, Number(totals?.calories) || 0)
    }
  } catch (error) {
    console.error('[TodayBars] Ernährungssumme konnte nicht geladen werden:', error)

    if (request === nutritionRequest) {
      nutritionCalories.value = null
    }
  }
}

onMounted(refreshNutritionTotals)

watch(
  () => nutritionStore.days?.[todayKey],
  refreshNutritionTotals,
  {deep: true}
)

function toggleBar(key) {
  const data = instance.data.value

  if (!data) {
    return
  }

  const normalized = normalizeTodayBarsData(data)
  normalized.bars[key] = !normalized.bars[key]
  instance.save()
}

function clampedRatio(value) {
  return Math.min(1, Math.max(0, Number(value) || 0))
}

function allPageModules() {
  return [
    ...(rlgPagesStore.allModules ?? []),
    ...(dailiesPageStore.modules ?? [])
  ]
}

const dailiesModuleId = computed(() => {
  const module = (dailiesPageStore.modules ?? []).find(entry =>
    entry?.type === 'dailies' && entry.id
  )

  return module?.id ? String(module.id) : ''
})

function barTarget(key) {
  return resolveTodayBarTarget(key, {
    dailiesModuleId: dailiesModuleId.value
  })
}

const bars = computed(() => {
  const visible = config.value.bars
  const modules = allPageModules()
  const noData = t('Dailies.common.noData')
  const result = []

  if (visible.dailies) {
    const {done, total} = collectDailiesProgress(modules, todayKey)
    const hasData = total > 0

    result.push({
      key: 'dailies',
      icon: 'mdi-format-list-checks',
      color: 'primary',
      label: t('Dailies.todayBars.items.dailies'),
      ratio: hasData ? done / total : null,
      valueLabel: hasData
        ? `${done} / ${total}`
        : t('Dailies.todayBars.noDailies'),
      target: barTarget('dailies')
    })
  }

  if (visible.quests) {
    const {done, max, hasData} = collectQuestsToday(
      modules,
      questStatisticsStore.statistics,
      todayKey,
      goalsStore.todoDailyCount
    )

    result.push({
      key: 'quests',
      icon: 'mdi-checkbox-marked-circle-auto-outline',
      color: 'secondary',
      label: t('Dailies.todayBars.items.quests'),
      ratio: max > 0 ? done / max : null,
      valueLabel: max > 0
        ? `${done} / ${max}`
        : (hasData ? `${done}` : noData),
      target: barTarget('quests')
    })
  }

  if (visible.training) {
    const workout = collectWorkoutToday(
      workoutStatisticsStore.statistics,
      todayKey
    )
    const goalMinutes = Math.max(
      0,
      Math.floor(Number(goalsStore.workoutDailyMinutes) || 0)
    )
    const hasData = goalMinutes > 0 || workout.hasEntries

    result.push({
      key: 'training',
      icon: 'mdi-dumbbell',
      color: 'positive',
      label: t('Dailies.todayBars.items.training'),
      ratio: goalMinutes > 0 ? workout.minutes / goalMinutes : null,
      valueLabel: goalMinutes > 0
        ? `${workout.minutes} / ${goalMinutes} min`
        : (hasData ? `${workout.minutes} min` : noData),
      target: barTarget('training')
    })
  }

  if (visible.nutrition) {
    const hasEntries = nutritionEntriesCount.value > 0
    const target = Math.max(
      0,
      Math.round(Number(nutritionStore.target?.calories) || 0)
    )
    const calories = nutritionCalories.value
    const hasValue = calories !== null && Number.isFinite(Number(calories))
    const current = hasValue ? Math.round(Number(calories)) : null

    result.push({
      key: 'nutrition',
      icon: 'mdi-food-apple-outline',
      color: 'warning',
      label: t('Dailies.todayBars.items.nutrition'),
      ratio: hasEntries && hasValue && target > 0 ? current / target : null,
      valueLabel: !hasEntries
        ? noData
        : (hasValue
          ? (target > 0
            ? `${current.toLocaleString()} / ${target.toLocaleString()} kcal`
            : `${current.toLocaleString()} kcal`)
          : '…'),
      target: barTarget('nutrition')
    })
  }

  if (visible.sleep) {
    const sleep = getSleepForDay(sleepStore.sessions, todayKey)
    const hasData = sleep.count > 0 && sleep.durationMs > 0
    const targetMs = SLEEP_TARGET_HOURS * 60 * 60 * 1000

    result.push({
      key: 'sleep',
      icon: 'mdi-bed-outline',
      color: 'info',
      label: t('Dailies.todayBars.items.sleep'),
      ratio: hasData ? sleep.durationMs / targetMs : null,
      valueLabel: hasData
        ? `${formatDuration(sleep.durationMs / 1000)} / ${SLEEP_TARGET_HOURS}h`
        : noData,
      target: barTarget('sleep')
    })
  }

  return result
})
</script>

<style scoped lang="scss">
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
  min-width: 220px;
}

.today-card__menu-title {
  margin-bottom: 4px;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.65;
}

.today-card__menu-row {
  padding: 2px 0;
  min-height: 30px;
}

.today-card__empty {
  font-size: 12px;
  text-align: center;
  opacity: 0.65;
}

/* Daten IN der Bar (Vorbild SkillMasteryBar): flache Track-Bar mit
   Inset-Overlay, Fortschritt als dezente Füllung. Theme-neutral über
   currentColor + Quasar-Farbvariable, in Dark und Light lesbar. */
.today-bar-host {
  display: block;
  border-radius: 999px;
}

.today-bar {
  position: relative;
  height: 26px;
  overflow: hidden;
  border: 1px solid color-mix(in srgb, currentColor 9%, transparent);
  border-radius: 999px;
  background: color-mix(in srgb, currentColor 7%, transparent);
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.today-bar-host:hover .today-bar,
.today-bar-host:focus-visible .today-bar {
  border-color: color-mix(in srgb, var(--q-primary) 45%, transparent);
  background: color-mix(in srgb, var(--q-primary) 8%, transparent);
}

.today-bar__fill {
  position: absolute;
  inset: 0 auto 0 0;
  border-radius: inherit;
  background: linear-gradient(
    90deg,
    color-mix(in srgb, var(--today-bar-color) 28%, transparent),
    color-mix(in srgb, var(--today-bar-color) 48%, transparent)
  );
  transition: width 0.35s ease;
}

.today-bar__content {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 100%;
  padding: 0 10px;
  min-width: 0;
}

.today-bar__label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  overflow: hidden;
  font-size: 12px;
  font-weight: 500;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-bar__icon {
  flex: none;
  color: var(--today-bar-color);
}

.today-bar__value {
  flex: none;
  font-size: 11px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.today-bar--empty .today-bar__label,
.today-bar--empty .today-bar__value {
  opacity: 0.55;
}

.today-bar--empty .today-bar__icon {
  opacity: 0.6;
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
