<template>
  <q-page>

    <!-- HEADER -->
    <wrapper-card>
      <wrapper-header :title="$t('statistics.page.title')">
        <template #info>
          <StatisticsPageInfo/>
        </template>
      </wrapper-header>

      <!-- STATISTICS TABS -->
      <q-card-section class="row items-center q-pb-none">
        <q-tabs
          v-model="activeTab"
          dense
          mobile-arrows
        >
          <q-tab
            name="character"
            :label="$t('statistics.page.tabs.character')"
          />

          <q-tab
            name="workout"
            :label="$t('statistics.page.tabs.workout')"
          />

          <q-tab
            name="todo"
            :label="$t('statistics.page.tabs.todo')"
          />

          <q-tab
            name="nutrition"
            :label="$t('statistics.page.tabs.nutrition')"
          />

          <!-- Fünfter Tab: Bewegungs-Aktivitäten. -->
          <q-tab
            name="activities"
            :label="$t('statistics.page.tabs.activities')"
          />
        </q-tabs>

        <q-space/>

        <!-- GOALS SETTINGS -->
        <q-btn
          v-if="activeTab === 'workout' || activeTab === 'todo'"
          flat
          dense
          no-caps
          color="primary"
          class="toolbar-btn"
          icon="mdi-target"
          :label="compactTabs ? undefined : $t('statistics.page.goals')"
          @click="goalsDialogVisible = true"
        >
          <q-tooltip v-if="compactTabs">
            {{ $t('statistics.page.goals') }}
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
              :label="$t('statistics.page.rawData')"
            />

            <q-tab
              name="day"
              :label="$t('statistics.page.day')"
            />

            <q-tab
              name="week"
              :label="$t('statistics.page.week')"
            />

            <q-tab
              name="week-bars"
              icon="mdi-chart-bar"
              :label="compactTabs ? undefined : $t('statistics.page.barChart')"
            >
              <q-tooltip v-if="compactTabs">
                {{ $t('statistics.page.barChart') }}
              </q-tooltip>
            </q-tab>

            <q-tab
              name="week-line"
              icon="mdi-chart-line"
              :label="compactTabs ? undefined : $t('statistics.page.lineChart')"
            >
              <q-tooltip v-if="compactTabs">
                {{ $t('statistics.page.lineChart') }}
              </q-tooltip>
            </q-tab>

            <q-tab
              name="heatmap"
              icon="mdi-calendar-month"
              :label="compactTabs ? undefined : $t('statistics.heatmap.label')"
            >
              <q-tooltip v-if="compactTabs">
                {{ $t('statistics.heatmap.label') }}
              </q-tooltip>
            </q-tab>
          </q-tabs>
        </q-card-section>

        <q-separator/>

        <!-- DATE NAVIGATION (Heatmap nutzt einen festen Zeitraum bis heute) -->
        <q-card-section
          v-if="workoutView !== 'heatmap'"
          class="row items-center justify-center"
          style="height: 60px"
        >
          <DateNavigation
            v-model="selectedDate"
            :period="workoutNavigationPeriod"
            :available-periods="workoutChartPeriods"
            show-today
            @update:period="workoutPeriod = $event"
          />
        </q-card-section>

        <q-card-section
          v-else
          class="row items-center justify-center q-py-md"
        >
          <q-select
            v-model="heatmapDays"
            :options="HEATMAP_DAYS_OPTIONS"
            emit-value
            map-options
            outlined
            dense
            options-dense
            :label="$t('statistics.heatmap.rangeLabel')"
            class="heatmap-range-select"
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
                  {{ enableWorkoutDrag ? $t('statistics.page.lockEditing') : $t('statistics.page.unlockEditing') }}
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
                  {{ $t('statistics.page.addWorkout') }}
                </q-tooltip>
              </q-btn>
            </div>

            <!-- DRAG HINT -->
            <div
              v-if="enableWorkoutDrag"
              class="text-caption text-grey q-mb-sm"
            >
              {{ $t('statistics.page.dragHint') }}
            </div>

            <!-- SCROLLABLE STATISTICS LIST -->
            <div class="statistics-scroll">

              <div
                v-for="day in workoutRawDays"
                :key="day.date"
                class="statistics-day"
                :data-date="day.date"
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
                  :class="{ 'statistics-list--empty': enableWorkoutDrag && !(storeWorkoutStatistics.statistics[day.date]?.length) }"
                  :data-date="day.date"
                  :disabled="!enableWorkoutDrag"
                  @start="event => onWorkoutDragStart(event, day.date)"
                  @end="onWorkoutDragEnd"
                >
                  <q-item
                    v-for="entry in storeWorkoutStatistics.statistics[day.date]"
                    :key="entry.id"
                    :data-entry-id="entry.id"
                    dense
                    class="statistics-item"
                  >

                    <!-- DRAG HANDLE -->
                    <q-item-section
                      v-if="enableWorkoutDrag && entry.source !== 'challenge'"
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

                          <span
                            v-if="entry.type === 'skill'"
                            class="text-grey statistics-skill-parts"
                          >
                            <span
                              v-if="entry.count > 0"
                              class="statistics-skill-part"
                            >
                              {{ entry.count }} {{ $t('workoutBuilder.reps') }}
                            </span>

                            <q-btn
                              v-if="entry.minutes > 0"
                              flat
                              dense
                              no-caps
                              class="statistics-skill-part statistics-minutes-btn"
                              :aria-label="$t('statistics.page.adjustKnowledgeAria', {minutes: entry.minutes})"
                            >
                              {{ $t('statistics.page.minKnowledge', {count: entry.minutes}) }}

                              <!-- Minuten direkt in der Statistik ändern -->
                              <CounterPopup
                                :value="entry.minutes"
                                :steps="[5, 10]"
                                :min="1"
                                @update:value="value => setEntryMinutes(day.date, entry, value, 'knowledge')"
                              />
                            </q-btn>

                            <q-btn
                              v-if="entry.workoutMinutes > 0"
                              flat
                              dense
                              no-caps
                              class="statistics-skill-part statistics-minutes-btn statistics-minutes-btn--workout"
                              :aria-label="$t('statistics.page.adjustWorkoutAria', {minutes: entry.workoutMinutes})"
                            >
                              {{ $t('statistics.page.minWorkout', {count: entry.workoutMinutes}) }}

                              <CounterPopup
                                :value="entry.workoutMinutes"
                                :steps="[5, 10]"
                                :min="1"
                                @update:value="value => setEntryMinutes(day.date, entry, value, 'workout')"
                              />
                            </q-btn>
                          </span>

                          <span
                            v-else-if="isRepsEntry(entry)"
                            class="text-grey"
                          >
                            <template v-if="entry.count > 0">
                              {{ entry.count }} {{ $t('workoutBuilder.reps') }}
                            </template>
                          </span>

                          <span
                            v-else
                            class="text-grey"
                          >
                            × {{ entry.count }}
                          </span>

                          <span
                            v-if="entry.type === 'skill' && entry.weight != null"
                            class="text-grey"
                          >
                            · {{ formatEntryWeight(entry) }} kg
                          </span>
                        </q-item-label>

                        <q-item-label
                          v-if="getVideoInfo(entry)"
                          caption
                          class="statistics-secondary"
                        >
                          <!-- Skill: Minuten stehen kompakt oben, hier nur die
                               Rep-Zeit. -->
                          <template v-if="entry.type === 'skill'">
                            <template v-if="entry.count > 0">
                              {{ formatSkillTotal(entry) }}
                              ({{ entry.duration }} {{ $t('workoutBuilder.repDurationShort') }})
                            </template>
                          </template>

                          <!-- Sets/Reps: Rep-Länge (s/Rep) × Reps. -->
                          <template v-else-if="isRepsEntry(entry)">
                            <template v-if="entry.count > 0">
                              {{ formatSkillTotal(entry) }}
                              <template v-if="entry.duration">
                                ({{ entry.duration }} {{ $t('workoutBuilder.repDurationShort') }})
                              </template>
                            </template>
                          </template>

                          <template v-else-if="isDurationEntry(entry)">
                            {{ formatDuration(getVideoInfo(entry).duration) }}
                          </template>

                          <span v-if="getVideoInfo(entry).category">
                            <span v-if="entry.type === 'skill'
                              ? entry.count > 0
                              : (isDurationEntry(entry) || isRepsEntry(entry))">· </span>
                            {{ getVideoInfo(entry).category }}
                          </span>
                        </q-item-label>
                      </template>

                      <q-item-label v-else>
                        {{ entry.text }}
                      </q-item-label>
                    </q-item-section>

                    <!-- CONTROLS -->
                    <q-item-section
                      v-if="enableWorkoutDrag && entry.source !== 'challenge'"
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
                            {{ $t('statistics.page.removeOne') }}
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
                            {{ $t('statistics.page.addOne') }}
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
                            {{ $t('statistics.page.deleteEntry') }}
                          </q-tooltip>
                        </q-btn>

                      </div>
                    </q-item-section>

                    <q-item-section
                      v-else-if="enableWorkoutDrag && entry.source === 'challenge'"
                      side
                    >
                      <div class="statistics-controls">
                        <q-icon
                          name="mdi-lock-outline"
                          size="16px"
                          class="text-grey-6"
                        >
                          <q-tooltip>
                            {{ $t('ChallengesPage.challenge.statsManaged') }}
                          </q-tooltip>
                        </q-icon>
                      </div>
                    </q-item-section>

                  </q-item>
                </VueDraggable>
              </div>

              <!-- EMPTY STATE -->
              <div
                v-if="!enableWorkoutDrag && workoutStatisticsByDay.length === 0"
                class="text-grey"
              >
                {{ $t('statistics.page.noWorkouts') }}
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
                  :label="$t('statistics.page.activities')"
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
                  :key="entry.id"
                  class="row items-center justify-between text-caption"
                >
              <span>
                {{ entry.name }}
                <span class="text-grey">
                  <template v-if="entry.trainingType === 'reps' || entry.trainingType === 'tutorial'">
                    {{ entry.count }} {{ $t('workoutBuilder.reps') }}
                  </template>
                  <template v-else>
                    × {{ entry.count }}
                  </template>
                </span>
              </span>

                  <span
                    v-if="entry.totalDuration > 0"
                    class="text-grey"
                  >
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
              {{ $t('statistics.page.noWorkouts') }}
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
                  {{ $t('statistics.page.days') }}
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
              {{ $t('statistics.page.noWorkouts') }}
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
              :label="$t('statistics.page.categoryView')"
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
                  :period="workoutPeriod"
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
                  :period="workoutPeriod"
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

        <!-- HEATMAP -->
        <template v-else-if="workoutView === 'heatmap'">
          <q-card-section>
            <StatisticsHeatmap
              v-if="workoutHeatmapHasData"
              :days="workoutHeatmapDays"
              :format-value="formatHeatmapDuration"
            />

            <div
              v-else
              class="text-grey"
            >
              {{ $t('statistics.heatmap.empty') }}
            </div>
          </q-card-section>
        </template>
        <!-- end HEATMAP -->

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
              :label="$t('statistics.page.rawData')"
            />

            <q-tab
              name="week-bars"
              icon="mdi-chart-bar"
              :label="compactTabs ? undefined : $t('statistics.page.barChart')"
            >
              <q-tooltip v-if="compactTabs">
                {{ $t('statistics.page.barChart') }}
              </q-tooltip>
            </q-tab>

            <q-tab
              name="week-line"
              icon="mdi-chart-line"
              :label="compactTabs ? undefined : $t('statistics.page.lineChart')"
            >
              <q-tooltip v-if="compactTabs">
                {{ $t('statistics.page.lineChart') }}
              </q-tooltip>
            </q-tab>

            <q-tab
              name="heatmap"
              icon="mdi-calendar-month"
              :label="compactTabs ? undefined : $t('statistics.heatmap.label')"
            >
              <q-tooltip v-if="compactTabs">
                {{ $t('statistics.heatmap.label') }}
              </q-tooltip>
            </q-tab>
          </q-tabs>
        </q-card-section>

        <q-separator/>

        <!-- DATE NAVIGATION (Heatmap nutzt einen festen Zeitraum bis heute) -->
        <q-card-section
          v-if="todoView !== 'heatmap'"
          class="row items-center justify-center"
          style="height: 60px"
        >
          <DateNavigation
            v-model="selectedDate"
            :period="todoNavigationPeriod"
            :available-periods="todoChartPeriods"
            show-today
            @update:period="todoPeriod = $event"
          />
        </q-card-section>

        <q-card-section
          v-else
          class="row items-center justify-center q-py-md"
        >
          <q-select
            v-model="heatmapDays"
            :options="HEATMAP_DAYS_OPTIONS"
            emit-value
            map-options
            outlined
            dense
            options-dense
            :label="$t('statistics.heatmap.rangeLabel')"
            class="heatmap-range-select"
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
                  {{ enableTodoDrag ? $t('statistics.page.lockEditing') : $t('statistics.page.unlockEditing') }}
                </q-tooltip>
              </q-btn>

            </div>

            <!-- DRAG HINT -->
            <div
              v-if="enableTodoDrag"
              class="text-caption text-grey q-mb-sm"
            >
              {{ $t('statistics.page.dragHint') }}
            </div>

            <!-- SCROLLABLE TO-DO LIST -->
            <div class="statistics-scroll">

              <div
                v-for="day in todoRawDays"
                :key="day.date"
                class="statistics-day"
                :data-date="day.date"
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
                  :class="{ 'statistics-list--empty': enableTodoDrag && !(storeQuestStatistics.statistics[day.date]?.length) }"
                  :data-date="day.date"
                  :disabled="!enableTodoDrag"
                  @start="event => onTodoDragStart(event, day.date)"
                  @end="onTodoDragEnd"
                >
                  <q-item
                    v-for="entry in storeQuestStatistics.statistics[day.date]"
                    :key="entry.id"
                    :data-entry-id="entry.id"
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

                    <!-- XP-GAIN -->
                    <q-item-section side>
                      <q-badge
                        outline
                        color="primary"
                        class="statistics-xp-badge"
                      >
                        +{{ questEntryXp(entry) }} XP
                      </q-badge>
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
                            {{ $t('statistics.page.deleteEntry') }}
                          </q-tooltip>
                        </q-btn>

                      </div>
                    </q-item-section>

                  </q-item>
                </VueDraggable>

              </div>

              <!-- EMPTY STATE -->
              <div
                v-if="!enableTodoDrag && questStatisticsByDay.length === 0"
                class="text-grey"
              >
                {{ $t('statistics.page.noTodos') }}
              </div>

            </div>

          </q-card-section>
        </template>
        <!-- end RAW DATA -->

        <!-- WEEKLY BAR CHARTS -->
        <template v-else-if="todoView === 'week-bars'">
          <q-card-section>
            <div
              v-for="range in questChartWeeks"
              :key="range.startDate"
              class="q-mb-lg"
            >
              <WeeklyBarChart
                :week="range"
                :summary="$t('statistics.page.total', {value: formatTodoCount(range.totalTodos)})"
                :format-value="formatTodoCount"
                :goal="todoDailyGoal"
                :period="todoPeriod"
                integer-ticks
                :aria-label="$t('statistics.page.todosPerDayAria')"
              />
              <q-separator class="q-mt-md"/>
            </div>

            <div
              v-if="questChartWeeks.length === 0"
              class="text-grey"
            >
              {{ questChartEmptyMessage }}
            </div>
          </q-card-section>
        </template>
        <!-- end WEEKLY BAR CHARTS -->

        <!-- WEEKLY LINE CHARTS -->
        <template v-else-if="todoView === 'week-line'">
          <q-card-section>
            <div
              v-for="range in questChartWeeks"
              :key="range.startDate"
              class="q-mb-lg"
            >
              <WeeklyLineChart
                :week="range"
                :summary="$t('statistics.page.total', {value: formatTodoCount(range.totalTodos)})"
                :format-value="formatTodoCount"
                :goal="todoDailyGoal"
                :period="todoPeriod"
                integer-ticks
                :aria-label="$t('statistics.page.todosPerDayAria')"
              />
              <q-separator class="q-mt-md"/>
            </div>

            <div
              v-if="questChartWeeks.length === 0"
              class="text-grey"
            >
              {{ questChartEmptyMessage }}
            </div>
          </q-card-section>
        </template>
        <!-- end WEEKLY LINE CHARTS -->

        <!-- HEATMAP -->
        <template v-else-if="todoView === 'heatmap'">
          <q-card-section>
            <StatisticsHeatmap
              v-if="todoHeatmapHasData"
              :days="todoHeatmapDays"
              :format-value="formatTodoCount"
            />

            <div
              v-else
              class="text-grey"
            >
              {{ $t('statistics.heatmap.empty') }}
            </div>
          </q-card-section>
        </template>
        <!-- end HEATMAP -->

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

        <!-- NÄHRWERT-ANSICHT (wie Kategorie-Ansicht im Workout-Tab) -->
        <q-card-section class="nutrition-controls row items-center justify-center q-py-md q-gutter-sm">
          <q-checkbox
            v-model="nutritionHeatmap"
            dense
            :label="$t('statistics.heatmap.toggle')"
            class="nutrition-control--heatmap"
          />

          <q-select
            v-model="nutritionView"
            :options="NUTRITION_VIEW_OPTIONS"
            emit-value
            map-options
            outlined
            dense
            options-dense
            :label="$t('statistics.page.nutrition.view')"
            class="nutrition-control nutrition-control--view"
            @update:model-value="onNutritionViewChange"
          />

          <q-select
            v-model="nutritionScale"
            :options="NUTRITION_SCALE_OPTIONS"
            emit-value
            map-options
            outlined
            dense
            options-dense
            :label="$t('statistics.page.nutrition.scale')"
            class="nutrition-control nutrition-control--scale"
          />

          <q-btn
            flat
            dense
            no-caps
            icon="mdi-tune-variant"
            :label="$t('statistics.page.nutrition.series')"
            class="toolbar-btn nutrition-control--series"
            @click="openSeriesDialog()"
          />

          <q-chip
            v-if="viewSeriesKeys.length > 8"
            dense
            icon="mdi-alert-outline"
            color="orange-9"
            text-color="white"
            class="nutrition-series-warning"
          >
            {{ $t('statistics.page.nutrition.seriesCount', {count: viewSeriesKeys.length}) }}
          </q-chip>
        </q-card-section>

        <q-separator/>

        <q-card-section>
          <div class="row items-center q-mb-md">
            <div>
              <div class="text-h6">
                {{ $t('statistics.page.nutrition.history') }}
              </div>

              <div class="text-caption text-grey">
                {{ nutritionRangeLabel }}
              </div>
            </div>

            <q-space/>

            <div
              v-if="viewShowsCalories"
              class="text-right"
            >
              <div class="text-caption text-grey">
                {{ $t('statistics.page.nutrition.averageCalories') }}
              </div>

              <div class="text-subtitle1">
                {{ formatNumber(nutritionAverage.calories) }} kcal
              </div>
            </div>
          </div>

          <NutritionTrendChart
            v-if="!nutritionLoading"
            :days="nutritionViewDays"
            :target="storeNutrition.target"
            :series="nutritionViewSeries"
            :scale="nutritionScale"
          />

          <div
            v-else
            class="text-grey"
          >
            {{ $t('statistics.page.nutrition.loading') }}
          </div>

          <div
            v-if="!nutritionLoading && viewSeriesKeys.length === 0"
            class="text-grey q-mt-sm"
          >
            {{ $t('statistics.page.nutrition.noSeriesSelected') }}
          </div>

          <div
            v-if="needsMicroData && !nutritionLoading"
            class="text-caption text-grey q-mt-sm"
          >
            {{ $t('statistics.page.nutrition.micros') }}
            {{ nutritionScale === 'percent'
              ? $t('statistics.page.nutrition.microsPercent')
              : $t('statistics.page.nutrition.microsUnit') }}
            {{ $t('statistics.page.nutrition.microsHint') }}
          </div>

          <div
            v-if="nutritionScale === 'absolute' && hasMixedUnits && !nutritionLoading"
            class="text-caption text-grey q-mt-xs"
          >
            {{ $t('statistics.page.nutrition.mixedUnitsHint') }}
          </div>

          <div
            v-if="needsMicroData && nutritionReferencesError"
            class="text-caption text-negative q-mt-xs"
          >
            {{ $t('statistics.page.nutrition.referencesError') }}
          </div>

          <!-- HEATMAP (optional, folgt den sichtbaren Reihen) -->
          <div
            v-if="nutritionHeatmap && !nutritionLoading"
            class="q-mt-lg"
          >
            <StatisticsHeatmap
              v-if="nutritionHeatmapHasData"
              :days="nutritionHeatmapDays"
              :format-value="nutritionHeatmapFormat"
              :color="nutritionHeatmapColor"
              :show-relative="!nutritionHeatmapIsMixed"
            />

            <div
              v-else
              class="text-grey"
            >
              {{ $t('statistics.heatmap.empty') }}
            </div>
          </div>

          <div
            v-if="!nutritionLoading && !nutritionHasData"
            class="text-grey q-mt-sm"
          >
            {{ $t('statistics.page.nutrition.noEntries') }}
          </div>

          <!-- PER-DAY NUMBERS -->
          <div
            v-if="!nutritionLoading && nutritionHasData"
            class="q-mt-lg"
          >
            <div class="text-caption text-grey q-mb-xs">
              {{ $t('statistics.page.nutrition.dailyValues') }}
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

    <!-- OPTION: AKTIVITÄTEN -->
    <template v-else-if="activeTab === 'activities'">
      <wrapper-card>
        <q-card-section>
          <div class="activities-title">
            {{ $t('statistics.page.activitiesTitle') }}
          </div>

          <div class="activities-bars">
            <div
              v-for="row in activityWeekBars"
              :key="row.label"
              class="activities-bar"
            >
              <div class="activities-bar__head">
                <span class="activities-bar__label">
                  {{ row.label }}
                </span>

                <span class="activities-bar__value">
                  {{ $t('statistics.page.activitiesProgress', {
                    minutes: row.minutes,
                    goal: row.goal
                  }) }}
                </span>
              </div>

              <div class="activities-bar__track">
                <div
                  class="activities-bar__fill"
                  :style="{width: `${row.percent}%`}"
                />
              </div>

              <q-badge
                v-if="row.badge"
                class="activities-bar__badge"
                color="primary"
                size="sm"
                :label="row.badge"
              />
            </div>
          </div>
        </q-card-section>
      </wrapper-card>
    </template>

    <!-- OPTION: CHARACTER STATISTICS -->
    <template v-else-if="activeTab === 'character'">
      <CharacterStatisticsPanel/>
    </template>

    <!-- ------- -->
    <!-- DIALOGS -->
    <!-- ------- -->

    <!-- STATISTICS GOALS DIALOG -->
    <StatisticsGoalsDialog v-model="goalsDialogVisible"/>

    <!-- NUTRITION SERIES DIALOG (freie Reihen-Auswahl) -->
    <q-dialog v-model="showSeriesDialog">
      <q-card class="series-dialog">
        <q-card-section class="row items-start q-pb-sm">
          <div>
            <div class="text-h6">
              {{ $t('statistics.page.seriesDialog.title') }}
            </div>

            <div class="text-caption text-grey">
              {{ $t('statistics.page.seriesDialog.caption') }}
            </div>
          </div>

          <q-space/>

          <q-btn
            flat
            round
            dense
            icon="close"
            class="toolbar-btn"
            v-close-popup
          />
        </q-card-section>

        <q-separator/>

        <q-card-section class="series-dialog__actions row items-center q-gutter-xs q-py-sm">
          <q-btn
            flat
            dense
            no-caps
            :label="$t('statistics.page.seriesDialog.all')"
            class="toolbar-btn"
            @click="selectAllSeries"
          />

          <q-btn
            flat
            dense
            no-caps
            :label="$t('statistics.page.seriesDialog.base')"
            class="toolbar-btn"
            @click="selectBaseSeries"
          />

          <q-btn
            flat
            dense
            no-caps
            :label="$t('statistics.page.seriesDialog.allMicros')"
            class="toolbar-btn"
            @click="selectAllMicros"
          />

          <q-btn
            flat
            dense
            no-caps
            :label="$t('statistics.page.seriesDialog.noMicros')"
            class="toolbar-btn"
            @click="clearMicros"
          />

          <q-btn
            flat
            dense
            no-caps
            :label="$t('statistics.page.seriesDialog.none')"
            class="toolbar-btn"
            @click="clearSeries"
          />
        </q-card-section>

        <q-separator/>

        <q-card-section class="series-dialog__body">
          <div class="series-group">
            <div class="series-group__title">
              {{ $t('statistics.page.seriesDialog.caloriesMacros') }}
            </div>

            <div class="series-group__items">
              <q-checkbox
                v-for="series in NUTRIENT_SERIES"
                :key="series.key"
                v-model="seriesDraft"
                :val="series.key"
                dense
                :label="series.label"
                class="series-checkbox"
              />
            </div>
          </div>

          <div class="series-group">
            <div class="series-group__title">
              {{ $t('statistics.page.seriesDialog.vitamins') }}
            </div>

            <div class="series-group__items">
              <q-checkbox
                v-for="definition in VITAMIN_DEFINITIONS"
                :key="definition.code"
                v-model="seriesDraft"
                :val="definition.code"
                dense
                :label="definition.label"
                class="series-checkbox"
              />
            </div>
          </div>

          <div class="series-group">
            <div class="series-group__title">
              {{ $t('statistics.page.seriesDialog.minerals') }}
            </div>

            <div class="series-group__items">
              <q-checkbox
                v-for="definition in MINERAL_DEFINITIONS"
                :key="definition.code"
                v-model="seriesDraft"
                :val="definition.code"
                dense
                :label="definition.label"
                class="series-checkbox"
              />
            </div>
          </div>
        </q-card-section>

        <q-separator/>

        <q-card-actions class="series-dialog__footer">
          <span class="text-caption text-grey">
            {{ $t('statistics.page.nutrition.seriesCount', {count: seriesDraft.length}) }}
          </span>

          <span
            v-if="seriesDraft.length > 8"
            class="text-caption text-orange-9 row items-center q-gutter-xs q-ml-sm"
          >
            <q-icon name="mdi-alert-outline" size="14px"/>
            {{ $t('statistics.page.seriesDialog.manyLines') }}
          </span>

          <q-space/>

          <q-btn
            flat
            no-caps
            :label="$t('global.label.cancel')"
            class="toolbar-btn"
            v-close-popup
          />

          <q-btn
            unelevated
            no-caps
            color="primary"
            :label="$t('statistics.page.done')"
            @click="applySeriesDraft"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- ADD ENTRY DIALOG -->
    <q-dialog v-model="addEntryDialogVisible">
      <q-card style="width: 450px; max-width: 90vw;">

        <q-card-section class="row items-center">
          <div class="text-h6">
            {{ $t('statistics.page.addWorkout') }}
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
            :label="$t('statistics.page.addDialog.activity')"
            :placeholder="$t('statistics.page.addDialog.placeholder')"
            @keyup.enter="addTextEntry"
          />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            flat
            :label="$t('global.label.cancel')"
            @click="closeAddEntryDialog"
          />

          <q-btn
            color="primary"
            :label="$t('statistics.page.addDialog.add')"
            @click="addTextEntry"
          />
        </q-card-actions>

      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
// region IMPORTS
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {storeToRefs} from 'pinia'
import {useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'
import {useRoute} from 'vue-router'
import {VueDraggable} from "vue-draggable-plus"

import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {useStoreNutrition} from '@/stores/nutrition/storeNutrition'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {questRewardXp} from '@/data/RLG/questDifficultyRewards'
import {useStoreStatisticsUi} from '@/stores/storeStatisticsUi'
import {useStoreStatisticsGoals} from '@/stores/storeStatisticsGoals'
import {useStoreActivities} from '@/stores/activities/storeActivities'
import {
  MACRO_SERIES,
  MICRONUTRIENT_DEFINITIONS,
  NUTRIENT_SERIES
} from '@/stores/nutrition/nutritionDefinitions'
import {
  DEFAULT_DGE_GROUP_ID,
  getReferencePair,
  loadMicronutrientReferences
} from '@/services/nutrition/nutritionReferences'
import {isStatisticsTab} from '@/data/statisticsTabs'
import {getDateKeyRange, getLocalDateKey, getMonthEnd, getMonthStart} from "@/utils/dateUtils"
import {formatChartDate, getChartDayLabel, getChartRangeLabel} from "@/utils/chartUtils"
import {formatDuration, formatVideoDuration} from "@/utils/timeUtils"
import {getVideoKey} from "@/utils/videoIdentity"
import {debounce} from "@/utils/debounce"

import WrapperCard from "@/components/wrapper/WrapperCard.vue"
import WrapperHeader from "@/components/wrapper/WrapperHeader.vue"
import StatisticsPageInfo from '@/components/page-info/StatisticsPageInfo.vue'
import DateNavigation from '@/components/general/DateNavigation.vue'
import CounterPopup from '@/components/RLG/modules/assets/CounterPopup.vue'
import NutritionTrendChart from '@/components/statistics/NutritionTrendChart.vue'
import CharacterStatisticsPanel from '@/components/statistics/CharacterStatisticsPanel.vue'
import StatisticsGoalsDialog from '@/components/statistics/StatisticsGoalsDialog.vue'
import StatisticsHeatmap from '@/components/statistics/StatisticsHeatmap.vue'
import WeeklyBarChart from '@/components/statistics/WeeklyBarChart.vue'
import WeeklyLineChart from '@/components/statistics/WeeklyLineChart.vue'
import WeeklyDurationBarChart from '@/components/statistics/WeeklyDurationBarChart.vue'
import WeeklyDurationLineChart from '@/components/statistics/WeeklyDurationLineChart.vue'
// endregion

// region VARIABLES
const $q = useQuasar()
const {t} = useI18n()

// Auf Android (und schmalen Displays) reicht für die Chart-Tabs das Icon.
const compactTabs = computed(() =>
  $q.platform.is.android || $q.screen.lt.sm
)

const storeWorkoutStatistics = useStoreWorkoutStatistics()
const storeVideoLibrary = useStoreVideoLibrary()
const storeQuestStatistics = useStoreQuestStatistics()
const storeNutrition = useStoreNutrition()
// Für Rückbuchungen von Skill-XP/Mastery beim Bearbeiten von Einträgen.
const storeSkillTree = useSkillTreeStore()
const skillTreeSettings = useSkillTreeSettingsStore()
const storeStatisticsUi = useStoreStatisticsUi()
const storeStatisticsGoals = useStoreStatisticsGoals()
const storeActivities = useStoreActivities()

// Auto-Save der Statistik-Bestände: Mutationen (v. a. Drag) werden
// gebündelt, damit nicht jede Umsortierung einen kompletten Write auslöst.
const scheduleWorkoutStatisticsSave = debounce(
  () => storeWorkoutStatistics.saveStore(),
  400
)

const scheduleQuestStatisticsSave = debounce(
  () => storeQuestStatistics.saveStore(),
  400
)

function flushStatisticsSaves() {
  scheduleWorkoutStatisticsSave.flush()
  scheduleQuestStatisticsSave.flush()
}

const {
  activeTab,
  workoutView,
  todoView,
  characterView,
  workoutCategory,
  nutritionPeriod,
  nutritionView,
  nutritionSeries,
  nutritionScale,
  nutritionHeatmap,
  workoutPeriod,
  todoPeriod,
  heatmapDays,
  selectedDateKey
} = storeToRefs(storeStatisticsUi)

// Direkter Tab-Sprung aus Questline-Antworten (`/statistics?tab=nutrition`).
// Der Wert landet im selben Store wie ein Klick auf den Tab.
const route = useRoute()

function applyTabFromQuery(value) {
  if (isStatisticsTab(value)) {
    activeTab.value = value
  }
}

watch(
  () => route.query.tab,
  value => applyTabFromQuery(value),
  {immediate: true}
)

// Ansichten für den Ernährung-Verlauf. Die ersten vier sind Presets;
// 'custom' nutzt die frei gewählten Reihen (nutritionSeries).
const NUTRITION_VIEW_OPTIONS = computed(() => [
  {label: t('statistics.page.nutrition.views.kcal'), value: 'kcal'},
  {label: t('statistics.page.nutrition.views.macros'), value: 'macros'},
  {label: t('statistics.page.nutrition.views.macrosKcal'), value: 'macros-kcal'},
  {label: t('statistics.page.nutrition.views.micros'), value: 'micros'},
  {label: t('statistics.page.nutrition.views.custom'), value: 'custom'}
])

const NUTRITION_SCALE_OPTIONS = computed(() => [
  {label: t('statistics.page.nutrition.scales.percent'), value: 'percent'},
  {label: t('statistics.page.nutrition.scales.absolute'), value: 'absolute'}
])

// Katalog der einzeln wählbaren Reihen (v2) – Basis + Mikros.
const MICRO_CODES = new Set(
  MICRONUTRIENT_DEFINITIONS.map(definition => definition.code)
)
const SERIES_ORDER = new Map([
  ...NUTRIENT_SERIES.map((series, index) => [series.key, index]),
  ...MICRONUTRIENT_DEFINITIONS.map((definition, index) => [
    definition.code,
    NUTRIENT_SERIES.length + index
  ])
])
const MINERAL_START = MICRONUTRIENT_DEFINITIONS.findIndex(
  definition => definition.code === 'NA'
)
const VITAMIN_DEFINITIONS =
  MICRONUTRIENT_DEFINITIONS.slice(0, MINERAL_START)
const MINERAL_DEFINITIONS =
  MICRONUTRIENT_DEFINITIONS.slice(MINERAL_START)

// 27 Mikros brauchen unterscheidbare Farben; der goldene Winkel verteilt
// die Farbtöne gleichmäßig, ohne eine lange Palette zu pflegen.
function microSeriesColor(index) {
  return `hsl(${Math.round((index * 137.508) % 360)}, 62%, 52%)`
}

// Zeiträume der Ernährungsstatistik. "year" bleibt vorerst reine
// Picker-Navigation, damit die Wochenansicht unverändert bleibt.
const NUTRITION_PERIODS = Object.freeze(['week', 'month'])

// Zeiträume für die Chart-Ansichten von Workout und ToDo.
const CHART_PERIODS = Object.freeze(['week', 'month'])

const isWorkoutChartView = computed(() => (
  workoutView.value === 'week-bars' ||
  workoutView.value === 'week-line'
))

const isTodoChartView = computed(() => (
  todoView.value === 'week-bars' ||
  todoView.value === 'week-line'
))

// Außerhalb der Chart-Ansichten bleibt die Navigation wochenbasiert.
const workoutNavigationPeriod = computed(() => (
  isWorkoutChartView.value ? workoutPeriod.value : 'week'
))

const todoNavigationPeriod = computed(() => (
  isTodoChartView.value ? todoPeriod.value : 'week'
))

const workoutChartPeriods = computed(() => (
  isWorkoutChartView.value ? CHART_PERIODS : []
))

const todoChartPeriods = computed(() => (
  isTodoChartView.value ? CHART_PERIODS : []
))

const goalsDialogVisible = ref(false)

// Tagesziele für die Wochen-Charts. 0 = kein Ziel, keine Linie.
const workoutDailyGoal = computed(() => {
  const minutes = storeStatisticsGoals.workoutDailyMinutes

  return minutes > 0
    ? {
        value: minutes,
        label: t('statistics.page.goalLabel', {
          value: formatDuration(minutes * 60)
        })
      }
    : null
})

const todoDailyGoal = computed(() => {
  const count = storeStatisticsGoals.todoDailyCount

  return count > 0
    ? {
        value: count,
        label: t('statistics.page.goalLabel', {
          value: formatTodoCount(count)
        })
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

// Mikro-Tageswerte; nur geladen, wenn die Mikro-Ansicht aktiv ist.
const nutritionMicroDays = ref([])

// Referenzen (DGE/EU/Bounds) für die Mikro-Normalisierung.
const nutritionReferences = ref(null)
const nutritionReferencesError = ref(false)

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
    characterView,
    workoutCategory,
    nutritionPeriod,
    nutritionView,
    nutritionSeries,
    nutritionScale,
    nutritionHeatmap,
    workoutPeriod,
    todoPeriod,
    heatmapDays,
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

// Kalendermonat des ausgewählten Datums (für die Monats-Charts).
const selectedMonthStart = computed(() => (
  getLocalDateKey(getMonthStart(selectedDate.value))
))

const selectedMonthEnd = computed(() => (
  getLocalDateKey(getMonthEnd(selectedDate.value))
))

/**
 * Liefert den Zeitraum passend zum Ansichtsmodus. Tages- und
 * Wochenlisten bleiben unabhängig davon wochenbasiert.
 */
function getSelectedRange(period) {
  return period === 'month'
    ? {
        startDate: selectedMonthStart.value,
        endDate: selectedMonthEnd.value
      }
    : {
        startDate: selectedWeekStart.value,
        endDate: selectedWeekEnd.value
      }
}

// Zeitraum der Ernährungsstatistik: Woche (Mo–So) oder Kalendermonat.
const nutritionRangeStart = computed(() => (
  nutritionPeriod.value === 'month'
    ? selectedMonthStart.value
    : selectedWeekStart.value
))

const nutritionRangeEnd = computed(() => (
  nutritionPeriod.value === 'month'
    ? selectedMonthEnd.value
    : selectedWeekEnd.value
))

const expandedDays = ref({})

const addEntryDialogVisible = ref(false)
const newEntryText = ref('')
const addEntryDate = ref(null)

const enableWorkoutDrag = ref(false)
const enableTodoDrag = ref(false)

// Ab dieser Distanz außerhalb der Tagesliste gilt ein Drag als
// "Tag wechseln" (darunter bleibt es ein Einsortieren im selben Tag).
const DAY_DRAG_THRESHOLD = 64
const workoutDragSource = ref(null)
const todoDragSource = ref(null)

/**
 * Tage der aktuellen Woche mit Einträgen, absteigend sortiert.
 */
function getDaysWithEntries(statistics) {
  return Object.entries(statistics)
  .filter(([date, entries]) =>
    isDateInSelectedWeek(date) &&
    entries.length > 0
  )
  .sort(([dateA], [dateB]) =>
    dateB.localeCompare(dateA)
  )
  .map(([date, entries]) => ({
    date,
    label: getDateLabel(date),
    entries
  }))
}

const workoutStatisticsByDay = computed(() => (
  getDaysWithEntries(storeWorkoutStatistics.statistics).map(day => ({
    ...day,
    summary: storeWorkoutStatistics.getDailySummary(day.date)
  }))
))

/**
 * Im Bearbeitungsmodus werden alle sieben Tage gerendert – auch leere.
 * So ist jeder Tag ein großes Drop-Ziel. Die Reihenfolge bleibt
 * absteigend (heute oben, gestern darunter).
 */
function buildRawDragDays(enabled) {
  if (!enabled) {
    return null
  }

  return getDateKeyRange(
    selectedWeekStart.value,
    selectedWeekEnd.value
  )
  .reverse()
  .map(date => ({
    date,
    label: getDateLabel(date)
  }))
}

const workoutRawDays = computed(() => (
  buildRawDragDays(enableWorkoutDrag.value) ??
  workoutStatisticsByDay.value
))

const workoutStatisticsByWeek = computed(() => {
  const hasEntries = Object.entries(
    storeWorkoutStatistics.statistics
  ).some(([date, entries]) =>
    date >= selectedWeekStart.value &&
    date <= selectedWeekEnd.value &&
    entries.length > 0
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
      label: category === 'Sonstiges'
        ? t('statistics.page.otherCategory')
        : category,
      value: category,
      color: WORKOUT_CATEGORY_COLORS[
        index % WORKOUT_CATEGORY_COLORS.length
      ]
    }))

  return [
    {
      label: t('statistics.page.allCategories'),
      value: WORKOUT_ALL_CATEGORIES
    },
    {
      label: t('statistics.page.allCategoriesSplit'),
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

/**
 * Datenbasis der Workout-Charts: eine Woche oder der ganze Kalendermonat.
 * Beide werden als lückenlose Tagesreihe geliefert.
 */
const workoutChartRange = computed(() => {
  if (workoutPeriod.value !== 'month') {
    return workoutStatisticsByWeek.value[0] ?? null
  }

  const { startDate, endDate } = getSelectedRange('month')

  return storeWorkoutStatistics.getRangeSummary(startDate, endDate)
})

const workoutChartWeeks = computed(() => {
  const range = workoutChartRange.value

  if (!range) {
    return []
  }

  if (
    workoutCategory.value === WORKOUT_ALL_CATEGORIES ||
    workoutCategory.value === WORKOUT_SPLIT_CATEGORIES
  ) {
    return range.totalDuration > 0 ? [range] : []
  }

  const days = range.days.map(day => ({
    ...day,
    totalDuration: day.categories?.[workoutCategory.value] ?? 0
  }))

  const totalDuration = days.reduce(
    (total, day) => total + day.totalDuration,
    0
  )

  return totalDuration > 0
    ? [{ ...range, totalDuration, days }]
    : []
})

const workoutChartCategorySeries = computed(() => {
  if (workoutCategory.value !== WORKOUT_SPLIT_CATEGORIES) {
    return null
  }

  const categoriesWithData = new Set()
  const range = workoutChartRange.value

  range?.days.forEach(day => {
    Object.entries(day.categories ?? {}).forEach(([category, duration]) => {
      if ((Number(duration) || 0) > 0) {
        categoriesWithData.add(category)
      }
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
  const isMonth = workoutPeriod.value === 'month'

  if (workoutCategory.value === WORKOUT_ALL_CATEGORIES) {
    return isMonth
      ? t('statistics.page.noWorkoutsMonth')
      : t('statistics.page.noWorkouts')
  }

  if (workoutCategory.value === WORKOUT_SPLIT_CATEGORIES) {
    return isMonth
      ? t('statistics.page.noWorkoutsMonth')
      : t('statistics.page.noWorkoutsWeek')
  }

  return isMonth
    ? t('statistics.page.noWorkoutsCategoryMonth')
    : t('statistics.page.noWorkoutsCategory')
})

const questStatisticsByDay = computed(() => (
  getDaysWithEntries(storeQuestStatistics.statistics)
))

// XP eines Statistik-Eintrags: Difficulty-Preset × aktueller Profil-Rate.
// perCheck nutzt den Tages-Zähler; single gibt die Difficulty einmal.
function questEntryXp(entry) {
  const units = entry?.valueXpMode === 'perCheck'
    ? Math.max(0, Number(entry?.count) || 0)
    : 1
  const rate = Number(skillTreeSettings.trackingPointsPerMinute) || 0

  return questRewardXp(entry?.difficulty, rate) * units
}

/**
 * Im Bearbeitungsmodus werden – wie bei den Workout-Rohdaten – alle
 * sieben Tage der Woche als Drop-Ziele gerendert.
 */
const todoRawDays = computed(() => (
  buildRawDragDays(enableTodoDrag.value) ??
  questStatisticsByDay.value
))

/**
 * ToDo-Tagesreihe für einen beliebigen Zeitraum (Woche oder Monat).
 */
function buildQuestRange(startDate, endDate) {
  const days = getDateKeyRange(startDate, endDate).map(date => ({
    date,
    value: storeQuestStatistics.statistics[date]?.length ?? 0
  }))

  return {
    startDate,
    endDate,
    totalTodos: days.reduce(
      (total, day) => total + day.value,
      0
    ),
    days
  }
}

const questChartRange = computed(() => {
  const { startDate, endDate } = getSelectedRange(todoPeriod.value)

  return buildQuestRange(startDate, endDate)
})

const questChartWeeks = computed(() => (
  questChartRange.value.totalTodos > 0
    ? [questChartRange.value]
    : []
))

const questChartEmptyMessage = computed(() => (
  todoPeriod.value === 'month'
    ? t('statistics.page.noTodosMonth')
    : t('statistics.page.noTodos')
))

// region HEATMAP STATISTICS

const HEATMAP_DAYS_OPTIONS = computed(() => (
  [7, 30, 90, 180, 365].map(days => ({
    label: t(`statistics.heatmap.range${days}`),
    value: days
  }))
))

/**
 * Die Heatmap ist ein rollierendes Fenster bis heute und hängt bewusst
 * nicht an der DateNavigation: ein Kalendergitter ergibt nur als
 * zusammenhängender Zeitraum Sinn.
 */
const heatmapEndDate = computed(() => getLocalDateKey())

const heatmapStartDate = computed(() => {
  const date = new Date()
  date.setDate(date.getDate() - (heatmapDays.value - 1))

  return getLocalDateKey(date)
})

// Sekunden bleiben die Einheit, damit kurze Einheiten nicht zu 0 min runden.
const workoutHeatmapDays = computed(() => (
  storeWorkoutStatistics
  .getRangeSummary(heatmapStartDate.value, heatmapEndDate.value)
  .days
  .map(day => ({
    date: day.date,
    value: day.totalDuration
  }))
))

const todoHeatmapDays = computed(() => (
  buildQuestRange(heatmapStartDate.value, heatmapEndDate.value).days
))

const workoutHeatmapHasData = computed(() => (
  workoutHeatmapDays.value.some(day => day.value > 0)
))

const todoHeatmapHasData = computed(() => (
  todoHeatmapDays.value.some(day => day.value > 0)
))

function formatHeatmapDuration(seconds) {
  return seconds > 0 ? formatVideoDuration(seconds) : '0 min'
}

// endregion

watch(
  () => storeWorkoutStatistics.statistics,
  () => {
    if (enableWorkoutDrag.value) {
      ensureWorkoutDragDays()
    }

    scheduleWorkoutStatisticsSave()
  },
  {
    deep: true
  }
)

// Bearbeitungsmodus: alle Tage der Woche als Drop-Ziele bereitstellen
// bzw. leere Tages-Arrays beim Verlassen wieder aufräumen.
watch(enableWorkoutDrag, enabled => {
  if (enabled) {
    ensureWorkoutDragDays()
  } else {
    cleanupEmptyWorkoutDays()
  }
})

watch(selectedWeekStart, () => {
  if (enableWorkoutDrag.value) {
    cleanupEmptyWorkoutDays()
    ensureWorkoutDragDays()
  }

  if (enableTodoDrag.value) {
    cleanupEmptyTodoDays()
    ensureTodoDragDays()
  }
})

// Beim Verlassen der Rohdaten-Ansicht den Bearbeitungsmodus beenden,
// damit keine leeren Tages-Arrays zurückbleiben.
watch([activeTab, workoutView], ([tab, view]) => {
  if (
    enableWorkoutDrag.value &&
    (tab !== 'workout' || view !== 'raw')
  ) {
    enableWorkoutDrag.value = false
  }
})

watch(enableTodoDrag, enabled => {
  if (enabled) {
    ensureTodoDragDays()
  } else {
    cleanupEmptyTodoDays()
  }
})

watch([activeTab, todoView], ([tab, view]) => {
  if (
    enableTodoDrag.value &&
    (tab !== 'todo' || view !== 'raw')
  ) {
    enableTodoDrag.value = false
  }
})

watch(
  () => storeQuestStatistics.statistics,
  () => {
    if (enableTodoDrag.value) {
      ensureTodoDragDays()
    }

    scheduleQuestStatisticsSave()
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
  nutritionDays.value.map(day => ({
    ...day,
    label: getChartDayLabel(day.date, nutritionPeriod.value),
    listLabel: nutritionPeriod.value === 'month'
      ? formatChartDate(day.date)
      : getChartDayLabel(day.date, 'week')
  }))
))

/**
 * Mikro-Reihen: nur Nährstoffe mit nutzbarem Referenzziel. Die Rohwerte
 * werden in die Referenz-Einheit umgerechnet (unitFactor), damit das
 * Chart sie gegen den jeweiligen Referenzwert normieren kann.
 */
const nutritionMicroSeries = computed(() => {
  const references = nutritionReferences.value

  if (!references) {
    return []
  }

  return MICRONUTRIENT_DEFINITIONS.flatMap((definition, index) => {
    const pair = getReferencePair(references, definition.code)
    const reference = pair.dge ?? pair.eu
    const target = Number(reference?.target)

    if (!Number.isFinite(target) || target <= 0) {
      return []
    }

    return [{
      key: definition.code,
      label: definition.label,
      suffix: reference.unit ?? '',
      color: microSeriesColor(index),
      target,
      factor: Number.isFinite(reference.unitFactor)
        ? reference.unitFactor
        : 1,
      precision: true
    }]
  })
})

/**
 * Mikro-Tageswerte in Referenz-Einheit (Referenzwert × unitFactor),
 * nach Datum indiziert. Wird nur geladen, wenn Mikros sichtbar sind.
 */
const nutritionMicroValuesByDate = computed(() => {
  const byDate = new Map()

  for (const day of nutritionMicroDays.value) {
    const values = {}

    for (const series of nutritionMicroSeries.value) {
      const value = day[series.key]

      values[series.key] = typeof value === 'number'
        ? value * series.factor
        : 0
    }

    byDate.set(day.date, values)
  }

  return byDate
})

/**
 * Gewählte Reihen-Keys je Ansicht – unabhängig davon, ob Referenzen und
 * Mikro-Daten schon geladen sind (wichtig für das Vorbelegen im Dialog).
 */
const viewSeriesKeys = computed(() => {
  if (nutritionView.value === 'kcal') {
    return ['calories']
  }

  if (nutritionView.value === 'macros') {
    return MACRO_SERIES.map(series => series.key)
  }

  if (nutritionView.value === 'macros-kcal') {
    return NUTRIENT_SERIES.map(series => series.key)
  }

  if (nutritionView.value === 'micros') {
    return MICRONUTRIENT_DEFINITIONS.map(definition => definition.code)
  }

  return nutritionSeries.value.filter(key => SERIES_ORDER.has(key))
})

// Sichtbare Reihen in Katalog-Reihenfolge (stabile Farben und Legende).
const nutritionViewSeries = computed(() => {
  const baseByKey = new Map(
    NUTRIENT_SERIES.map(series => [series.key, series])
  )
  const microByKey = new Map(
    nutritionMicroSeries.value.map(series => [series.key, series])
  )

  return [...new Set(viewSeriesKeys.value)]
    .sort((a, b) => (
      (SERIES_ORDER.get(a) ?? 999) - (SERIES_ORDER.get(b) ?? 999)
    ))
    .map(key => baseByKey.get(key) ?? microByKey.get(key))
    .filter(Boolean)
})

/**
 * Tagesdaten für das Chart: Makro-Tage plus die Mikro-Werte (sofern
 * geladen). Mikro-Keys liegen bereits in der Referenz-Einheit vor.
 */
const nutritionViewDays = computed(() => {
  const microsByDate = nutritionMicroValuesByDate.value

  if (microsByDate.size === 0) {
    return nutritionChartDays.value
  }

  return nutritionChartDays.value.map(day => ({
    ...day,
    ...(microsByDate.get(day.date) ?? {})
  }))
})

/**
 * Mischt Reihenfarben zu einer Mischfarbe. Verschachteltes `color-mix`
 * hält die Gewichte gleich (jede Stufe nimmt 1/n der bisherigen Mischung
 * dazu) und funktioniert mit hex, hsl und CSS-Variablen.
 */
function mixSeriesColors(colors) {
  if (colors.length === 0) {
    return ''
  }

  // Mehr als sechs Farben ergeben eine lange Kette und optisch Matsch.
  const limited = colors.slice(0, 6)
  let mixed = limited[0]

  limited.slice(1).forEach((color, index) => {
    const weight = Math.round(((index + 1) / (index + 2)) * 1000) / 10

    mixed = `color-mix(in srgb, ${mixed} ${weight}%, ${color})`
  })

  return mixed
}

/**
 * Heatmap der sichtbaren Nährwert-Reihen (folgt Ansicht/Reihen-Auswahl).
 * Eine Reihe: Rohwert in ihrer Einheit. Mehrere Reihen haben verschiedene
 * Einheiten und werden deshalb je Reihe auf den eigenen Schnitt der aktiven
 * Tage normiert und danach gemittelt (100 = typischer Tag).
 */
const nutritionHeatmapDays = computed(() => {
  const series = nutritionViewSeries.value
  const days = nutritionViewDays.value

  if (series.length === 0) {
    return []
  }

  if (series.length === 1) {
    const key = series[0].key

    return days.map(day => ({
      date: day.date,
      value: Number(day[key]) || 0
    }))
  }

  const activeDays = days.filter(day => (
    series.some(entry => (Number(day[entry.key]) || 0) > 0)
  ))

  const averages = new Map(series.map(entry => {
    const total = activeDays.reduce(
      (sum, day) => sum + (Number(day[entry.key]) || 0),
      0
    )

    return [entry.key, activeDays.length > 0 ? total / activeDays.length : 0]
  }))

  return days.map(day => {
    const totalRatio = series.reduce((sum, entry) => {
      const averageValue = averages.get(entry.key)

      return sum + (
        averageValue > 0
          ? (Number(day[entry.key]) || 0) / averageValue
          : 0
      )
    }, 0)

    return {
      date: day.date,
      value: Math.round((totalRatio / series.length) * 100)
    }
  })
})

const nutritionHeatmapHasData = computed(() => (
  nutritionHeatmapDays.value.some(day => day.value > 0)
))

const nutritionHeatmapIsMixed = computed(() => (
  nutritionViewSeries.value.length > 1
))

const nutritionHeatmapColor = computed(() => (
  mixSeriesColors(
    nutritionViewSeries.value.map(entry => entry.color).filter(Boolean)
  )
))

// Eine Reihe: Wert mit ihrer Einheit. Mehrere: Anteil am eigenen Schnitt.
const nutritionHeatmapFormat = computed(() => {
  const series = nutritionViewSeries.value

  if (series.length === 1) {
    const entry = series[0]

    return value => (
      `${formatNumber(value)}${entry.suffix ? ` ${entry.suffix}` : ''}`
    )
  }

  return value => `${formatNumber(value)} %`
})

// Mikro-Daten nur laden, wenn mindestens eine Mikro-Reihe sichtbar ist.
const needsMicroData = computed(() => (
  viewSeriesKeys.value.some(key => MICRO_CODES.has(key))
))

const viewShowsCalories = computed(() => (
  viewSeriesKeys.value.includes('calories')
))

const hasMixedUnits = computed(() => {
  const units = new Set(
    nutritionViewSeries.value.map(series => series.suffix).filter(Boolean)
  )

  return units.size > 1
})

// Dialog für die freie Reihen-Auswahl.
const showSeriesDialog = ref(false)
const seriesDraft = ref([])

function openSeriesDialog(seedKeys = null) {
  seriesDraft.value = [...(seedKeys ?? viewSeriesKeys.value)]
  showSeriesDialog.value = true
}

/**
 * Beim Auswählen von "Benutzerdefiniert" den letzten eigenen Stand
 * vorbelegen. Der Aufruf erfolgt nur bei Nutzer-Auswahl, nicht beim
 * programmatischen Setzen nach "Fertig".
 */
function onNutritionViewChange(value) {
  if (value === 'custom') {
    openSeriesDialog(nutritionSeries.value)
  }
}

function applySeriesDraft() {
  nutritionSeries.value = [...seriesDraft.value]
  nutritionView.value = 'custom'
  showSeriesDialog.value = false
}

function selectAllSeries() {
  seriesDraft.value = [
    ...NUTRIENT_SERIES.map(series => series.key),
    ...MICRONUTRIENT_DEFINITIONS.map(definition => definition.code)
  ]
}

function selectBaseSeries() {
  seriesDraft.value = NUTRIENT_SERIES.map(series => series.key)
}

function selectAllMicros() {
  seriesDraft.value = MICRONUTRIENT_DEFINITIONS.map(
    definition => definition.code
  )
}

function clearMicros() {
  seriesDraft.value = seriesDraft.value.filter(
    key => !MICRO_CODES.has(key)
  )
}

function clearSeries() {
  seriesDraft.value = []
}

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

const nutritionRangeLabel = computed(() => (
  getChartRangeLabel(
    nutritionRangeStart.value,
    nutritionRangeEnd.value,
    nutritionPeriod.value
  )
))

/**
 * Lädt die Referenzwerte einmalig (DGE/EU/Bounds) für die Mikro-Ansicht.
 * Fehler blockieren die Ansicht nicht; dann bleibt die Linienliste leer.
 */
async function ensureNutritionReferences() {
  if (nutritionReferences.value) {
    return
  }

  nutritionReferencesError.value = false

  try {
    nutritionReferences.value = await loadMicronutrientReferences(
      DEFAULT_DGE_GROUP_ID
    )
  } catch (error) {
    nutritionReferencesError.value = true
    console.warn('Referenzwerte konnten nicht geladen werden:', error)
  }
}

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

    if (needsMicroData.value) {
      await ensureNutritionReferences()
      nutritionMicroDays.value =
        await storeNutrition.getDailyMicronutrientTotals(range)
    }
  } finally {
    nutritionLoading.value = false
  }
}

// Laden, sobald der Tab geöffnet oder die Ansicht/der Zeitraum gewechselt wird.
watch(
  [
    activeTab,
    nutritionView,
    nutritionSeries,
    nutritionRangeStart,
    nutritionRangeEnd
  ],
  async () => {
    if (activeTab.value === 'nutrition') {
      await refreshNutrition()
    }
  },
  { immediate: true }
)

// endregion
// endregion

/**
 * Wartende Auto-Saves sofort schreiben, wenn der Tab versteckt wird
 * (Tab-Wechsel, Schließen) – die 400 ms Wartezeit darf nichts kosten.
 */
function handleStatisticsVisibilityChange() {
  if (document.visibilityState === 'hidden') {
    flushStatisticsSaves()
  }
}

document.addEventListener(
  'visibilitychange',
  handleStatisticsVisibilityChange
)

onBeforeUnmount(() => {
  document.removeEventListener(
    'visibilitychange',
    handleStatisticsVisibilityChange
  )

  flushStatisticsSaves()
})

onMounted(async () => {
  await storeWorkoutStatistics.loadStore()
  await storeQuestStatistics.loadStore()
  await storeSkillTree.loadStore()
  await storeActivities.loadStore()

  // await storeWorkoutStatistics.loadFromApi()
})

/*
 * Aktivitäts-Tab: vier Wochen-Bars, gefüllt aus `hgc-activities`
 * (Kalenderwoche Mo–So). Ziele pro Woche: Walking 120, Cycling/Skating 60,
 * Driving nur Obergrenze 300 (kein Gesundheitsziel), Train max. 600.
 * Rechts steht die kleine graue Zahl „x out of: Y min/W“.
 */
const ACTIVITY_BAR_DEFS = [
  {label: 'Walking', kinds: ['walk', 'hike'], goal: 120, badge: '4px'},
  {label: 'Cycling/Skating', kinds: ['cycle'], goal: 60},
  {label: 'Driving', kinds: ['driving'], goal: 300},
  {label: 'Train', kinds: ['train', 'jog', 'sprint'], goal: 600}
]

const activityWeekBars = computed(() => {
  const now = new Date()
  const weekday = (now.getDay() + 6) % 7 // 0 = Montag
  const start = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - weekday
  )
  const startMs = start.getTime()
  const endMs = startMs + (7 * 24 * 60 * 60 * 1000)
  const totals = new Map()

  for (const entry of storeActivities.entries) {
    const at = Number(entry.at)

    if (!Number.isFinite(at) || at < startMs || at >= endMs) {
      continue
    }

    totals.set(
      entry.kind,
      (totals.get(entry.kind) || 0) + (Number(entry.durationSeconds) || 0)
    )
  }

  return ACTIVITY_BAR_DEFS.map(def => {
    const seconds = def.kinds.reduce(
      (sum, kind) => sum + (totals.get(kind) || 0),
      0
    )
    const minutes = Math.round(seconds / 60)

    return {
      ...def,
      minutes,
      percent: Math.min(100, Math.round((minutes / def.goal) * 100))
    }
  })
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

/**
 * Ändert geloggte Minuten eines Skill-Eintrags (Wissen = XP,
 * Workout = Mastery) direkt aus der Statistik-Seite.
 *
 * @param {string} date Tages-Key
 * @param {Object} entry Statistik-Eintrag
 * @param {number} minutes Neuer Minutenwert
 * @param {'knowledge'|'workout'} axis Achse
 */
function setEntryMinutes(date, entry, minutes, axis) {
  storeWorkoutStatistics.setEntryMinutes(
    date,
    entry.id,
    minutes,
    axis
  )
}

/**
 * Stellt sicher, dass jeder Tag der aktuellen Woche ein Array hat.
 * Nur so können leere Tage im Bearbeitungsmodus als Drop-Ziel dienen.
 */
function ensureDragDays(statistics) {
  for (
    const date
    of getDateKeyRange(selectedWeekStart.value, selectedWeekEnd.value)
  ) {
    if (!Array.isArray(statistics[date])) {
      statistics[date] = []
    }
  }
}

/**
 * Entfernt leere Tages-Arrays, damit sie nicht dauerhaft gespeichert
 * oder synchronisiert werden.
 */
function cleanupEmptyDays(statistics) {
  for (const [date, entries] of Object.entries(statistics)) {
    if (Array.isArray(entries) && entries.length === 0) {
      delete statistics[date]
    }
  }
}

function ensureWorkoutDragDays() {
  ensureDragDays(storeWorkoutStatistics.statistics)
}

function cleanupEmptyWorkoutDays() {
  cleanupEmptyDays(storeWorkoutStatistics.statistics)
}

function ensureTodoDragDays() {
  ensureDragDays(storeQuestStatistics.statistics)
}

function cleanupEmptyTodoDays() {
  cleanupEmptyDays(storeQuestStatistics.statistics)
}

function createDragStartHandler(sourceRef) {
  return (event, date) => {
    sourceRef.value = {
      date,
      rect: event?.from?.getBoundingClientRect?.() ?? null
    }
  }
}

/**
 * Gemeinsame Drag-Auswertung: Cross-Day-Drops hat VueDraggable bereits
 * erledigt. Bleibt der Drop im selben Tag, prüfen wir die Distanz zur
 * Tagesliste. Erst ab DAY_DRAG_THRESHOLD wird daraus ein Tageswechsel.
 */
function createDragEndHandler(sourceRef, statisticsStore) {
  return event => {
    const source = sourceRef.value
    sourceRef.value = null

    if (!source) {
      return
    }

    const entryId = getDraggedEntryId(
      event,
      statisticsStore.statistics[source.date] ?? []
    )

    if (!entryId) {
      return
    }

    // Bereits in einen anderen Tag gezogen: nur Änderungsstempel setzen.
    if (event.from !== event.to) {
      const targetDate = getDayDateFromElement(event.to)

      if (targetDate) {
        statisticsStore.touchEntry(targetDate, entryId)
      }

      return
    }

    const target = resolveSameDayDragTarget(event, source)

    if (!target || !isDateInSelectedWeek(target.date)) {
      return
    }

    statisticsStore.moveEntry(
      source.date,
      entryId,
      target.date,
      target.position
    )
  }
}

const onWorkoutDragStart = createDragStartHandler(workoutDragSource)
const workoutDragEnd = createDragEndHandler(
  workoutDragSource,
  storeWorkoutStatistics
)

// Am Drag-Ende sofort schreiben: das gebündelte Auto-Save würde sonst
// erst nach der Wartezeit greifen.
function onWorkoutDragEnd(event) {
  workoutDragEnd(event)
  flushStatisticsSaves()
}

const onTodoDragStart = createDragStartHandler(todoDragSource)
const todoDragEnd = createDragEndHandler(
  todoDragSource,
  storeQuestStatistics
)

function onTodoDragEnd(event) {
  todoDragEnd(event)
  flushStatisticsSaves()
}

function resolveSameDayDragTarget(event, source) {
  const pointerY = getPointerClientY(event.originalEvent)

  if (!Number.isFinite(pointerY) || !source.rect) {
    return null
  }

  // Unterhalb der Liste = älterer Tag (in der Anzeige darunter).
  if (pointerY > source.rect.bottom + DAY_DRAG_THRESHOLD) {
    return {
      date: shiftDateKey(source.date, -1),
      position: 'end'
    }
  }

  // Oberhalb der Liste = neuerer Tag (in der Anzeige darüber).
  if (pointerY < source.rect.top - DAY_DRAG_THRESHOLD) {
    return {
      date: shiftDateKey(source.date, 1),
      position: 'start'
    }
  }

  return null
}

function getDraggedEntryId(event, entries) {
  const datasetId = event?.item?.dataset?.entryId

  if (datasetId) {
    return datasetId
  }

  const index = event?.newDraggableIndex

  return index != null
    ? entries[index]?.id ?? null
    : null
}

function getDayDateFromElement(element) {
  if (!element) {
    return null
  }

  if (element.dataset?.date) {
    return element.dataset.date
  }

  return element.closest?.('.statistics-day')?.dataset?.date ?? null
}

function getPointerClientY(event) {
  if (!event) {
    return null
  }

  if (typeof event.clientY === 'number') {
    return event.clientY
  }

  const touch = event.changedTouches?.[0] ?? event.touches?.[0]

  return typeof touch?.clientY === 'number'
    ? touch.clientY
    : null
}

function shiftDateKey(dateKey, amount) {
  const date = new Date(`${dateKey}T12:00:00`)
  date.setDate(date.getDate() + amount)

  return getLocalDateKey(date)
}

function isDateInSelectedWeek(dateKey) {
  return (
    dateKey >= selectedWeekStart.value &&
    dateKey <= selectedWeekEnd.value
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
function getDateLabel(date) {
  const today = getLocalDateKey()
  const yesterday = getLocalDateKey(
    new Date(Date.now() - 24 * 60 * 60 * 1000)
  )

  if (date === today) {
    return t('statistics.page.today')
  }

  if (date === yesterday) {
    return t('statistics.page.yesterday')
  }

  const [year, month, day] = date.split('-')

  return `${day}.${month}.${year}`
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

  return value === 1
    ? t('statistics.page.todoCountOne', {value})
    : t('statistics.page.todoCountMany', {value})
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

function formatWeight(value) {
  const number = Number(value)

  if (!Number.isFinite(number)) {
    return ''
  }

  return number.toLocaleString('de-DE', {
    maximumFractionDigits: 2
  })
}

function formatEntryWeight(entry) {
  if (!entry || entry.weight == null) {
    return ''
  }

  const value = formatWeight(entry.weight)
  const min = Number(entry.weightMin)
  const max = Number(entry.weightMax)
  const varied =
    Number.isFinite(min) &&
    Number.isFinite(max) &&
    min !== max

  return `${varied ? 'Ø ' : ''}${value}`
}

/**
 * Trainingsart eines Statistik-Eintrags. Bestandsdaten ohne
 * `trainingType` gelten als normales Video (`follow`).
 */
function entryTrainingType(entry) {
  return entry?.trainingType === 'reps' || entry?.trainingType === 'tutorial'
    ? entry.trainingType
    : 'follow'
}

/** Reps/Tutorial: `count` sind Reps, keine Video-Länge. */
function isRepsEntry(entry) {
  return entry?.type === 'video' &&
    ['reps', 'tutorial'].includes(entryTrainingType(entry))
}

function isDurationEntry(entry) {
  return entry?.type === 'video' &&
    ['follow', 'knowledge'].includes(entryTrainingType(entry))
}

function getVideoInfo(entry) {
  // 'skill' nutzt dieselbe Struktur (duration = Sekunden pro Einheit,
  // count = Anzahl Einheiten); die Library dient nur Video-Einträgen
  // als Fallback für Altdaten.
  if (entry.type !== 'video' && entry.type !== 'skill') {
    return null
  }

  // Die Statistikdaten sind die primäre Quelle.
  // Die Library dient nur als Fallback für alte Einträge.
  const libraryVideo = storeVideoLibrary.videos.find(
    video =>
      video.id === entry.videoId ||
      (entry.videoKey && getVideoKey(video) === entry.videoKey)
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

  return t('statistics.page.calendarWeek', {week: weekNumber})
}

function formatDateRange(startDate, endDate) {
  const [, startMonth, startDay] = startDate.split('-')
  const [, endMonth, endDay] = endDate.split('-')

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

/* Leerer Tag im Bearbeitungsmodus: große, sichtbare Drop-Fläche. */
.statistics-list--empty {
  min-height: 72px;
  border-style: dashed;
  display: flex;
  align-items: center;
  justify-content: center;

  &::after {
    content: 'Eintrag hier ablegen';
    font-size: 0.75rem;
    opacity: 0.45;
  }
}

html[lang="en"] .statistics-list--empty::after {
  content: 'Drop entry here';
}

/* Heatmap: Zeitraum-Auswahl statt Datumsnavigation. */
.heatmap-range-select {
  width: 220px;
  max-width: 100%;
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

.statistics-xp-badge {
  padding: 2px 6px;
  border-radius: 999px;

  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
}

// Skill-Zeile: Reps + Minuten-Chips (Minuten sind direkt änderbar).
.statistics-skill-parts {
  display: inline-flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 4px;
}

.statistics-skill-part {
  display: inline-flex;
  align-items: center;
}

.statistics-minutes-btn {
  min-height: 22px;
  padding: 0 8px;

  border: 1px solid rgba(96, 165, 250, 0.55);
  border-radius: 999px;

  font-size: 11px;
  font-weight: 600;
  color: rgba(96, 165, 250, 0.95);

  &--workout {
    border-color: rgba(245, 158, 11, 0.55);
    color: rgba(245, 158, 11, 0.95);
  }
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

/* Nährwert-Steuerzeile: eine Zeile, auf schmalen Displays umbrechend. */
.nutrition-controls {
  flex-wrap: wrap;
}

.nutrition-control {
  max-width: 100%;
}

.nutrition-control--view {
  width: 190px;
}

.nutrition-control--scale {
  width: 140px;
}

.nutrition-control--series {
  min-height: 40px;
}

/* Reihen-Dialog (v2): kompakt, zweispaltig, scrollbar. */
/* Aktivitäts-Tab: vier Bars (Design-Gerüst) mit kleinem Badge unter Walking. */
/* Primary-Label über den vier Bewegungs-Bars. */
.activities-title {
  margin: 0 0 10px;

  font-size: 0.7rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;

  color: var(--q-primary);
}

.activities-bars {
  display: flex;
  flex-direction: column;
  gap: 14px;

  padding: 4px 2px 8px;
}

.activities-bar {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.activities-bar__head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.activities-bar__value {
  font-size: 0.65rem;
  font-variant-numeric: tabular-nums;

  opacity: 0.5;
  white-space: nowrap;
}

.activities-bar__label {
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;

  opacity: 0.7;
}

.activities-bar__track {
  height: 10px;

  border-radius: 999px;
  background: color-mix(in srgb, currentColor 10%, transparent);
  overflow: hidden;
}

.activities-bar__fill {
  height: 100%;

  border-radius: inherit;
  background: linear-gradient(
    to right,
    color-mix(in srgb, var(--q-primary) 75%, transparent),
    var(--q-primary)
  );
}

/* Kleines, dichtes Badge (4 px Padding) unter dem Walking-Bar. */
.activities-bar__badge {
  align-self: flex-start;

  padding: 4px;

  font-size: 0.6rem;
  line-height: 1;
}

.series-dialog {
  display: flex;
  flex-direction: column;
  width: 640px;
  max-width: 95vw;
  max-height: 90vh;
}

.series-dialog__body {
  flex: 1 1 auto;
  min-height: 0;
  overflow-y: auto;
}

.series-group + .series-group {
  margin-top: 10px;
}

.series-group__title {
  margin-bottom: 2px;
  font-size: 0.68rem;
  font-weight: 600;
  letter-spacing: 0.07em;
  text-transform: uppercase;
  opacity: 0.5;
}

.series-group__items {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 12px;
}

.series-checkbox :deep(.q-checkbox__label) {
  font-size: 0.8rem;
}

.series-dialog__footer {
  flex-wrap: wrap;
  gap: 4px;
}

@media (max-width: 520px) {
  .series-group__items {
    grid-template-columns: 1fr;
  }
}
</style>
