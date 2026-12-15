<!--
  - Copyright © 2023 - Nicolas Manuel Albrecht Müller (artist name: Daomi) - All rights reserved.
  -
  - Project: Daomi's Space
  - Module: DailiesModule.vue
  - Author: nicolas.mueller
  - Created: 01/23/2023, 19:18
  - Description: Component - Module: Daily Quests - Holds Daily Quests
  -
  -->

<!-- Implement id -->
<template>
  <q-card
    class="rlg-module"
    :square="windowWidth < contentMaxWidth"
  >
    <!-- SECTION: Header -->
    <q-card-section class="row text-left" :class="questsExist ? 'q-pb-sm' : ''">
      <div class="h-2 q-pl-sm" :style="'font-size:' + rlgSettingsStore.settings.moduleTitleSize + 'px'">
        {{ modelData.title }}
      </div>

      <q-space/>

      <!-- Date navigation -->
      <DateNavigation v-model="selectedDate" />

      <q-space/>

      <!-- Right buttons -->
      <div class="row items-center">
        <!-- Today -->
        <q-btn
          v-if="!isCurrentWeek"
          flat
          round
          size="sm"
          class="toolbar-btn"
          icon="my_location"
          @click="goToToday"
        >
          <q-tooltip>{{ $t('RLG.dailies.today') }}</q-tooltip>
        </q-btn>

        <!-- Button: Add New Quest -->
        <q-btn flat class="toolbar-btn" :dense="rlgSettingsStore.settings.modulesDense" round icon="add"
               @click="openDialog.editQuest = true">
          <q-tooltip :delay="500">{{ $t('RLGPage.dailyquest.create') }}</q-tooltip>
        </q-btn>

        <!-- Button: Dailies Config -->
        <q-btn flat class="toolbar-btn" :dense="rlgSettingsStore.settings.modulesDense" round icon="settings"
               @click="openDialog.config = true">
          <q-tooltip :delay="500">{{ $t('global.label.settings') }}</q-tooltip>
        </q-btn>
      </div>
    </q-card-section>

    <!-- SECTION: Daily Quests -->
    <q-card-section v-if="questsExist" class="q-px-none q-pt-none">
      <!-- TODO: Possibility to add q-badge with color around fields -->
      <!-- TABLE: Daily Quests -->
      <q-table
        flat hide-no-data
        :dense="rlgSettingsStore.settings.dense"
        class="q-px-md rlg-dailies-table"
        :rows="modelData.dailyQuests"
        :columns="columns"
        row-key="id"
        :pagination="pagination"
        hide-bottom
      >
        <template v-slot:body="props">

          <!-- single row (one quest) -->
          <q-tr :props="props" @contextmenu="editQuest(props.key, $event)">
            <q-td
              key="name"
              :props="props"
              style="width: 100%; padding: 0 10px"
            >
              <div class="daily-name">
                {{ truncateTitle(props.row.name) }}
                <q-tooltip :delay="500" :offset="[0,5]">{{ props.row.name }}</q-tooltip>
              </div>

              <div
                v-if="props.row.description && showDescription"
                class="daily-description text-grey-7"
              >
                {{ props.row.description }}
              </div>
            </q-td>

            <!-- SECTION: Daily Quest Weekdays -->
            <q-td
              v-for="day in weekDates"
              :key="day.dateString"
              :col-name="day.day"
              :props="props"
              class="daily-day-cell"
              :class="{
                'daily-goals-column-complete': areAllDailyGoalsReached(day.dateString),
                'daily-goals-column-first': getQuestRowIndex(props.row) === 0,
                'daily-goals-column-last':
                  getQuestRowIndex(props.row) === modelData.dailyQuests.length - 1
              }"
              :style="day.dateString === todayDateKey ? { backgroundColor: currentDayBGColor } : {}"
            >
              <div v-if="props.row.valueInputActive" class="inputFieldContainer">
                <q-input
                  :model-value="formatDailyValue(props.row, day.dateString)"
                  dense
                  readonly
                  borderless
                  input-class="text-center"
                  :input-style="props.row.dailyGoalColorsEnabled
                    ? { color: getDailyGoalColor(props.row, day.dateString) ?? getCssVar('primary') }
                    : { color: getCssVar('primary') }"
                  class="inputField"
                >
                  <CounterPopup
                    :value="props.row.values?.[day.dateString]"
                    :steps="[10, 100]"
                    :min="0"
                    @update:value="value => setQuestValue(props.row, day.dateString, value)"
                  />
                </q-input>
              </div>

              <q-checkbox
                v-else
                :model-value="isQuestCompleted(props.row, day.dateString)"
                @click.stop="event => toggleQuestCompletion(props.row, day.dateString, event)"
              />
            </q-td>

            <!-- Weekly Progress -->
            <q-td
              key="progress"
              :props="props"
              class="daily-progress"
            >
              <div
                class="daily-progress-value"
                :style="{ background: getWeeklyProgressBackground(props.row) }"
              >
                <template v-if="props.row.valueInputActive">
                  {{ getWeeklyValue(props.row) }} / {{ props.row.weeklyTarget }}
                </template>

                <template v-else>
                  {{ getWeeklyCompletedCount(props.row) }} / {{ props.row.weeklyTarget }}
                </template>
              </div>
            </q-td>

            <!-- Value Type -->
            <q-td key="type" :props="props" v-if="valueTypeExists">
              {{ props.row.valueType }}
            </q-td>

            <!--<q-tooltip :delay="500" :offset="[0,5]" v-if="props.row.description">-->
            <!--  {{ props.row.description }}-->
            <!--</q-tooltip>-->
          </q-tr>
        </template>
      </q-table>
    </q-card-section>

    <!-- SECTION: Empty State (keine Dailies) -->
    <q-card-section v-else class="daily-empty q-pt-none">
      <q-icon
        name="mdi-format-list-checks"
        size="28px"
        class="daily-empty__icon"
      />

      <div class="daily-empty__title">
        {{ $t('Dailies.dailiesEmpty.title') }}
      </div>

      <div class="daily-empty__text">
        {{ $t('Dailies.dailiesEmpty.text') }}
      </div>

      <BtnWrapper
        icon="mdi-plus"
        :label="$t('Dailies.dailiesEmpty.action')"
        color="primary"
        :size="32"
        @click="openDialog.editQuest = true"
      />
    </q-card-section>
  </q-card>

  <!-- DIALOG: Edit Quest -->
  <q-dialog v-model="openDialog.editQuest">
    <input-dialog
      :title="$t('RLGPage.dailyquest.create')"
      @onSave="saveQuest"
      @onCancel="resetQuestMask"
    >
      <q-card-section>
        <div class="q-gutter-sm">

          <!-- Field: Title -->
          <q-input
            outlined autofocus
            :dense="rlgSettingsStore.settings.dense"
            :label="$t('global.label.title')"
            v-model="questData.name"
          />

          <!-- Field: Description -->
          <q-input
            outlined autogrow
            :dense="rlgSettingsStore.settings.dense"
            :label="$t('global.label.description')"
            v-model="questData.description"
          />

          <!-- Value Input -->
          <div class="row full-width">
            <q-checkbox
              class="col q-ml-xs q-mr-sm"
              v-model="questData.valueInputActive"
            >
              <span class="q-ml-xs">{{ $t('RLG.dailies.valueInputActive') }}</span>
            </q-checkbox>

            <!-- Field: Value Type -->
            <q-input
              class="col"
              outlined autofocus
              :dense="rlgSettingsStore.settings.dense"
              :disable="!questData.valueInputActive"
              :label="$t('RLG.dailies.valueInputType')"
              v-model="questData.valueType"
            />
          </div>

          <!-- Field: Daily Target -->
          <q-input
            outlined
            type="number"
            min="1"
            :dense="rlgSettingsStore.settings.dense"
            :label="$t('RLG.dailies.dailyTarget')"
            v-model.number="questData.dailyTarget"
            :disable="!questData.valueInputActive"
          />

          <q-toggle
            v-model="questData.dailyGoalColorsEnabled"
            :label="$t('RLG.dailies.dailyGoalColors')"
            :dense="rlgSettingsStore.settings.dense"
            :disable="!questData.valueInputActive"
          />

          <!-- Field: Weekly Target -->
          <q-input
            outlined
            type="number"
            min="1"
            :dense="rlgSettingsStore.settings.dense"
            :label="$t('RLG.dailies.weeklyTarget')"
            v-model.number="questData.weeklyTarget"
          />

          <q-separator class="q-my-sm"/>

          <div class="text-caption text-grey-7">XP</div>

          <q-select
            v-model="questData.xpMode"
            outlined
            :dense="rlgSettingsStore.settings.dense"
            :options="XP_MODE_OPTIONS"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            :label="$t('RLG.dailies.xpMode')"
          />

          <q-select
            v-if="questData.xpMode === 'difficulty'"
            v-model="questData.xpDifficulty"
            outlined
            :dense="rlgSettingsStore.settings.dense"
            :options="DIFFICULTY_OPTIONS"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            :label="$t('RLG.dailies.difficulty')"
          />

          <q-input
            v-if="questData.xpMode === 'duration'"
            v-model.number="questData.xpMinutes"
            outlined
            type="number"
            min="0"
            :dense="rlgSettingsStore.settings.dense"
            :label="$t('RLG.dailies.minutesPerGoal')"
          />

          <div
            v-if="questData.xpMode !== 'none'"
            class="text-caption text-grey-7"
          >
            {{ $t('RLG.dailies.xpPreview', {xp: xpPreview, rate: trackingRate}) }}
          </div>
        </div>
      </q-card-section>
    </input-dialog>
  </q-dialog>

  <!-- DIALOG: Delete All Quests -->
  <q-dialog v-model="openDialog.deleteAllQuests">
    <input-dialog
      :title="$t('global.label.deleteall') + '?'"
      @onSave="deleteAllQuests"
    />
  </q-dialog>

  <!-- DIALOG: Dailies Config -->
  <q-dialog v-model="openDialog.config">
    <q-card style="min-width: 300px">
      <!-- HEADER -->
      <div class="row q-ml-md q-my-sm q-mr-sm">
        <div class="h-2">{{ $t('global.label.settings') }}</div>

        <q-space/>

        <!-- Button: Delete all quests -->
        <q-btn flat round class="toolbar-btn" icon="delete"
               @click="openDialog.deleteAllQuests = true">
          <q-tooltip :delay="500">{{ $t('global.label.deleteall') }}</q-tooltip>
        </q-btn>
      </div>

      <q-separator v-if="modelData.dailyQuests.length > 0"/>

      <!-- CONTENT -->
      <q-card-section v-if="modelData.dailyQuests.length > 0">
        <VueDraggable
          v-model="modelData.dailyQuests"
          handle=".draggablehandle"
          @end="modulePageStore.saveStore()"
        >
          <!-- single row (one quest) -->
          <q-card
            v-for="element in modelData.dailyQuests"
            :key="element.id"
            flat
            bordered
            class="row q-mt-xs q-px-sm q-py-xs"
          >
            <q-icon
              class="draggablehandle cursor-pointer"
              left
              name="mdi-drag-horizontal-variant"
              size="xs"
              style="margin-top: auto; margin-bottom: auto"
            />

            <div style="margin-top: auto; margin-bottom: auto">{{ element.name }}</div>

            <q-space/>

            <!-- Button: Delete -->
            <q-btn
              flat round dense
              size="sm"
              icon="delete"
              @click="deleteQuest(element.id)"
            >
              <q-tooltip :delay="500">{{ $t('global.label.delete') }}</q-tooltip>
            </q-btn>
          </q-card>
        </VueDraggable>
      </q-card-section>

      <!-- SECTION: UI -->
      <q-separator/>

      <q-card-section>
        <div class="h-4 q-mb-sm">{{ $t('RLG.settings.title.UI') }}</div>

        <!-- Field: Titel-Länge ab der umgebrochen wird -->
        <q-input
          outlined dense
          type="number"
          min="1"
          :label="$t('RLG.dailies.titleWrapLength')"
          :hint="$t('RLG.dailies.titleWrapLengthHint')"
          v-model.number="titleWrapLength"
        />

        <!-- Field: Description anzeigen -->
        <q-toggle
          class="q-mt-md"
          :label="$t('RLG.dailies.showDescription')"
          v-model="showDescription"
        />
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, onMounted, onUnmounted, reactive, ref, watch} from 'vue'
import {debounce, getCssVar} from 'quasar'
import {useI18n} from 'vue-i18n'
import {VueDraggable} from 'vue-draggable-plus'

import {contentMaxWidth} from "@/utils/layoutUtils";
import {getNewDaily} from "@/data/RLG/dataService";
import {copyObject} from "@/data/RLG/dataUtils";
import {getLocalDateKey} from "@/utils/dateUtils";

import {useRLGSettingsStore} from "@/stores/RLG/settings-store";
import {useModulePageStore} from "@/composables/useModuleInstance";
import {useStoreQuestStatistics} from "@/stores/RLG/storeQuestStatistics";
import {useSkillTreeSettingsStore} from "@/stores/skilltree/settings-store";
import {useStoreConfig} from "@/stores/storeConfig";
import {useFloatingRewards} from "@/composables/useFloatingRewards";
import {questRewardXp} from "@/data/RLG/questDifficultyRewards";

import CounterPopup from "@/components/RLG/modules/assets/CounterPopup.vue";
import InputDialog from "@/components/general/InputDialog.vue";
import DateNavigation from '@/components/general/DateNavigation.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'

// region PROPS

const props = defineProps({
  id: {
    type: String,
    required: true
  }
})

// endregion

// region VARIABLES

// framework
const {t, locale} = useI18n()
const storeConfig = useStoreConfig()
const rlgSettingsStore = useRLGSettingsStore()
const modulePageStore = useModulePageStore()
const questStatisticsStore = useStoreQuestStatistics()
const skillTreeSettings = useSkillTreeSettingsStore()
const {spawn} = useFloatingRewards()

const XP_MODE_OPTIONS = computed(() => [
  {label: t('RLG.dailies.xpModeNone'), value: 'none'},
  {label: t('RLG.dailies.xpModeDifficulty'), value: 'difficulty'},
  {label: t('RLG.dailies.xpModeDuration'), value: 'duration'}
])

const DIFFICULTY_OPTIONS = computed(() => [
  {value: 'trivial', label: t('RLGPage.quests.classification.difficulty.trivial')},
  {value: 'easy', label: t('RLGPage.quests.classification.difficulty.easy')},
  {value: 'normal', label: t('RLGPage.quests.classification.difficulty.normal')},
  {value: 'hard', label: t('RLGPage.quests.classification.difficulty.hard')},
  {value: 'veryHard', label: t('RLGPage.quests.classification.difficulty.veryHard')}
])

const trackingRate = computed(
  () => Number(skillTreeSettings.trackingPointsPerMinute) || 0
)

// local
const openDialog = reactive({
  editQuest: false,
  deleteAllQuests: false,
  config: false
})

const windowWidth = ref(window.innerWidth)

// Indicates whether the module currently contains daily quests
const questsExist = computed(() =>
  modelData.value.dailyQuests?.length > 0
)

// Indicates whether at least one daily quest uses a value type
const valueTypeExists = computed(() =>
  modelData.value.dailyQuests?.some(quest => quest.valueType?.length > 0)
)

const currentDayBGColor = '#FFF1'

// Maximale Zeichenzahl der Titelzeile: längere Titel werden mit "…"
// abgeschnitten (Titel bleiben immer einzeilig).
// Wird pro Dailies-Modul in data[0] gespeichert (dort, wo auch die
// Reihenfolge der Dailies liegt) und vom Deep-Watch automatisch gesichert.
const DEFAULT_TITLE_WRAP_LENGTH = 30

const titleWrapLength = computed({
  get: () => Number(modelData.value.titleWrapLength) || DEFAULT_TITLE_WRAP_LENGTH,
  set: (value) => {
    const length = Number(value)

    if (!Number.isFinite(length) || length < 1) {
      return
    }

    modelData.value.titleWrapLength = Math.min(length, 500)
  }
})

// Description in der Namensspalte anzeigen (Default: an)
const showDescription = computed({
  get: () => modelData.value.showDescription !== false,
  set: (value) => {
    modelData.value.showDescription = !!value
  }
})

// Today's local date in YYYY-MM-DD format
const todayDateKey = getLocalDateKey(new Date())

// WEEK SELECTION
// List of weekdays used by the daily quest table
const weekdays = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday'
]

// Currently selected date used to determine the displayed week
const selectedDate = ref(new Date())
// Monday of the currently selected week
const weekStart = computed(() =>
  getWeekStart(selectedDate.value)
)
// Dates of the seven days displayed in the selected week
const weekDates = computed(() =>
  weekdays.map((day, index) => {
    const date = new Date(
      weekStart.value.getTime() + index * 24 * 60 * 60 * 1000
    )

    return {
      day,
      date,
      dateString: getLocalDateKey(date)
    }
  })
)

// Indicates whether the currently selected week is the current week
const isCurrentWeek = computed(() =>
  getLocalDateKey(weekStart.value) === getLocalDateKey(getWeekStart(new Date()))
)

/**
 * Sets the value for a quest on a specific date and updates its completion.
 */
function setQuestValue(quest, date, value) {
  if (!quest.values) {
    quest.values = {}
  }

  const wasCompleted = isQuestCompleted(quest, date)

  quest.values[date] = Math.max(0, Number(value) || 0)

  if (!quest.completedDates) {
    quest.completedDates = []
  }

  const index = quest.completedDates.indexOf(date)

  if (isQuestCompleted(quest, date)) {
    if (index === -1) {
      quest.completedDates.push(date)
    }
  } else if (index !== -1) {
    quest.completedDates.splice(index, 1)
  }

  const isCompleted = isQuestCompleted(quest, date)

  if (!wasCompleted && isCompleted) {
    bookDailyXp(quest, date)
  } else if (wasCompleted && !isCompleted) {
    questStatisticsStore.untrackDaily(quest.id, date)
  }
}

// TABLE VIEW
const pagination = ref({
  rowsPerPage: 0
})

const modelData = computed(() => {
  const entry = modulePageStore.findModule(props.id)

  if (!entry) {
    return {}
  }

  if (!Array.isArray(entry.data)) {
    entry.data = []
  }

  if (!entry.data[0]) {
    entry.data[0] = {}
  }

  // Immer eine gültige Liste liefern: ein gesyncter/älterer Modulstand
  // kann Felder vermissen – fehlende Felder dürfen NIE die Anzeige
  // crashen (ein Render-Fehler bricht den ganzen Update-Zyklus ab).
  // Wichtig: dieselbe Referenz zurückgeben, damit Schreibzugriffe
  // (push/assign) weiter im echten Store landen.
  if (!Array.isArray(entry.data[0].dailyQuests)) {
    entry.data[0].dailyQuests = []
  }

  return entry.data[0]
})

const questData = ref(getNewDaily())

// daily quest columns
const columns = ref([
  // left upper corner main separator field
  {
    name: 'name',
    required: true,
    label: t('RLG.dailies.columnQuest'),
    align: 'left',
    field: row => row.name,
    format: val => `${val}`,
    sortable: true,
    style: 'width: 10px',
    headerStyle: 'width: 10px;'
  },
  // column fields
  {name: 'monday', align: 'center', label: t('RLG.dailies.weekdays.monday'), field: 'monday'},
  {name: 'tuesday', align: 'center', label: t('RLG.dailies.weekdays.tuesday'), field: 'tuesday'},
  {name: 'wednesday', align: 'center', label: t('RLG.dailies.weekdays.wednesday'), field: 'wednesday'},
  {name: 'thursday', align: 'center', label: t('RLG.dailies.weekdays.thursday'), field: 'thursday'},
  {name: 'friday', align: 'center', label: t('RLG.dailies.weekdays.friday'), field: 'friday'},
  {name: 'saturday', align: 'center', label: t('RLG.dailies.weekdays.saturday'), field: 'saturday'},
  {name: 'sunday', align: 'center', label: t('RLG.dailies.weekdays.sunday'), field: 'sunday'},
  {name: 'progress', align: 'center', label: t('RLG.dailies.columnProgress'), field: 'progress'},
  {name: 'type', align: 'center', label: t('RLG.dailies.columnType'), field: 'type'}
])

// region LIFECYCLE HOOKS

const handleResize = debounce(() => {
  windowWidth.value = window.innerWidth
}, 100)

/**
 * onMounted runs before the page is shown, for initial data load.
 */
onMounted(() => {
  reloadListContainer()

  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})

watch(() => storeConfig.activeColorPrimary, () => {
  reloadListContainer()
})

watch(weekStart, () => {
  reloadListContainer()
})

watch(locale, () => {
  reloadListContainer()
})

/**
 * Process on any change in dailyQuests and save to localStore
 */
watch(
  () => modelData.value,
  () => modulePageStore.saveStore(),
  { deep: true }
)

// endregion

// region FUNCTIONS

// QUEST FUNCTIONS
/**
 * Edit quest and update
 */
function editQuest(id, event) {
  event.preventDefault() // prevent browser context menu on right click

  const quest = modelData.value.dailyQuests.find(obj => obj.id === id)
  if (!quest) return

  questData.value = {
    ...getNewDaily(),
    ...copyObject(quest)
  }
  openDialog.editQuest = true
}

/**
 * Saves a newly created or edited quest.
 */
function saveQuest() {
  // Ensure targets remain valid for existing quests
  questData.value.dailyTarget =
    Math.max(1, Number(questData.value.dailyTarget) || 1)

  questData.value.weeklyTarget =
    Math.max(1, Number(questData.value.weeklyTarget) || 1)

  // Clear value type when value input is disabled
  if (!questData.value.valueInputActive) {
    questData.value.valueType = ''
  }

  const index = modelData.value.dailyQuests.findIndex(
    quest => quest.id === questData.value.id
  )

  if (index === -1) {
    // if id doesn't exist yet, push new quest
    modelData.value.dailyQuests.push(questData.value)
  } else {
    modelData.value.dailyQuests[index] = questData.value
  }

  modulePageStore.saveStore()
  resetQuestMask()
}

/**
 * Delete one selected row in quest log
 */
function deleteQuest(id) {
  modelData.value.dailyQuests = modelData.value.dailyQuests.filter(obj => obj.id !== id)
}

/**
 * Delete all quests in quest log
 */
function deleteAllQuests() {
  modelData.value.dailyQuests = []
}

// endregion

// region HELPER FUNCTIONS
/**
 * Returns whether a quest was completed on the given date.
 */
function isQuestCompleted(quest, date) {
  if (quest.valueInputActive) {
    const value = quest.values?.[date] ?? 0
    const target = Number(quest.dailyTarget) || 1

    return value >= target
  }

  return quest.completedDates?.includes(date) ?? false
}

/**
 * Toggles completion of a quest for a specific date.
 */
function toggleQuestCompletion(quest, date, event = null) {
  if (!quest.completedDates) {
    quest.completedDates = []
  }

  const index = quest.completedDates.indexOf(date)

  if (index === -1) {
    quest.completedDates.push(date)
  } else {
    quest.completedDates.splice(index, 1)
  }

  if (index === -1) {
    bookDailyXp(quest, date, event)
  } else {
    questStatisticsStore.untrackDaily(quest.id, date)
  }
}

/** XP eines Ziels: Dauer/Schwierigkeit × Profil-Rate (0 = keine Buchung). */
function dailyXpAmount(quest) {
  if (quest?.xpMode === 'duration') {
    return Math.round(
      Math.max(0, Number(quest.xpMinutes) || 0) * trackingRate.value
    )
  }

  if (quest?.xpMode === 'difficulty') {
    return questRewardXp(quest.xpDifficulty, trackingRate.value)
  }

  return 0
}

const xpPreview = computed(() => dailyXpAmount(questData.value))

/** Bucht das Ziel in die ToDo-Statistik; ohne XP wird eine Altbuchung entfernt. */
function bookDailyXp(quest, date, event = null) {
  const xp = dailyXpAmount(quest)

  if (xp <= 0) {
    questStatisticsStore.untrackDaily(quest.id, date)

    return
  }

  questStatisticsStore.trackDaily(quest, date, {
    xp,
    difficulty: String(quest.xpDifficulty || '')
  })

  spawn({
    type: 'xp',
    amount: xp,
    source: 'Daily',
    x: event?.clientX,
    y: event?.clientY
  })
}

/**
 * Returns the number of completed days for a quest in the selected week.
 */
function getWeeklyCompletedCount(quest) {
  return weekDates.value.filter(day =>
    quest.completedDates?.includes(day.dateString) ?? false
  ).length
}

/**
 * Returns the total value of a quest in the selected week.
 */
function getWeeklyValue(quest) {
  return weekDates.value.reduce((total, day) => {
    return total + (quest.values?.[day.dateString] ?? 0)
  }, 0)
}

/**
 * Returns the Monday of the week containing the given date.
 */
function getWeekStart(date) {
  const result = new Date(date)
  const day = result.getDay()

  const difference = day === 0 ? -6 : 1 - day

  result.setDate(result.getDate() + difference)
  result.setHours(0, 0, 0, 0)

  return result
}

/**
 * Jumps back to the current week.
 */
function goToToday() {
  selectedDate.value = new Date()
}

/**
 * Returns a progress bar based on the completed share of the weekly target.
 */
function getWeeklyProgressBackground(quest) {
  const completed = quest.valueInputActive
    ? getWeeklyValue(quest)
    : getWeeklyCompletedCount(quest)

  const target = quest.weeklyTarget

  if (target <= 0) {
    return 'color-mix(in srgb, var(--q-primary) 20%, transparent)'
  }

  const progress = Math.min(completed / target, 1)
  const progressPercent = progress * 100

  return `
  linear-gradient(
    to right,
    color-mix(in srgb, var(--q-primary) 70%, transparent) 0%,
    color-mix(in srgb, var(--q-primary) 70%, transparent) ${progressPercent}%,
    color-mix(in srgb, var(--q-primary) 20%, transparent) ${progressPercent}%,
    color-mix(in srgb, var(--q-primary) 20%, transparent) 100%
  )
`
}

/**
 * Reset the "create new quest" mask
 */
function resetQuestMask() {
  questData.value = getNewDaily()
}


function reloadListContainer() {
  // Reset weekday headers to their original labels and styles
  const originalLabels = {
    monday: t('RLG.dailies.weekdays.monday'),
    tuesday: t('RLG.dailies.weekdays.tuesday'),
    wednesday: t('RLG.dailies.weekdays.wednesday'),
    thursday: t('RLG.dailies.weekdays.thursday'),
    friday: t('RLG.dailies.weekdays.friday'),
    saturday: t('RLG.dailies.weekdays.saturday'),
    sunday: t('RLG.dailies.weekdays.sunday')
  }

  for (const entry of columns.value) {
    if (originalLabels[entry.name]) {
      entry.label = originalLabels[entry.name]
      entry.headerStyle = ''
    }

    if (entry.name === 'type') {
      entry.label = valueTypeExists.value ? t('RLG.dailies.columnType') : ''
    }
  }

  // Highlight today's weekday only when its date is in the selected week
  const todayKey = getLocalDateKey(new Date())
  const today = weekDates.value.find(day => day.dateString === todayKey)

  if (today) {
    const entry = columns.value.find(
      column => column.name === today.day
    )

    if (entry) {
      entry.label = entry.label.toUpperCase()
      entry.headerStyle = 'color: ' + getCssVar('primary')
    }
  }
}

/**
 * Anzeige eines Tageswerts: 0 (oder noch kein Eintrag) wird als "-" gezeigt.
 * Der gespeicherte Wert bleibt unverändert (0), es ändert sich nur die Anzeige.
 */
function formatDailyValue(quest, date) {
  const value = Number(quest.values?.[date]) || 0

  return value > 0 ? value : '-'
}

/**
 * Titel bleiben immer einzeilig. Ist der Titel länger als die eingestellte
 * Zeichenzahl, wird er mit "…" abgeschnitten (der Tooltip zeigt den vollen Text).
 * @param name Titel des Dailies
 * @returns {string} gekürzter Titel
 */
function truncateTitle(name) {
  const title = String(name ?? '')
  const limit = titleWrapLength.value

  return title.length > limit ? `${title.slice(0, limit).trimEnd()}…` : title
}

/**
 * Einfärbung des Value bei valueInputActive von dailies
 * @param quest
 * @param date
 * @returns {string}
 */
function getDailyGoalColor(quest, date) {
  if (!quest.valueInputActive) return 'var(--q-primary)'

  const target = Number(quest.dailyTarget)

  if (!Number.isFinite(target) || target <= 0) {
    return 'var(--q-primary)'
  }

  const value = Math.max(0, Number(quest.values?.[date]) || 0)
  const progress = value / target

  // Ziel übertroffen: volle Primary Color
  if (progress >= 1) return 'var(--q-primary)'

  // Zwischen 0 und 100 % stufenlos kräftiger werden
  const strength = 50 + progress * 50

  return `color-mix(in srgb, var(--q-primary) ${strength}%, var(--q-dark))`
}

/**
 * Hilfsfunktion für daily goals reached = highlight
 * @param date
 * @returns {false|*}
 */
function areAllDailyGoalsReached(date) {
  const quests = modelData.value.dailyQuests ?? []

  const dailyGoals = quests.filter(quest => {
    if (quest.valueInputActive) {
      const target = Number(quest.dailyTarget)
      return Number.isFinite(target) && target > 0
    }

    return true
  })

  return dailyGoals.length > 0
    && dailyGoals.every(quest => isQuestCompleted(quest, date))
}

function getQuestRowIndex(quest) {
  return modelData.value.dailyQuests.findIndex(
    item => item.id === quest.id
  )
}
// endregion
</script>

<style lang="scss">
.rlg-dailies-table {
  background: transparent;

  .daily-day-cell {
    width: 32px;
    min-width: 32px;
    padding: 0 !important;
    text-align: center;
  }

  .daily-day-cell :deep(.q-checkbox) {
    padding: 0;
  }

  .daily-day-cell :deep(.q-checkbox__inner) {
    font-size: 28px;
  }
}

.daily-progress {
  min-width: 70px;
  padding: 0 6px !important;
  text-align: center;
}

.daily-progress-value {
  display: inline-block;
  padding: 3px 7px;
  border-radius: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  opacity: 1;
}

// Name & Description in der ersten Spalte
// Quasar setzt bei fehlendem `wrap-cells` nowrap auf alle Tabellenzellen
// (q-table--no-wrap); das wird vererbt. Beide Zeilen bleiben darum einzeilig:
// der Titel wird zusätzlich per truncateTitle() auf die eingestellte
// Zeichenzahl gekürzt, die Description wird per clamp abgeschnitten.
// overflow-wrap: anywhere erlaubt zusätzlich Umbrüche in langen Wörtern/Links,
// damit nichts aus der Karte hinausläuft.
.daily-name,
.daily-description {
  overflow: hidden;
  text-overflow: ellipsis;
  overflow-wrap: anywhere;
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
}

.daily-name {
  line-height: 1.3;
}

.daily-description {
  white-space: normal;
  font-size: 0.75rem;
  line-height: 1.15;
  margin-top: 1px;
}

// daily goals reached highlight
.rlg-dailies-table {
  .daily-goals-column-complete {
    position: relative;
    box-shadow: none;
  }

  .daily-goals-column-complete::before {
    content: '';
    position: absolute;
    inset: 0;
    pointer-events: none;
    box-shadow:
      inset 6px 0 2px -6px #ffd700,
      inset -6px 0 2px -6px #ffd700;
  }
}

.daily-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 8px 16px 18px;
  text-align: center;
}

.daily-empty__icon {
  color: var(--q-primary);
  opacity: 0.75;
}

.daily-empty__title {
  font-size: 13px;
  font-weight: 500;
}

.daily-empty__text {
  max-width: 320px;
  margin-bottom: 4px;
  font-size: 12px;
  opacity: 0.7;
}
</style>
