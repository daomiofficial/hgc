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
    <q-card-section class="row text-left" :class="questsExist ? 'q-pb-none' : ''">
      <div class="h-2 q-pl-sm" :style="'font-size:' + rlgSettingsStore.moduleTitleSize + 'px'">
        {{ modelData.title }}
      </div>

      <q-space/>

      <!-- Button: Add New Quest -->
      <q-btn flat class="toolbar-btn" :dense="rlgSettingsStore.modulesDense" round icon="add"
             @click="openDialog.editQuest = true">
        <q-tooltip :delay="500">{{ $t('RLGPage.dailyquest.create') }}</q-tooltip>
      </q-btn>

      <!-- Button: Dailies Config -->
      <q-btn flat class="toolbar-btn" :dense="rlgSettingsStore.modulesDense" round icon="settings"
             @click="openDialog.config = true">
        <q-tooltip :delay="500">{{ $t('global.label.settings') }}</q-tooltip>
      </q-btn>
    </q-card-section>

    <!-- SECTION: Daily Quests -->
    <q-card-section v-if="questsExist" class="q-px-none q-pt-none">
      <!-- TODO: Possibility to add q-badge with color around fields -->
      <!-- TABLE: Daily Quests -->
      <q-table
        flat hide-no-data
        :dense="rlgSettingsStore.dense"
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
              v-for="day in weekdays"
              :key="day"
              :col-name="day"
              :props="props"
              :style="currentDay === day ? `background-color: ${currentDayBGColor}` : ''"
            >
              <div v-if="props.row.valueInputActive" class="inputFieldContainer">
                <q-input
                  v-model="props.row[day]"
                  dense
                  readonly
                  borderless
                  input-class="text-primary text-center"
                  class="inputField"
                  type="number"
                >
                  <counter-popup
                    :value="props.row[day]"
                    @update:value="value => props.row[day] = value"
                  />
                </q-input>
              </div>

              <q-checkbox v-else v-model="props.row[day]"/>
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
            :dense="rlgSettingsStore.dense"
            :label="$t('global.label.title')"
            v-model="questData.name"
          />

          <!-- Field: Description -->
          <q-input
            outlined autogrow
            :dense="rlgSettingsStore.dense"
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
              :dense="rlgSettingsStore.dense"
              :disable="!questData.valueInputActive"
              :label="$t('RLG.dailies.valueInputType')"
              v-model="questData.valueType"
            />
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

  <!-- DIALOG: Reset all quests to 0 -->
  <q-dialog v-model="openDialog.resetAllQuests">
    <input-dialog
      :title="$t('global.label.resetall') + '?'"
      @onSave="resetAllQuests"
    />
  </q-dialog>

  <!-- DIALOG: Dailies Config -->
  <q-dialog v-model="openDialog.config">
    <q-card style="min-width: 300px">
      <!-- HEADER -->
      <div class="row q-ml-md q-my-sm q-mr-sm">
        <div class="h-2">{{ $t('global.label.settings') }}</div>

        <q-space/>

        <!-- Button: Reset all quests to 0 -->
        <q-btn flat round class="toolbar-btn" icon="mdi-reload"
               @click="openDialog.resetAllQuests = true">
          <q-tooltip :delay="500">{{ $t('global.label.resetall') }}</q-tooltip>
        </q-btn>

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
const rlgSettingsStore = useRLGSettingsStore()
const rlgPagesStore = useRLGPagesStore()

// local
const openDialog = reactive({
  editQuest: false,
  deleteAllQuests: false,
  resetAllQuests: false,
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
const currentDayBGColor = ref('#FFF1')

const pagination = ref({
  rowsPerPage: 0
})

const modelData = ref({})

const questData = ref(getNewDaily())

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
  {name: 'type', align: 'center', label: 'Type', field: 'type'}
])

// region LIFECYCLE HOOKS
/**
 * onMounted runs before the page is shown, for initial data load.
 */
onMounted(() => {
  // console.log(rlgPagesStore.page1)
  for (const entry of rlgPagesStore.page1) {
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

watch(() => rlgSettingsStore.colorPrimary, () => {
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
/**
 * Edit quest and update
 */
function editQuest(id, event) {
  event.preventDefault() // prevent browser context menu on right click
  questData.value = modelData.value.dailyQuests.filter(obj => obj.id === id)[0]
  openDialog.editQuest = true
}

/**
 * Process run, when a newly created quest is saved
 */
function saveQuest() {
  if (questData.value.valueInputActive) {
    for (const day of weekdays) {
      if (typeof questData.value[day] === 'boolean') {
        questData.value[day] = 0
      }
    }
  } else {
    questData.value.valueType = ''
    questData.value.monday = false
    questData.value.tuesday = false
    questData.value.wednesday = false
    questData.value.thursday = false
    questData.value.friday = false
    questData.value.saturday = false
    questData.value.sunday = false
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

/**
 * Reset all quests in quest log to default values (false/0)
 */
function resetAllQuests() {
  for (const entry of modelData.value.dailyQuests) {
    for (const day of weekdays) {
      entry[day] = entry.valueInputActive ? 0 : false
    }
  }
}

// endregion

// region HELPER FUNCTIONS
/**
 * Updates the browserDB localStorage
 */
function updateLocalStorage() {
  for (const entry of rlgPagesStore.page1) {
    if (entry.id === props.id) {
      entry.data[0] = modelData.value
      rlgPagesStore.setLocalStorage()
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
}
</style>
