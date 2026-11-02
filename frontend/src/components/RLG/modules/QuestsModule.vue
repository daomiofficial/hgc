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
          @end="rlgPagesStore.saveStore"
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

                <!-- Title, Description & Classification -->
                <q-item-section class="col quest-text">
                  <div class="row items-start no-wrap">
                    <!-- Priority flag -->
                    <q-icon
                      v-if="element.priority"
                      name="flag"
                      size="14px"
                      class="quest-priority-flag"
                      :class="priorityClass(element.priority)"
                    >
                      <q-tooltip :delay="500">
                        {{ $t('RLGPage.quests.classification.priority.' + element.priority) }}
                      </q-tooltip>
                    </q-icon>

                    <div class="quest-title col" :class="difficultyClass(element.difficulty)">
                      {{ element.name }}
                    </div>
                  </div>

                  <div
                    v-if="element.description"
                    class="quest-description text-grey-7"
                  >
                    {{ element.description }}
                  </div>

                  <!-- Types -->
                  <div v-if="questTypes(element).length" class="quest-badges">
                    <q-badge
                      v-for="type in questTypes(element)"
                      :key="type"
                      class="quest-badge"
                      :class="`quest-badge--${type}`"
                    >
                      {{ $t('RLGPage.quests.classification.types.' + type) }}
                    </q-badge>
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

          <!-- Field: Difficulty (colours the title) -->
          <q-select
            outlined
            :dense="rlgSettingsStore.settings.dense"
            emit-value map-options
            :options="difficultyOptions"
            :label="$t('RLGPage.quests.classification.difficultyLabel')"
            v-model="questData.difficulty"
          />

          <!-- Field: Quest types (multiple badges) -->
          <q-select
            outlined
            :dense="rlgSettingsStore.settings.dense"
            multiple use-chips
            emit-value map-options
            :options="typeOptions"
            :label="$t('RLGPage.quests.classification.typesLabel')"
            v-model="questData.types"
          />

          <!-- Field: Priority (flag) -->
          <q-select
            outlined
            :dense="rlgSettingsStore.settings.dense"
            emit-value map-options
            :options="priorityOptions"
            :label="$t('RLGPage.quests.classification.priorityLabel')"
            v-model="questData.priority"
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
import {computed, onMounted, reactive, ref, watch} from 'vue'
import {debounce, getCssVar} from 'quasar'
import {useI18n} from 'vue-i18n'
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
const {t} = useI18n()

// local
const openDialog = reactive({
  editQuest: false,
  deleteQuest: false
})

const enableDrag = ref(false)
const borderColor = ref('')
const windowWidth = ref(window.innerWidth)

const modelData = computed(() => {
  return rlgPagesStore.moduleLayout
  .find(entry => entry.id === props.id)
    ?.data?.[0] ?? {}
})

const quests = computed({
  get: () => modelData.value.quests ?? [],
  set: (value) => {
    modelData.value.quests = value
    rlgPagesStore.saveStore()
  }
})

const questData = ref(getNewQuest())

// Klassifikation: Schwierigkeit (Titelfarbe), Typen (Badges), Priorität (Flagge).
// Die Reihenfolge der Arrays ist auch die Anzeige-Reihenfolge.
const DIFFICULTIES = ['trivial', 'easy', 'normal', 'hard', 'veryHard']
const QUEST_TYPES = ['solo', 'group', 'elite', 'chain', 'daily', 'repeatable']
const PRIORITIES = [1, 2, 3, 4]

const difficultyOptions = computed(() => [
  {value: '', label: t('RLGPage.quests.classification.difficultyNone')},
  ...DIFFICULTIES.map(id => ({
    value: id,
    label: t(`RLGPage.quests.classification.difficulty.${id}`)
  }))
])

const typeOptions = computed(() =>
  QUEST_TYPES.map(id => ({
    value: id,
    label: t(`RLGPage.quests.classification.types.${id}`)
  }))
)

const priorityOptions = computed(() => [
  {value: 0, label: t('RLGPage.quests.classification.priorityNone')},
  ...PRIORITIES.map(priority => ({
    value: priority,
    label: t(`RLGPage.quests.classification.priority.${priority}`)
  }))
])

// endregion

// region LIFECYCLE HOOKS

/**
 * Load the data for the module once initially
 */
onMounted(async () => {
  await questStatisticsStore.loadStore()

  // Set border color once initially
  borderColor.value = getCssVar('primary')

  // Set windowWidth on resize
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

  rlgPagesStore.saveStore()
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

  const updatedQuests = [...quests.value]

  if (index === -1) {
    updatedQuests.push(questData.value)
  } else {
    updatedQuests[index] = questData.value
  }

  quests.value = updatedQuests

  resetQuestMask()
}

/**
 * Delete one selected row in quest log
 */
function deleteQuest(id) {
  if (!enableDrag.value) return

  quests.value = quests.value.filter(obj => obj.id !== id)
}

/**
 * Delete all quests in quest log
 */
function deleteAllQuests() {
  quests.value = []
}

// endregion

// region HELPER FUNCTIONS
/**
 * Reset the input mask for new/edit quest to default values
 */
function resetQuestMask() {
  questData.value = getNewQuest()

  // Setting: neue Quests mit neutraler Schwierigkeit starten ("Normal")
  if (rlgSettingsStore.settings.questsStartWithNeutralDifficulty) {
    questData.value.difficulty = 'normal'
  }
}

/**
 * CSS-Klasse der Schwierigkeit für den Titel (leer = Standard-Textfarbe)
 * @param difficulty Schwierigkeits-ID
 */
function difficultyClass(difficulty) {
  if (!difficulty) {
    return ''
  }

  return `quest-difficulty--${difficulty === 'veryHard' ? 'very-hard' : difficulty}`
}

/**
 * CSS-Klasse der Prioritäts-Flagge: dieselben Farben wie die Titel-Farben
 * (P1 = very hard, P2 = hard, P3 = normal, P4 = neutral/trivial)
 * @param priority 1-4
 */
function priorityClass(priority) {
  return `quest-priority--p${priority}`
}

/**
 * Bekannte Typen einer Quest in Anzeige-Reihenfolge (unbekannte IDs ignorieren)
 * @param quest Quest-Datensatz
 */
function questTypes(quest) {
  const types = quest.types ?? []

  return QUEST_TYPES.filter(id => types.includes(id))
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
  min-width: 0;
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

// --- Classification ---

// Difficulty colours the title. Light & dark are split, because the vivid
// palette (yellow/green) is unreadable on a light background.
// Dark = the requested palette, light = same hue one step darker (AA contrast).
.quest-difficulty--trivial {
  color: #6b7280;
}

.quest-difficulty--easy {
  color: #447929;
}

.quest-difficulty--normal {
  color: #a16207;
}

.quest-difficulty--hard {
  color: #c2410c;
}

.quest-difficulty--very-hard {
  color: #dc2626;
}

body.body--dark .quest-difficulty--trivial {
  color: #9ca3af;
}

body.body--dark .quest-difficulty--easy {
  color: #73b856;
}

body.body--dark .quest-difficulty--normal {
  color: #facc15;
}

body.body--dark .quest-difficulty--hard {
  color: #f97316;
}

body.body--dark .quest-difficulty--very-hard {
  color: #ef4444;
}

// Priority flag in front of the title
.quest-priority-flag {
  margin-top: 2px;
  margin-right: 3px;
}

// Flag colours mirror the difficulty title colours:
// P1 = very hard, P2 = hard, P3 = normal, P4 = neutral
.quest-priority--p1 {
  color: #dc2626;
}

.quest-priority--p2 {
  color: #c2410c;
}

.quest-priority--p3 {
  color: #a16207;
}

.quest-priority--p4 {
  color: #6b7280;
}

body.body--dark .quest-priority--p1 {
  color: #ef4444;
}

body.body--dark .quest-priority--p2 {
  color: #f97316;
}

body.body--dark .quest-priority--p3 {
  color: #facc15;
}

body.body--dark .quest-priority--p4 {
  color: #9ca3af;
}

// Type badges on their own line below the title.
// Soft pills: tinted background + stronger text of the same hue, no shadow,
// no gradient, no icons. Same padding/font for every type.
.quest-badges {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 3px;
}

.quest-badges .quest-badge {
  padding: 3px 8px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 400;
  line-height: 1.2;
  letter-spacing: 0.03em;
  -webkit-font-smoothing: antialiased;
}

// Light mode
.quest-badges .quest-badge--solo {
  background-color: #e3f2fd;
  color: #1565c0;
}

.quest-badges .quest-badge--group {
  background-color: #fef9c3;
  color: #854d0e;
}

.quest-badges .quest-badge--elite {
  background-color: #fee2e2;
  color: #b91c1c;
}

.quest-badges .quest-badge--chain {
  background-color: #f5f5f5;
  color: #424242;
}

.quest-badges .quest-badge--daily {
  background-color: #e8f5e9;
  color: #2e7d32;
}

.quest-badges .quest-badge--repeatable {
  background-color: #e0f7fa;
  color: #00838f;
}

// Dark mode: dark tinted backgrounds + medium-light text of the same hue
body.body--dark .quest-badges .quest-badge--solo {
  background-color: #0f2138;
  color: #3b82f6;
}

body.body--dark .quest-badges .quest-badge--group {
  background-color: #241f06;
  color: #ca8a04;
}

body.body--dark .quest-badges .quest-badge--elite {
  background-color: #341114;
  color: #ef4444;
}

body.body--dark .quest-badges .quest-badge--chain {
  background-color: rgba(255, 255, 255, 0.08);
  color: #e4e4e4;
}

body.body--dark .quest-badges .quest-badge--daily {
  background-color: #17251a;
  color: #66bb6a;
}

body.body--dark .quest-badges .quest-badge--repeatable {
  background-color: #0e2429;
  color: #26c6da;
}
</style>
