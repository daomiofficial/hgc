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

      <!-- Week navigation -->
      <div class="week-navigation">
        <!-- Previous week -->
        <q-btn
          flat
          dense
          round
          class="toolbar-btn"
          icon="chevron_left"
          @click="previousWeek"
        />

        <!-- Selected week -->
        <div class="column items-center q-px-sm">
          <div>
            KW {{ getCalendarWeek(weekStart) }}
          </div>

          <div class="week-date">
            {{ formatWeekRange(weekStart) }}
          </div>
        </div>

        <!-- Next week -->
        <q-btn
          flat
          dense
          round
          class="toolbar-btn"
          icon="chevron_right"
          @click="nextWeek"
        />
      </div>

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
          <q-tooltip>Heute</q-tooltip>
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
              style="width: 100%; padding: 10px"
            >
              {{ props.row.name }}
            </q-td>

            <!-- SECTION: Daily Quest Weekdays -->
            <q-td
              v-for="day in weekDates"
              :key="day.dateString"
              :col-name="day.day"
              :props="props"
              class="daily-day-cell"
              :style="currentDay === day.day ? `background-color: ${currentDayBGColor}` : ''"
            >
              <div v-if="props.row.valueInputActive" class="inputFieldContainer">
                <q-input
                  :model-value="props.row.values[day.dateString] ?? '-'"
                  dense
                  readonly
                  borderless
                  input-class="text-primary text-center"
                  class="inputField"
                >
                  <CounterPopup
                    :value="props.row.values[day.dateString]"
                    :steps="[10, 100]"
                    @update:value="value => setQuestValue(props.row, day.dateString, value)"
                  />
                </q-input>
              </div>

              <q-checkbox
                v-else
                :model-value="isQuestCompleted(props.row, day.dateString)"
                @update:model-value="toggleQuestCompletion(props.row, day.dateString)"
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

          <!-- Field: Weekly Target -->
          <q-input
            outlined
            type="number"
            min="1"
            :dense="rlgSettingsStore.settings.dense"
            label="Weekly target"
            v-model.number="questData.weeklyTarget"
          />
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
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, onMounted, reactive, ref, watch} from 'vue'
import {debounce, getCssVar} from 'quasar'
import {VueDraggable} from 'vue-draggable-plus'

import {useRLGSettingsStore} from "@/stores/RLG/settings-store";
import {useRLGPagesStore} from "@/stores/RLG/page-store";
import CounterPopup from "@/components/RLG/modules/assets/CounterPopup.vue";
import InputDialog from "@/components/general/InputDialog.vue";
import {getNewDaily} from "@/data/RLG/dataService";
import {contentMaxWidth} from "@/utils/layoutUtils";
import {useStoreConfig} from "@/stores/storeConfig";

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
const storeConfig = useStoreConfig()
const rlgSettingsStore = useRLGSettingsStore()
const rlgPagesStore = useRLGPagesStore()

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

const currentDay = ref('')
const currentDayBGColor = '#FFF1'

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
      dateString: formatDate(date)
    }
  })
)

// Indicates whether the currently selected week is the current week
const isCurrentWeek = computed(() =>
  formatDate(weekStart.value) === formatDate(getWeekStart(new Date()))
)

/**
 * Sets the value for a quest on a specific date and updates its completion.
 */
function setQuestValue(quest, date, value) {
  quest.values[date] = value

  const index = quest.completedDates.indexOf(date)

  if (value > 0 && index === -1) {
    quest.completedDates.push(date)
  }

  if (value <= 0 && index !== -1) {
    quest.completedDates.splice(index, 1)
  }
}

// TABLE VIEW
const pagination = ref({
  rowsPerPage: 0
})

const modelData = ref({})

const questData = ref(getNewDaily())

// daily quest columns
const columns = ref([
  // left upper corner main separator field
  {
    name: 'name',
    required: true,
    label: 'Quest',
    align: 'left',
    field: row => row.name,
    format: val => `${val}`,
    sortable: true,
    style: 'width: 10px',
    headerStyle: 'width: 10px;'
  },
  // column fields
  {name: 'monday', align: 'center', label: 'Mon', field: 'monday'},
  {name: 'tuesday', align: 'center', label: 'Tue', field: 'tuesday'},
  {name: 'wednesday', align: 'center', label: 'Wed', field: 'wednesday'},
  {name: 'thursday', align: 'center', label: 'Thu', field: 'thursday'},
  {name: 'friday', align: 'center', label: 'Fri', field: 'friday'},
  {name: 'saturday', align: 'center', label: 'Sat', field: 'saturday'},
  {name: 'sunday', align: 'center', label: 'Sun', field: 'sunday'},
  {name: 'progress', align: 'center', label: 'Progress', field: 'progress'},
  {name: 'type', align: 'center', label: 'Type', field: 'type'}
])

// region LIFECYCLE HOOKS
/**
 * onMounted runs before the page is shown, for initial data load.
 */
onMounted(() => {
  // console.log(rlgPagesStore.moduleLayout)
  for (const entry of rlgPagesStore.moduleLayout) {
    if (entry.id === props.id) {
      modelData.value = entry.data[0]
    }
  }

  reloadListContainer()

  // set windowWidth on resize
  addEventListener('resize',
    debounce(() => {
      windowWidth.value = window.innerWidth
    }, 100)
  )
})

watch(() => storeConfig.settings.colorPrimary, () => {
  reloadListContainer()
})

/**
 * Process on any change in dailyQuests and save to localStore
 */
watch(() => modelData.value, () => {
  updateLocalStorage()
}, {deep: true})

// endregion

// region FUNCTIONS

// WEEK SELECTION FUNCTIONS
/**
 * Moves the selected week one week backwards.
 */
function previousWeek() {
  selectedDate.value = new Date(
    selectedDate.value.getTime() - 7 * 24 * 60 * 60 * 1000
  )
}

/**
 * Moves the selected week one week forwards.
 */
function nextWeek() {
  selectedDate.value = new Date(
    selectedDate.value.getTime() + 7 * 24 * 60 * 60 * 1000
  )
}

// QUEST FUNCTIONS
/**
 * Edit quest and update
 */
function editQuest(id, event) {
  event.preventDefault() // prevent browser context menu on right click
  questData.value = modelData.value.dailyQuests.filter(obj => obj.id === id)[0]
  openDialog.editQuest = true
}

/**
 * Saves a newly created or edited quest.
 */
function saveQuest() {
  // Clear value type when value input is disabled
  if (!questData.value.valueInputActive) {
    questData.value.valueType = ''
  }

  // if id doesn't exist yet, push new quest
  if (modelData.value.dailyQuests.filter(obj => obj.id === questData.value.id).length === 0) {
    modelData.value.dailyQuests.push(questData.value)
  }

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
  return quest.completedDates.includes(date)
}

/**
 * Toggles completion of a quest for a specific date.
 */
function toggleQuestCompletion(quest, date) {
  const index = quest.completedDates.indexOf(date)

  if (index === -1) {
    quest.completedDates.push(date)
  } else {
    quest.completedDates.splice(index, 1)
  }
}

/**
 * Returns the number of completed days for a quest in the selected week.
 */
function getWeeklyCompletedCount(quest) {
  return weekDates.value.filter(day =>
    quest.completedDates.includes(day.dateString)
  ).length
}

/**
 * Returns the total value of a quest in the selected week.
 */
function getWeeklyValue(quest) {
  return weekDates.value.reduce((total, day) => {
    return total + (quest.values[day.dateString] ?? 0)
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
 * Converts a date to a YYYY-MM-DD string.
 */
function formatDate(date) {
  return date.toISOString().split('T')[0]
}

/**
 * Returns the date range of the selected week.
 */
function formatWeekRange(startDate) {
  const endDate = new Date(startDate)
  endDate.setDate(endDate.getDate() + 6)

  const start = startDate.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit'
  })

  const end = endDate.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit'
  })

  return `${start} – ${end}`
}

/**
 * Jumps back to the current week.
 */
function goToToday() {
  selectedDate.value = new Date()
}

/**
 * Returns the ISO calendar week for the given date.
 */
function getCalendarWeek(date) {
  const target = new Date(date)

  target.setHours(0, 0, 0, 0)

  target.setDate(
    target.getDate() + 3 - ((target.getDay() + 6) % 7)
  )

  const firstThursday = new Date(target.getFullYear(), 0, 4)

  return 1 + Math.round(
    (target - firstThursday) / 86400000 / 7
  )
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
 * Updates the browserDB localStorage
 */
function updateLocalStorage() {
  for (const entry of rlgPagesStore.moduleLayout) {
    if (entry.id === props.id) {
      entry.data[0] = modelData.value
      rlgPagesStore.saveStore()
    }
  }
}

/**
 * Reset the "create new quest" mask
 */
function resetQuestMask() {
  questData.value = getNewDaily()
}

function reloadListContainer() {
  // check what day of the week it is and capitalize current day in list header
  const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday',
    'Saturday']
  const day = weekdays[new Date().getDay()]
  currentDay.value = day.toLowerCase()

  for (const entry of columns.value) {
    if (entry.name === day.toLowerCase()) {
      entry.label = entry.label.toUpperCase()
      // adds color to entry header
      entry.headerStyle = 'color: ' + getCssVar('primary')
      // entry.style = 'background: #FFF2;'
      // entry.headerStyle = 'background: #FFF1; border-radius: 5px;' +
      //   'border-top: 1px solid ' + getCssVar('primary') + ';'
      // 'border-top: 1px solid ' + getCssVar('primary')
    }
    if (entry.name === 'type') {
      if (modelData.value.dailyQuests.filter(obj => obj.valueType.length > 0).length > 0) {
        entry.label = 'Type'
      } else {
        entry.label = ''
      }
    }
  }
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

.week-date {
  font-size: 0.65rem;
  opacity: 0.45;
  line-height: 1;
}

.week-navigation {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);

  display: flex;
  align-items: center;
}
</style>
