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

      <!-- Button: Module settings („Alle löschen“ lebt im Menü-Kopf) -->
      <q-btn
        flat round class="toolbar-btn"
        :dense="rlgSettingsStore.settings.modulesDense"
        icon="settings"
        :aria-label="$t('global.label.settings')"
      >
        <q-tooltip :delay="500">{{ $t('global.label.settings') }}</q-tooltip>

        <QMenuWrapper
          v-model="openDialog.settings"
          anchor="bottom right"
          self="top right"
        >
          <template #header>
            <div class="row items-center justify-between no-wrap q-gutter-sm">
              <div class="text-subtitle2 text-weight-medium ellipsis">
                {{ $t('global.label.settings') }}
              </div>

              <q-btn
                flat round class="toolbar-btn"
                :dense="rlgSettingsStore.settings.modulesDense"
                icon="delete"
                :aria-label="$t('global.label.deleteall')"
                @click="closeSettingsAndDelete"
              >
                <q-tooltip :delay="500">{{ $t('global.label.deleteall') }}</q-tooltip>
              </q-btn>
            </div>
          </template>

          <div class="q-pa-sm" style="min-width: 240px">
            <QSelectWrapper
              v-model="difficultyIconSetValue"
              :options="difficultyIconSetOptions"
              emit-value
              map-options
              stack-label
              :label="$t('RLGPage.quests.classification.iconSetLabel')"
              class="full-width"
            />
          </div>
        </QMenuWrapper>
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
          force-fallback
          fallback-on-body
          ghost-class="quest-drag-ghost"
          @end="modulePageStore.saveStore"
        >
          <!-- single row (one quest, incl. its sub-quests) -->
          <QuestRow
            v-for="element in quests"
            :key="element.id"
            :item="element"
            :enable-drag="enableDrag"
            @edit="editQuest"
            @remove="removeQuest"
            @add="addChildQuest"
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
      :submit-on-enter="false"
      @onSave="saveQuest"
      @onCancel="resetQuestMask"
    >
      <q-card-section>
        <div class="q-gutter-sm">
          <!-- Modus: einmalig (Checkbox) oder wiederholbar (Mehrfach-Check) -->
          <q-btn-toggle
            v-model="questMode"
            :options="questModeOptions"
            dense
            no-caps
            unelevated
            toggle-color="primary"
            class="quest-mode-toggle"
          />

          <q-btn-toggle
            v-if="questMode === 'repeatable'"
            v-model="questData.valueXpMode"
            :options="repeatXpModeOptions"
            dense
            no-caps
            unelevated
            toggle-color="primary"
            class="quest-mode-toggle"
          />

          <!-- Field: Title -->
          <q-input
            outlined autofocus autogrow
            :dense="rlgSettingsStore.settings.dense"
            :label="$t('global.label.title')"
            v-model="questData.name"
            @keydown.enter.prevent.stop="focusQuestDescription"
          />

          <!-- Field: Description -->
          <q-input
            ref="questDescriptionInput"
            outlined autogrow
            :dense="rlgSettingsStore.settings.dense"
            :label="$t('global.label.description')"
            v-model="questData.description"
          />

          <!-- Field: Priority (flag) -->
          <q-select
            outlined stack-label
            :dense="rlgSettingsStore.settings.dense"
            emit-value map-options
            options-dense
            :options="priorityOptions"
            :label="$t('RLGPage.quests.classification.priorityLabel')"
            v-model="questData.priority"
          >
            <template #selected>
              <div class="row items-center no-wrap">
                <q-icon
                  v-if="questData.priority"
                  name="flag"
                  size="18px"
                  :class="selectedPriority.class"
                  class="q-mr-xs"
                />

                <span :class="selectedPriority.class">
                  {{ selectedPriority.label }}
                </span>
              </div>
            </template>

            <template #option="scope">
              <q-item v-bind="scope.itemProps">
                <q-item-section>
                  <div class="row items-center no-wrap">
                    <q-icon
                      v-if="scope.opt.value"
                      name="flag"
                      size="18px"
                      :class="scope.opt.class"
                      class="q-mr-sm"
                    />

                    <q-item-label :class="scope.opt.class">
                      {{ scope.opt.label }}
                    </q-item-label>
                  </div>
                </q-item-section>
              </q-item>
            </template>

            <template #after-options>
              <q-separator/>

              <div class="quest-icon-toggle" @click.stop>
                <q-toggle
                  v-model="rlgSettingsStore.settings.showQuestPriorityIcons"
                  dense
                  :label="$t('RLGPage.quests.classification.showQuestPriorityIcons')"
                  @update:model-value="rlgSettingsStore.saveStore()"
                />
              </div>
            </template>
          </q-select>

          <!-- Field: Difficulty (colours the title) -->
          <q-select
            outlined stack-label
            :dense="rlgSettingsStore.settings.dense"
            emit-value map-options
            options-dense
            :options="difficultyOptions"
            :label="$t('RLGPage.quests.classification.difficultyLabel')"
            v-model="questData.difficulty"
            @update:model-value="markDifficultyConfirmed"
          >
            <template #selected>
              <div class="row items-center no-wrap">
                <q-icon
                  v-if="difficultyIcon(selectedDifficulty.value)"
                  :name="difficultyIcon(selectedDifficulty.value)"
                  :class="questData.difficultyConfirmed === false ? '' : selectedDifficulty.class"
                  size="18px"
                  class="q-mr-xs"
                />

                <span :class="questData.difficultyConfirmed === false ? '' : selectedDifficulty.class">
                  {{ selectedDifficulty.label }}
                </span>
              </div>
            </template>

            <template #option="scope">
              <q-item v-bind="scope.itemProps">
                <q-item-section>
                  <div class="row items-center no-wrap">
                    <q-icon
                      v-if="difficultyIcon(scope.opt.value)"
                      :name="difficultyIcon(scope.opt.value)"
                      :class="scope.opt.class"
                      size="18px"
                      class="q-mr-sm"
                    />

                    <q-item-label :class="scope.opt.class">
                      {{ scope.opt.label }}
                    </q-item-label>
                  </div>
                </q-item-section>

                <q-item-section v-if="scope.opt.xp > 0" side>
                  <q-badge class="quest-difficulty-xp-badge">
                    +{{ scope.opt.xp }} XP
                  </q-badge>
                </q-item-section>

                <q-item-section v-else-if="scope.opt.unknownXp" side>
                  <q-badge class="quest-difficulty-xp-badge">
                    ? XP
                  </q-badge>
                </q-item-section>
              </q-item>
            </template>

            <template #after-options>
              <q-separator/>

              <div class="quest-icon-toggle" @click.stop>
                <q-toggle
                  v-model="rlgSettingsStore.settings.showQuestDifficultyIcons"
                  dense
                  :label="$t('RLGPage.quests.classification.showQuestDifficultyIcons')"
                  @update:model-value="rlgSettingsStore.saveStore()"
                />
              </div>

              <div class="quest-icon-toggle" @click.stop>
                <q-toggle
                  v-model="rlgSettingsStore.settings.showQuestDifficultyColors"
                  dense
                  :label="$t('RLGPage.quests.classification.showQuestDifficultyColors')"
                  @update:model-value="rlgSettingsStore.saveStore()"
                />
              </div>

              <q-separator/>

              <div
                class="quest-difficulty-config"
                @click.stop
                @keydown.stop
              >
                <div class="quest-difficulty-config__field">
                  <q-select
                    v-model="defaultQuestDifficulty"
                    :options="defaultDifficultyOptions"
                    emit-value map-options
                    options-dense dense outlined stack-label
                    :label="$t('RLG.settings.quest.defaultDifficultyShort')"
                  >
                    <template #option="scope">
                      <q-item v-bind="scope.itemProps">
                        <q-item-section>
                          <q-item-label :class="scope.opt.class">
                            {{ scope.opt.label }}
                          </q-item-label>
                        </q-item-section>
                      </q-item>
                    </template>
                  </q-select>

                  <q-tooltip :delay="300">
                    {{ $t('RLG.settings.quest.defaultDifficultyHint') }}
                  </q-tooltip>
                </div>

                <div class="quest-difficulty-config__field">
                  <q-select
                    v-model="difficultyIconSetValue"
                    :options="difficultyIconSetOptions"
                    emit-value map-options
                    options-dense dense outlined stack-label
                    :label="$t('RLGPage.quests.classification.iconSetLabel')"
                  />

                  <q-tooltip :delay="300">
                    {{ $t('RLGPage.quests.classification.iconSetHint') }}
                  </q-tooltip>
                </div>
              </div>
            </template>
          </q-select>

          <!-- Field: Quest types (multiple badges) -->
          <q-select
            class="quest-types-select"
            :class="{ 'quest-types-select--filled': (questData.types?.length ?? 0) > 0 }"
            outlined
            :dense="rlgSettingsStore.settings.dense"
            multiple use-chips
            options-dense
            emit-value map-options
            :options="typeOptions"
            :label="$t('RLGPage.quests.classification.typesLabel')"
            v-model="questData.types"
          >
            <template #selected-item="scope">
              <q-badge
                class="quest-badge quest-select-badge"
                :class="scope.opt?.class"
              >
                {{ scope.opt?.label ?? scope.opt }}
                <q-icon
                  name="close"
                  size="12px"
                  class="quest-select-badge__remove"
                  @click.stop="scope.removeAtIndex(scope.index)"
                />
              </q-badge>
            </template>

            <template #option="scope">
              <q-item v-bind="scope.itemProps" class="quest-type-option">
                <q-item-section>
                  <q-badge
                    class="quest-badge"
                    :class="scope.opt.class"
                  >
                    {{ scope.opt.label }}
                  </q-badge>
                </q-item-section>

                <q-item-section v-if="scope.selected" side>
                  <q-icon name="check" size="16px" />
                </q-item-section>
              </q-item>
            </template>
          </q-select>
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
import {useModulePageStore} from "@/composables/useModuleInstance";
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics';
import {getNewQuest} from "@/data/RLG/dataService";

import QuestRow from "@/components/RLG/modules/QuestRow.vue";
import InputDialog from "@/components/general/InputDialog.vue";
import QMenuWrapper from "@/components/general/QMenuWrapper.vue";
import QSelectWrapper from "@/components/general/QSelectWrapper.vue";
import {contentMaxWidth} from "@/utils/layoutUtils";
import {copyObject} from "@/data/RLG/dataUtils";
import {DIFFICULTIES, PRIORITIES, QUEST_TYPES, difficultyClass, priorityClass} from "@/data/RLG/questClassification";
import {questRewardXp} from "@/data/RLG/questDifficultyRewards";
import {difficultyIcon as resolveDifficultyIcon} from "@/data/RLG/questDifficultyIcons";
import {useStoreConfig} from "@/stores/storeConfig";
import {useSkillTreeSettingsStore} from "@/stores/skilltree/settings-store";

const props = defineProps({
  // Legacy-RLG-Module können numerische IDs haben (z. B. 0).
  id: {
    type: [String, Number],
    required: true
  }
})

// region VARIABLES

// framework
const storeConfig = useStoreConfig()
const rlgSettingsStore = useRLGSettingsStore()
const modulePageStore = useModulePageStore()
const questStatisticsStore = useStoreQuestStatistics()
const skillTreeSettings = useSkillTreeSettingsStore()
const {t} = useI18n()

// local
const openDialog = reactive({
  editQuest: false,
  deleteQuest: false,
  settings: false
})

const enableDrag = ref(false)
const borderColor = ref('')
const windowWidth = ref(window.innerWidth)

// Wohin eine neue Quest beim Speichern gesetzt wird ('top' | 'bottom')
const addPosition = ref('bottom')
// Parent-ID für neue Unterquests (null = Hauptliste)
const addParentId = ref(null)

const modelData = computed(() => {
  return modulePageStore.findModule(props.id)?.data?.[0] ?? {}
})

const quests = computed({
  get: () => modelData.value.quests ?? [],
  set: (value) => {
    modelData.value.quests = value
    modulePageStore.saveStore()
  }
})

const questData = ref(getNewQuest())
const questDescriptionInput = ref(null)

// "Einmalig" = normale Checkbox; "Wiederholbar" = bestehender Mehrfach-Check
// (`valueInputActive`), der die Wert-Eingabe in der Zeile aktiviert.
const questModeOptions = computed(() => [
  {label: t('RLGPage.quests.modeOnce'), value: 'once'},
  {label: t('RLGPage.quests.modeRepeatable'), value: 'repeatable'}
])

const questMode = computed({
  get: () => (questData.value.valueInputActive ? 'repeatable' : 'once'),
  set: value => {
    questData.value.valueInputActive = value === 'repeatable'
  }
})

// 'single' = XP einmal per Checkbox, 'perCheck' = XP pro Zählerstand.
const repeatXpModeOptions = computed(() => [
  {label: t('RLGPage.quests.xpModeSingle'), value: 'single'},
  {label: t('RLGPage.quests.xpModeRepeat'), value: 'perCheck'}
])

// Schriftart der ToDo-Texte (RLG-Setting). Leer = App-Schrift (Roboto).
// Als CSS-Variable auf der Karte, damit QuestRow sie ohne Props nutzen kann.
const questFontStyle = computed(() => ({
  '--quest-font-family': rlgSettingsStore.settings.questFontFamily || 'inherit'
}))

// Klassifikation: Konstanten kommen aus questClassification.js
const difficultyOptions = computed(() => {
  const rate = Number(skillTreeSettings.trackingPointsPerMinute) || 0

  return [
    {
      value: '',
      label: t('RLGPage.quests.classification.difficultyNone'),
      class: '',
      xp: 0
    },
    {
      value: 'unclear',
      label: t('RLGPage.quests.classification.difficultyUnclear'),
      class: '',
      xp: 0,
      unknownXp: true
    },
    ...DIFFICULTIES.map(id => ({
      value: id,
      label: t(`RLGPage.quests.classification.difficulty.${id}`),
      class: difficultyClass(id),
      xp: questRewardXp(id, rate)
    }))
  ]
})

// Standard-Schwierigkeit im Fuß des Optionsmenüs: nur echte Stufen.
const defaultDifficultyOptions = computed(() =>
  DIFFICULTIES.map(id => ({
    value: id,
    label: t(`RLGPage.quests.classification.difficulty.${id}`),
    class: difficultyClass(id)
  }))
)

const difficultyIconSetOptions = computed(() => [
  {value: 'default', label: t('RLGPage.quests.classification.iconSetDefault')},
  {value: 'fire', label: t('RLGPage.quests.classification.iconSetFire')},
  {value: 'fireSkull', label: t('RLGPage.quests.classification.iconSetFireSkull')},
  {value: 'defaultSkull', label: t('RLGPage.quests.classification.iconSetDefaultSkull')},
  {value: 'off', label: t('RLGPage.quests.classification.iconSetOff')}
])

// Fallbacks sichern die Anzeige auch dann, wenn ein Store-Feld (z. B. nach
// Hot-Reload) noch nicht gesetzt ist.
const defaultQuestDifficulty = computed({
  get: () => rlgSettingsStore.settings.defaultQuestDifficulty || 'trivial',
  set: value => onDefaultDifficultyChange(value)
})

const difficultyIconSetValue = computed({
  get: () => rlgSettingsStore.settings.questDifficultyIconSet || 'default',
  set: value => onDifficultyIconSetChange(value)
})

function difficultyIcon(level) {
  return resolveDifficultyIcon(
    rlgSettingsStore.settings.questDifficultyIconSet,
    level
  )
}

const selectedDifficulty = computed(() =>
  difficultyOptions.value.find(
    option => option.value === (questData.value.difficulty ?? '')
  ) ?? difficultyOptions.value[0]
)

const typeOptions = computed(() =>
  QUEST_TYPES.map(id => ({
    value: id,
    label: t(`RLGPage.quests.classification.types.${id}`),
    class: `quest-badge--${id}`
  }))
)

const priorityOptions = computed(() => [
  {value: 0, label: t('RLGPage.quests.classification.priorityNone'), class: ''},
  ...PRIORITIES.map(priority => ({
    value: priority,
    label: t(`RLGPage.quests.classification.priority.${priority}`),
    class: priorityClass(priority)
  }))
])

const selectedPriority = computed(() => (
  priorityOptions.value.find(option => option.value === questData.value.priority)
  ?? priorityOptions.value[0]
))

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
watch(() => storeConfig.activeColorPrimary, color => {
  borderColor.value = color
})

// endregion

// region FUNCTIONS

// Enter im Titel wandert ins Beschreibungsfeld, statt die Quest zu speichern.
function focusQuestDescription() {
  questDescriptionInput.value?.focus()
}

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
 * Neue Unterquest anlegen (Klick auf "+" oder gestrichelte Fläche im Parent)
 * @param payload { parentId, position: 'top' | 'bottom' }
 */
function addChildQuest({parentId, position = 'bottom'}) {
  resetQuestMask()
  addParentId.value = parentId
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
  addParentId.value = null
  openDialog.editQuest = true
}

/**
 * Process run, when a quest is saved: insert at top level or replace in the tree
 */
function saveQuest() {
  const quest = copyObject(questData.value)
  const position = addPosition.value
  const parentId = addParentId.value

  // „X × XP“ hat keine Checkbox; ein alter Haken darf nicht weiterleben.
  if (quest.valueXpMode === 'perCheck') {
    quest.checked = false
  }

  if (replaceQuest(quests.value, quest)) {
    modulePageStore.saveStore()
  } else if (parentId) {
    const parent = findQuest(quests.value, parentId)

    if (parent) {
      if (!Array.isArray(parent.children)) {
        parent.children = []
      }

      if (position === 'top') {
        parent.children.unshift(quest)
      } else {
        parent.children.push(quest)
      }
    } else {
      // Parent inzwischen weg: Quest nicht verlieren, oben einsortieren.
      quests.value = [quest, ...quests.value]
    }

    modulePageStore.saveStore()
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

/** Einstellungsmenü schließen, dann den Lösch-Dialog öffnen. */
function closeSettingsAndDelete() {
  openDialog.settings = false
  openDialog.deleteQuest = true
}

// endregion

// region HELPER FUNCTIONS
/**
 * Reset the input mask for new/edit quest to default values
 */
function resetQuestMask() {
  questData.value = getNewQuest()
  addPosition.value = 'bottom'
  addParentId.value = null

  // Neuer Default: Wert vorbelegen, aber noch nicht als bewusst gewählt
  // markieren → Titel bleibt neutral, bis der Nutzer aktiv wählt.
  questData.value.difficulty = rlgSettingsStore.settings.defaultQuestDifficulty || 'trivial'
  questData.value.difficultyConfirmed = false
}

// Aktive Auswahl im Dialog gilt als bewusst gesetzt; erst dann färbt sich
// der Titel (auch bei explizit gewähltem Trivial).
function markDifficultyConfirmed() {
  questData.value.difficultyConfirmed = true
}

function onDefaultDifficultyChange(value) {
  rlgSettingsStore.settings.defaultQuestDifficulty = value
  rlgSettingsStore.saveStore()
}

function onDifficultyIconSetChange(value) {
  rlgSettingsStore.settings.questDifficultyIconSet = value
  rlgSettingsStore.saveStore()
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

.quest-select-badge {
  margin: 2px 4px 2px 0;
}

.quest-mode-toggle {
  display: flex;
  width: auto;
  max-width: 100%;
  border-radius: 9px;
  overflow: hidden;
}

// QBtnToggle setzt selbst `row inline` (inline-flex); als Block-Flex füllt
// der Toggle die Zeile und bleibt exakt auf Eingabefeld-Breite.
.quest-mode-toggle.row.inline {
  display: flex;
}

.quest-mode-toggle .q-btn {
  flex: 1;
  min-height: 34px;
  padding: 0 8px;

  font-size: 12px;
  font-weight: 600;
}

.quest-types-select--filled .q-field__native {
  padding-top: 8px;
  padding-bottom: 4px;
}

.quest-types-select--filled .q-field__control {
  height: auto;
}

.quest-type-option .quest-badge {
  width: fit-content;
  max-width: 100%;
  align-self: flex-start;
}

.q-badge.quest-difficulty-xp-badge {
  padding: 1px 6px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 600;
  line-height: 1.4;
  white-space: nowrap;
  color: var(--q-primary);
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
  border: 1px solid color-mix(in srgb, var(--q-primary) 28%, transparent);
}

.quest-difficulty-config {
  display: flex;
  align-items: flex-start;
  gap: 8px;

  padding: 6px 8px 8px;
}

.quest-difficulty-config__field {
  flex: 1 1 50%;
  min-width: 0;

  padding: 2px;
}

.quest-icon-toggle {
  padding: 4px 12px;
}

.quest-icon-toggle .q-toggle {
  min-height: 24px;
}

.quest-icon-toggle .q-toggle__label {
  font-size: 0.75rem;
}

.quest-select-badge__remove {
  cursor: pointer;
  opacity: 0.7;
}

.quest-select-badge__remove:hover {
  opacity: 1;
}
</style>
