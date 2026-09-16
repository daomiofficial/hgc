<template>
  <q-page>
    <!-- HEADER -->
    <wrapper-card>
      <wrapper-header :title="'Workout Statistics'"/>
    </wrapper-card>

    <!-- STATISTICS -->
    <wrapper-card>
      <q-card-section>

        <div
          v-for="day in statisticsByDay"
          :key="day.date"
        >
          <!-- DATE -->
          <div class="row items-center q-mb-sm">
            <div class="text-h6">
              {{ day.label }}
            </div>

            <q-space/>

            <q-btn
              flat
              dense
              style="border: 0 !important;"
              class="q-mr-sm q-pr-sm"
              :label="enableDrag ? 'Lock' : 'Unlock'"
              :icon="enableDrag ? 'mdi-lock-open-variant-outline' : 'mdi-lock-outline'"
              @click="enableDrag = !enableDrag"
            >
              <q-tooltip
                v-if="enableDrag"
                :delay="300"
              >
                Lock editing
              </q-tooltip>

              <q-tooltip
                v-else
                :delay="300"
              >
                Unlock editing
              </q-tooltip>
            </q-btn>

            <q-btn
              flat
              round
              dense
              class="library-btn"
              icon="add"
              @click="openAddEntryDialog(day.date)"
            >
              <q-tooltip>
                Add workout
              </q-tooltip>
            </q-btn>
          </div>

          <!-- ENTRIES -->
          <VueDraggable
            v-model="storeWorkoutStatistics.statistics[day.date]"
            group="statistics"
            class="statistics-list"
            :disabled="!enableDrag"
            @start="console.log('DRAG START')"
            @update="console.log('DRAG UPDATE')"
            @change="console.log('DRAG CHANGE', $event)"
            @end="console.log('DRAG END')"
          >
            <q-item
              v-for="entry in storeWorkoutStatistics.statistics[day.date]"
              :key="entry.id"
              dense
              class="statistics-item"
            >
              <!-- DRAG HANDLE -->
              <q-item-section
                v-if="enableDrag"
                side
              >
                <q-icon
                  name="mdi-drag-horizontal-variant"
                  size="xs"
                />
              </q-item-section>

              <q-item-section>
                <!-- VIDEO -->
                <q-item-label v-if="entry.type === 'video'">
                  {{ entry.name }}

                  <span class="text-grey">
                    × {{ entry.count }}
                  </span>
                </q-item-label>

                <!-- MANUAL -->
                <q-item-label v-else>
                  {{ entry.text }}

                  <span class="text-grey">
                    × {{ entry.count }}
                  </span>
                </q-item-label>
              </q-item-section>

              <q-item-section
                v-if="enableDrag"
                side
              >
                <div class="statistics-controls">
                  <!-- MINUS -->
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

                  <!-- PLUS -->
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

                  <!-- DELETE -->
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
          v-if="statisticsByDay.length === 0"
          class="text-grey"
        >
          No workouts tracked yet.
        </div>

      </q-card-section>
    </wrapper-card>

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
import {VueDraggable} from "vue-draggable-plus";

import WrapperCard from "@/components/wrapper/WrapperCard.vue"

import WrapperHeader from "@/components/wrapper/WrapperHeader.vue"
import {useStoreWorkoutStatistics} from '@/stores/workout/storeWorkoutStatistics'
// endregion

// region VARIABLES
const storeWorkoutStatistics = useStoreWorkoutStatistics()

const addEntryDialogVisible = ref(false)
const newEntryText = ref('')
const addEntryDate = ref(null)
const enableDrag = ref(false)
// const drag = ref(false)

const statisticsByDay = computed(() => {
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

watch(
  () => storeWorkoutStatistics.statistics,
  () => {
    console.log('STATISTICS CHANGED')
    storeWorkoutStatistics.saveToStorage()
  },
  {
    deep: true
  }
)
// endregion

onMounted(async () => {
  storeWorkoutStatistics.loadFromStorage()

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

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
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
</style>
