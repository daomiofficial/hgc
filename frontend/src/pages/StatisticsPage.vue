<template>
  <q-page>

    <!-- HEADER -->
    <wrapper-card>
      <wrapper-header :title="'Statistics'"/>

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
        </q-tabs>
      </q-card-section>
    </wrapper-card>

    <!-- OPTION: WORKOUT STATISTICS -->
    <template v-if="activeTab === 'workout'">
      <wrapper-card>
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
              @click="openAddEntryDialog(workoutStatisticsByDay[0]?.date)"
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
                    <q-item-label>
                      {{ entry.type === 'video' ? entry.name : entry.text }}

                      <span class="text-grey">
                    × {{ entry.count }}
                  </span>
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
                        @click="decreaseCount(day.date, entry.id)"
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
                        @click="increaseCount(day.date, entry.id)"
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
                        @click="deleteEntry(day.date, entry.id)"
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
      </wrapper-card>
    </template>

    <!-- OPTION: TO-DO STATISTICS -->
    <template v-else-if="activeTab === 'todo'">
      <wrapper-card>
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
                        @click="storeQuestStatistics.deleteEntry(day.date, entry.id)"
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
      </wrapper-card>
    </template>

    <!-- ------- -->
    <!-- DIALOGS -->
    <!-- ------- -->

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
import {VueDraggable} from "vue-draggable-plus"

import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'
import {getLocalDateKey} from "@/utils/dateUtils"

import WrapperCard from "@/components/wrapper/WrapperCard.vue"
import WrapperHeader from "@/components/wrapper/WrapperHeader.vue"
// endregion

// region VARIABLES
const storeWorkoutStatistics = useStoreWorkoutStatistics()
const storeQuestStatistics = useStoreQuestStatistics()

const activeTab = ref('workout')

const addEntryDialogVisible = ref(false)
const newEntryText = ref('')
const addEntryDate = ref(null)

const enableWorkoutDrag = ref(false)
const enableTodoDrag = ref(false)

const workoutStatisticsByDay = computed(() => {
  return Object.entries(storeWorkoutStatistics.statistics)
  .sort(([dateA], [dateB]) =>
    dateB.localeCompare(dateA)
  )
  .map(([date, entries]) => ({
    date,
    label: getDateLabel(date),
    entries
  }))
})

const questStatisticsByDay = computed(() => {
  return Object.entries(storeQuestStatistics.statistics)
  .sort(([dateA], [dateB]) =>
    dateB.localeCompare(dateA)
  )
  .map(([date, entries]) => ({
    date,
    label: getDateLabel(date),
    entries
  }))
})

watch(
  () => storeWorkoutStatistics.statistics,
  () => {
    storeWorkoutStatistics.saveToStorage()
  },
  {
    deep: true
  }
)

watch(
  () => storeQuestStatistics.statistics,
  () => {
    storeQuestStatistics.saveToStorage()
  },
  {
    deep: true
  }
)
// endregion

onMounted(async () => {
  storeWorkoutStatistics.loadFromStorage()
  storeQuestStatistics.loadFromStorage()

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

function getDateLabel(date) {
  const today = getLocalDateKey()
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
</style>
