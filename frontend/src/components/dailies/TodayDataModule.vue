<!--
  `today-data` – kompakte Tagesdaten (read-only).

  Zeigt Schlaf der letzten Nacht, aktive Tage, Reps/XP heute und den
  Journal-Status. Alle Werte werden aus bestehenden Stores abgeleitet.
  Welche Tiles sichtbar sind, steht in `data[0].tiles` (Default: alle an).
-->
<template>
  <q-card class="rlg-module today-card">
    <q-card-section class="today-card__head row items-center no-wrap">
      <q-icon
        name="mdi-chart-timeline-variant"
        size="18px"
        class="today-card__head-icon"
      />

      <div class="today-card__title">
        {{ moduleData?.title || $t('Dailies.todayData.title') }}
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
              {{ $t('Dailies.todayData.settingsTitle') }}
            </div>

            <q-list dense>
              <q-item
                v-for="key in TODAY_DATA_TILES_KEYS"
                :key="key"
                tag="label"
                class="today-card__menu-row"
              >
                <q-item-section side>
                  <q-checkbox
                    dense
                    :model-value="config.tiles[key]"
                    @update:model-value="toggleTile(key)"
                  />
                </q-item-section>

                <q-item-section>
                  <q-item-label>
                    {{ $t(`Dailies.todayData.${key}`) }}
                  </q-item-label>
                </q-item-section>
              </q-item>
            </q-list>
          </div>
        </QMenuWrapper>
      </BtnWrapper>
    </q-card-section>

    <q-card-section class="q-pt-none today-card__body">
      <div v-if="visibleTiles.length" class="today-data__grid">
        <TodayJumpArea
          v-for="tile in visibleTiles"
          :key="tile.key"
          class="today-data__tile-host"
          :target="tile.target"
          :tooltip="$t('Dailies.jump.openNamed', {name: tile.label})"
          :aria-label="$t('Dailies.jump.openNamed', {name: tile.label})"
        >
          <div
            class="today-data__tile"
            :class="{'today-data__tile--empty': tile.empty}"
          >
            <div class="today-data__tile-label">
              <q-icon :name="tile.icon" size="13px"/>
              <span>{{ tile.label }}</span>
            </div>

            <div class="today-data__tile-value">{{ tile.value }}</div>
          </div>
        </TodayJumpArea>
      </div>

      <div v-else class="today-card__empty">
        {{ $t('Dailies.todayData.allHidden') }}
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import TodayJumpArea from '@/components/dailies/TodayJumpArea.vue'

import {useModuleInstance} from '@/composables/useModuleInstance'
import {useCharacterStats} from '@/composables/useCharacterStats'
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {useStoreSleep} from '@/stores/RLG/storeSleep'
import {useStoreActivities} from '@/stores/activities/storeActivities'
import {useStoreJournal} from '@/stores/journal/storeJournal'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'

import {
  TODAY_DATA_TILES_KEYS,
  normalizeTodayDataData,
  resolveTodayDataConfig
} from '@/data/dailies/dailiesPageLayout'
import {resolveTodayDataTileTarget} from '@/data/dailies/todayTargets'
import {
  collectCharacterXpToday,
  collectWorkoutToday,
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

const {stats} = useCharacterStats()
const workoutStatisticsStore = useStoreWorkoutStatistics()
const questStatisticsStore = useStoreQuestStatistics()
const nutritionStore = useStoreNutrition()
const sleepStore = useStoreSleep()
const activitiesStore = useStoreActivities()
const journalStore = useStoreJournal()
const skillTreeSettings = useSkillTreeSettingsStore()

const settingsOpen = ref(false)

const moduleData = computed(() => instance.data.value ?? {})
const config = computed(() => resolveTodayDataConfig(moduleData.value))

const workoutToday = computed(() =>
  collectWorkoutToday(workoutStatisticsStore.statistics, todayKey)
)

const sleepToday = computed(() =>
  getSleepForDay(sleepStore.sessions, todayKey)
)

const xpToday = computed(() => collectCharacterXpToday({
  workoutStatistics: workoutStatisticsStore.statistics,
  questStatistics: questStatisticsStore.statistics,
  nutritionDays: nutritionStore.days,
  activityEntries: activitiesStore.getEntriesForDay(todayKey),
  dateKey: todayKey,
  pointsPerMinute: skillTreeSettings.trackingPointsPerMinute,
  pointsPerRep: skillTreeSettings.trackingPointsPerRep
}))

const journalDone = computed(() =>
  Boolean(journalStore.getEntry(todayKey)?.text?.trim())
)

function toggleTile(key) {
  const data = instance.data.value

  if (!data) {
    return
  }

  const normalized = normalizeTodayDataData(data)
  normalized.tiles[key] = !normalized.tiles[key]
  instance.save()
}

const tiles = computed(() => {
  const noData = t('Dailies.common.noData')
  const sleepHasData = sleepToday.value.count > 0 && sleepToday.value.durationMs > 0

  return [
    {
      key: 'sleep',
      icon: 'mdi-bed-outline',
      label: t('Dailies.todayData.sleep'),
      value: sleepHasData
        ? formatDuration(sleepToday.value.durationMs / 1000)
        : noData,
      empty: !sleepHasData,
      target: resolveTodayDataTileTarget('sleep')
    },
    {
      key: 'activeDays',
      icon: 'mdi-calendar-check-outline',
      label: t('Dailies.todayData.activeDays'),
      value: String(stats.value.activeDays ?? 0),
      empty: false,
      target: resolveTodayDataTileTarget('activeDays')
    },
    {
      key: 'reps',
      icon: 'mdi-dumbbell',
      label: t('Dailies.todayData.reps'),
      value: workoutToday.value.reps.toLocaleString(),
      empty: false,
      target: resolveTodayDataTileTarget('reps')
    },
    {
      key: 'xp',
      icon: 'mdi-star-four-points-outline',
      label: t('Dailies.todayData.xp'),
      value: `+${xpToday.value.toLocaleString()} XP`,
      empty: false,
      target: resolveTodayDataTileTarget('xp')
    },
    {
      key: 'journal',
      icon: journalDone.value
        ? 'mdi-notebook-check-outline'
        : 'mdi-notebook-outline',
      label: t('Dailies.todayData.journal'),
      value: journalDone.value
        ? t('Dailies.todayData.journalDone')
        : t('Dailies.todayData.journalOpen'),
      empty: !journalDone.value,
      target: resolveTodayDataTileTarget('journal')
    }
  ]
})

const visibleTiles = computed(() => {
  const visible = config.value.tiles

  return tiles.value.filter(tile => visible[tile.key] !== false)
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

.today-data__grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(128px, 1fr));
  gap: 8px;
}

.today-data__tile-host {
  display: flex;
  min-width: 0;
  border-radius: 8px;
}

.today-data__tile {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  padding: 8px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb, currentColor 10%, transparent);
  background: color-mix(in srgb, currentColor 4%, transparent);
  transition: border-color 0.15s ease, background-color 0.15s ease;
}

.today-data__tile-host:hover .today-data__tile,
.today-data__tile-host:focus-visible .today-data__tile {
  border-color: color-mix(in srgb, var(--q-primary) 45%, transparent);
  background: color-mix(in srgb, var(--q-primary) 8%, transparent);
}

.today-data__tile-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
  overflow: hidden;
  font-size: 11px;
  opacity: 0.7;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-data__tile-value {
  min-width: 0;
  overflow: hidden;
  font-size: 14px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.today-data__tile--empty .today-data__tile-value {
  opacity: 0.55;
  font-weight: 400;
}

@media (max-width: 600px) {
  .today-data__grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
