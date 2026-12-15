<template>
  <div class="library-tree">
    <BtnTabs
      v-if="sections.length > 1"
      v-model="sectionModel"
      :options="sectionOptions"
      spread
      class="library-tree__tabs"
    />

    <MediaFileTree
      :model-value="modelValue"
      :expanded="expanded"
      :nodes="currentNodes"
      @update:model-value="value => emit('update:modelValue', value)"
      @update:expanded="value => emit('update:expanded', value)"
    >
      <template
        v-if="$slots['node-action']"
        #node-action="slotProps"
      >
        <slot
          name="node-action"
          v-bind="slotProps"
        />
      </template>
    </MediaFileTree>

    <div
      v-if="activeHint"
      class="library-tree__hint"
    >
      {{ activeHint }}
    </div>

    <slot
      name="footer"
      :section="activeSection"
    />
  </div>
</template>

<script setup>
import {computed, watch} from 'vue'

import BtnTabs from '@/components/button/BtnTabs.vue'
import MediaFileTree from '@/components/files/MediaFileTree.vue'
import {treeContainsNode} from '@/utils/libraryTreeSections'

const props = defineProps({
  modelValue: {
    type: [String, Array],
    default: ''
  },
  expanded: {
    type: [String, Array],
    default: () => []
  },
  sections: {
    type: Array,
    default: () => []
  },
  section: {
    type: String,
    default: ''
  },
  hint: {
    type: String,
    default: ''
  }
})

const emit = defineEmits([
  'update:modelValue',
  'update:expanded',
  'update:section'
])

const selectionMemory = new Map()

const sectionOptions = computed(() =>
  props.sections.map(section => ({
    label: section.label,
    value: section.id
  }))
)

const activeSectionId = computed(() => {
  const requested = props.section

  if (props.sections.some(section => section.id === requested)) {
    return requested
  }

  return props.sections[0]?.id || ''
})

const activeSection = computed(
  () => props.sections.find(section => section.id === activeSectionId.value) ||
    props.sections[0] ||
    null
)

const currentNodes = computed(() => activeSection.value?.nodes || [])

const activeHint = computed(
  () => activeSection.value?.hint || props.hint || ''
)

const sectionModel = computed({
  get: () => activeSectionId.value,
  set: nextId => selectSection(nextId)
})

function selectSection(nextId) {
  const previousId = activeSectionId.value

  if (!nextId || nextId === previousId) {
    return
  }

  const nextSection = props.sections.find(section => section.id === nextId)

  if (!nextSection) {
    return
  }

  const currentSelection = props.modelValue

  if (previousId && typeof currentSelection === 'string' && currentSelection) {
    selectionMemory.set(previousId, currentSelection)
  }

  emit('update:section', nextId)

  const remembered = selectionMemory.get(nextId)
  const candidates = [remembered, currentSelection]
  const targetSelection = candidates.find(candidate =>
    candidate && treeContainsNode(nextSection.nodes, candidate)
  ) || nextSection.nodes[0]?.id || ''

  emit('update:modelValue', targetSelection)

  const rootId = nextSection.nodes[0]?.id

  if (
    rootId &&
    Array.isArray(props.expanded) &&
    !props.expanded.includes(rootId)
  ) {
    emit('update:expanded', [...props.expanded, rootId])
  }
}

watch(
  () => props.modelValue,
  value => {
    if (
      activeSectionId.value &&
      typeof value === 'string' &&
      value &&
      treeContainsNode(currentNodes.value, value)
    ) {
      selectionMemory.set(activeSectionId.value, value)
    }
  }
)
</script>

<style scoped>
.library-tree {
  min-width: 0;
}

.library-tree__tabs {
  margin: 0 6px 6px;
}

/* Tabs in der Größe der bisherigen Bibliotheks-Schalter (36 px / 14 px). */
.library-tree__tabs :deep(.q-btn) {
  min-height: 36px;
  height: 36px;
  font-size: 14px;
}

.library-tree__hint {
  padding: 2px 0 0 24px;
  font-size: 0.72rem;
  color: #9e9e9e;
}
</style>
