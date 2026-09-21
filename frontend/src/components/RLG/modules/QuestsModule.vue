<!--
  - Copyright © 2023 - Nicolas Manuel Albrecht Müller (artist name: Daomi) - All rights reserved.
  -
  - Project: Daomi's Space
  - Module: QuestsModule.vue
  - Author: nicolas.mueller
  - Created: 01/23/2023, 19:23
  - Description: Component - Module: Quest Log - Holds Quests (Single Tasks)
  -
  -->

<!-- TODO: implement id -->
<template>
  <q-card
    class="rlg-module"
    :square="windowWidth < contentMaxWidth"
  >
    <!-- SECTION: Header -->
    <q-card-section class="row text-left q-pb-none">
      <div class="h-2 q-pl-sm" :style="'font-size:' + rlgSettingsStore.moduleTitleSize + 'px'">
        {{ modelData.title }}
      </div>

      <q-space/>

      <!-- Button: Enable drag -->
      <q-btn
        flat round class="toolbar-btn" :dense="rlgSettingsStore.modulesDense"
        :icon="enableDrag ? 'mdi-lock-open-variant-outline' : 'mdi-lock-outline'"
        @click="enableDrag = !enableDrag"
      >
        <q-tooltip v-if="enableDrag" :delay="300">{{ $t('module.quest.lock.open') }}</q-tooltip>
        <q-tooltip v-else :delay="300">{{ $t('module.quest.lock.close') }}</q-tooltip>
      </q-btn>

      <!-- Button: Add New Quest -->
      <q-btn flat round class="toolbar-btn" :dense="rlgSettingsStore.modulesDense" icon="add" @click="addQuest">
        <q-tooltip :delay="500">{{ $t('RLGPage.quest.create') }}</q-tooltip>
      </q-btn>

      <!-- Button: Delete All Quests -->
      <q-btn flat round class="toolbar-btn" :dense="rlgSettingsStore.modulesDense" icon="delete"
             @click="openDialog.deleteQuest = true">
        <q-tooltip :delay="500">{{ $t('global.label.deleteall') }}</q-tooltip>
      </q-btn>
    </q-card-section>

    <!-- SECTION: Quest Log -->
    <q-card-section>
      <q-list
        :dense="rlgSettingsStore.dense"
        style="border-width: 3px; border-style: dashed; border-radius: 0.2em;"
        :style="'border-color: ' + borderColor + ';'"
      >
        <!-- Quests -->
        <VueDraggable
          v-model="modelData.quests"
          @start="drag = true"
          @end="drag = false"
          :disabled="!enableDrag"
        >
          <!-- single row (one quest) -->
          <q-item
            v-for="element in modelData.quests"
            :key="element.id"
            clickable
            dense
            :style="element.checked ? 'opacity: 50%' : ''"
            @click="onClick(element)"
            @contextmenu="editQuest(element.id, $event)"
          >
            <div class="row full-width">
              <!-- Checkbox or Value Input -->
              <div class="text-left row">
                <div v-if="element.valueInputActive" class="inputFieldContainer">
                  <q-input
                    dense readonly borderless
                    input-class="text-primary text-center"
                    class="inputField"
                    style="max-width: 30px"
                    type="number"
                    v-model="element.value"
                    @change="onClick(element)"
                  />
                </div>

                <div v-else>
                  <q-checkbox v-model="element.checked" @click="onClick(element, true)"/>
                </div>
              </div>

              <!-- (if valueInputActive → counter popup on click) -->
              <counter-popup v-if="element.valueInputActive" :value="element.value"
                             @update:value="(value) => { element.value = value; onClick(element) }"/>

              <!-- Title -->
              <q-item-section class="col" style="
                  display: -webkit-box;
                  -webkit-line-clamp: 2;
                  -webkit-box-orient: vertical;
                  overflow: hidden;
                  text-overflow: ellipsis;
                  margin-top: auto;
                  margin-bottom: auto;
                ">
                {{ element.name }}
              </q-item-section>

              <q-space/>

              <!-- BUTTON: Delete Quest -->
              <div class="text-right q-my-auto">
                <q-btn
                  flat round
                  class="toolbar-btn"
                  size="sm"
                  icon="delete"
                  @click="deleteQuest(element.id)"
                >
                  <q-tooltip :delay="500">{{ $t('global.label.delete') }}</q-tooltip>
                </q-btn>
              </div>

            </div>
            <!--<q-tooltip :delay="500" :offset="[0,5]" v-if="element.description">-->
            <!--  {{ element.description }}-->
            <!--</q-tooltip>-->
          </q-item>
        </VueDraggable>

          <!-- Button: Add New Quest -->
          <q-btn class="full-width q-pa-none toolbar-btn" dense flat label="+" @click="addQuest">
            <q-tooltip :delay="500">{{ $t('RLGPage.quest.create') }}</q-tooltip>
          </q-btn>
      </q-list>
    </q-card-section>
  </q-card>

  <!-- DIALOG: Edit Quest -->
  <q-dialog v-model="openDialog.editQuest">
    <input-dialog
      :title="$t('RLGPage.quest.create')"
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
          <!--
            no-error-icon hide-bottom-space lazy-rules
            :rules="[ val => val && val.length > 0 || $t('global.label.pleasetypesomething')]"
            -->

          <!-- Field: Description -->
          <q-input
            outlined autogrow
            :dense="rlgSettingsStore.dense"
            :label="$t('global.label.description')"
            v-model="questData.description"
          />

          <!-- Checkbox: Enable Value Input? -->
          <q-checkbox
            class="col q-ml-xs q-mr-sm q-mt-md"
            v-model="questData.valueInputActive"
          >
            <span class="q-ml-xs">{{ $t('RLGPage.quests.valueInputActive') }}</span>
          </q-checkbox>
        </div>
      </q-card-section>
    </input-dialog>
  </q-dialog>

  <!-- DIALOG: Delete All Quests -->
  <q-dialog v-model="openDialog.deleteQuest">
    <input-dialog
      :title="$t('global.label.deleteall')"
      @onSave="deleteAllQuests"
      @onCancel="resetQuestMask"
    />
  </q-dialog>
</template>

<script setup>
import {onMounted, reactive, ref, watch} from 'vue'
import {debounce, getCssVar} from 'quasar'
import { VueDraggable } from 'vue-draggable-plus'

import {useRLGSettingsStore} from "@/stores/RLG/settings-store";
import {useRLGPagesStore} from "@/stores/RLG/page-store";
import {getNewQuest} from "@/data/RLG/dataService";

import CounterPopup from "@/components/RLG/modules/assets/CounterPopup.vue";
import InputDialog from "@/components/general/InputDialog.vue";
import {contentMaxWidth} from "@/utils/layoutUtils";

const props = defineProps({
  id: {
    type: String,
    required: true
  }
})

// region VARIABLES

// framework
const rlgSettingsStore = useRLGSettingsStore()
const rlgPagesStore = useRLGPagesStore()

// local
const openDialog = reactive({
  editQuest: false,
  deleteQuest: false
})

const enableDrag = ref(false)
const drag = ref(false)
const borderColor = ref('')
const windowWidth = ref(window.innerWidth)

const modelData = ref({})

const questData = ref(getNewQuest())

// endregion

// region LIFECYCLE HOOKS

/**
 * Load the data for the module once initially
 */
onMounted(() => {
  for (const entry of rlgPagesStore.page1) {
    if (entry.id === props.id) {
      modelData.value = entry.data[0]
    }
  }

  // set border color once initially
  borderColor.value = getCssVar('primary')

  // set windowWidth on resize
  addEventListener('resize',
    debounce(() => {
      windowWidth.value = window.innerWidth
    }, 100)
  )
})

/**
 * If darkmode changes, change borderColor accordingly
 */
watch(() => rlgSettingsStore.darkMode, () => {
  borderColor.value = getCssVar('primary')
})

/**
 * If primary color changes, change borderColor accordingly
 */
watch(() => rlgSettingsStore.colorPrimary, () => {
  borderColor.value = getCssVar('primary')
})

// endregion

// region FUNCTIONS

/**
 *
 * @param element the element and it's data
 * @param isCheckbox if checkbox is clicked, don't change the checked value, because of v-model
 */
function onClick(element, isCheckbox = false) {
  // prevent check change, when checkbox is clicked, because of v-model in checkbox
  if (!element.valueInputActive && !isCheckbox) {
    element.checked = !element.checked
  }

  updateLocalStorage()
}

/**
 * Add quest to quest log
 */
function addQuest() {
  resetQuestMask()
  openDialog.editQuest = true
}

/**
 * Edit quest and update
 */
function editQuest(id, event) {
  event.preventDefault() // prevent browser context menu on right click
  questData.value = modelData.value.quests.filter(obj => obj.id === id)[0]
  openDialog.editQuest = true
}

/**
 * Process run, when a quest is saved
 */
function saveQuest() {
  // if id doesn't exist yet, push new quest
  if (modelData.value.quests.filter(obj => obj.id === questData.value.id).length === 0) {
    modelData.value.quests.push(questData.value)
  }

  resetQuestMask()
  updateLocalStorage()
}

/**
 * Delete one selected row in quest log
 */
function deleteQuest(id) {
  modelData.value.quests = modelData.value.quests.filter(obj => obj.id !== id)
  updateLocalStorage()
}

/**
 * Delete all quests in quest log
 */
function deleteAllQuests() {
  modelData.value.quests = []
  updateLocalStorage()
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
 * Reset the input mask for new/edit quest to default values
 */
function resetQuestMask() {
  questData.value = getNewQuest()
}

// endregion
</script>
