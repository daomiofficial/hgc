<template>
  <aside class="media-file-tree">
    <q-tree
      v-model:selected="selectedModel"
      v-model:expanded="expandedModel"
      :nodes="nodes"
      node-key="id"
      label-key="label"
      children-key="children"
      dense
      no-connectors
      no-selection-unset
      class="media-file-tree__tree"
    >
      <template #default-header="{ node }">
        <span class="media-file-tree__label">{{ node.label }}</span>
        <span
          v-if="node.badge"
          class="media-file-tree__badge"
          :class="{'media-file-tree__badge--new': String(node.badge).toLowerCase() === 'new'}"
        >
          {{ node.badge }}
        </span>
        <span
          v-if="node.count !== undefined"
          class="media-file-tree__count"
        >
          ({{ node.count }})
        </span>
        <button
          v-if="statusLabel && node.id === statusNodeId"
          type="button"
          class="toolbar-btn media-file-tree__status"
          :aria-label="statusLabel"
          :title="statusLabel"
          @click.stop="openOfflineFiles"
        >
          <q-icon
            name="mdi-folder-open-outline"
            size="12px"
            class="media-file-tree__status-icon"
          />
          <span class="media-file-tree__status-text">{{ statusLabel }}</span>
        </button>
        <slot
          name="node-action"
          :node="node"
        />
      </template>
    </q-tree>
  </aside>
</template>

<script setup>
import {computed} from 'vue'

import {useStoreUiSurfaces} from '@/stores/storeUiSurfaces'

const props = defineProps({
  modelValue: {
    type: [String, Array],
    default: ''
  },
  expanded: {
    type: [String, Array],
    default: () => []
  },
  nodes: {
    type: Array,
    default: () => []
  },
  // Ordner-Status (Name + Titelanzahl), klein rechts neben dem lokalen Wurzel-Knoten.
  statusNodeId: {
    type: String,
    default: 'local'
  },
  // Offline-Dialog: welche Ordner-Sektion automatisch geöffnet werden soll
  // (Library-Tree-Klick: 'music' | 'video' | 'backup').
  statusKind: {
    type: String,
    default: ''
  },
  statusLabel: {
    type: String,
    default: ''
  }
})

const emit = defineEmits([
  'update:modelValue',
  'update:expanded'
])

const selectedModel = computed({
  get: () => props.modelValue,
  set: value => emit('update:modelValue', value)
})

const expandedModel = computed({
  get: () => props.expanded,
  set: value => emit('update:expanded', value)
})

// Klick auf den Ordner-Namen öffnet den „Offline-Dateien“-Dialog.
const uiSurfaces = useStoreUiSurfaces()

function openOfflineFiles() {
  uiSurfaces.openOfflineDialog(props.statusKind)
}
</script>

<style scoped lang="scss">
.media-file-tree {
  display: flex;
  flex-direction: column;
  gap: 6px;

  min-height: 0;
  padding: 4px 0;
}

.media-file-tree__tree {
  overflow-y: auto;

  font-size: 12px;
}

/*
 * Aktiver Baum-Eintrag = der rechts geöffnete Bereich. Quasars Default
 * färbt ihn grau (#9e9e9e); wir heben ihn stattdessen in der Primary-Farbe
 * hervor (Light/Dark über die Theme-Variable).
 */
.media-file-tree__tree :deep(.q-tree__node--selected .q-tree__node-header-content) {
  color: var(--q-primary);
}

.media-file-tree__tree :deep(.q-tree__node-header-content) {
  align-items: center;
  min-width: 0;
  /* Volle Zeilenbreite, damit der Status rechts außen sitzen kann. */
  width: 100%;
  flex-wrap: nowrap;
  white-space: nowrap;
}

.media-file-tree__label {
  /* Der linke Knotenname dominiert – er wird nicht zusammengedrückt. */
  flex: 0 0 auto;
  overflow: hidden;

  text-overflow: ellipsis;
  white-space: nowrap;
}

.media-file-tree__status {
  display: inline-flex;
  align-items: center;
  justify-content: flex-end;
  gap: 4px;

  /* Nur so breit wie der Ordnername, mind. 20 px; rechts außen angedockt. */
  flex: 0 1 auto;
  min-width: 20px;
  margin-left: auto;
  padding: 0;

  border: 0;
  background: none;
  font: inherit;
  font-size: 10px;
  color: #9e9e9e;
  text-align: right;
  cursor: pointer;
  overflow: hidden;
}

.media-file-tree__status:hover .media-file-tree__status-text {
  text-decoration: underline;
}

.media-file-tree__status-icon {
  flex: 0 0 auto;
  opacity: 0.8;
}

.media-file-tree__status-text {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.media-file-tree__badge {
  flex: 0 0 auto;
  margin-left: 4px;
  padding: 0 4px;
  border-radius: 6px;

  font-size: 9px;
  font-weight: 700;
  line-height: 14px;
  letter-spacing: 0.02em;
  text-transform: lowercase;
}

.media-file-tree__badge--new {
  color: var(--q-primary);
  border: 1px solid color-mix(in srgb, var(--q-primary) 55%, transparent);
  background: color-mix(in srgb, var(--q-primary) 12%, transparent);
  box-shadow: 0 0 6px color-mix(in srgb, var(--q-primary) 60%, transparent);
}

.media-file-tree__count {
  margin-left: 4px;

  font-size: 10px;

  opacity: 0.55;
}
</style>
