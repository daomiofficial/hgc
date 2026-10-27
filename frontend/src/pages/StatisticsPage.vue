<template>
  <q-page>

    <!-- HEADER -->
    <wrapper-card>
      <wrapper-header :title="'Statistics'">
        <template #info>
          <StatisticsPageInfo/>
        </template>
      </wrapper-header>

      <!-- STATISTICS TABS -->
      <q-card-section class="row items-center q-pb-none">
        <q-tabs
          v-model="activeTab"
          dense
        >
          <q-tab
            name="workout"
            label="Workout"
          />

          <q-tab
            name="todo"
            label="ToDo"
          />

          <q-tab
            name="nutrition"
            label="Ernährung"
          />
        </q-tabs>

        <q-space/>

        <!-- GOALS SETTINGS -->
        <q-btn
          v-if="activeTab !== 'nutrition'"
          flat
          dense
          no-caps
          color="primary"
          class="toolbar-btn"
          icon="mdi-target"
          :label="compactTabs ? undefined : 'Ziele'"
          @click="goalsDialogVisible = true"
        >
          <q-tooltip v-if="compactTabs">
            Ziele
          </q-tooltip>
        </q-btn>
      </q-card-section>
    </wrapper-card>

    <!-- OPTION: WORKOUT STATISTICS -->
    <template v-if="activeTab === 'workout'">

      <!-- WORKOUT STATISTICS TABS -->
      <wrapper-card>
        <q-card-section class="row items-center q-pb-none scroll">
          <q-tabs
            v-model="workoutView"
            dense
            inline-label
          >
            <q-tab
              name="raw"
              label="Rohdaten"
            />

            <q-tab
              name="day"
              label="Tag"
            />

            <q-tab
              name="week"
              label="Woche"
            />

            <q-tab
              name="week-bars"
              icon="mdi-chart-bar"
              :label="compactTabs ? undefined : 'Wochenbalken'"
            >
              <q-tooltip v-if="compactTabs">
                Wochenbalken
              </q-tooltip>
            </q-tab>

            <q-tab
              name="week-line"
              icon="mdi-chart-line"
              :label="compactTabs ? undefined : 'Wochenverlauf'"
            >
              <q-tooltip v-if="compactTabs">
                Wochenverlauf
              </q-tooltip>
            </q-tab>
          </q-tabs>
        </q-card-section>

        <q-separator/>

        <!-- DATE NAVIGATION -->
        <q-card-section class="row items-center justify-center" style="height: 60px">
          <DateNavigation
            v-model="selectedDate"
            show-today
          />
        </q-card-section>

        <q-separator/>

        <!-- RAW DATA -->
        <template v-if="workoutView === 'raw'">
          <q-card-section>

            <!-- LIST HEADER -->
            <div class="row items-center q-mb-sm">

              <q-space/>

              <!-- Button: enable drag -->
              <q-btn
                flat
                round
                dense
                class="q-mr-sm toolbar-btn"
                :icon="enableWorkoutDrag ? 'mdi-sort-variant-lock-open' : 'mdi-sort-variant-lock'"
                @click="enableWorkoutDrag = !enableWorkoutDrag"
              >
                <q-tooltip :delay="300">
                  {{ enableWorkoutDrag ? 'Lock editing' : 'Unlock editing' }}
                </q-tooltip>
              </q-btn>

              <!-- Button: add statistic entry -->
              <q-btn
                flat
                round
                dense
                class="library-btn"
                icon="add"
                @click="openAddEntryDialog(getLocalDateKey(selectedDate))"
              >
                <q-tooltip>
                  Add workout
                </q-tooltip>
              </q-btn>
            </div>

            <!-- SCROLLABLE STATISTICS LIST -->
            <div class="statistics-scroll">

              <div
                v-for="day in workoutStatisticsByDay"
                :key="day.date"
                class="statistics-day"
              >
                <!-- DATE -->
                <div class="text-h6 q-mb-sm">
                  {{ day.label }}
                </div>

                <!-- ENTRIES -->
                <VueDraggable
                  v-model="storeWorkoutStatistics.statistics[day.date]"
                  group="statistics"
                  class="statistics-list q-mb-lg"
                  :disabled="!enableWorkoutDrag"
                >
                  <q-item
                    v-for="entry in storeWorkoutStatistics.statistics[day.date]"
                    :key="entry.id"
                    dense
                    class="statistics-item"
                  >

                    <!-- DRAG HANDLE -->
                    <q-item-section
                      v-if="enableWorkoutDrag"
                      side
                    >
                      <q-icon
                        name="mdi-drag-horizontal-variant"
                        size="xs"
                      />
                    </q-item-section>

                    <q-item-section>
                      <template v-if="entry.type === 'video' || entry.type === 'skill'">
                        <q-item-label>
                          {{ entry.name }}

                          <span class="text-grey">
                          × {{ entry.count }}
                        </span>
                        </q-item-label>

                        <q-item-label
                          v-if="getVideoInfo(entry)"
                          caption
                          class="statistics-secondary"
                        >
                          <!-- Skill: Gesamtdauer = Reps × Zeit pro Rep. -->
                          <template v-if="entry.type === 'skill'">
                            {{ formatSkillTotal(entry) }}
                            ({{ entry.duration }} s/Rep)
                          </template>

                          <template v-else>
                            {{ formatDuration(getVideoInfo(entry).duration) }}
                          </template>

                          <span v-if="getVideoInfo(entry).category">
                            · {{ getVideoInfo(entry).category }}
                          </span>
                        </q-item-label>
                      </template>

                      <q-item-label v-else>
                        {{ entry.text }}
                      </q-item-label>
                    </q-item-section>

                    <!-- CONTROLS -->
                    <q-item-section
                      v-if="enableWorkoutDrag"
                      side
                    >
                      <div class="statistics-controls">

                        <q-btn
                          flat
                          dense
                          class="library-btn"
                          icon="remove"
                          :disable="entry.count <= 1"
                          @click.stop="decreaseCount(day.date, entry.id)"
                        >
                          <q-tooltip>
                            Remove one
                          </q-tooltip>
                        </q-btn>

                        <q-btn
                          flat
                          dense
                          class="library-btn"
                          icon="add"
                          @click.stop="increaseCount(day.date, entry.id)"
                        >
                          <q-tooltip>
                            Add one
                          </q-tooltip>
                        </q-btn>

                        <q-btn
                          flat
                          dense
                          class="library-btn"
                          icon="delete"
                          @click.stop="deleteEntry(day.date, entry.id)"
                        >
                          <q-tooltip>
                            Delete entry
                          </q-tooltip>
                        </q-btn>

                      </div>
                    </q-item-section>

                  </q-item>
                </VueDraggable>
              </div>

              <!-- EMPTY STATE -->
              <div
                v-if="workoutStatisticsByDay.length === 0"
                class="text-grey"
              >
                No workouts tracked yet.
              </div>

            </div>

          </q-card-section>
        </template>
        <!-- end RAW DATA -->

        <!-- DAILY DATA -->
        <template v-else-if="workoutView === 'day'">
          <q-card-section>

            <div
              v-for="day in workoutStatisticsByDay"
              :key="day.date"
              class="statistics-day-summary"
            >

              <!-- DAY HEADER -->
              <div
                class="row items-center justify-between q-mb-xs"
              >
                <div class="text-h6">
                  {{ day.label }}
                </div>

                <strong>
                  {{ formatDuration(day.summary.totalDuration) }}
                </strong>
              </div>

              <!-- CATEGORIES -->
              <div
                v-for="(duration, category) in day.summary.categories"
                :key="category"
                class="row items-center justify-between text-grey-7"
              >
            <span>
              {{ category }}
            </span>

                <span>
              {{ formatDuration(duration) }}
            </span>
              </div>

              <!-- DETAILS TOGGLE -->
              <div
                v-if="day.summary.entries.length > 0"
                class="row items-center q-mt-sm"
              >
                <q-btn
                  flat
                  dense
                  no-caps
                  class="text-grey toolbar-btn"
                  size="sm"
                  label="Aktivitäten"
                  :icon="expandedDays[day.date] ? 'expand_less' : 'expand_more'"
                  @click="toggleDayDetails(day.date)"
                />
              </div>

              <!-- DETAILS -->
              <div
                v-if="expandedDays[day.date]"
                class="q-mt-sm q-ml-md"
              >
                <div
                  v-for="entry in day.summary.entries"
                  :key="`${day.date}-${entry.name}-${entry.category}`"
                  class="row items-center justify-between text-caption"
                >
              <span>
                {{ entry.name }}
                <span class="text-grey">
                  × {{ entry.count }}
                </span>
              </span>

                  <span class="text-grey">
                {{ formatDuration(entry.totalDuration) }}
              </span>
                </div>
              </div>

              <q-separator class="q-mt-md"/>

            </div>

            <!-- EMPTY STATE -->
            <div
              v-if="workoutStatisticsByDay.length === 0"
              class="text-grey"
            >
              No workouts tracked yet.
            </div>

          </q-card-section>
        </template>
        <!-- end DAILY DATA -->

        <!-- WEEKLY DATA -->
        <template v-else-if="workoutView === 'week'">
          <q-card-section>

            <div
              v-for="week in workoutStatisticsByWeek"
              :key="week.startDate"
              class="statistics-week"
            >

              <!-- WEEK HEADER -->
              <div
                class="row items-center justify-between q-mb-sm"
              >
                <div>
                  <div class="text-h6">
                    {{ getWeekLabel(week.startDate) }}
                  </div>

                  <div class="text-caption text-grey">
                    {{ formatDateRange(week.startDate, week.endDate) }}
                  </div>
                </div>

                <strong>
                  {{ formatDuration(week.totalDuration) }}
                </strong>
              </div>

              <!-- CATEGORIES -->
              <div
                v-for="(duration, category) in week.categories"
                :key="category"
                class="row items-center justify-between text-grey-7"
              >
                <span>{{ category }}</span>

                <span>{{ formatDuration(duration) }}</span>
              </div>

              <!-- DAYS -->
              <div class="q-mt-md">

                <div class="text-caption text-grey q-mb-xs">
                  Tage
                </div>

                <div
                  v-for="day in week.days"
                  :key="day.date"
                  class="row items-center justify-between"
                >
                  <span>{{ getWeekdayLabel(day.date) }}</span>

                  <span :class="{'text-grey': day.totalDuration === 0}">
                    {{ formatDuration(day.totalDuration) }}
                  </span>
                </div>

              </div>

              <q-separator class="q-mt-md"/>

            </div>

            <!-- EMPTY STATE -->
            <div
              v-if="workoutStatisticsByWeek.length === 0"
              class="text-grey"
            >
              No workouts tracked yet.
            </div>

          </q-card-section>
        </template>
        <!-- end WEEKLY DATA -->

        <!-- WEEKLY CHART VIEWS -->
        <template v-else-if="workoutView === 'week-bars' || workoutView === 'week-line'">

          <!-- CATEGORY FILTER FOR CHARTS -->
          <q-card-section class="row items-center justify-center q-py-md">
            <q-select
              v-model="workoutCategory"
              :options="workoutCategoryOptions"
              emit-value
              map-options
              outlined
              dense
              options-dense
              label="Kategorie-Ansicht"
              style="width: 240px; max-width: 100%"
            />
          </q-card-section>

          <q-separator/>

          <!-- WEEKLY BAR CHARTS -->
          <template v-if="workoutView === 'week-bars'">
            <q-card-section>
              <div
                v-for="week in workoutChartWeeks"
                :key="week.startDate"
                class="q-mb-lg"
              >
                <WeeklyDurationBarChart
                  :week="week"
                  :category-series="workoutChartCategorySeries"
                  :goal="workoutChartGoal"
                />
                <q-separator class="q-mt-md"/>
              </div>

              <div
                v-if="!workoutChartHasData"
                class="text-grey"
              >
                {{ workoutChartEmptyMessage }}
              </div>
            </q-card-section>
          </template>
          <!-- end WEEKLY BAR CHARTS -->

          <!-- WEEKLY LINE CHARTS -->
          <template v-else>
            <q-card-section>
              <div
                v-for="week in workoutChartWeeks"
                :key="week.startDate"
                class="q-mb-lg"
              >
                <WeeklyDurationLineChart
                  :week="week"
                  :category-series="workoutChartCategorySeries"
                  :goal="workoutChartGoal"
                />
                <q-separator class="q-mt-md"/>
              </div>

              <div
                v-if="!workoutChartHasData"
                class="text-grey"
              >
                {{ workoutChartEmptyMessage }}
              </div>
            </q-card-section>
          </template>
          <!-- end WEEKLY LINE CHARTS -->

        </template>
        <!-- end WEEKLY CHART VIEWS -->

      </wrapper-card>
    </template>

    <!-- OPTION: TO-DO STATISTICS -->
    <template v-else-if="activeTab === 'todo'">
      <wrapper-card>

        <!-- TO-DO STATISTICS TABS -->
        <q-card-section class="row items-center q-pb-none scroll">
          <q-tabs
            v-model="todoView"
            dense
            inline-label
          >
            <q-tab
              name="raw"
              label="Rohdaten"
            />

            <q-tab
              name="week-bars"
              icon="mdi-chart-bar"
              :label="compactTabs ? undefined : 'Wochenbalken'"
            >
              <q-tooltip v-if="compactTabs">
                Wochenbalken
              </q-tooltip>
            </q-tab>

            <q-tab
              name="week-line"
              icon="mdi-chart-line"
              :label="compactTabs ? undefined : 'Wochenverlauf'"
            >
              <q-tooltip v-if="compactTabs">
                Wochenverlauf
              </q-tooltip>
            </q-tab>
          </q-tabs>
        </q-card-section>

        <q-separator/>

        <!-- DATE NAVIGATION -->
        <q-card-section class="row items-center justify-center" style="height: 60px">
          <DateNavigation
            v-model="selectedDate"
            show-today
          />
        </q-card-section>

        <q-separator/>

        <!-- RAW DATA -->
        <template v-if="todoView === 'raw'">
          <q-card-section>

            <!-- LIST HEADER -->
            <div class="row items-center q-mb-sm">

              <q-space/>

              <!-- Button: enable drag -->
              <q-btn
                flat
                round
                dense
                class="q-mr-sm toolbar-btn"
                :icon="enableTodoDrag ? 'mdi-sort-variant-lock-open' : 'mdi-sort-variant-lock'"
                @click="enableTodoDrag = !enableTodoDrag"
              >
                <q-tooltip :delay="300">
                  {{ enableTodoDrag ? 'Lock editing' : 'Unlock editing' }}
                </q-tooltip>
              </q-btn>

            </div>

            <!-- SCROLLABLE TO-DO LIST -->
            <div class="statistics-scroll">

              <div
                v-for="day in questStatisticsByDay"
                :key="day.date"
                class="statistics-day"
              >

                <!-- DATE -->
                <div class="text-h6 q-mb-sm">
                  {{ day.label }}
                </div>

                <!-- ENTRIES -->
                <VueDraggable
                  v-model="storeQuestStatistics.statistics[day.date]"
                  group="quest-statistics"
                  class="statistics-list q-mb-lg"
                  :disabled="!enableTodoDrag"
                >
                  <q-item
                    v-for="entry in day.entries"
                    :key="entry.id"
                    dense
                    class="statistics-item"
                  >

                    <!-- DRAG HANDLE -->
                    <q-item-section
                      v-if="enableTodoDrag"
                      side
                    >
                      <q-icon
                        name="mdi-drag-horizontal-variant"
                        size="xs"
                      />
                    </q-item-section>

                    <!-- TO-DO NAME -->
                    <q-item-section>
                      <q-item-label>
                        {{ entry.name }}
                      </q-item-label>
                    </q-item-section>

                    <!-- CONTROLS -->
                    <q-item-section
                      v-if="enableTodoDrag"
                      side
                    >
                      <div class="statistics-controls">

                        <q-btn
                          flat
                          dense
                          class="library-btn"
                          icon="delete"
                          @click.stop="storeQuestStatistics.deleteEntry(day.date, entry.id)"
                        >
                          <q-tooltip>
                            Delete entry
                          </q-tooltip>
                        </q-btn>

                      </div>
                    </q-item-section>

                  </q-item>
                </VueDraggable>

              </div>

              <!-- EMPTY STATE -->
              <div
                v-if="questStatisticsByDay.length === 0"
                class="text-grey"
              >
                No ToDos tracked yet.
              </div>

            </div>

          </q-card-section>
        </template>
        <!-- end RAW DATA -->

        <!-- WEEKLY BAR CHARTS -->
        <template v-else-if="todoView === 'week-bars'">
          <q-card-section>
            <div
              v-for="week in questStatisticsByWeek"
              :key="week.startDate"
              class="q-mb-lg"
            >
              <WeeklyBarChart
                :week="week"
                :summary="`Gesamt: ${formatTodoCount(week.totalTodos)}`"
                :format-value="formatTodoCount"
                :goal="todoDailyGoal"
                integer-ticks
                aria-label="Erledigte ToDos pro Tag"
              />
              <q-separator class="q-mt-md"/>
            </div>

            <div
              v-if="questStatisticsByWeek.length === 0"
              class="text-grey"
            >
              No ToDos tracked yet.
            </div>
          </q-card-section>
        </template>
        <!-- end WEEKLY BAR CHARTS -->

        <!-- WEEKLY LINE CHARTS -->
        <template v-else-if="todoView === 'week-line'">
          <q-card-section>
            <div
              v-for="week in questStatisticsByWeek"
              :key="week.startDate"
              class="q-mb-lg"
            >
              <WeeklyLineChart
                :week="week"
                :summary="`Gesamt: ${formatTodoCount(week.totalTodos)}`"
                :format-value="formatTodoCount"
                :goal="todoDailyGoal"
                integer-ticks
                aria-label="Erledigte ToDos pro Tag"
              />
              <q-separator class="q-mt-md"/>
            </div>

            <div
              v-if="questStatisticsByWeek.length === 0"
              class="text-grey"
            >
              No ToDos tracked yet.
            </div>
          </q-card-section>
        </template>
        <!-- end WEEKLY LINE CHARTS -->

      </wrapper-card>
    </template>

    <!-- OPTION: NUTRITION STATISTICS -->
    <template v-else-if="activeTab === 'nutrition'">
      <wrapper-card>
        <q-card-section class="row items-center justify-center" style="height: 60px">
          <DateNavigation
            v-model="selectedDate"
            v-model:period="nutritionPeriod"
            :available-periods="NUTRITION_PERIODS"
            show-today
          />
        </q-card-section>

        <q-separator/>

        <q-card-section>
          <div class="row items-center q-mb-md">
            <div>
              <div class="text-h6">
                Verlauf
              </div>

              <div class="text-caption text-grey">
                {{ nutritionRangeLabel }}
              </div>
            </div>

            <q-space/>

            <div class="text-right">
              <div class="text-caption text-grey">
                Ø Kalorien
              </div>

              <div class="text-subtitle1">
                {{ formatNumber(nutritionAverage.calories) }} kcal
              </div>
            </div>
          </div>

          <NutritionTrendChart
            v-if="!nutritionLoading"
            :days="nutritionChartDays"
            :target="storeNutrition.target"
            :series="NUTRITION_SERIES"
          />

          <div
            v-else
            class="text-grey"
          >
            Lade Daten …
          </div>

          <div
            v-if="!nutritionLoading && !nutritionHasData"
            class="text-grey q-mt-sm"
          >
            Für diesen Zeitraum sind noch keine Einträge vorhanden.
          </div>

          <!-- PER-DAY NUMBERS -->
          <div
            v-if="!nutritionLoading && nutritionHasData"
            class="q-mt-lg"
          >
            <div class="text-caption text-grey q-mb-xs">
              Tageswerte
            </div>

            <div class="nutrition-day-list">
              <div
                v-for="day in nutritionFilledDays"
                :key="day.date"
                class="row items-center justify-between"
              >
                <span>{{ day.listLabel }}</span>

                <span>
                  <span :style="{ color: NUTRIENT_COLORS.calories }">{{ formatNumber(day.calories) }} kcal</span> ·
                  <span :style="{ color: NUTRIENT_COLORS.carbs }">KH {{ formatNumber(day.carbs) }} g</span> ·
                  <span :style="{ color: NUTRIENT_COLORS.protein }">P {{ formatNumber(day.protein) }} g</span> ·
                  <span :style="{ color: NUTRIENT_COLORS.fat }">F {{ formatNumber(day.fat) }} g</span>
                </span>
              </div>
            </div>
          </div>
        </q-card-section>
      </wrapper-card>
    </template>

    <!-- ------- -->
    <!-- DIALOGS -->
    <!-- ------- -->

    <!-- STATISTICS GOALS DIALOG -->
    <StatisticsGoalsDialog v-model="goalsDialogVisible"/>

    <!-- ADD ENTRY DIALOG -->
    <q-dialog v-model="addEntryDialogVisible">
      <q-card style="width: 450px; max-width: 90vw;">

        <q-card-section class="row items-center">
          <div class="text-h6">
            Add workout
          </div>

          <q-space/>

          <q-btn
            flat
            round
            dense
            icon="close"
            @click="closeAddEntryDialog"
          />
        </q-card-section>

        <q-separator/>

        <q-card-section>
          <q-input
            v-model="newEntryText"
            outlined
            autofocus
            label="Activity"
            placeholder="e.g. 5km jogged"
            @keyup.enter="addTextEntry"
          />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            label="Cancel"
            @click="closeAddEntryDialog"
          />

          <q-btn
            color="primary"
            label="Add"
            @click="addTextEntry"
          />
        </q-card-actions>

      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
// region IMPORTS
import {computed, onMounted, ref, watch} from 'vue'
import {storeToRefs} from 'pinia'
import {useQuasar} from 'quasar'
import {VueDraggable} from "vue-draggable-plus"

import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {useStoreStatisticsUi} from '@/stores/storeStatisticsUi'
import {useStoreStatisticsGoals} from '@/stores/storeStatisticsGoals'
import {NUTRIENT_SERIES} from '@/stores/nutrition/nutritionDefinitions'
import {getDateKeyRange, getLocalDateKey, getMonthEnd, getMonthStart} from "@/utils/dateUtils"
import {formatDuration} from "@/utils/timeUtils"

import WrapperCard from "@/components/wrapper/WrapperCard.vue"
import WrapperHeader from "@/components/wrapper/WrapperHeader.vue"
import StatisticsPageInfo from '@/components/page-info/StatisticsPageInfo.vue'
import DateNavigation from '@/components/general/DateNavigation.vue'
import NutritionTrendChart from '@/components/statistics/NutritionTrendChart.vue'
import StatisticsGoalsDialog from '@/components/statistics/StatisticsGoalsDialog.vue'
import WeeklyBarChart from '@/components/statistics/WeeklyBarChart.vue'
import WeeklyLineChart from '@/components/statistics/WeeklyLineChart.vue'
import WeeklyDurationBarChart from '@/components/statistics/WeeklyDurationBarChart.vue'
import WeeklyDurationLineChart from '@/components/statistics/WeeklyDurationLineChart.vue'
// endregion

// region VARIABLES
const $q = useQuasar()

// Auf Android (und schmalen Displays) reicht für die Chart-Tabs das Icon.
const compactTabs = computed(() =>
  $q.platform.is.android || $q.screen.lt.sm
)

const storeWorkoutStatistics = useStoreWorkoutStatistics()
const storeVideoLibrary = useStoreVideoLibrary()
const storeQuestStatistics = useStoreQuestStatistics()
const storeNutrition = useStoreNutrition()
const storeStatisticsUi = useStoreStatisticsUi()
const storeStatisticsGoals = useStoreStatisticsGoals()

const {
  activeTab,
  workoutView,
  todoView,
  workoutCategory,
  nutritionPeriod,
  selectedDateKey
} = storeToRefs(storeStatisticsUi)

// Reihen im Ernährung-Verlauf. Kalorien laufen in der Primärfarbe (im
// Diagramm gibt es nur diese eine Linie), Makros in den Tracker-Farben.
const NUTRITION_SERIES = NUTRIENT_SERIES

// Zeiträume der Ernährungsstatistik. "year" bleibt vorerst reine
// Picker-Navigation, damit die Wochenansicht unverändert bleibt.
const NUTRITION_PERIODS = Object.freeze(['week', 'month'])

const goalsDialogVisible = ref(false)

// Tagesziele für die Wochen-Charts. 0 = kein Ziel, keine Linie.
const workoutDailyGoal = computed(() => {
  const minutes = storeStatisticsGoals.workoutDailyMinutes

  return minutes > 0
    ? {
        value: minutes,
        label: `Ziel ${formatDuration(minutes * 60)}`
      }
    : null
})

const todoDailyGoal = computed(() => {
  const count = storeStatisticsGoals.todoDailyCount

  return count > 0
    ? {
        value: count,
        label: `Ziel ${formatTodoCount(count)}`
      }
    : null
})

// Farben der Nährwerte für die Punkte in der Tagesliste.
const NUTRIENT_COLORS = Object.freeze(
  Object.fromEntries(
    NUTRIENT_SERIES.map(series => [series.key, series.color])
  )
)

const nutritionLoading = ref(false)

// Tageswerte des gewählten Zeitraums (für Chart + Liste).
const nutritionDays = ref([])

// Kategorie-Filter für die Wochen-Charts.
const WORKOUT_ALL_CATEGORIES = '__all__'
const WORKOUT_SPLIT_CATEGORIES = '__all_split__'

// Feste Farbpalette für die Kategorien im aufgeteilten Chart.
const WORKOUT_CATEGORY_COLORS = Object.freeze([
  '#ef5350',
  '#42a5f5',
  '#66bb6a',
  '#ffa726',
  '#ab47bc',
  '#26c6da',
  '#8d6e63',
  '#ec407a',
  '#7e57c2',
  '#26a69a'
])

// Letzten Zustand der Statistik-Ansichten speichern.
watch(
  [
    activeTab,
    workoutView,
    todoView,
    workoutCategory,
    nutritionPeriod,
    selectedDateKey
  ],
  () => storeStatisticsUi.saveStore()
)

// Die DateNavigation arbeitet mit Date-Objekten, gespeichert wird der
// lokale Tages-Schlüssel (YYYY-MM-DD), damit die Woche erhalten bleibt.
const selectedDate = computed({
  get: () => new Date(`${selectedDateKey.value}T12:00:00`),
  set: date => {
    selectedDateKey.value = getLocalDateKey(date)
  }
})

// Ausgewählte Woche: Montag bis Sonntag
const selectedWeekStart = computed(() => {
  const date = new Date(selectedDate.value)
  date.setHours(12, 0, 0, 0)

  const daysSinceMonday = (date.getDay() + 6) % 7
  date.setDate(date.getDate() - daysSinceMonday)

  return getLocalDateKey(date)
})

const selectedWeekEnd = computed(() => {
  const date = new Date(`${selectedWeekStart.value}T12:00:00`)
  date.setDate(date.getDate() + 6)

  return getLocalDateKey(date)
})

// Zeitraum der Ernährungsstatistik: Woche (Mo–So) oder Kalendermonat.
const nutritionRangeStart = computed(() => {
  if (nutritionPeriod.value === 'month') {
    return getLocalDateKey(getMonthStart(selectedDate.value))
  }

  return selectedWeekStart.value
})

const nutritionRangeEnd = computed(() => {
  if (nutritionPeriod.value === 'month') {
    return getLocalDateKey(getMonthEnd(selectedDate.value))
  }

  return selectedWeekEnd.value
})

const expandedDays = ref({})

const addEntryDialogVisible = ref(false)
const newEntryText = ref('')
const addEntryDate = ref(null)

const enableWorkoutDrag = ref(false)
const enableTodoDrag = ref(false)

const workoutStatisticsByDay = computed(() => {
  return Object.entries(storeWorkoutStatistics.statistics)
  .filter(([date]) =>
    date >= selectedWeekStart.value &&
    date <= selectedWeekEnd.value
  )
  .sort(([dateA], [dateB]) =>
    dateB.localeCompare(dateA)
  )
  .map(([date, entries]) => ({
    date,
    label: getDateLabel(date),
    entries,
    summary: storeWorkoutStatistics.getDailySummary(date)
  }))
})

const workoutStatisticsByWeek = computed(() => {
  const hasEntries = Object.keys(
    storeWorkoutStatistics.statistics
  ).some(date =>
    date >= selectedWeekStart.value &&
    date <= selectedWeekEnd.value
  )

  if (!hasEntries) {
    return []
  }

  return [
    storeWorkoutStatistics.getWeeklySummary(
      selectedWeekStart.value
    )
  ]
})

const workoutCategoryOptions = computed(() => {
  const categories = new Set()

  Object.values(storeWorkoutStatistics.statistics).forEach(entries => {
    entries.forEach(entry => {
      if (entry.type !== 'video' && entry.type !== 'skill') {
        return
      }

      categories.add(entry.category || 'Sonstiges')
    })
  })

  const categoryOptions = [...categories]
    .sort((a, b) => a.localeCompare(b, 'de'))
    .map((category, index) => ({
      label: category,
      value: category,
      color: WORKOUT_CATEGORY_COLORS[
        index % WORKOUT_CATEGORY_COLORS.length
      ]
    }))

  return [
    {
      label: 'Alle Kategorien',
      value: WORKOUT_ALL_CATEGORIES
    },
    {
      label: 'Alle Kategorien (aufgeteilt)',
      value: WORKOUT_SPLIT_CATEGORIES
    },
    ...categoryOptions
  ]
})

// Das globale Workout-Ziel gilt für alle Kategorien zusammen. In der
// Einzelkategorie-Ansicht wäre eine Linie auf den Kategorie-Wert
// irreführend, deshalb blenden wir sie dort aus.
const workoutChartGoal = computed(() => {
  if (
    workoutCategory.value === WORKOUT_ALL_CATEGORIES ||
    workoutCategory.value === WORKOUT_SPLIT_CATEGORIES
  ) {
    return workoutDailyGoal.value
  }

  return null
})

const workoutChartWeeks = computed(() => (
  workoutStatisticsByWeek.value
    .map(week => {
      if (
        workoutCategory.value === WORKOUT_ALL_CATEGORIES ||
        workoutCategory.value === WORKOUT_SPLIT_CATEGORIES
      ) {
        return week
      }

      const days = week.days.map(day => ({
        ...day,
        totalDuration: day.categories?.[workoutCategory.value] ?? 0
      }))

      return {
        ...week,
        totalDuration: days.reduce(
          (total, day) => total + day.totalDuration,
          0
        ),
        days
      }
    })
    .filter(week => week.totalDuration > 0)
))

const workoutChartCategorySeries = computed(() => {
  if (workoutCategory.value !== WORKOUT_SPLIT_CATEGORIES) {
    return null
  }

  const categoriesWithData = new Set()

  workoutStatisticsByWeek.value.forEach(week => {
    week.days.forEach(day => {
      Object.entries(day.categories ?? {}).forEach(([category, duration]) => {
        if ((Number(duration) || 0) > 0) {
          categoriesWithData.add(category)
        }
      })
    })
  })

  return workoutCategoryOptions.value
    .filter(option => categoriesWithData.has(option.value))
    .map(option => ({
      key: option.value,
      label: option.label,
      color: option.color
    }))
})

const workoutChartHasData = computed(() =>
  workoutChartWeeks.value.length > 0
)

const workoutChartEmptyMessage = computed(() => {
  if (workoutCategory.value === WORKOUT_ALL_CATEGORIES) {
    return 'No workouts tracked yet.'
  }

  if (workoutCategory.value === WORKOUT_SPLIT_CATEGORIES) {
    return 'Keine Workouts in dieser Woche.'
  }

  return 'Keine Workouts in dieser Kategorie.'
})

const questStatisticsByDay = computed(() => {
  return Object.entries(storeQuestStatistics.statistics)
  .filter(([date]) =>
    date >= selectedWeekStart.value &&
    date <= selectedWeekEnd.value
  )
  .sort(([dateA], [dateB]) =>
    dateB.localeCompare(dateA)
  )
  .map(([date, entries]) => ({
    date,
    label: getDateLabel(date),
    entries
  }))
})

const questStatisticsByWeek = computed(() => {
  const hasEntries = Object.keys(
    storeQuestStatistics.statistics
  ).some(date =>
    date >= selectedWeekStart.value &&
    date <= selectedWeekEnd.value
  )

  if (!hasEntries) {
    return []
  }

  const days = getDateKeyRange(
    selectedWeekStart.value,
    selectedWeekEnd.value
  ).map(date => ({
    date,
    value: storeQuestStatistics.statistics[date]?.length ?? 0
  }))

  return [{
    startDate: selectedWeekStart.value,
    endDate: selectedWeekEnd.value,
    totalTodos: days.reduce(
      (total, day) => total + day.value,
      0
    ),
    days
  }]
})

watch(
  () => storeWorkoutStatistics.statistics,
  () => {
    storeWorkoutStatistics.saveStore()
  },
  {
    deep: true
  }
)

watch(
  () => storeQuestStatistics.statistics,
  () => {
    storeQuestStatistics.saveStore()
  },
  {
    deep: true
  }
)

// region NUTRITION STATISTICS

/**
 * Lückenlose Tagesliste des gewählten Zeitraums, inkl. Chart- und
 * Listen-Label. Im Monatsmodus zeigt die Achse Tagesnummern, die Liste
 * kurze Datumsangaben.
 */
const nutritionChartDays = computed(() => (
  nutritionDays.value.map(day => (
    nutritionPeriod.value === 'month'
      ? {
          ...day,
          label: getDayOfMonthLabel(day.date),
          listLabel: formatShortDate(day.date)
        }
      : {
          ...day,
          label: getShortDayLabel(day.date),
          listLabel: getShortDayLabel(day.date)
        }
  ))
))

/**
 * Nur Tage mit Einträgen – die Liste soll keine leeren Zeilen zeigen.
 */
const nutritionFilledDays = computed(() => (
  nutritionChartDays.value.filter(day => day.calories > 0)
))

const nutritionHasData = computed(() => nutritionFilledDays.value.length > 0)

const nutritionAverage = computed(() => {
  const days = nutritionFilledDays.value

  if (days.length === 0) {
    return { calories: 0, carbs: 0, protein: 0, fat: 0 }
  }

  const sum = days.reduce(
    (acc, day) => ({
      calories: acc.calories + day.calories,
      carbs: acc.carbs + day.carbs,
      protein: acc.protein + day.protein,
      fat: acc.fat + day.fat
    }),
    { calories: 0, carbs: 0, protein: 0, fat: 0 }
  )

  return Object.fromEntries(
    Object.entries(sum).map(([key, value]) => [key, value / days.length])
  )
})

const nutritionRangeLabel = computed(() => {
  if (nutritionPeriod.value === 'month') {
    return selectedDate.value.toLocaleDateString('de-DE', {
      month: 'long',
      year: 'numeric'
    })
  }

  const start = formatShortDate(nutritionRangeStart.value)
  const end = formatShortDate(nutritionRangeEnd.value)

  return `${start} – ${end}`
})

/**
 * Lädt die Tageswerte des gewählten Zeitraums aus dem Store.
 */
async function refreshNutrition() {
  nutritionLoading.value = true

  try {
    await storeNutrition.loadStore()
    await storeNutrition.loadCatalog()

    const range = getDateKeyRange(
      nutritionRangeStart.value,
      nutritionRangeEnd.value
    )

    nutritionDays.value = await storeNutrition.getDailyTotals(range)
  } finally {
    nutritionLoading.value = false
  }
}

// Laden, sobald der Tab geöffnet oder der Zeitraum gewechselt wird.
watch(
  [activeTab, nutritionRangeStart, nutritionRangeEnd],
  async () => {
    if (activeTab.value === 'nutrition') {
      await refreshNutrition()
    }
  },
  { immediate: true }
)

// endregion
// endregion

onMounted(async () => {
  await storeWorkoutStatistics.loadStore()
  await storeQuestStatistics.loadStore()

  // await storeWorkoutStatistics.loadFromApi()
})

// region FUNCTIONS
function decreaseCount(date, entryId) {
  storeWorkoutStatistics.decreaseCount(
    date,
    entryId
  )
}

function increaseCount(date, entryId) {
  storeWorkoutStatistics.increaseCount(
    date,
    entryId
  )
}

function addTextEntry() {
  const text = newEntryText.value.trim()

  if (!text) {
    return
  }

  storeWorkoutStatistics.addTextEntry(
    text,
    addEntryDate.value
  )

  closeAddEntryDialog()
}

function openAddEntryDialog(date) {
  addEntryDate.value = date
  newEntryText.value = ''
  addEntryDialogVisible.value = true
}

function closeAddEntryDialog() {
  addEntryDialogVisible.value = false
  newEntryText.value = ''
  addEntryDate.value = null
}

function deleteEntry(date, entryId) {
  storeWorkoutStatistics.deleteEntry(
    date,
    entryId
  )
}

function toggleDayDetails(date) {
  expandedDays.value[date] =
    !expandedDays.value[date]
}

// endregion

// region HELPER FUNCTIONS
function getDateLabel(date) {  const today = getLocalDateKey()
  const yesterday = getLocalDateKey(
    new Date(Date.now() - 24 * 60 * 60 * 1000)
  )

  if (date === today) {
    return 'Today'
  }

  if (date === yesterday) {
    return 'Yesterday'
  }

  const [year, month, day] = date.split('-')

  return `${day}.${month}.${year}`
}

/**
 * Kurzes Tageslabel für die Chart-Achse (z. B. "Mo").
 */
function getShortDayLabel(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('de-DE', {
    weekday: 'short'
  }).replace('.', '')
}

/**
 * Tagesnummer für die Monats-Achse (z. B. "27").
 */
function getDayOfMonthLabel(date) {
  return String(new Date(`${date}T12:00:00`).getDate())
}

/**
 * Kurzes Datum (z. B. "27.10.") für Zeitraum-Überschriften.
 */
function formatShortDate(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit'
  })
}

const nutritionNumberFormatter = new Intl.NumberFormat('de-DE', {
  maximumFractionDigits: 0
})

function formatNumber(value) {
  const number = Number(value)

  return nutritionNumberFormatter.format(Number.isFinite(number) ? number : 0)
}

/**
 * Anzahl erledigter ToDos für Chart-Tooltips und Wochensummen.
 */
function formatTodoCount(count) {
  const value = Math.max(0, Math.round(Number(count) || 0))

  return `${value} ${value === 1 ? 'ToDo' : 'ToDos'}`
}

/**
 * Gesamtdauer eines Skill-Eintrags (Reps × Sekunden pro Rep).
 * Unter einer Minute in Sekunden, damit kurze Einheiten nicht als
 * "0 min" erscheinen; darüber wie überall sonst in Minuten.
 */
function formatSkillTotal(entry) {
  const total =
    (Number(entry.duration) || 0) *
    (Number(entry.count) || 0)

  return total < 60 ? `${total} s` : formatDuration(total)
}

function getVideoInfo(entry) {
  // 'skill' nutzt dieselbe Struktur (duration = Sekunden pro Einheit,
  // count = Anzahl Einheiten); die Library dient nur Video-Einträgen
  // als Fallback für Altdaten.
  if (entry.type !== 'video' && entry.type !== 'skill') {
    return null
  }  // Die Statistikdaten sind die primäre Quelle.
  // Die Library dient nur als Fallback für alte Einträge.
  const libraryVideo = storeVideoLibrary.videos.find(
    video => video.id === entry.videoId
  )

  return {
    duration: entry.duration ?? libraryVideo?.duration ?? 0,
    category: entry.category ?? libraryVideo?.category ?? null
  }
}

function getWeekLabel(date) {
  const [year, month, day] = date.split('-')

  const targetDate =
    new Date(`${year}-${month}-${day}T12:00:00`)

  const firstThursday = new Date(targetDate)

  firstThursday.setDate(
    targetDate.getDate() +
    (4 - (targetDate.getDay() || 7))
  )

  const firstDayOfYear =
    new Date(firstThursday.getFullYear(), 0, 1)

  const weekNumber =
    Math.ceil(
      (
        (
          firstThursday -
          firstDayOfYear
        ) / 86400000 + 1
      ) / 7
    )

  return `KW ${weekNumber}`
}

function formatDateRange(startDate, endDate) {
  const [, startMonth, startDay] =
    startDate.split('-')

  const [, endMonth, endDay] =
    endDate.split('-')

  if (startMonth === endMonth) {
    return `${startDay}.${startMonth}. – ${endDay}.${endMonth}.`
  }

  return `${startDay}.${startMonth}. – ${endDay}.${endMonth}.`
}

function getWeekdayLabel(date) {
  const dateObject =
    new Date(`${date}T12:00:00`)

  return dateObject.toLocaleDateString(
    'de-DE',
    {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit'
    }
  )
}

// endregion
</script>

<style lang="scss">
.library-btn {
  border: 0 !important;
}

.statistics-list {
  border: 1px solid rgba(0, 0, 0, 0.12);
  border-radius: 4px;
  overflow: hidden;

  .body--dark & {
    border-color: rgba(255, 255, 255, 0.28);
  }
}

.nutrition-day-list {
  max-height: 280px;
  overflow-y: auto;
  padding-right: 4px;
}

.statistics-item {
  border-bottom: 1px solid rgba(0, 0, 0, 0.12);

  .body--dark & {
    border-bottom-color: rgba(255, 255, 255, 0.28);
  }

  &:last-child {
    border-bottom: 0;
  }
}

.statistics-controls {
  display: flex;
  align-items: center;
}

//.body--dark .statistics-item {
//  border: 1px solid white;
//}

.statistics-scroll {
  max-height: 500px;
  overflow-y: auto;
  padding-right: 4px;
}

.statistics-day {
  margin-bottom: 16px;
}

.statistics-day-summary {
  padding-bottom: 4px;
}

.statistics-secondary {
  color: #616161;
  opacity: 1 !important;

  .body--dark & {
    color: rgba(255, 255, 255, 0.7);
  }
}
</style>
