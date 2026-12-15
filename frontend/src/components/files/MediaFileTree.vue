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
          v-if="node.count !== undefined"
          class="media-file-tree__count"
        >
          ({{ node.count }})
        </span>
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

.media-file-tree__tree :deep(.q-tree__node-header-content) {
  align-items: center;
  min-width: 0;
  flex-wrap: nowrap;
  white-space: nowrap;
}

.media-file-tree__label {
  overflow: hidden;

  text-overflow: ellipsis;
  white-space: nowrap;
}

.media-file-tree__count {
  margin-left: 4px;

  font-size: 10px;

  opacity: 0.55;
}
</style>
