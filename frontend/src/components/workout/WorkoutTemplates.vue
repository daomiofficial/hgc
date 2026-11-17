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

      <!-- BUTTON: VIEW/EDIT MODE -->
      <q-btn
        flat
        round
        class="toolbar-btn template-head-btn"
        :icon="editMode ? 'mdi-eye-outline' : 'mdi-pencil-outline'"
        :aria-label="editMode ? 'Zur Ansicht wechseln' : 'Templates bearbeiten'"
        @click="editMode = !editMode"
      >
        <q-tooltip :delay="300">
          {{ editMode ? 'Done' : 'Edit templates' }}
        </q-tooltip>
      </q-btn>

      <!-- BUTTON: TEMPLATE SETTINGS -->
      <q-btn
        flat
        round
        class="toolbar-btn template-head-btn"
        icon="settings"
        aria-label="Manage templates"
        @click="settingsDialogVisible = true"
      >
        <q-tooltip :delay="300">
          Manage templates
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

            <!-- Daily/Weekly als kleines Badge, auch im View-Mode. -->
            <template v-if="trackingPeriodOf(template) !== 'session'">
              <q-badge
                rounded
                outline
                color="secondary"
                :label="trackingPeriodLabel(template)"
                class="template-period-badge q-ml-xs"
              />
            </template>

            <!-- Session ist Default; nur im Edit-Mode als Text. -->
            <template v-else-if="editMode">
              · {{ trackingPeriodLabel(template) }}
            </template>
          </q-item-label>
        </q-item-section>

        <q-item-section
          side
        >
          <div class="row q-gutter-xs">
            <!-- Share (auch im Ansichts-Modus) -->
            <q-btn
              flat
              round
              dense
              class="template-action-btn"
              icon="mdi-share-variant"
              aria-label="Template teilen"
              @pointerdown.stop
              @click.stop="openShare(template)"
            >
              <q-tooltip>
                Template teilen
              </q-tooltip>
            </q-btn>

            <template v-if="editMode">
            <!-- Tracking -->
            <q-btn
              flat
              round
              dense
              class="template-action-btn"
              icon="tune"
              @pointerdown.stop
              @click.stop
            >
              <q-tooltip>
                Check reset
              </q-tooltip>

              <q-menu
                anchor="bottom right"
                self="top right"
                @click.stop
              >
                <q-list dense style="min-width: 250px">
                  <q-item-label header>
                    Check reset
                  </q-item-label>

                  <q-item
                    v-for="option in trackingOptions"
                    :key="option.value"
                    clickable
                    v-close-popup
                    @click.stop="setTrackingPeriod(template, option.value)"
                  >
                    <q-item-section side>
                      <q-icon
                        :name="trackingPeriodOf(template) === option.value
                          ? 'radio_button_checked'
                          : 'radio_button_unchecked'"
                        size="xs"
                      />
                    </q-item-section>

                    <q-item-section>
                      <q-item-label>
                        {{ option.label }}
                      </q-item-label>

                      <q-item-label caption>
                        {{ option.hint }}
                      </q-item-label>
                    </q-item-section>
                  </q-item>
                </q-list>
              </q-menu>
            </q-btn>

            <!-- Duplicate -->
            <q-btn
              flat
              round
              dense
              class="template-action-btn"
              icon="content_copy"
              @pointerdown.stop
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
            </template>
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
            outline
            color="primary"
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

  <!-- SHARE DIALOG -->
  <ShareDialog
    v-model="shareDialogVisible"
    kind="workout"
    :payload="sharePayload"
    :title="shareTitle"
  />
</template>

<script setup>
// region IMPORTS
import {computed, ref} from 'vue'
import {VueDraggable} from 'vue-draggable-plus'

import ShareDialog from '@/components/share/ShareDialog.vue'
import {buildWorkoutSharePayload} from '@/services/workout/workoutShare'
import {useStoreWorkoutBuilder} from '@/stores/workout/storeWorkoutBuilder'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'
import {normalizeTrackingPeriod} from '@/stores/workout/storeWorkoutStatistics'
// endregion

// region CONSTANTS
const trackingOptions = [
  {
    value: 'session',
    label: 'Session',
    hint: 'Reset bei Template-Reload, New und Mitternacht'
  },
  {
    value: 'daily',
    label: 'Daily',
    hint: 'Reset um Mitternacht'
  },
  {
    value: 'weekly',
    label: 'Weekly',
    hint: 'Reset am Montag'
  }
]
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
const editMode = ref(false)

const shareDialogVisible = ref(false)
const sharePayload = ref(null)
const shareTitle = ref('')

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

/**
 * Reset-Periode eines Templates (Bestandsdaten ohne Feld = session).
 */
function trackingPeriodOf(template) {
  return normalizeTrackingPeriod(template?.trackingPeriod)
}

function trackingPeriodLabel(template) {
  const option = trackingOptions.find(
    entry => entry.value === trackingPeriodOf(template)
  )

  return option?.label ?? 'Session'
}

function setTrackingPeriod(template, period) {
  if (!template || trackingPeriodOf(template) === period) {
    return
  }

  storeWorkouts.updateWorkout({
    id: template.id,
    trackingPeriod: period
  })
}

/**
 * Öffnet den Share-Dialog mit einem Snapshot des Templates.
 *
 * @param {Object} template
 */
function openShare(template) {
  sharePayload.value = buildWorkoutSharePayload(template)
  shareTitle.value = template.name
  shareDialogVisible.value = true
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

.template-period-badge {
  padding: 2px 6px;
  font-size: 8px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  vertical-align: 1px;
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

// Kompakt nur auf schmalen Screens (Android/Handy), Desktop normal.
@media (max-width: 599px) {
  .template-head-btn {
    width: 32px;
    height: 32px;
    min-width: 32px;
    min-height: 32px;
    padding: 0;
  }
}
</style>
