<template>
  <div class="sortable-list">
    <VueDraggable
      v-if="modelValue.length"
      :model-value="modelValue"
      class="sortable-list__items"
      :class="{'sortable-list__items--separated': separators}"
      handle=".sortable-list__drag"
      :disabled="!unlocked"
      :animation="150"
      :item-key="itemKey"
      :style="listStyle"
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
                @click.stop="emit('delete', item)"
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
    </VueDraggable>

    <slot
      v-else
      name="empty"
    >
      <div class="sortable-list__empty text-caption text-grey-6">
        {{ emptyText }}
      </div>
    </slot>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {VueDraggable} from 'vue-draggable-plus'

/**
 * Wiederverwendbare, sperrbare Drag-and-drop-Liste.
 *
 * Der Lock-Zustand kommt von außen (`unlocked`, z. B. per
 * `SortableLockButton`); bei gesperrter Liste sind Drag-Handle und
 * Delete-Button unsichtbar. Bearbeiten bleibt immer sichtbar.
 *
 * Slots:
 * - `item`    Inhalt der Zeile (scoped: item, index)
 * - `actions` zusätzliche Buttons vor Stift/Delete (scoped: item, index)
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
  dense: {
    type: Boolean,
    default: false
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
  'edit',
  'delete'
])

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
.sortable-list__items {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.sortable-list__items--separated {
  gap: 0;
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
