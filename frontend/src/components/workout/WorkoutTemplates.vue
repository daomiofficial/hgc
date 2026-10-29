<!-- Workout Templates -->
<!--
  Template selection for the workout builder.

  Visible right on top of the builder page:
  - click a template to load its playlist into the builder
  - duplicate / delete a template directly from the list
  - settings dialog holds the draggable list to reorder templates
-->

<template>
  <q-card-section class="q-pb-none">
    <!-- HEADER -->
    <div class="row items-center">
      <span>Templates:</span>

      <q-space/>

      <!-- BUTTON: TEMPLATE SETTINGS -->
      <q-btn
        flat
        round
        class="toolbar-btn"
        icon="settings"
        aria-label="Template settings"
        @click="settingsDialogVisible = true"
      >
        <q-tooltip :delay="300">
          Template settings
        </q-tooltip>
      </q-btn>
    </div>

    <!-- TEMPLATE LIST -->
    <q-list
      v-if="templates.length"
      :key="$q.dark.isActive"
      bordered
      separator
      class="template-list scroll q-mt-xs"
      style="max-height: 28vh"
    >
      <q-item
        v-for="template in templates"
        :key="template.id"
        clickable
        :active="template.id === storeWorkoutBuilder.workoutId"
        active-class="template-item-active"
        @click="emit('select', template)"
      >
        <q-item-section>
          <q-item-label>
            {{ template.name }}
          </q-item-label>

          <q-item-label caption>
            {{ template.playlist?.length ?? 0 }} videos
          </q-item-label>
        </q-item-section>

        <q-item-section side>
          <div class="row q-gutter-xs">
            <!-- Duplicate -->
            <q-btn
              flat
              round
              dense
              class="template-action-btn"
              icon="content_copy"
              @click.stop="emit('duplicate', template)"
            >
              <q-tooltip>
                Duplicate template
              </q-tooltip>
            </q-btn>

            <!-- Delete -->
            <q-btn
              flat
              round
              dense
              class="template-action-btn"
              icon="delete"
              @pointerdown.stop
              @click.stop="emit('delete', template.id)"
            >
              <q-tooltip>
                Delete template
              </q-tooltip>
            </q-btn>
          </div>
        </q-item-section>
      </q-item>
    </q-list>

    <div
      v-else
      class="text-caption text-grey q-mt-xs"
    >
      No templates yet.
    </div>
  </q-card-section>

  <!-- SETTINGS DIALOG -->
  <q-dialog v-model="settingsDialogVisible">
    <q-card style="width: 560px; max-width: 92vw;">
      <q-card-section class="row items-center q-pb-sm">
        <div class="text-h6">
          Template settings
        </div>

        <q-space/>

        <q-btn
          flat
          round
          dense
          icon="close"
          @click="settingsDialogVisible = false"
        />
      </q-card-section>

      <q-separator/>

      <!-- NAME + ACTIONS -->
      <q-card-section>
        <div class="row items-center q-gutter-sm">
          <q-input
            v-model="storeWorkoutBuilder.workoutName"
            outlined
            dense
            label="Template name"
            class="col"
          />

          <q-btn
            color="primary"
            label="Save"
            :disable="!canSave"
            @click="emit('save')"
          />

          <q-btn
            flat
            label="New"
            @click="emit('new')"
          />
        </div>
      </q-card-section>

      <q-separator/>

      <q-card-section class="q-pt-sm">
        <div class="text-caption text-grey-7 q-mb-xs">
          Drag to reorder
        </div>

        <VueDraggable
          v-model="storeWorkouts.workouts"
          class="template-order-list scroll"
          style="max-height: 50vh"
          handle=".template-drag"
          :animation="150"
          @update="saveTemplateOrder"
          @end="saveTemplateOrder"
        >
          <div
            v-for="template in storeWorkouts.workouts"
            :key="template.id"
            class="template-order-row"
          >
            <span
              class="template-drag"
              @click.stop.prevent
            >
              <q-icon
                name="mdi-drag-horizontal-variant"
                size="xs"
              />
            </span>

            <div class="template-order-text">
              <div class="template-order-title">
                {{ template.name }}
              </div>

              <div class="template-order-meta">
                {{ template.playlist?.length ?? 0 }} videos
              </div>
            </div>
          </div>
        </VueDraggable>

        <div
          v-if="!storeWorkouts.workouts.length"
          class="text-center text-grey q-py-md"
        >
          No templates yet.
        </div>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup>
// region IMPORTS
import {computed, ref} from 'vue'
import {VueDraggable} from 'vue-draggable-plus'

import {useStoreWorkoutBuilder} from '@/stores/workout/storeWorkoutBuilder'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'
// endregion

// region EMITS
const emit = defineEmits([
  'save',
  'new',
  'select',
  'duplicate',
  'delete'
])
// endregion

// region VARIABLES
const storeWorkoutBuilder = useStoreWorkoutBuilder()
const storeWorkouts = useStoreWorkouts()

const settingsDialogVisible = ref(false)

/**
 * Templates shown in the list, already in the persisted order.
 */
const templates = computed(() => storeWorkouts.workouts)

const canSave = computed(() =>
  Boolean(storeWorkoutBuilder.workoutName?.trim())
)
// endregion

// region FUNCTIONS
/**
 * Persists the new template order after a drag.
 * VueDraggable already writes the order into storeWorkouts.workouts.
 */
function saveTemplateOrder() {
  storeWorkouts.saveStore()
}
// endregion
</script>

<style scoped lang="scss">
.template-list {
  border-radius: 4px;
}

.template-action-btn {
  width: 30px;
  height: 30px;
  min-height: 30px;
  padding: 0;
  border: 0 !important;
  box-shadow: none !important;
}

.template-item-active {
  border-left: 3px solid var(--q-primary);
}

.template-order-list {
  display: flex;
  flex-direction: column;
}

.template-order-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border-radius: 4px;

  & + & {
    border-top: 1px solid rgba(128, 128, 128, 0.2);
  }
}

.template-order-text {
  min-width: 0;
}

.template-order-title {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.template-order-meta {
  font-size: 12px;
  opacity: 0.6;
}

.template-drag {
  display: flex;
  align-items: center;
  color: rgba(0, 0, 0, 0.5);
  cursor: grab;

  &:active {
    cursor: grabbing;
  }
}

.body--dark .template-drag {
  color: rgba(255, 255, 255, 0.6);
}
</style>
