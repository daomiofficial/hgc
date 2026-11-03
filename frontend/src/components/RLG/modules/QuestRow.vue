<!--
  - Copyright © 2023 - Nicolas Manuel Albrecht Müller (artist name: Daomi) - All rights reserved.
  -
  - Module: QuestRow.vue
  - Description: One quest row (checkbox, title, description, badges) including
  - its sub-quests. Recursive: every quest can hold its own draggable child list.
  -->

<template>
  <div class="quest-node">
    <q-item
      clickable
      dense
      :style="quest.checked ? 'opacity: 50%' : ''"
      @click="onClick()"
      @contextmenu="onContextMenu"
    >
      <div class="row full-width">
        <!-- Checkbox or Value Input -->
        <div class="no-drag text-left row">
          <div
            v-if="quest.valueInputActive"
            class="inputFieldContainer"
          >
            <q-input
              dense readonly borderless
              input-class="text-primary text-center"
              class="inputField"
              style="max-width: 30px"
              type="number"
              v-model="quest.value"
              @click.stop
              @change="onClick()"
            />
          </div>

          <div v-else>
            <q-checkbox
              v-model="quest.checked"
              @click.stop="onClick(true)"
            />
          </div>
        </div>

        <!-- (if valueInputActive → counter popup on click) -->
        <counter-popup
          v-if="quest.valueInputActive"
          :value="quest.value"
          :steps="[10, 100]"
          @update:value="(value) => { quest.value = value; onClick() }"
        />

        <!-- Title, Description & Classification -->
        <q-item-section class="col quest-text">
          <div class="row items-start no-wrap">
            <!-- Priority flag -->
            <q-icon
              v-if="quest.priority"
              name="flag"
              size="14px"
              class="quest-priority-flag"
              :class="priorityClass(quest.priority)"
            >
              <q-tooltip :delay="500">
                {{ $t('RLGPage.quests.classification.priority.' + quest.priority) }}
              </q-tooltip>
            </q-icon>

            <div class="quest-title col" :class="difficultyClass(quest.difficulty)">
              {{ quest.name }}
            </div>
          </div>

          <div
            v-if="quest.description"
            class="quest-description text-grey-7"
          >
            {{ quest.description }}
          </div>

          <!-- Types -->
          <div v-if="questTypes(quest).length" class="quest-badges">
            <q-badge
              v-for="type in questTypes(quest)"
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
            @click.stop="removeQuest"
          >
            <q-tooltip :delay="500">
              {{ $t('global.label.delete') }}
            </q-tooltip>
          </q-btn>
        </div>

      </div>
    </q-item>

    <!-- Sub-quests: own draggable list per quest, so quests can be nested
         or moved back to a higher level (same group). -->
    <VueDraggable
      v-if="quest.children.length || enableDrag"
      v-model="quest.children"
      group="quests"
      :disabled="!enableDrag"
      filter=".no-drag"
      :prevent-on-filter="false"
      :empty-insert-threshold="4"
      :animation="150"
      class="quest-children"
      :class="{ 'quest-children--drag': enableDrag }"
      :style="{ marginLeft: depth < 3 ? '16px' : '0' }"
      @end="onDragEnd"
    >
      <QuestRow
        v-for="child in quest.children"
        :key="child.id"
        :item="child"
        :depth="depth + 1"
        :enable-drag="enableDrag"
        @edit="id => $emit('edit', id)"
        @remove="id => $emit('remove', id)"
      />
    </VueDraggable>
  </div>
</template>

<script setup>
import {VueDraggable} from 'vue-draggable-plus'

import {useRLGPagesStore} from '@/stores/RLG/page-store'
import {useStoreQuestStatistics} from '@/stores/RLG/storeQuestStatistics'

import CounterPopup from '@/components/RLG/modules/assets/CounterPopup.vue'
import {difficultyClass, priorityClass, questTypes} from '@/data/RLG/questClassification'

// region PROPS

const props = defineProps({
  item: {
    type: Object,
    required: true
  },
  depth: {
    type: Number,
    default: 0
  },
  enableDrag: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['edit', 'remove'])

// endregion

// region VARIABLES

const rlgPagesStore = useRLGPagesStore()
const questStatisticsStore = useStoreQuestStatistics()

// Das Quest-Objekt gehört dem Page-Store. Haken, Werte und Drag werden
// bewusst direkt am Objekt geändert (wie bisher im Modul).
const quest = props.item

// Quests aus älteren Ständen haben noch kein children-Array
if (!Array.isArray(quest.children)) {
  quest.children = []
}

// endregion

// region FUNCTIONS

/**
 * Toggle the quest and track it in the statistics
 * @param isCheckbox if the checkbox was clicked, don't toggle (v-model does)
 */
function onClick(isCheckbox = false) {
  if (!quest.valueInputActive && !isCheckbox) {
    quest.checked = !quest.checked
  }

  if (quest.checked) {
    questStatisticsStore.trackQuest(quest)
  } else {
    questStatisticsStore.untrackQuest(quest.id)
  }

  rlgPagesStore.saveStore()
}

/**
 * Right click opens the edit dialog
 * @param event context menu event
 */
function onContextMenu(event) {
  event.preventDefault()
  emit('edit', quest.id)
}

/**
 * Ask the module to remove this quest (incl. its sub-quests)
 */
function removeQuest() {
  emit('remove', quest.id)
}

/**
 * Save after a drop and protect against a quest landing in its own child list
 */
function onDragEnd() {
  const index = quest.children.indexOf(quest)

  if (index !== -1) {
    quest.children.splice(index, 1)
  }

  rlgPagesStore.saveStore()
}

// endregion
</script>

<style lang="scss">
// region ROW

.quest-node {
  position: relative;
  display: flex;
  flex-direction: column;
}

// Trailing drop areas only exist while dragging is enabled: without it a
// dragged quest could only be nested into the last row, never placed below it.
.quest-list--drag {
  padding-bottom: 20px;
}

// Sub-quests are indented and get a guide line. From level 3 on the indent
// stops growing, otherwise there is no room left for the title on mobile.
.quest-children {
  padding-left: 6px;
  border-left: 1px solid rgba(255, 255, 255, 0.08);
}

.quest-children--drag {
  padding-bottom: 14px;
}

body.body--light .quest-children {
  border-left-color: rgba(0, 0, 0, 0.08);
}

// Empty child lists are the "nest" target while dragging. They are laid over
// the lower edge of the row instead of sitting below it, so the gap between
// two quests stays free for "insert between" (before/after).
// Left/right insets keep checkbox and delete button clickable.
.quest-children:empty {
  position: absolute;
  left: 52px;
  right: 44px;
  bottom: 0;
  height: 16px;
  min-height: 0;
  padding: 0;
  border: 0;
}

// endregion

// region TITLE & DESCRIPTION

.quest-text {
  min-width: 0;
}

.quest-title {
  overflow: hidden;
  text-overflow: ellipsis;
  min-width: 0;
  font-family: var(--quest-font-family, inherit);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;

  line-height: 1.3;
}

.quest-description {
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: var(--quest-font-family, inherit);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;

  line-height: 1.15;
  font-size: 0.75rem;

  margin-top: 1px;
}

// endregion

// region CLASSIFICATION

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

// endregion
</style>
