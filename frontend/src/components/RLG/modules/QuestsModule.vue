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
    :style="questFontStyle"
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
             @click="addQuest()">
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
        <!-- Button: Add New Quest (top of list → new quest is inserted on top) -->
        <q-btn
          v-if="enableDrag"
          class="full-width q-pa-none toolbar-btn quest-add-btn"
          dense flat label="+"
          @click="addQuest('top')"
        >
          <q-tooltip :delay="500">{{ $t('RLGPage.quest.create') }}</q-tooltip>
        </q-btn>

        <!-- Quests -->
        <VueDraggable
          v-model="quests"
          :disabled="!enableDrag"
          group="quests"
          class="quest-list"
          :class="{ 'quest-list--drag': enableDrag }"
          filter=".no-drag"
          :prevent-on-filter="false"
          :empty-insert-threshold="4"
          :animation="150"
          @end="rlgPagesStore.saveStore"
        >
          <!-- single row (one quest, incl. its sub-quests) -->
          <QuestRow
            v-for="element in quests"
            :key="element.id"
            :item="element"
            :enable-drag="enableDrag"
            @edit="editQuest"
            @remove="removeQuest"
          />
        </VueDraggable>

        <!-- Button: Add New Quest (bottom of list → new quest is appended) -->
        <q-btn
          v-if="enableDrag"
          class="full-width q-pa-none toolbar-btn quest-add-btn"
          dense flat label="+"
          @click="addQuest()"
        >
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

import QuestRow from "@/components/RLG/modules/QuestRow.vue";
import InputDialog from "@/components/general/InputDialog.vue";
import {contentMaxWidth} from "@/utils/layoutUtils";
import {copyObject} from "@/data/RLG/dataUtils";
import {DIFFICULTIES, PRIORITIES, QUEST_TYPES} from "@/data/RLG/questClassification";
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

// Wohin eine neue Quest beim Speichern gesetzt wird ('top' | 'bottom')
const addPosition = ref('bottom')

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

// Schriftart der ToDo-Texte (RLG-Setting). Leer = App-Schrift (Roboto).
// Als CSS-Variable auf der Karte, damit QuestRow sie ohne Props nutzen kann.
const questFontStyle = computed(() => ({
  '--quest-font-family': rlgSettingsStore.settings.questFontFamily || 'inherit'
}))

// Klassifikation: Konstanten kommen aus questClassification.js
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
 * Add quest to quest log
 * @param position 'top' = insert at the beginning of the list, otherwise append
 */
function addQuest(position = 'bottom') {
  resetQuestMask()
  addPosition.value = position
  openDialog.editQuest = true
}

/**
 * Edit quest (also works for sub-quests) and update
 */
function editQuest(id) {
  const quest = findQuest(quests.value, id)

  if (!quest) {
    return
  }

  questData.value = copyObject(quest)
  openDialog.editQuest = true
}

/**
 * Process run, when a quest is saved: insert at top level or replace in the tree
 */
function saveQuest() {
  const quest = copyObject(questData.value)
  const position = addPosition.value

  if (replaceQuest(quests.value, quest)) {
    rlgPagesStore.saveStore()
  } else if (position === 'top') {
    quests.value = [quest, ...quests.value]
  } else {
    quests.value = [...quests.value, quest]
  }

  resetQuestMask()
}

/**
 * Delete one selected row in quest log incl. its sub-quests
 * Funktioniert in beiden Modi: Papierkorb (Edit-Modus) und 3-Punkte-Menü.
 */
function removeQuest(id) {
  quests.value = removeQuestFromTree(quests.value, id)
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
  addPosition.value = 'bottom'

  // Setting: neue Quests mit neutraler Schwierigkeit starten ("Normal")
  if (rlgSettingsStore.settings.questsStartWithNeutralDifficulty) {
    questData.value.difficulty = 'normal'
  }
}

/**
 * Find a quest in the tree (top level or any sub-level)
 * @param list quests to search
 * @param id quest id
 */
function findQuest(list, id) {
  for (const quest of list) {
    if (quest.id === id) {
      return quest
    }

    const found = findQuest(quest.children ?? [], id)

    if (found) {
      return found
    }
  }

  return null
}

/**
 * Replace a quest in the tree by its id
 * @param list quests to search
 * @param quest new quest data
 * @returns {boolean} true if the quest was found and replaced
 */
function replaceQuest(list, quest) {
  const index = list.findIndex(entry => entry.id === quest.id)

  if (index !== -1) {
    list[index] = quest
    return true
  }

  return list.some(entry => replaceQuest(entry.children ?? [], quest))
}

/**
 * Remove a quest (incl. its sub-quests) from the tree
 * @param list quests to search
 * @param id quest id
 * @returns {Array} new list without the quest (immer eine neue Referenz,
 *          damit die Liste zuverlässig neu rendert und gespeichert wird)
 */
function removeQuestFromTree(list, id) {
  return list
  .filter(entry => entry.id !== id)
  .map(entry => ({
    ...entry,
    children: removeQuestFromTree(entry.children ?? [], id)
  }))
}

// endregion
</script>

<style lang="scss">
// Kompakter "+"-Button über und unter der Liste.
// Quasar setzt für .q-btn--dense min-height: 2em (≈28px).
.quest-add-btn.q-btn--dense {
  min-height: 24px;
  line-height: 1.4;
}
</style>
