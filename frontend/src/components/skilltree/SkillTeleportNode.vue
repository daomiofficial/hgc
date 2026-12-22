<template>
  <div
    ref="rootRef"
    class="skill-teleport-node"
    :class="{'skill-teleport-node--sized': Boolean(data.size)}"
    :style="resizeStyle"
  >
    <Handle
      id="anchor-top"
      type="target"
      :position="Position.Top"
      :connectable="false"
      class="skill-teleport-node__handle-anchor"
    />
    <Handle
      id="grab-top"
      type="target"
      :position="Position.Top"
      class="skill-teleport-node__handle-grab"
    />

    <div class="skill-teleport-node__card">
      <div class="skill-teleport-node__head">
        <span class="skill-teleport-node__badge">
          <q-icon name="mdi-door-open" size="12px" />
          Teleport
        </span>

        <q-btn
          v-if="editMode"
          class="skill-teleport-node__menu toolbar-btn"
          icon="mdi-dots-vertical"
          dense
          flat
          round
          size="sm"
          aria-label="Teleport-Menü"
          @click.stop
          @pointerdown.stop
        >
          <q-menu anchor="bottom right" self="top right">
            <q-list dense style="min-width: 150px">
              <q-item
                clickable
                v-close-popup
                @click="emit('duplicate', data.id)"
              >
                <q-item-section avatar>
                  <q-icon name="mdi-content-duplicate" size="16px" />
                </q-item-section>
                <q-item-section>Kopieren</q-item-section>
              </q-item>

              <q-item
                clickable
                v-close-popup
                @click="emit('delete', data.id)"
              >
                <q-item-section avatar>
                  <q-icon name="mdi-delete-outline" size="16px" />
                </q-item-section>
                <q-item-section>Löschen</q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>

        <q-btn
          class="skill-teleport-node__open toolbar-btn"
          icon="mdi-arrow-top-right"
          dense
          flat
          round
          size="sm"
          aria-label="Zum Skill im Original-Tree springen"
          @click.stop="emit('open', data)"
          @pointerdown.stop
        >
          <q-tooltip>Im Original-Tree öffnen</q-tooltip>
        </q-btn>
      </div>

      <div class="skill-teleport-node__skill">
        <div class="skill-teleport-node__icon">
          <q-icon
            v-if="isMdiIcon"
            :name="data.icon"
            size="22px"
          />
          <span v-else>{{ data.icon || '✨' }}</span>
        </div>

        <div class="skill-teleport-node__text">
          <div
            class="skill-teleport-node__title"
            :class="{'skill-teleport-node__title--cyclable': hasTitleVariants}"
            @click="handleTitleClick"
          >
            {{ data.title || 'Skill' }}
          </div>
          <div class="skill-teleport-node__meta">
            {{ stateLabel }} · {{ masteryPercent }} %
          </div>
        </div>
      </div>

      <div class="skill-teleport-node__bar">
        <span :style="{width: `${masteryPercent}%`}" />
      </div>

      <div class="skill-teleport-node__source">
        aus {{ data.sourceTitle || data.treeId || 'unbekanntem Tree' }}
      </div>
    </div>

    <Handle
      id="anchor-bottom"
      type="source"
      :position="Position.Bottom"
      :connectable="false"
      class="skill-teleport-node__handle-anchor"
    />
    <Handle
      id="grab-bottom"
      type="source"
      :position="Position.Bottom"
      class="skill-teleport-node__handle-grab"
    />
    <!-- RESIZE (einheitlicher Griff, nur Edit) -->
    <NodeResizeHandle
      v-if="editMode && !data.embeddedTreeId"
      :active="resizing"
      @click.stop
      @start="startResize"
      @toggle-default="toggleDefaultSize"
    />
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'
import {Handle, Position} from '@vue-flow/core'
import NodeResizeHandle from '@/components/skilltree/NodeResizeHandle.vue'
import {nodeSizeFromData, useNodeResize} from '@/composables/useNodeResize'

const props = defineProps({
  data: {
    type: Object,
    required: true
  },

  editMode: {
    type: Boolean,
    default: false
  },

  // Canvas-Zoom für 1:1-Resize (Maus-Delta / Zoom).
  zoom: {
    type: Number,
    default: 1
  }
})

const emit = defineEmits(['open', 'duplicate', 'delete', 'resize', 'cycle-title'])

const rootRef = ref(null)

const hasTitleVariants = computed(
  () => (Number(props.data?.titleCycleCount) || 0) > 1
)

function handleTitleClick(event) {
  if (!hasTitleVariants.value) {
    return
  }

  event?.stopPropagation?.()
  emit('cycle-title', props.data.id)
}

const resizableSize = computed(
  () => nodeSizeFromData(props.data, 160, 80)
)

const {style: resizeStyle, resizing, startResize, toggleDefaultSize} = useNodeResize({
  enabled: () => props.editMode,
  size: resizableSize,
  rootRef,
  zoom: () => props.zoom,
  minWidth: 160,
  minHeight: 80,
  onEnd: size => emit('resize', size),
  onReset: () => emit('resize', null)
})

const STATE_LABELS = {
  locked: 'Gesperrt',
  available: 'Verfügbar',
  active: 'Aktiv',
  mastered: 'Gemeistert'
}

const stateLabel = computed(
  () => STATE_LABELS[props.data?.state] ?? 'Verfügbar'
)

const masteryPercent = computed(() => {
  const max = Number(props.data?.masteryMax) || 10000
  const value = Number(props.data?.mastery) || 0

  return Math.max(0, Math.min(100, Math.round((value / max) * 100)))
})

const isMdiIcon = computed(
  () => /^mdi-/.test(String(props.data?.icon ?? ''))
)
</script>

<style scoped lang="scss">
.skill-teleport-node {
  position: relative;

  width: 188px;
  padding: 4px;
}

.skill-teleport-node--sized {
  display: flex;
  flex-direction: column;

  .skill-teleport-node__card {
    flex: 1;
    justify-content: center;
  }
}

.skill-teleport-node__card {
  display: flex;
  flex-direction: column;
  gap: 6px;

  padding: 9px 10px 8px;

  border: 1px solid color-mix(in srgb, currentColor 22%, transparent);
  border-radius: 12px;

  background:
    linear-gradient(
      180deg,
      color-mix(in srgb, var(--q-primary) 8%, transparent),
      color-mix(in srgb, var(--q-primary) 3%, transparent)
    ),
    var(--skill-node-background, #17131f);

  box-shadow:
    0 4px 14px rgba(0, 0, 0, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.06);
}

.skill-teleport-node__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
}

.skill-teleport-node__badge {
  display: inline-flex;
  align-items: center;
  gap: 3px;

  padding: 1px 6px;

  border: 1px solid color-mix(in srgb, var(--q-primary) 45%, transparent);
  border-radius: 999px;

  color: color-mix(in srgb, var(--q-primary) 70%, white);

  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
}

.skill-teleport-node__open {
  width: 22px;
  min-width: 22px;
  height: 22px;
  min-height: 22px;

  color: var(--q-primary);
}

.skill-teleport-node__skill {
  display: flex;
  align-items: center;
  gap: 8px;
}

.skill-teleport-node__icon {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;

  width: 34px;
  height: 34px;

  border-radius: 9px;

  background: color-mix(in srgb, var(--q-primary) 12%, transparent);

  font-size: 20px;
  line-height: 1;
}

.skill-teleport-node__text {
  min-width: 0;
}

.skill-teleport-node__title {
  overflow: hidden;

  font-size: 12px;
  font-weight: 700;

  white-space: nowrap;
  text-overflow: ellipsis;
}

.skill-teleport-node__meta {
  font-size: 9px;

  opacity: 0.55;
}

.skill-teleport-node__bar {
  height: 4px;

  overflow: hidden;

  border-radius: 999px;

  background: rgba(0, 0, 0, 0.25);

  > span {
    display: block;

    height: 100%;

    background: linear-gradient(
      90deg,
      var(--skill-detail-rarity-color, var(--q-primary)),
      color-mix(in srgb, var(--skill-detail-rarity-color, var(--q-primary)) 60%, white)
    );
  }
}

.skill-teleport-node__source {
  overflow: hidden;

  font-size: 9px;

  white-space: nowrap;
  text-overflow: ellipsis;

  opacity: 0.5;
}

/* Handles wie bei den übrigen Node-Typen. */
.skill-teleport-node :deep(.skill-teleport-node__handle-anchor) {
  width: 0;
  height: 0;
  min-width: 0;
  min-height: 0;

  border: 0;
  background: transparent;
  box-shadow: none;

  opacity: 0;
  pointer-events: none;
}

.skill-teleport-node :deep(.skill-teleport-node__handle-grab) {
  width: 8px;
  height: 8px;

  border: 1px solid rgba(255, 255, 255, 0.5);
  background: rgba(20, 12, 32, 0.8);
  box-shadow: 0 0 6px color-mix(in srgb, var(--q-primary) 60%, transparent);

  visibility: hidden;
  pointer-events: none;
}

.skill-tree--edit-mode
  .skill-teleport-node :deep(.skill-teleport-node__handle-grab) {
  visibility: visible;
  pointer-events: auto;
}
.skill-teleport-node__title--cyclable {
  cursor: pointer;
}
</style>
