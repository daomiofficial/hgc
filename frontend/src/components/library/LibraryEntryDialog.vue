<!--
  LIBRARY ENTRY DIALOG

  Gemeinsamer Rahmen für Add/Edit-Dialoge der Bibliotheken (Video, Audio):
  DialogShell (540 px) mit Kopf/Close, View- und Edit-Modus.

  - Edit-Modus (`mode="add"` startet immer hier, `mode="edit"` erst nach
    „Bearbeiten“): YouTube-/URL-Zeile samt Mini-Preview/Status, Titelfeld,
    „Weitere Details“-Expansion (`specific`-Slot), fester Footer.
  - View-Modus (`mode="edit"` startet hier): dünne read-only Metadatenliste
    (`viewRows`), Zahnrad-Menü zum Ein-/Ausblenden pro Feld (hgc-config) und
    Stift pro bearbeitbarer Zeile (`edit-field`).
  - `dirty`/`saving` kommen aus dem Wrapper; X/ESC/Backdrop fragen bei
    ungespeicherten Änderungen nach (`ConfirmDialog`). „Abbrechen“ im Edit
    kehrt zur Ansicht zurück.

  Fachlogik (Validierung, Speichern, Formular, View-Rows) bleibt in den
  Bibliotheks-Wrappern.
-->
<template>
  <DialogShell
    :model-value="modelValue"
    :width="540"
    :persistent="saving"
    aria-labelledby="library-entry-dialog-title"
    @update:model-value="handleShellOpen"
  >
    <q-card-section class="library-entry-dialog__head row items-center no-wrap">
      <div
        id="library-entry-dialog-title"
        ref="headingRef"
        class="library-entry-dialog__title text-subtitle1 text-weight-bold"
        role="heading"
        aria-level="2"
        tabindex="-1"
      >
        {{ heading }}
      </div>

      <q-space />

      <BtnWrapper
        v-if="showFieldsMenu"
        class="library-entry-dialog__header-btn"
        icon="mdi-cog-outline"
        :size="32"
        icon-size="18px"
        :aria-label="$t('libraryEntryDialog.fieldsMenu')"
        @click.stop="fieldsMenuOpen = !fieldsMenuOpen"
      >
        <q-tooltip>{{ $t('libraryEntryDialog.fieldsMenu') }}</q-tooltip>

        <QMenuWrapper
          v-model="fieldsMenuOpen"
          no-parent-event
          anchor="bottom right"
          self="top right"
          :show-header="false"
        >
          <q-list
            dense
            class="library-entry-dialog__fields-menu"
          >
            <q-item
              v-for="field in fieldOptions"
              :key="field.key"
              dense
            >
              <q-item-section>
                <q-checkbox
                  :model-value="isFieldVisible(field.key)"
                  :label="field.label"
                  dense
                  color="primary"
                  @update:model-value="value => setFieldVisible(field.key, value === true)"
                />
              </q-item-section>
            </q-item>
          </q-list>
        </QMenuWrapper>
      </BtnWrapper>

      <BtnWrapper
        icon="mdi-close"
        :size="32"
        icon-size="18px"
        :aria-label="$t('global.label.close')"
        :disable="saving"
        @click="requestClose"
      >
        <q-tooltip>{{ $t('global.label.close') }}</q-tooltip>
      </BtnWrapper>
    </q-card-section>

    <q-separator />

    <q-card-section
      class="library-entry-dialog__body"
      :class="{'library-entry-dialog__body--view': uiMode === 'view'}"
      @keydown.enter="handleEnter"
    >
      <template v-if="uiMode === 'view'">
        <div class="library-entry-dialog__view-head row items-center no-wrap">
          <div class="library-entry-dialog__thumb">
            <img
              v-if="previewUrl"
              :src="previewUrl"
              :alt="previewAlt"
            >
            <q-icon
              v-else
              :name="viewThumbIcon"
              size="22px"
              class="library-entry-dialog__thumb-placeholder"
            />
          </div>

          <div class="library-entry-dialog__view-title-wrap">
            <div class="library-entry-dialog__view-title text-subtitle1 text-weight-bold">
              {{ viewTitle || name }}
            </div>

            <div
              v-if="viewBadges?.length"
              class="library-entry-dialog__view-badges row items-center q-gutter-xs"
            >
              <q-badge
                v-for="badge in viewBadges"
                :key="badge.label"
                outline
                :color="badge.color || 'grey-6'"
                :label="badge.label"
              />
            </div>
          </div>
        </div>

        <LibraryEntryDetailsList
          v-if="visibleViewRows.length"
          :rows="visibleViewRows"
          @edit="key => emit('edit-field', key)"
        >
          <template
            v-if="$slots['value-rating']"
            #value-rating="slotProps"
          >
            <slot
              name="value-rating"
              v-bind="slotProps"
            />
          </template>

          <template
            v-if="$slots['value-tags']"
            #value-tags="slotProps"
          >
            <slot
              name="value-tags"
              v-bind="slotProps"
            />
          </template>
        </LibraryEntryDetailsList>

        <div
          v-else
          class="library-entry-dialog__empty text-caption text-grey-6"
        >
          {{ $t('libraryEntryDialog.noFieldsVisible') }}
        </div>
      </template>

      <template v-else>
        <div class="library-entry-dialog__url-row row items-center no-wrap">
          <div class="library-entry-dialog__thumb">
            <img
              v-if="previewUrl"
              :src="previewUrl"
              :alt="previewAlt"
            >
            <q-icon
              v-else
              name="mdi-youtube"
              size="22px"
              class="library-entry-dialog__thumb-placeholder"
            />
            <q-icon
              v-if="urlStatus === 'valid'"
              name="mdi-check-circle"
              size="13px"
              color="positive"
              class="library-entry-dialog__thumb-status"
            />
            <q-icon
              v-else-if="urlStatus === 'invalid'"
              name="mdi-close-circle"
              size="13px"
              color="negative"
              class="library-entry-dialog__thumb-status"
            />
          </div>

          <q-input
            ref="urlInputRef"
            :model-value="url"
            outlined
            dense
            clearable
            hide-bottom-space
            class="col"
            :label="urlLabel"
            :placeholder="urlPlaceholder"
            @update:model-value="value => emit('update:url', value ?? '')"
          >
            <template #prepend>
              <q-icon name="mdi-youtube" />
            </template>
          </q-input>

          <slot name="url-action" />
        </div>

        <slot name="url-hint" />

        <q-input
          :model-value="name"
          outlined
          dense
          hide-bottom-space
          :label="nameLabel"
          :maxlength="nameMaxlength || undefined"
          :error="Boolean(nameError)"
          :error-message="nameError"
          @update:model-value="value => emit('update:name', value ?? '')"
        />

        <q-expansion-item
          v-model="detailsOpen"
          dense
          class="library-entry-dialog__details"
          :label="detailsLabel"
        >
          <div class="library-entry-dialog__details-body">
            <slot name="specific" />
          </div>
        </q-expansion-item>
      </template>
    </q-card-section>

    <template #actions>
      <div
        v-if="uiMode === 'view'"
        class="library-entry-dialog__actions library-entry-dialog__actions--view"
      >
        <div class="library-entry-dialog__actions-buttons">
          <BtnWrapper
            class="library-entry-dialog__action"
            :label="$t('global.label.close')"
            @click="doClose"
          />

          <BtnWrapper
            ref="editBtnRef"
            class="library-entry-dialog__action library-entry-dialog__action--save"
            color="primary"
            background="var(--q-secondary)"
            foreground="var(--q-primary)"
            icon="mdi-pencil-outline"
            :label="$t('libraryEntryDialog.edit')"
            @click="startEdit"
          />
        </div>
      </div>

      <div
        v-else
        class="library-entry-dialog__actions"
      >
        <slot name="actions-leading" />

        <div
          v-if="!isAdd && !dirty && !saving"
          class="library-entry-dialog__hint text-caption text-grey-6"
        >
          {{ $t('libraryEntryDialog.noChanges') }}
        </div>

        <slot name="actions-hint" />

        <div class="library-entry-dialog__actions-buttons">
          <BtnWrapper
            class="library-entry-dialog__action"
            :label="$t('global.label.cancel')"
            :disable="saving"
            @click="cancelEdit"
          />

          <BtnWrapper
            class="library-entry-dialog__action library-entry-dialog__action--save"
            color="primary"
            background="var(--q-secondary)"
            foreground="var(--q-primary)"
            :label="$t('global.label.save')"
            :disable="saveBlocked"
            :loading="saving"
            @click="emit('save')"
          >
            <slot name="save-tooltip" />
          </BtnWrapper>
        </div>
      </div>
    </template>
  </DialogShell>

  <ConfirmDialog
    :visible="discardOpen"
    :title="$t('libraryEntryDialog.discardTitle')"
    :is-persistent="true"
    :close-label="$t('libraryEntryDialog.keepEditing')"
    :ok-label="$t('libraryEntryDialog.discard')"
    @update:visible="value => { if (!value) discardOpen = false }"
    @on-close-event="discardOpen = false"
    @on-ok-event="confirmDiscard"
  >
    {{ $t('libraryEntryDialog.discardMessage') }}
  </ConfirmDialog>
</template>

<script setup>
import {computed, nextTick, ref, watch} from 'vue'

import BtnWrapper from '@/components/button/BtnWrapper.vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'
import DialogShell from '@/components/dialog/DialogShell.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import LibraryEntryDetailsList from '@/components/library/LibraryEntryDetailsList.vue'
import {useStoreConfig} from '@/stores/storeConfig'
import {submitOnEnter} from '@/utils/enterSubmit'
import {isLibraryEntryFieldVisible} from '@/utils/libraryEntry'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  // 'add' startet im Edit-Modus, 'edit' im View-Modus.
  mode: {
    type: String,
    default: 'edit',
    validator: value => ['add', 'edit'].includes(value)
  },
  // Kopfzeile des Dialogs (z. B. "Video hinzufügen"/"Eintrag bearbeiten").
  heading: {
    type: String,
    default: ''
  },

  // URL-/YouTube-Feld oben (Model über v-model:url).
  url: {
    type: String,
    default: ''
  },
  urlLabel: {
    type: String,
    default: ''
  },
  urlPlaceholder: {
    type: String,
    default: ''
  },
  // 'valid' | 'invalid' | '' steuert das Status-Icon an der Mini-Preview.
  urlStatus: {
    type: String,
    default: '',
    validator: value => ['', 'valid', 'invalid'].includes(value)
  },
  previewUrl: {
    type: String,
    default: ''
  },
  previewAlt: {
    type: String,
    default: ''
  },

  // Haupt-Titelfeld (Model über v-model:name).
  name: {
    type: String,
    default: ''
  },
  nameLabel: {
    type: String,
    default: ''
  },
  nameMaxlength: {
    type: [Number, String],
    default: null
  },
  nameError: {
    type: String,
    default: ''
  },

  detailsLabel: {
    type: String,
    default: ''
  },

  // View-Modus: read-only Zeilen (alle Felder; leere werden ausgeblendet).
  viewRows: {
    type: Array,
    default: () => []
  },
  viewTitle: {
    type: String,
    default: ''
  },
  viewBadges: {
    type: Array,
    default: () => []
  },
  viewThumbIcon: {
    type: String,
    default: 'mdi-youtube'
  },

  // Wrapper-Zustand im Edit-Modus.
  dirty: {
    type: Boolean,
    default: false
  },
  saving: {
    type: Boolean,
    default: false
  },
  saveDisabled: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:modelValue',
  'update:url',
  'update:name',
  'save',
  'close',
  'cancel-edit',
  'edit-field'
])

const configStore = useStoreConfig()

const uiMode = ref('view')
const detailsOpen = ref(false)
const discardOpen = ref(false)
const fieldsMenuOpen = ref(false)
const headingRef = ref(null)
const editBtnRef = ref(null)
const urlInputRef = ref(null)

const isAdd = computed(() => props.mode === 'add')

const fieldVisibility = computed(
  () => configStore.settings.libraryEntryFieldVisibility || {}
)

const fieldOptions = computed(() => {
  const seen = new Set()
  const options = []

  for (const row of props.viewRows) {
    if (!row?.key || seen.has(row.key)) {
      continue
    }

    seen.add(row.key)
    options.push({key: row.key, label: row.label})
  }

  return options
})

const visibleViewRows = computed(
  () => props.viewRows.filter(row =>
    row &&
    !row.empty &&
    isLibraryEntryFieldVisible(fieldVisibility.value, row.key)
  )
)

const showFieldsMenu = computed(
  () => uiMode.value === 'view' && fieldOptions.value.length > 0
)

const saveBlocked = computed(
  () =>
    props.saving ||
    props.saveDisabled ||
    (!isAdd.value && !props.dirty)
)

watch(
  () => [props.modelValue, props.mode],
  ([open]) => {
    if (!open) {
      discardOpen.value = false
      fieldsMenuOpen.value = false
      return
    }

    uiMode.value = props.mode === 'add' ? 'edit' : 'view'
    detailsOpen.value = false
    fieldsMenuOpen.value = false
    discardOpen.value = false

    nextTick(() => {
      if (uiMode.value === 'edit') {
        focusEditField()
      } else {
        headingRef.value?.focus?.()
      }
    })
  },
  {immediate: true}
)

function isFieldVisible(key) {
  return isLibraryEntryFieldVisible(fieldVisibility.value, key)
}

function setFieldVisible(key, value) {
  configStore.settings.libraryEntryFieldVisibility = {
    ...(configStore.settings.libraryEntryFieldVisibility || {}),
    [key]: Boolean(value)
  }
  configStore.saveStore?.()
}

function focusEditField() {
  urlInputRef.value?.focus?.()
}

function handleShellOpen(value) {
  if (value) {
    emit('update:modelValue', true)
    return
  }

  requestClose()
}

function requestClose() {
  if (props.saving) {
    return
  }

  if (uiMode.value === 'edit' && props.dirty) {
    discardOpen.value = true
    return
  }

  doClose()
}

function doClose() {
  emit('update:modelValue', false)
  emit('close')
}

function confirmDiscard() {
  discardOpen.value = false
  doClose()
}

function startEdit() {
  uiMode.value = 'edit'
  // Aus der Ansicht kommt man meist wegen der Details – direkt aufklappen.
  detailsOpen.value = !isAdd.value
  fieldsMenuOpen.value = false

  nextTick(() => {
    focusEditField()
  })
}

function cancelEdit() {
  if (props.saving) {
    return
  }

  if (isAdd.value) {
    emit('cancel-edit')
    doClose()
    return
  }

  emit('cancel-edit')
  uiMode.value = 'view'
  detailsOpen.value = false
  fieldsMenuOpen.value = false

  nextTick(() => {
    editBtnRef.value?.$el?.focus?.()
  })
}

function handleEnter(event) {
  if (uiMode.value !== 'edit') {
    return
  }

  // Auch bei deaktiviertem Speichern an den Wrapper geben: der zeigt dann
  // den Validierungshinweis/Fokus statt still nichts zu tun.
  if (props.saving || (!isAdd.value && !props.dirty)) {
    return
  }

  submitOnEnter(event, () => emit('save'))
}
</script>

<style lang="scss">
/*
 * Gemeinsamer Eintrag-Dialog (Video/Audio): Dialogkarte als Flex-Spalte,
 * nur der mittlere Body scrollt, Header und Footer bleiben fest.
 */
.dialog-shell:has(.library-entry-dialog__body) {
  display: flex !important;
  flex-direction: column;
  max-height: min(90vh, 720px) !important;
  overflow: hidden !important;
}

.dialog-shell:has(.library-entry-dialog__body) > .q-separator,
.dialog-shell:has(.library-entry-dialog__body) > .dialog-shell__actions {
  flex: 0 0 auto;
}

.library-entry-dialog__head {
  flex: 0 0 auto;
  gap: 8px;
  padding: 8px 16px;
  min-height: 44px;
}

.library-entry-dialog__title {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  outline: none;
}

.library-entry-dialog__title:focus-visible {
  border-radius: 4px;
  box-shadow: 0 0 0 2px color-mix(in srgb, var(--q-primary) 55%, transparent);
}

.library-entry-dialog__header-btn {
  flex: 0 0 auto;
}

.library-entry-dialog__fields-menu {
  min-width: 230px;
  max-height: min(60vh, 340px);
  overflow-y: auto;
  padding: 4px 0;
}

.library-entry-dialog__fields-menu .q-item {
  min-height: 30px;
  padding: 0 12px;
}

.library-entry-dialog__fields-menu .q-checkbox__label {
  font-size: 13px;
}

.library-entry-dialog__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 8px;
  min-height: 0;
  max-height: max(160px, calc(90vh - 152px));
  padding: 12px 16px;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior: contain;
}

.library-entry-dialog__body--view {
  gap: 10px;
}

.library-entry-dialog__url-row {
  align-items: center;
  gap: 8px;
}

.library-entry-dialog__pair {
  gap: 8px;
}

.library-entry-dialog__thumb {
  position: relative;
  flex: 0 0 auto;
  width: 64px;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: 8px;
  background: #000;
}

.library-entry-dialog__thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.library-entry-dialog__thumb-placeholder {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  opacity: 0.7;
  color: currentColor;
}

.library-entry-dialog__thumb-status {
  position: absolute;
  right: 4px;
  bottom: 4px;
  padding: 1px;
  border-radius: 50%;
  background: var(--q-dark, #1d1d1d);
}

.library-entry-dialog__view-head {
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.library-entry-dialog__view-title-wrap {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.library-entry-dialog__view-title {
  line-height: 1.3;
  overflow-wrap: anywhere;
}

.library-entry-dialog__view-badges {
  flex-wrap: wrap;
}

.library-entry-dialog__empty {
  padding: 12px 0;
}

.library-entry-dialog__details-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px 0 4px;
}

.library-entry-dialog__actions {
  display: flex;
  flex: 1 1 auto;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 16px;
}

.library-entry-dialog__actions-buttons {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  margin-left: auto;
}

.library-entry-dialog__actions--view .library-entry-dialog__actions-buttons {
  flex: 1 1 auto;
  justify-content: space-between;
  margin-left: 0;
}

.library-entry-dialog__hint {
  flex: 1 1 140px;
  min-width: 0;
}

.library-entry-dialog__action {
  flex: 0 0 auto;
  min-width: 96px;
}

.library-entry-dialog__action .btn-wrapper__label {
  font-size: 13px;
}

.library-entry-dialog__action--save:hover {
  background: color-mix(in srgb, var(--q-secondary) 86%, currentColor) !important;
}

@media (max-width: 599px) {
  .library-entry-dialog__actions {
    padding: 8px 12px;
  }

  .library-entry-dialog__actions-buttons {
    flex: 1 1 100%;
  }

  .library-entry-dialog__action {
    flex: 1 1 0;
  }
}
</style>
