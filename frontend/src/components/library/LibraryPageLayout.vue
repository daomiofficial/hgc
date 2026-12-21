<template>
  <div
    class="library-layout"
    :class="layoutClasses"
    :style="layoutStyle"
  >
    <aside
      v-if="showTree"
      class="library-layout__tree"
    >
      <LibraryTreeWrapper
        :model-value="modelValue"
        :expanded="expanded"
        :sections="sections"
        :section="section"
        :hint="treeHint"
        :tree-add-label="treeAddLabel"
        :status-kind="treeStatusKind"
        :status-label="treeStatusLabel"
        @update:model-value="value => emit('update:modelValue', value)"
        @update:expanded="value => emit('update:expanded', value)"
        @update:section="value => emit('update:section', value)"
        @add="emit('tree-add')"
      >
        <template
          v-if="$slots['tree-add-menu']"
          #tree-add-menu
        >
          <slot name="tree-add-menu" />
        </template>

        <template #footer="slotProps">
          <slot
            name="tree-footer"
            v-bind="slotProps"
          />
        </template>

        <template
          v-if="$slots['tree-status']"
          #status
        >
          <slot name="tree-status" />
        </template>

        <template
          v-if="$slots['node-action']"
          #node-action="slotProps"
        >
          <slot
            name="node-action"
            v-bind="slotProps"
          />
        </template>
      </LibraryTreeWrapper>
    </aside>

    <slot
      v-if="showTree"
      name="resizer"
    />

    <section class="library-layout__main">
      <slot/>
    </section>
  </div>
</template>

<script setup>
import {computed} from 'vue'

import LibraryTreeWrapper from '@/components/library/LibraryTreeWrapper.vue'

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
  showTree: {
    type: Boolean,
    default: true
  },
  treeWidth: {
    type: [String, Number],
    default: '220px'
  },
  resizable: {
    type: Boolean,
    default: false
  },
  stackOnMobile: {
    type: Boolean,
    default: false
  },
  treeBorder: {
    type: Boolean,
    default: true
  },
  gap: {
    type: [String, Number],
    default: 12
  },
  treeMaxHeight: {
    type: String,
    default: '50vh'
  },
  treePadding: {
    type: String,
    default: '4px 0'
  },
  treeHint: {
    type: String,
    default: ''
  },
  // Label/Tooltip für den „+“-Button in der Baum-Kopfzeile (leer = aus).
  treeAddLabel: {
    type: String,
    default: ''
  },
  // Ordner-Status (Name + Anzahl) rechts neben dem lokalen Wurzel-Knoten.
  treeStatusKind: {
    type: String,
    default: ''
  },
  treeStatusLabel: {
    type: String,
    default: ''
  }
})

const emit = defineEmits([
  'update:modelValue',
  'update:expanded',
  'update:section',
  'tree-add'
])

function cssLength(value) {
  return typeof value === 'number' ? `${value}px` : String(value)
}

const layoutClasses = computed(() => ({
  'library-layout--no-tree': !props.showTree,
  'library-layout--resizable': props.resizable && props.showTree,
  'library-layout--stack-mobile': props.stackOnMobile,
  'library-layout--tree-border': props.treeBorder
}))

const layoutStyle = computed(() => ({
  '--library-tree-width': cssLength(props.treeWidth),
  '--library-gap': cssLength(props.gap),
  '--library-tree-max-height': props.treeMaxHeight,
  '--library-tree-padding': props.treePadding
}))
</script>

<style scoped>
.library-layout {
  display: grid;
  grid-template-columns: var(--library-tree-width, 220px) minmax(0, 1fr);
  gap: var(--library-gap, 12px);
  align-items: start;
  min-height: 0;
}

.library-layout--no-tree {
  grid-template-columns: minmax(0, 1fr);
}

.library-layout--resizable {
  grid-template-columns: var(--library-tree-width, 220px) 9px minmax(0, 1fr);
  gap: 0;
  align-items: stretch;
}

.library-layout__tree {
  box-sizing: border-box;
  min-width: 0;
  max-height: var(--library-tree-max-height, 50vh);
  padding: var(--library-tree-padding, 4px 0);
  overflow-y: auto;
}

.library-layout--tree-border .library-layout__tree {
  border-right: 1px solid rgba(0, 0, 0, 0.10);
}

:global(body.body--dark) .library-layout--tree-border .library-layout__tree {
  border-color: rgba(255, 255, 255, 0.12);
}

/* Main ist in jeder Breite Flex-Spalte: Die LibraryListWrapper-Liste (und der
   Track-/Playlist-Scroll in Musik) füllt so die feste Section-Höhe und scrollt
   intern; ohne --resizable (unter 1024 px/mobil) wuchs sie sonst aus dem
   overflow:hidden-Bereich heraus und wurde geclippt. Scroll-Chaining am Rand
   bleibt nativ (Rest scrollt die Seite). */
.library-layout__main {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

@media (max-width: 700px) {
  .library-layout--stack-mobile {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--library-gap, 12px);
  }

  .library-layout--stack-mobile .library-layout__tree {
    max-height: 240px;
  }

  .library-layout--stack-mobile.library-layout--tree-border .library-layout__tree {
    border-right: 0;
  }
}
</style>

