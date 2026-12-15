<!-- Workout Templates -->
<!--
  Template selection for the workout builder.

  Visible right on top of the builder page:
  - click a template to load its playlist into the builder
  - duplicate / delete a template directly from the list
  - settings dialog holds the draggable list to reorder templates
-->

<template>
  <q-card-section :class="{ 'q-py-none': !expanded }">
    <!-- HEADER: Chevron + Titel als ein Button (volle Breite bis zu den Aktionen) -->
    <div
      class="row items-center no-wrap template-head-row"
      :class="{ 'template-head-row--collapsed': !expanded }"
    >
      <q-btn
        flat
        no-caps
        class="toolbar-btn template-head-toggle"
        :aria-expanded="expanded"
        :aria-label="expanded
          ? $t('workoutBuilder.templates.collapse')
          : $t('workoutBuilder.templates.expand')"
        @click="expanded = !expanded"
      >
        <q-icon
          :name="expanded ? 'mdi-chevron-down' : 'mdi-chevron-right'"
          size="24px"
        />

        <span class="q-ml-xs">
          {{ !expanded && activeTemplate
            ? $t('workoutBuilder.templates.activeHeader')
            : $t('workoutBuilder.templates.header') }}
        </span>

        <span
          v-if="!expanded && activeTemplate"
          class="template-active-name q-ml-xs"
        >
          {{ activeTemplate.name }}
        </span>

        <q-tooltip :delay="300">
          {{ expanded
            ? $t('workoutBuilder.templates.collapse')
            : $t('workoutBuilder.templates.expand') }}
        </q-tooltip>
      </q-btn>

      <template v-if="expanded">
        <!-- BUTTON: NEUES TEMPLATE (gleicher Weg wie „New" im Settings-Dialog) -->
        <q-btn
          flat
          color="primary"
          class="toolbar-btn template-head-btn"
          icon="mdi-plus"
          :aria-label="$t('workoutBuilder.templates.newTemplate')"
          @click.stop="emit('new')"
        >
          <q-tooltip :delay="300">
            {{ $t('workoutBuilder.templates.newTemplate') }}
          </q-tooltip>
        </q-btn>

        <!-- BUTTON: TEMPLATE SPEICHERN (gleicher Weg wie „Save" im Settings-Dialog) -->
        <q-btn
          flat
          color="primary"
          class="toolbar-btn template-head-btn"
          icon="mdi-content-save-outline"
          :disable="!canSave"
          :aria-label="$t('workoutBuilder.templates.saveTemplate')"
          @click.stop="emit('save')"
        >
          <q-tooltip :delay="300">
            {{ $t('workoutBuilder.templates.saveTemplate') }}
          </q-tooltip>
        </q-btn>

        <!-- BUTTON: LOCK/UNLOCK (wie die Playlist unten): entsperrt
             Drag-Handle, Duplicate/Delete und den Check-reset-Select -->
        <q-btn
          flat
          class="toolbar-btn template-head-btn"
          :color="unlocked ? 'primary' : undefined"
          :icon="unlocked ? 'mdi-sort-variant-lock-open' : 'mdi-sort-variant-lock'"
          :aria-label="unlocked
            ? $t('workoutBuilder.templates.lock')
            : $t('workoutBuilder.templates.unlock')"
          @click.stop="toggleUnlocked"
        >
          <q-tooltip :delay="300">
            {{ unlocked
              ? $t('workoutBuilder.templates.lock')
              : $t('workoutBuilder.templates.unlock') }}
          </q-tooltip>
        </q-btn>

        <!-- BUTTON: TEMPLATE SETTINGS -->
        <q-btn
          flat
          class="toolbar-btn template-head-btn"
          icon="settings"
          :aria-label="$t('workoutBuilder.templates.manage')"
          @click.stop="settingsDialogVisible = true"
        >
          <q-tooltip :delay="300">
            {{ $t('workoutBuilder.templates.manage') }}
          </q-tooltip>
        </q-btn>
      </template>
    </div>

    <!-- INHALT (nur ausgeklappt) -->
    <div v-show="expanded">
      <!-- TEMPLATE LIST (inkl. ungespeichertem Entwurf beim Anlegen) -->
      <q-list
        v-if="templates.length || draftTemplate"
        :key="`${$q.dark.isActive}-${unlocked}`"
        v-draggable="[storeWorkouts.workouts, templateDragOptions]"
        bordered
        separator
        class="template-list scroll q-mt-xs"
        style="max-height: 28vh"
      >
        <q-item
          v-for="template in templates"
          :key="template.id"
          clickable
          class="template-row"
          :active="template.id === storeWorkoutBuilder.workoutId"
          active-class="template-item-active"
          @click="emit('select', template)"
        >
          <!-- Drag-Handle: wie unten in der Playlist nur entsperrt -->
          <span
            v-if="unlocked"
            class="template-drag q-mr-sm"
            @click.stop.prevent
          >
            <q-icon
              name="mdi-drag-horizontal-variant"
              size="xs"
            />
          </span>

          <q-item-section>
            <q-item-label>
              <div class="template-title-row">
                <q-input
                  v-if="renamingId === template.id"
                  v-model="renameValue"
                  dense
                  borderless
                  autofocus
                  class="template-rename-input"
                  :aria-label="$t('workoutBuilder.templates.nameLabel')"
                  @click.stop
                  @pointerdown.stop
                  @keydown="stopRenameKeys"
                  @keyup="stopRenameKeys"
                  @keyup.enter="commitRename(template)"
                  @keyup.esc="cancelRename"
                  @blur="commitRename(template)"
                />

                <template v-else>
                  <span class="template-title-text">
                    {{ template.name }}
                  </span>

                  <!-- Umbenennen: nur entsperrt, bewusst kleiner als die Titelzeile -->
                  <q-btn
                    v-if="unlocked"
                    flat
                    round
                    dense
                    icon="mdi-pencil"
                    class="template-rename-btn toolbar-btn"
                    :aria-label="$t('workoutBuilder.templates.rename')"
                    @pointerdown.stop
                    @click.stop="startRename(template)"
                  >
                    <q-tooltip :delay="300">
                      {{ $t('workoutBuilder.templates.rename') }}
                    </q-tooltip>
                  </q-btn>
                </template>
              </div>
            </q-item-label>

            <q-item-label caption>
              {{ $t('workoutBuilder.templates.videoCount', {
                count: template.playlist?.length ?? 0
              }) }}

              <!-- Gesperrt: statisches Badge -->
              <q-badge
                v-if="!unlocked"
                rounded
                outline
                color="secondary"
                :label="$t('workoutBuilder.templates.periods.' + trackingPeriodOf(template) + '.label')"
                class="template-period-badge q-ml-xs"
              />

              <!-- Entsperrt: Select-Badge, öffnet die Modi direkt am Chip -->
              <q-btn
                v-else
                flat
                dense
                no-caps
                class="template-period-select toolbar-btn q-ml-xs"
                :aria-label="$t('workoutBuilder.templates.periods.' + trackingPeriodOf(template) + '.label')"
                @pointerdown.stop
                @click.stop
              >
                <span class="template-period-select__label">
                  {{ $t('workoutBuilder.templates.periods.' + trackingPeriodOf(template) + '.label') }}
                </span>

                <q-icon
                  name="mdi-chevron-down"
                  class="template-period-select__chevron"
                  :class="{ 'template-period-select__chevron--open': periodMenuId === template.id }"
                />

                <q-menu
                  :model-value="periodMenuId === template.id"
                  anchor="bottom left"
                  self="top left"
                  @update:model-value="value => setPeriodMenu(template.id, value)"
                  @click.stop
                >
                  <q-list dense style="min-width: 240px">
                    <q-item-label header>
                      {{ $t('workoutBuilder.templates.checkReset') }}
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
                          {{ $t('workoutBuilder.templates.periods.' + option.value + '.label') }}
                        </q-item-label>

                        <q-item-label caption>
                          {{ $t('workoutBuilder.templates.periods.' + option.value + '.hint') }}
                        </q-item-label>
                      </q-item-section>
                    </q-item>
                  </q-list>
                </q-menu>
              </q-btn>
            </q-item-label>
          </q-item-section>

        <q-item-section
          side
        >
          <div class="row q-gutter-xs">
            <!-- Share (auch gesperrt) -->
            <q-btn
              flat
              round
              dense
              class="template-action-btn"
              icon="mdi-share-variant"
              :aria-label="$t('workoutBuilder.templates.share')"
              @pointerdown.stop
              @click.stop="openShare(template)"
            >
              <q-tooltip>
                {{ $t('workoutBuilder.templates.share') }}
              </q-tooltip>
            </q-btn>

            <template v-if="unlocked">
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
                {{ $t('workoutBuilder.templates.duplicate') }}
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
              @click.stop="confirmDelete(template)"
            >
              <q-tooltip>
                {{ $t('workoutBuilder.templates.delete') }}
              </q-tooltip>
            </q-btn>
            </template>
          </div>
        </q-item-section>
      </q-item>

      <!-- UNGESPEICHERTER ENTWURF: sichtbar, sobald der Builder ein
           neues Template anlegt (workoutId === null). Nicht klickbar,
           weil noch kein Store-Eintrag existiert; „Save" macht ihn echt. -->
      <q-item
        v-if="draftTemplate"
        class="template-item-active template-item-draft"
      >
        <q-item-section>
          <q-item-label>
            {{ draftTemplate.name }}
          </q-item-label>

          <q-item-label caption>
            {{ $t('workoutBuilder.templates.videoCount', {
              count: draftTemplate.playlist.length
            }) }}
            · {{ $t('workoutBuilder.templates.unsaved') }}
          </q-item-label>
        </q-item-section>
      </q-item>
    </q-list>

    <div
      v-else
      class="text-caption text-grey q-mt-xs"
    >
      {{ $t('workoutBuilder.templates.empty') }}
    </div>
    </div>
  </q-card-section>

  <!-- SETTINGS DIALOG -->
  <q-dialog v-model="settingsDialogVisible">
    <q-card style="width: 560px; max-width: 92vw;">
      <q-card-section class="row items-center q-pb-sm">
        <div class="text-h6">
          {{ $t('workoutBuilder.templates.settingsTitle') }}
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
            :label="$t('workoutBuilder.templates.name')"
            class="col"
          />

          <q-btn
            color="primary"
            :label="$t('workoutBuilder.templates.save')"
            :disable="!canSave"
            @click="emit('save')"
          />

          <q-btn
            outline
            color="primary"
            :label="$t('workoutBuilder.templates.new')"
            @click="emit('new')"
          />
        </div>
      </q-card-section>

      <q-separator/>

      <q-card-section class="q-pt-sm">
        <div class="text-caption text-grey-7 q-mb-xs">
          {{ $t('workoutBuilder.templates.dragToReorder') }}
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
                {{ $t('workoutBuilder.templates.videoCount', {
                  count: template.playlist?.length ?? 0
                }) }}
              </div>
            </div>
          </div>
        </VueDraggable>

        <div
          v-if="!storeWorkouts.workouts.length"
          class="text-center text-grey q-py-md"
        >
          {{ $t('workoutBuilder.templates.empty') }}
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
import {useQuasar} from 'quasar'
import {i18n} from '@/boot/i18n'
import {VueDraggable, vDraggable} from 'vue-draggable-plus'

import ShareDialog from '@/components/share/ShareDialog.vue'
import {buildWorkoutSharePayload} from '@/services/workout/workoutShare'
import {useStoreWorkoutBuilder} from '@/stores/workout/storeWorkoutBuilder'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'
import {useStoreConfig} from '@/stores/storeConfig'
import {normalizeTrackingPeriod} from '@/stores/workout/storeWorkoutStatistics'
// endregion

// region CONSTANTS
// Nur Werte; Labels/Hinweise kommen aus `workoutBuilder.templates.periods.*`.
const trackingOptions = [
  {value: 'session'},
  {value: 'daily'},
  {value: 'weekly'}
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
const storeConfig = useStoreConfig()

const $q = useQuasar()
const t = i18n.global.t

const settingsDialogVisible = ref(false)
// Entsperrt = Playlist-Funktionen der Template-Liste: Drag-Handle,
// Duplicate/Delete und der Check-reset-Select am Eintrag.
const unlocked = ref(false)

// Templates-Section: Zustand persistiert (hgc-config, nur pro Gerät),
// Default aufgeklappt.
const expanded = computed({
  get: () => storeConfig.settings.workoutTemplatesExpanded !== false,
  set: value => {
    storeConfig.settings.workoutTemplatesExpanded = Boolean(value)
  }
})

// Welcher Check-reset-Chip gerade sein Menü offen hat (für den Chevron).
const periodMenuId = ref(null)

/**
 * Sortable-Optionen der Template-Liste. Gesperrt = deaktiviert; das
 * Handle sitzt am Drag-Icon der Zeile. `draggable` schließt die
 * Entwurfszeile aus, damit deren Index nicht in die Sortierung zählt.
 */
const templateDragOptions = computed(() => ({
  handle: '.template-drag',
  draggable: '.template-row',
  animation: 150,
  disabled: !unlocked.value,
  onEnd: () => {
    storeWorkouts.saveStore()
  }
}))

// Inline-Umbenennen in der Liste (nur entsperrt).
const renamingId = ref(null)
const renameValue = ref('')

function startRename(template) {
  if (!template?.id) {
    return
  }

  renamingId.value = template.id
  renameValue.value = template.name ?? ''
}

/** Lock toggeln; beim Sperren wird ein offenes Umbenennen verworfen. */
function toggleUnlocked() {
  unlocked.value = !unlocked.value

  if (!unlocked.value) {
    cancelRename()
  }
}

function cancelRename() {
  renamingId.value = null
  renameValue.value = ''
}

/**
 * Das klickbare `q-item` ruft auf Space (keydown) `stopAndPrevent()` auf
 * und löst auf Enter/Space (keyup) einen Zeilen-Klick aus. Im
 * Umbenennen-Feld muss beides am Input enden, sonst verschluckt das
 * QItem das Leerzeichen und startet stattdessen das Template.
 */
function stopRenameKeys(event) {
  event.stopPropagation()
}

/**
 * Übernimmt den neuen Namen direkt ins Template. Ist es das aktive
 * Template, zieht der Builder mit — der Snapshot bekommt den neuen
 * Namen als Basis, damit die Umbenennung nicht als ungespeicherte
 * Änderung gilt (die Playlist-Basis bleibt unangetastet).
 */
function commitRename(template) {
  if (!template?.id || renamingId.value !== template.id) {
    return
  }

  const name = String(renameValue.value ?? '').trim()

  cancelRename()

  if (!name || name === template.name) {
    return
  }

  storeWorkouts.updateWorkout({id: template.id, name})

  if (template.id === storeWorkoutBuilder.workoutId) {
    // Snapshot zuerst: `setWorkoutName()` stößt das Speichern an und
    // muss den neuen Namen bereits als Dirty-Basis mitnehmen.
    storeWorkoutBuilder.syncSnapshotName(name)
    storeWorkoutBuilder.setWorkoutName(name)
  }
}

function setPeriodMenu(templateId, open) {
  periodMenuId.value = open ? templateId : null
}

const shareDialogVisible = ref(false)
const sharePayload = ref(null)
const shareTitle = ref('')

/**
 * Templates shown in the list, already in the persisted order.
 */
const templates = computed(() => storeWorkouts.workouts)

// Aktives Template (für den eingeklappten Header).
const activeTemplate = computed(() =>
  templates.value.find(
    template => template.id === storeWorkoutBuilder.workoutId
  ) ?? null
)

/**
 * Ungespeicherter Entwurf: Solange der Builder keinem Template
 * zugeordnet ist (`workoutId === null`), existiert noch kein Eintrag in
 * `storeWorkouts`. Die Liste zeigt ihn trotzdem als letzte Zeile, damit
 * „+" sichtbar ein neues, leeres Template anlegt. Erst „Save" legt den
 * echten Store-Eintrag an; der Entwurf verschwindet dann von selbst.
 */
const draftTemplate = computed(() => {
  if (storeWorkoutBuilder.workoutId) {
    return null
  }

  return {
    name: storeWorkoutBuilder.workoutName?.trim()
      || t('workoutBuilder.templates.draft'),
    playlist: storeWorkoutBuilder.playlist ?? []
  }
})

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

/**
 * Löschen erst nach Rückfrage (Template ist danach weg).
 *
 * @param {Object} template
 */
function confirmDelete(template) {
  $q.dialog({
    title: t('workoutBuilder.templates.deleteTitle'),
    message: t('workoutBuilder.templates.deleteMessage', {
      name: template.name
    }),
    cancel: true,
    persistent: true,
    ok: {
      label: t('workoutBuilder.templates.deleteConfirm'),
      color: 'negative',
      flat: true
    }
  }).onOk(() => {
    emit('delete', template.id)
  })
}
// endregion
</script>

<style scoped lang="scss">
.template-list {
  border-radius: 4px;
}

.template-action-btn {
  width: 30px;
  min-width: 30px;
  height: 30px;
  min-height: 30px;
  padding: 0;
  border: 0 !important;
  box-shadow: none !important;
  border-radius: 50%;
}

// Header-Toggle: Chevron + Titel in einem Button, volle Breite.
.template-head-toggle {
  flex: 1 1 auto;
  min-width: 0;

  height: 36px;
  min-height: 36px;
  padding: 0 8px;

  border-radius: 6px;
}

.template-head-toggle :deep(.q-btn__content) {
  flex-wrap: nowrap;
  justify-content: flex-start;
  gap: 2px;

  min-width: 0;
}

.template-head-toggle:hover {
  background: color-mix(in srgb, currentColor 5%, transparent);
}

// Zugeklappt: Button füllt die Section randlos, ohne Radius.
.template-head-row--collapsed {
  margin-left: -16px;
  margin-right: -16px;
}

.template-head-row--collapsed .template-head-toggle {
  height: 40px;
  min-height: 40px;
  padding-left: 16px;
  padding-right: 16px;

  border-radius: 0;
}

// Header-Buttons im ausgeklappten Zustand: gleiche Höhe wie der Chevron,
// damit die Zeile (und damit der Titel) in beiden Zuständen identisch sitzt.
.template-head-btn {
  width: 36px !important;
  min-width: 36px !important;
  height: 36px !important;
  min-height: 36px !important;
  padding: 0 !important;

  border: 0 !important;
  border-radius: 6px !important;
}

.template-active-name {
  flex: 0 1 auto;
  min-width: 0;
  overflow: hidden;

  white-space: nowrap;
  text-overflow: ellipsis;

  opacity: 0.7;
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

// Select-Badge im Edit-Mode: sieht aus wie das Badge, öffnet beim Klick
// direkt die Check-reset-Modi.
.template-period-select {
  min-width: 0 !important;
  min-height: 0 !important;
  height: auto;

  padding: 1px 5px !important;

  border: 1px solid color-mix(in srgb, var(--q-secondary) 60%, transparent);
  border-radius: 10px;

  color: var(--q-secondary);

  font-size: 8px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  vertical-align: 1px;
}

// `.toolbar-btn` setzt `border: 0 !important` – für den Badge-Look muss die
// Outline hier bewusst gewinnen.
.template-period-select.toolbar-btn {
  border: 1px solid color-mix(in srgb, var(--q-secondary) 60%, transparent) !important;
}

.template-period-select.toolbar-btn:hover {
  border-color: var(--q-secondary) !important;
}

.template-period-select__label {
  white-space: nowrap;
}

.template-period-select__chevron {
  font-size: 12px;
  margin-left: 1px;
  transition: transform 0.2s ease;
}

.template-period-select__chevron--open {
  transform: rotate(180deg);
}

// Quasars Button-Innenleben liegt außerhalb des Scopes.
.template-period-select :deep(.q-btn__content) {
  line-height: 1;
}

.template-item-active {
  border-left: 3px solid var(--q-primary);
}

// Titelzeile: Name + kleines Umbenennen-Icon direkt daneben.
.template-title-row {
  display: flex;
  align-items: center;
  gap: 4px;
  min-width: 0;
}

.template-title-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

// Bewusst etwas kleiner als die Titelzeile (~21 px).
.template-rename-btn {
  flex: 0 0 auto;
  width: 20px !important;
  min-width: 20px !important;
  height: 20px !important;
  min-height: 20px !important;
  padding: 0 !important;
  border-radius: 50%;

  :deep(.q-icon) {
    font-size: 14px;
  }
}

// Beim Umbenennen ersetzt ein kompaktes Input den Titel.
.template-rename-input {
  flex: 1 1 auto;
  min-width: 0;

  :deep(.q-field__control) {
    height: 22px;
    min-height: 22px;
  }

  :deep(.q-field__native) {
    padding: 0;
    font-size: 14px;
  }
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
