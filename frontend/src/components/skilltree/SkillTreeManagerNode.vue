<template>
  <div
    class="skill-tree-manager-node"
    :style="{'--skill-tree-manager-row-half': `${rowHalf}px`}"
  >
    <div
      ref="rowEl"
      class="skill-tree-manager__row"
      :class="{
        'skill-tree-manager__row--hidden': ctx.isHidden(node.id),
        'skill-tree-manager__row--active': node.id === ctx.activeTreeId,
        'skill-tree-manager__row--clickable': ctx.rowSelectEnabled,
        'skill-tree-manager__row--child': depth > 0
      }"
      :role="ctx.rowSelectEnabled ? 'button' : undefined"
      :tabindex="ctx.rowSelectEnabled ? 0 : undefined"
      :aria-label="ctx.rowSelectEnabled ? `${node.title} laden` : undefined"
      :style="ctx.recentHighlightStyle(node.id)"
      @click="ctx.handleRowClick(node.id)"
      @keydown.enter.prevent="ctx.handleRowClick(node.id)"
      @keydown.space.prevent="ctx.handleRowClick(node.id)"
    >
      <span
        v-if="ctx.dragUnlocked"
        class="skill-tree-manager__drag"
        @click.stop.prevent
      >
        <q-icon
          name="mdi-drag-vertical"
          size="16px"
        />
      </span>

      <q-btn
        v-if="showChevron"
        class="skill-tree-manager__chevron toolbar-btn no-drag"
        flat
        round
        dense
        :icon="expanded ? 'mdi-chevron-down' : 'mdi-chevron-right'"
        :aria-expanded="expanded"
        :aria-label="expanded
          ? `${node.title} einklappen`
          : `${node.title} ausklappen`"
        @pointerdown.stop
        @click.stop="ctx.toggleExpanded(node.id)"
      >
        <q-tooltip :delay="500">
          {{ expanded ? 'Einklappen' : 'Ausklappen' }}
        </q-tooltip>
      </q-btn>

      <q-checkbox
        v-if="ctx.visibilityControls && ctx.dragUnlocked"
        class="no-drag"
        :model-value="!ctx.isHidden(node.id)"
        dense
        :aria-label="`${node.title} ${ctx.isHidden(node.id) ? 'einblenden' : 'ausblenden'}`"
        @click.stop
        @update:model-value="ctx.setVisible(node.id, $event)"
      >
        <q-tooltip>
          {{ ctx.isHidden(node.id)
            ? 'In der Ansicht einblenden'
            : 'In der Ansicht ausblenden (beim Bearbeiten sichtbar)' }}
        </q-tooltip>
      </q-checkbox>

      <span
        v-if="ctx.usageOf(node.id).isMain"
        class="skill-tree-manager__badge"
        :title="`Enthält ${ctx.usageOf(node.id).subtreeCount} Sub-Trees`"
      >
        {{ ctx.usageOf(node.id).subtreeCount }} Sub
      </span>

      <div class="skill-tree-manager__name-block">
        <button
          type="button"
          class="skill-tree-manager__name"
          :title="`${node.title} laden`"
          :tabindex="ctx.rowSelectEnabled ? -1 : undefined"
          @click.stop="ctx.emitSelect(node.id)"
        >
          {{ node.title }}
        </button>
      </div>

      <q-badge
        v-if="ctx.pointBadges[node.id]"
        class="skill-tree-manager__stat"
        rounded
        outline
        color="primary"
      >
        {{ ctx.pointBadges[node.id].label }}
        {{ ctx.pointBadges[node.id].points }}
      </q-badge>

      <span
        v-if="ctx.usageOf(node.id).isSubtree"
        class="skill-tree-manager__badge skill-tree-manager__badge--sub"
        :title="`Wird in ${ctx.usageOf(node.id).parents.length} Main-Tree(s) verwendet`"
      >
        Sub
      </span>

      <span
        v-if="!ctx.dragUnlocked && ctx.isPinned(node.id)"
        class="skill-tree-manager__pin-indicator"
        :title="`${node.title} ist angepinnt`"
      >
        <q-icon
          name="mdi-pin"
          size="16px"
          color="primary"
        />
      </span>

      <q-btn
        v-if="ctx.dragUnlocked"
        class="toolbar-btn skill-tree-manager__pin no-drag"
        :class="{
          'skill-tree-manager__pin--off': !ctx.isPinned(node.id)
        }"
        flat
        round
        dense
        :icon="ctx.isPinned(node.id) ? 'mdi-pin' : 'mdi-pin-outline'"
        :color="ctx.isPinned(node.id) ? 'primary' : undefined"
        :aria-label="ctx.isPinned(node.id)
          ? `${node.title} nicht mehr anpinnen`
          : `${node.title} anpinnen`"
        :aria-pressed="ctx.isPinned(node.id)"
        @click.stop="ctx.togglePin(node.id)"
      >
        <q-tooltip>
          {{ ctx.isPinned(node.id) ? 'Pin lösen' : 'Anpinnen' }}
        </q-tooltip>
      </q-btn>

      <q-btn
        v-if="ctx.dragUnlocked"
        flat
        round
        dense
        icon="mdi-pencil-outline"
        class="toolbar-btn no-drag"
        :aria-label="`${node.title} bearbeiten`"
        @click.stop="ctx.openRename(node.id)"
      >
        <q-tooltip>Bearbeiten</q-tooltip>
      </q-btn>
    </div>

    <div
      v-if="expanded && (hasChildren || ctx.dragUnlocked)"
      class="skill-tree-manager-node__children"
      :class="{'skill-tree-manager-node__children--edit': ctx.dragUnlocked}"
      @pointerdown.stop
      @mousedown.stop
      @touchstart.stop
    >
      <VueDraggable
        :model-value="node.children"
        group="skill-tree-manager"
        :animation="150"
        :disabled="!ctx.dragUnlocked"
        handle=".skill-tree-manager__drag"
        filter=".no-drag"
        :prevent-on-filter="false"
        :empty-insert-threshold="20"
        force-fallback
        fallback-on-body
        ghost-class="skill-tree-manager__drag-ghost"
        class="skill-tree-manager__children"
        :class="{'skill-tree-manager__children--drag': ctx.dragUnlocked}"
        @update:model-value="ctx.setNodeChildren(node.id, $event)"
        @start="ctx.onDragStart"
        @end="ctx.onDragEnd"
      >
        <SkillTreeManagerNode
          v-for="child in node.children"
          :key="child.id"
          :node="child"
          :depth="depth + 1"
        />
      </VueDraggable>
    </div>
  </div>
</template>

<script setup>
import {computed, inject, onBeforeUnmount, onMounted, ref} from 'vue'
import {VueDraggable} from 'vue-draggable-plus'

defineOptions({name: 'SkillTreeManagerNode'})

const props = defineProps({
  node: {
    type: Object,
    required: true
  },

  depth: {
    type: Number,
    default: 0
  }
})

const ctx = inject('skillTreeManagerContext')

const hasChildren = computed(() => (
  Array.isArray(props.node.children) && props.node.children.length > 0
))

const showChevron = computed(() => ctx.dragUnlocked || hasChildren.value)

const expanded = computed(() => ctx.isExpanded(props.node.id))

// Höhe der Kopfzeile messen, damit im Drag-Modus die untere Hälfte der Zeile
// als Drop-Ziel der Kindliste dient (obere Hälfte sortiert auf gleicher Ebene).
const rowEl = ref(null)
const rowHalf = ref(17)
let rowObserver = null

function measureRowHalf() {
  const height = rowEl.value?.getBoundingClientRect?.().height ?? 0

  if (height > 0) {
    rowHalf.value = Math.max(8, height / 2)
  }
}

onMounted(() => {
  measureRowHalf()

  if (typeof ResizeObserver !== 'undefined' && rowEl.value) {
    rowObserver = new ResizeObserver(measureRowHalf)
    rowObserver.observe(rowEl.value)
  }
})

onBeforeUnmount(() => {
  rowObserver?.disconnect()
  rowObserver = null
})
</script>

<style scoped lang="scss">
.skill-tree-manager-node {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.skill-tree-manager__row {
  display: flex;
  align-items: center;
  gap: 6px;

  padding: 3px 6px;

  border-radius: 8px;

  &:hover {
    background: color-mix(in srgb, currentColor 5%, transparent);
  }

  &--active {
    background: color-mix(in srgb, var(--q-primary) 12%, transparent);
  }

  &--hidden {
    opacity: 0.55;
  }

  &--clickable {
    cursor: pointer;
  }

  &--clickable:focus-visible {
    outline: 2px solid color-mix(in srgb, var(--q-primary) 60%, transparent);
    outline-offset: -2px;
  }
}

.skill-tree-manager__chevron {
  flex: 0 0 auto;

  width: 20px;
  min-width: 20px;
  height: 20px;
  min-height: 20px;
  padding: 0;

  opacity: 0.65;

  &:hover {
    opacity: 1;
  }
}

.skill-tree-manager__list--drag .skill-tree-manager__row {
  cursor: grab;
}

.skill-tree-manager__list--drag .skill-tree-manager__row:active {
  cursor: grabbing;
}

.skill-tree-manager__drag {
  display: flex;
  flex: 0 0 auto;
  align-items: center;

  opacity: 0.5;
  cursor: grab;

  &:active {
    cursor: grabbing;
  }
}

.skill-tree-manager__drag-ghost {
  height: auto !important;
  opacity: 0.4;

  .skill-tree-manager-node__children {
    display: none !important;
  }
}

.skill-tree-manager__name-block {
  display: flex;
  flex: 1;
  flex-direction: column;
  min-width: 0;

  text-align: left;
}

.skill-tree-manager__name {
  padding: 0;

  // Globale Dark-Mode-Regel rahmt jeden <button> im .q-page.
  border: 0 !important;
  background: none;
  color: inherit;

  font-size: 13px;
  font-weight: 600;
  line-height: 1.25;
  text-align: left;

  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

/* Bei klickbarer Zeile ist die Zeile die Aktion, nicht der Name. */
.skill-tree-manager__row--clickable .skill-tree-manager__name:hover {
  text-decoration: none;
}

.skill-tree-manager__stat {
  flex-shrink: 0;

  padding: 1px 6px;

  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;
}

.skill-tree-manager__badge {
  border-radius: 999px;
  padding: 1px 6px;

  background: color-mix(in srgb, currentColor 10%, transparent);

  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.02em;
  white-space: nowrap;

  &--sub {
    opacity: 0.7;
  }
}

.skill-tree-manager__pin {
  width: 28px;
  min-width: 28px;
  height: 28px;
  min-height: 28px;

  padding: 0;
}

.skill-tree-manager__pin-indicator {
  display: inline-flex;
  flex: 0 0 28px;
  align-items: center;
  justify-content: center;

  width: 28px;
  height: 28px;
}

// Aus = neutrales Grau (auch im Dark Mode nicht weiß).
.skill-tree-manager__pin--off {
  color: #8b8b8b !important;
}

.skill-tree-manager-node__children {
  display: flex;
  flex-direction: column;
  gap: 2px;

  margin-left: 14px;
  padding-left: 8px;

  border-left: 1px solid color-mix(in srgb, currentColor 14%, transparent);
}

.skill-tree-manager__children {
  position: relative;

  display: flex;
  flex-direction: column;
  gap: 2px;

  min-height: 0;
}

// Im Drag-Modus gehört die untere Hälfte der Kopfzeile zur Kindliste:
// obere Hälfte = davor einsortieren, untere Hälfte = als Kind aufnehmen.
.skill-tree-manager--dragging
  .skill-tree-manager__children--drag::before {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  top: calc(-1 * var(--skill-tree-manager-row-half, 17px));
  height: var(--skill-tree-manager-row-half, 17px);
  z-index: 1;
}

.skill-tree-manager-node__children--edit
  .skill-tree-manager__children:empty {
  min-height: 28px;

  border: 1px dashed color-mix(in srgb, var(--q-primary) 38%, transparent);
  border-radius: 6px;

  &::after {
    content: 'Tree hierher ziehen';

    display: flex;
    align-items: center;
    justify-content: center;

    min-height: 28px;

    font-size: 10px;

    color: color-mix(in srgb, var(--q-primary) 70%, transparent);
  }
}
</style>
