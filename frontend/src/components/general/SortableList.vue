<template>
  <div class="sortable-list">
    <div
      v-if="showLock || headerLabel || $slots['header-actions']"
      class="sortable-list__header"
    >
      <div
        v-if="headerLabel"
        class="sortable-list__header-label"
      >
        {{ headerLabel }}
      </div>

      <q-space/>

      <slot name="header-actions" :unlocked="unlocked"/>

      <SortableLockButton
        v-if="showLock"
        :model-value="unlocked"
        :lock-label="lockLabel"
        :unlock-label="unlockLabel"
        @update:model-value="emit('update:unlocked', $event)"
      />
    </div>

    <VueDraggable
      ref="itemsEl"
      :model-value="modelValue"
      class="sortable-list__items"
      :class="{
        'sortable-list__items--separated': separators,
        'sortable-list__items--dropzone': dragGroup && !modelValue.length,
        'sortable-list__items--scroll-fade': scrollFadeActive
      }"
      handle=".sortable-list__drag"
      draggable=".sortable-list__row"
      :disabled="!unlocked"
      :animation="150"
      :group="dragGroup || undefined"
      :item-key="itemKey"
      :style="listStyle"
      @scroll="updateScrollFade"
      @update:model-value="emit('update:modelValue', $event)"
    >
      <div
        v-for="(item, index) in modelValue"
        :key="item[itemKey]"
        class="sortable-list__row"
      >
        <q-item
          class="sortable-list__item"
          :class="{'sortable-list__item--bordered': bordered}"
          :dense="dense"
        >
          <q-item-section
            v-if="unlocked"
            side
            class="sortable-list__drag"
          >
            <q-icon name="mdi-drag-vertical" size="18px"/>
          </q-item-section>

          <slot
            name="item"
            :item="item"
            :index="index"
          >
            <q-item-section>
              <q-item-label lines="1">
                {{ item[itemLabel] }}
              </q-item-label>

              <q-item-label
                v-if="itemCaption && item[itemCaption]"
                caption
                lines="1"
              >
                {{ item[itemCaption] }}
              </q-item-label>
            </q-item-section>
          </slot>

          <q-item-section
            v-if="editable || $slots.actions || (deletable && unlocked)"
            side
          >
            <div class="row items-center no-wrap">
              <slot
                name="actions"
                :item="item"
                :index="index"
              />

              <q-btn
                v-if="editable"
                class="toolbar-btn"
                flat
                round
                dense
                icon="edit"
                :aria-label="editTooltip"
                @click.stop="emit('edit', item)"
              >
                <q-tooltip>{{ editTooltip }}</q-tooltip>
              </q-btn>

              <q-btn
                v-if="deletable && unlocked"
                class="toolbar-btn"
                :class="{
                  'sortable-list__delete--highlighted': highlightDelete
                }"
                flat
                round
                dense
                icon="delete"
                color="negative"
                :aria-label="deleteTooltip"
                @click.stop="requestDelete(item)"
              >
                <q-tooltip>{{ deleteTooltip }}</q-tooltip>
              </q-btn>
            </div>
          </q-item-section>
        </q-item>

        <slot
          name="below"
          :item="item"
          :index="index"
        />
      </div>

      <slot
        v-if="!modelValue.length"
        name="empty"
      >
        <div class="sortable-list__empty text-caption text-grey-6">
          {{ emptyText }}
        </div>
      </slot>
    </VueDraggable>

    <ConfirmDeleteDialog
      v-model="deleteDialogOpen"
      :title="deleteDialogTitle"
      :message="deleteDialogMessageResolved"
      @confirm="handleConfirmDelete"
    />
  </div>
</template>

<script setup>
import {computed, nextTick, onMounted, ref, watch} from 'vue'
import {VueDraggable} from 'vue-draggable-plus'

import ConfirmDeleteDialog from '@/components/general/ConfirmDeleteDialog.vue'
import SortableLockButton from '@/components/general/SortableLockButton.vue'

/**
 * Wiederverwendbare, sperrbare Drag-and-drop-Liste.
 *
 * Default-Modus (Todo/Standardliste): Lock-Button oberhalb der Liste
 * (`showLock`, `v-model:unlocked`), Titel links, Edit rechts; Delete
 * erscheint nur entsperrt und öffnet standardmäßig den Bestätigungsdialog
 * (`confirmDelete`). Bestehende Sonderfälle können `show-lock` bzw.
 * `confirm-delete` auf `false` setzen und den Dialog selbst übernehmen.
 *
 * Slots:
 * - `item`    Inhalt der Zeile (scoped: item, index)
 * - `actions` zusätzliche Buttons vor Stift/Delete (scoped: item, index)
 * - `header-actions` Buttons links neben dem Lock-Button
 * - `below`   Inhalt unter der Zeile, z. B. eine Vorschau (scoped)
 * - `empty`   Leerzustand
 */
const props = defineProps({
  modelValue: {
    type: Array,
    default: () => []
  },
  itemKey: {
    type: String,
    default: 'id'
  },
  // Gemeinsame SortableJS-Gruppe: erlaubt Drag-and-drop zwischen mehreren
  // Listen (z. B. die drei Questline-Bereiche).
  dragGroup: {
    type: [String, Object],
    default: null
  },
  // Nur für die Default-Darstellung ohne `item`-Slot.
  itemLabel: {
    type: String,
    default: 'title'
  },
  itemCaption: {
    type: String,
    default: ''
  },
  unlocked: {
    type: Boolean,
    default: false
  },
  // Lock-Button oberhalb der Liste anzeigen (v-model:unlocked).
  showLock: {
    type: Boolean,
    default: true
  },
  headerLabel: {
    type: String,
    default: ''
  },
  lockLabel: {
    type: String,
    default: 'Reihenfolge sperren'
  },
  unlockLabel: {
    type: String,
    default: 'Reihenfolge entsperren'
  },
  // Bestätigungsdialog vor dem Delete-Event.
  confirmDelete: {
    type: Boolean,
    default: true
  },
  deleteDialogTitle: {
    type: String,
    default: 'Eintrag löschen'
  },
  deleteDialogMessage: {
    type: String,
    default: ''
  },
  dense: {
    type: Boolean,
    default: true
  },
  // Rahmen pro Eintrag (z. B. Karten-Listen im Editor).
  bordered: {
    type: Boolean,
    default: false
  },
  // Trennlinien zwischen Einträgen (z. B. lange Seitenlisten).
  separators: {
    type: Boolean,
    default: false
  },
  maxHeight: {
    type: String,
    default: ''
  },
  editable: {
    type: Boolean,
    default: true
  },
  deletable: {
    type: Boolean,
    default: true
  },
  // Hebt den (nur entsperrten) Delete-Button farblich hervor.
  highlightDelete: {
    type: Boolean,
    default: false
  },
  editTooltip: {
    type: String,
    default: 'Bearbeiten'
  },
  deleteTooltip: {
    type: String,
    default: 'Löschen'
  },
  emptyText: {
    type: String,
    default: ''
  }
})

const emit = defineEmits([
  'update:modelValue',
  'update:unlocked',
  'edit',
  'delete'
])

const deleteDialogOpen = ref(false)
const itemToDelete = ref(null)
let skipDeleteConfirm = false

/*
 * Scroll-Fade: blendet die untere Kante nur aus, solange es weiter unten
 * noch Inhalt gibt. Gilt für Listen mit `max-height` (intern scrollend).
 */
const itemsEl = ref(null)
const scrollFadeActive = ref(false)

function resolveItemsElement() {
  const instance = itemsEl.value

  return instance?.$el ?? instance ?? null
}

function updateScrollFade() {
  if (!props.maxHeight) {
    scrollFadeActive.value = false

    return
  }

  const el = resolveItemsElement()

  if (!el) {
    return
  }

  scrollFadeActive.value = el.scrollHeight - el.scrollTop - el.clientHeight > 2
}

onMounted(() => nextTick(updateScrollFade))

watch(
  () => [props.maxHeight, props.modelValue.length],
  () => nextTick(updateScrollFade)
)

const deleteDialogMessageResolved = computed(() => {
  if (props.deleteDialogMessage) {
    return props.deleteDialogMessage
  }

  const item = itemToDelete.value

  if (!item) {
    return ''
  }

  const label = String(item[props.itemLabel] || '').trim()

  return label
    ? `Soll „${label}“ wirklich gelöscht werden?`
    : 'Soll dieser Eintrag wirklich gelöscht werden?'
})

function requestDelete(item) {
  if (!props.confirmDelete || skipDeleteConfirm) {
    emit('delete', item)

    return
  }

  itemToDelete.value = item
  deleteDialogOpen.value = true
}

function handleConfirmDelete(dontAsk = false) {
  skipDeleteConfirm = Boolean(dontAsk)

  const item = itemToDelete.value

  itemToDelete.value = null
  deleteDialogOpen.value = false

  if (item) {
    emit('delete', item)
  }
}

const listStyle = computed(() => {
  if (!props.maxHeight) {
    return null
  }

  return {
    maxHeight: props.maxHeight,
    overflowY: 'auto'
  }
})
</script>

<style scoped>
.sortable-list__header {
  display: flex;
  align-items: center;
  gap: 8px;

  min-height: 32px;
  padding: 0 4px 2px;
}

.sortable-list__header-label {
  font-size: 12px;
  opacity: 0.65;
}

.sortable-list__items {
  display: flex;
  flex-direction: column;
  gap: 4px;

  border: 1px solid rgba(128, 128, 128, 0.28);
  border-radius: 8px;

  overflow: hidden;
}

.sortable-list__items--separated {
  gap: 0;
}

.sortable-list__items--dropzone {
  min-height: 56px;
  padding: 8px;

  border: 1px dashed rgba(128, 128, 128, 0.35);
  border-radius: 8px;
}

/* Unterer Weichzeichner, solange die Liste weiter scrollen kann. */
.sortable-list__items--scroll-fade {
  -webkit-mask-image: linear-gradient(
    to bottom,
    #000 calc(100% - 28px),
    transparent
  );
  mask-image: linear-gradient(
    to bottom,
    #000 calc(100% - 28px),
    transparent
  );
}

.sortable-list__items--separated .sortable-list__row
  + .sortable-list__row {
  border-top: 1px solid rgba(128, 128, 128, 0.28);
}

.sortable-list__item--bordered {
  border: 1px solid rgba(128, 128, 128, 0.28);
  border-radius: 8px;

  padding: 2px 4px;
}

.sortable-list__drag {
  cursor: grab;
  opacity: 0.6;
}

.sortable-list__drag:active {
  cursor: grabbing;
}

.sortable-list__delete--highlighted {
  background: rgba(244, 67, 54, 0.14);
}

.sortable-list__empty {
  padding: 4px 0;
}
</style>
