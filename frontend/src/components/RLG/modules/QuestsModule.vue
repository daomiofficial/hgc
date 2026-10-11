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
      <div class="h-2 q-pl-sm" :style="'font-size:' + rlgSettingsStore.settings.moduleTitleSize + 'px'">
        {{ modelData.title }}
      </div>

      <q-space/>

      <!-- Button: Enable drag -->
      <q-btn
        flat round class="toolbar-btn" :dense="rlgSettingsStore.settings.modulesDense"
        :icon="enableDrag ? 'mdi-lock-open-variant-outline' : 'mdi-lock-outline'"
        @click="enableDrag = !enableDrag"
      >
        <q-tooltip v-if="enableDrag" :delay="300">{{ $t('module.quest.lock.open') }}</q-tooltip>
        <q-tooltip v-else :delay="300">{{ $t('module.quest.lock.close') }}</q-tooltip>
      </q-btn>

      <!-- Button: Add New Quest -->
      <q-btn flat round class="toolbar-btn" :dense="rlgSettingsStore.settings.modulesDense" icon="add"
             @click="addQuest">
        <q-tooltip :delay="500">{{ $t('RLGPage.quest.create') }}</q-tooltip>
      </q-btn>

      <!-- Button: Delete All Quests -->
      <q-btn flat round class="toolbar-btn" :dense="rlgSettingsStore.settings.modulesDense" icon="delete"
             @click="openDialog.deleteQuest = true">
        <q-tooltip :delay="500">{{ $t('global.label.deleteall') }}</q-tooltip>
      </q-btn>
    </q-card-section>

    <!-- SECTION: Quest Log -->
    <q-card-section>
      <div
        style="border-width: 3px; border-style: dashed; border-radius: 0.2em;"
        :style="'border-color: ' + borderColor + ';'"
      >
        <!-- Quests -->
        <VueDraggable
          v-model="quests"
          :disabled="!enableDrag"
          filter=".no-drag"
          :prevent-on-filter="false"
          @end="updateLocalStorage"
        >
            <!-- single row (one quest) -->
            <q-item
              v-for="element in quests"
              :key="element.id"
              clickable
              dense
              :style="element.checked ? 'opacity: 50%' : ''"
              @click="onClick(element)"
              @contextmenu="editQuest(element.id, $event)"
            >
              <div class="row full-width">
                <!-- Checkbox or Value Input -->
                <div class="no-drag text-left row">
                  <div
                    v-if="element.valueInputActive"
                    class="inputFieldContainer"
                  >
                    <q-input
                      dense readonly borderless
                      input-class="text-primary text-center"
                      class="inputField"
                      style="max-width: 30px"
                      type="number"
                      v-model="element.value"
                      @click.stop
                      @change="onClick(element)"
                    />
                  </div>

                  <div v-else>
                    <q-checkbox
                      v-model="element.checked"
                      @click.stop="onClick(element, true)"
                    />
                  </div>
                </div>

                <!-- (if valueInputActive → counter popup on click) -->
                <counter-popup
                  v-if="element.valueInputActive"
                  :value="element.value"
                  :steps="[10, 100]"
                  @update:value="(value) => { element.value = value; onClick(element) }"
                />

                <!-- Title & Description -->
                <q-item-section class="col quest-text">
                  <div class="quest-title">
                    {{ element.name }}
                  </div>

                  <div
                    v-if="element.description"
                    class="quest-description text-grey-7"
                  >
                    {{ element.description }}
                  </div>
                </q-item-section>

                <q-space/>

                <!-- BUTTON: Delete Quest -->
                <div v-if="enableDrag" class="no-drag text-right q-my-auto">
                  <q-btn
                    flat
                    round
                    class="toolbar-btn"
                    size="sm"
                    icon="delete"
                    @pointerdown.stop
                    @click.stop="deleteQuest(element.id)"
                  >
                    <q-tooltip :delay="500">
                      {{ $t('global.label.delete') }}
                    </q-tooltip>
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
      </div>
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
            :dense="rlgSettingsStore.settings.dense"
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
            :dense="rlgSettingsStore.settings.dense"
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
import {VueDraggable} from "vue-draggable-plus";

import {useRLGSettingsStore} from "@/stores/RLG/settings-store";
import {useRLGPagesStore} from "@/stores/RLG/page-store";
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics';
import {getNewQuest} from "@/data/RLG/dataService";

import CounterPopup from "@/components/RLG/modules/assets/CounterPopup.vue";
import InputDialog from "@/components/general/InputDialog.vue";
import {contentMaxWidth} from "@/utils/layoutUtils";
import {copyObject} from "@/data/RLG/dataUtils";
import {useStoreConfig} from "@/stores/storeConfig";

const props = defineProps({
  id: {
    type: String,
    required: true
  }
})

// region VARIABLES

// framework
const storeConfig = useStoreConfig()
const rlgSettingsStore = useRLGSettingsStore()
const rlgPagesStore = useRLGPagesStore()
const questStatisticsStore = useStoreQuestStatistics()

// local
const openDialog = reactive({
  editQuest: false,
  deleteQuest: false
})

const enableDrag = ref(false)
const borderColor = ref('')
const windowWidth = ref(window.innerWidth)

const modelData = ref({})
const quests = ref([])
const questData = ref(getNewQuest())

// endregion

// region LIFECYCLE HOOKS

/**
 * Load the data for the module once initially
 */
onMounted(() => {
  questStatisticsStore.loadStore()

  for (const entry of rlgPagesStore.moduleLayout) {
    if (entry.id === props.id) {
      modelData.value = entry.data[0]
      quests.value = [...(modelData.value.quests || [])]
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
 * If primary color changes, change borderColor accordingly
 */
watch(() => storeConfig.settings.colorPrimary, () => {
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

  if (element.checked) {
    questStatisticsStore.trackQuest(element)
  } else {
    questStatisticsStore.untrackQuest(element.id)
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

  const quest = quests.value.find(obj => obj.id === id)

  if (!quest) {
    return
  }

  questData.value = copyObject(quest)
  openDialog.editQuest = true
}

/**
 * Process run, when a quest is saved
 */
function saveQuest() {
  const index = quests.value.findIndex(
    obj => obj.id === questData.value.id
  )

  if (index === -1) {
    quests.value.push(questData.value)
  } else {
    quests.value[index] = questData.value
  }

  resetQuestMask()
  updateLocalStorage()
}

/**
 * Delete one selected row in quest log
 */
function deleteQuest(id) {
  if (!enableDrag.value) {
    return
  }

  quests.value = quests.value.filter(obj => obj.id !== id)
  updateLocalStorage()
}

/**
 * Delete all quests in quest log
 */
function deleteAllQuests() {
  quests.value = []
  updateLocalStorage()
}

// endregion

// region HELPER FUNCTIONS
/**
 * Updates the browserDB localStorage
 */
function updateLocalStorage() {
  for (const entry of rlgPagesStore.moduleLayout) {
    if (entry.id === props.id) {
      entry.data[0].quests = quests.value
      rlgPagesStore.saveStore()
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

<style lang="scss">
.quest-text {
  min-width: 0;
}

.quest-title {
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;

  line-height: 1.3;
  //font-size: 0.875rem;
  //font-size: 0.75rem;
  //font-weight: 600;

  //margin-top: 1px;
  //margin-top: auto;
  //margin-bottom: auto;
}

.quest-description {
  overflow: hidden;
  text-overflow: ellipsis;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;

  line-height: 1.15;
  //line-height: 1.3;
  font-size: 0.75rem;
  //font-weight: 400;

  margin-top: 1px;
  //margin-top: 3px;
}
</style>
