<template>
  <div
    ref="rootRef"
    class="skill-class-node"
    :class="{ 'skill-class-node--edit': editMode }"
    :style="nodeStyle"
    @pointerenter="onPointerenter"
    @pointerleave="onPointerleave"
  >
    <!-- Kantenanker wie bei allen anderen Nodes. -->
    <Handle
      id="anchor-top"
      type="target"
      :position="Position.Top"
      :connectable="false"
      class="skill-class-node__handle-anchor"
    />
    <Handle
      id="grab-top"
      type="target"
      :position="Position.Top"
      class="skill-class-node__handle-grab"
    />

    <!-- RUNDES KLASSEN-EMBLEM (Arcane-Optik) -->
    <div class="skill-class-node__ring">
      <div class="skill-class-node__inner">
        <img
          v-if="showImage"
          :src="data.image"
          class="skill-class-node__image"
          alt=""
          draggable="false"
          @error="imageFailed = true"
        >

        <div v-else class="skill-class-node__fallback">
          <q-icon
            v-if="isMdiIcon"
            :name="data.icon"
            size="54px"
          />
          <span v-else class="skill-class-node__emoji">
            {{ data.icon || '🛡️' }}
          </span>
        </div>
      </div>

      <div class="skill-class-node__shine" />
    </div>

    <!-- TITEL -->
    <div
      v-if="!editMode"
      class="skill-class-node__title"
      :class="{'skill-class-node__title--cyclable': hasTitleVariants}"
      @click="handleTitleClick"
    >
      {{ data.title }}
    </div>

    <q-input
      v-else
      class="skill-class-node__title-input nodrag"
      :model-value="data.title"
      dense
      borderless
      placeholder="Klassenname"
      @update:model-value="emit('update-data', {title: $event})"
      @pointerdown.stop
    />

    <!-- EDIT: BILD/TITEL + NODE-AKTIONEN -->
    <q-btn
      v-if="editMode && !data.embeddedTreeId"
      class="skill-class-node__menu-button toolbar-btn"
      icon="mdi-dots-vertical"
      dense
      flat
      round
      aria-label="Klassen-Node-Menü"
      @click.stop
      @pointerdown.stop
    >
      <q-menu anchor="bottom right" self="top right" @click.stop>
        <div class="skill-class-node__menu" @click.stop @pointerdown.stop>
          <div class="skill-class-node__menu-title">
            Klasse bearbeiten
          </div>

          <div class="skill-class-node__menu-hint">
            Name und Bild bearbeitest du im Detail-Panel.
          </div>

          <div class="skill-class-node__menu-actions">
            <q-btn
              flat
              dense
              no-caps
              icon="mdi-content-duplicate"
              label="Kopieren"
              @click="emit('duplicate-node', data.id)"
            />
            <q-btn
              flat
              dense
              no-caps
              color="negative"
              icon="mdi-delete-outline"
              label="Löschen"
              @click="emit('delete-node', data.id)"
            />
          </div>
        </div>
      </q-menu>
    </q-btn>

    <Handle
      id="anchor-bottom"
      type="source"
      :position="Position.Bottom"
      :connectable="false"
      class="skill-class-node__handle-anchor"
    />
    <Handle
      id="grab-bottom"
      type="source"
      :position="Position.Bottom"
      class="skill-class-node__handle-grab"
    />

    <NodeBranchControls
      :data="data"
      :reveal="branchReveal"
      @toggle-collapse="emit('toggle-collapse', $event)"
      @toggle-isolate="emit('toggle-isolate', $event)"
      @toggle-self-collapse="emit('toggle-self-collapse', $event)"
      @expand-all="emit('expand-all', $event)"
      @expand-keep-folded="emit('expand-keep-folded', $event)"
      @expand-tree="emit('expand-tree')"
      @expand-folded="emit('expand-folded', $event)"
    />

    <!-- RESIZE (einheitlicher Griff, nur Edit) -->
    <NodeResizeHandle
      v-if="editMode && !data.embeddedTreeId"
      :active="resizing"
      @start="startResize"
      @toggle-default="toggleDefaultSize"
    />
  </div>
</template>

<script setup>
import {computed, ref, watch} from 'vue'
import {Handle, Position} from '@vue-flow/core'

import NodeBranchControls from '@/components/skilltree/NodeBranchControls.vue'
import NodeResizeHandle from '@/components/skilltree/NodeResizeHandle.vue'
import {useNodeBranchReveal} from '@/composables/useNodeBranchReveal'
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

const emit = defineEmits([
  'update-data',
  'duplicate-node',
  'delete-node',
  'resize',
  'toggle-collapse',
  'toggle-isolate',
  'toggle-self-collapse',
  'expand-all',
  'expand-keep-folded',
  'expand-tree',
  'expand-folded',
  'cycle-title'
])

const {reveal: branchReveal, onPointerenter, onPointerleave} =
  useNodeBranchReveal(computed(() => props.data?.detailSelected))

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

const rootRef = ref(null)

const resizableSize = computed(
  () => nodeSizeFromData(props.data, 120, 120)
)

const {currentSize, style: resizeStyle, resizing, startResize, toggleDefaultSize} = useNodeResize({
  enabled: () => props.editMode,
  size: resizableSize,
  rootRef,
  zoom: () => props.zoom,
  minWidth: 120,
  minHeight: 120,
  onEnd: size => emit('resize', size),
  onReset: () => emit('resize', null)
})

// Emblem bleibt rund: nutzt die kleinere Kante der gespeicherten Größe.
const nodeStyle = computed(() => {
  if (!resizeStyle.value) {
    return null
  }

  const size = currentSize.value ?? {}
  const ring = Math.max(80, Math.min(size.width || 0, size.height || 0) - 8)

  return {
    ...resizeStyle.value,
    '--class-ring-size': `${ring}px`
  }
})

const imageFailed = ref(false)

watch(
  () => props.data.image,
  () => {
    imageFailed.value = false
  }
)

const showImage = computed(
  () => Boolean(props.data.image) && !imageFailed.value
)

const isMdiIcon = computed(
  () => /^mdi-/.test(String(props.data.icon ?? ''))
)
</script>

<style scoped lang="scss">
.skill-class-node {
  position: relative;

  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;

  padding: 4px;

  color: inherit;
  cursor: default;
}

/* ── Emblem ─────────────────────────────────────────────── */
.skill-class-node__ring {
  position: relative;

  width: var(--class-ring-size, 152px);
  height: var(--class-ring-size, 152px);
  padding: 5px;

  border-radius: 50%;

  // Klassenring: dunkler Kern, Primary-Verlauf mit hellem Shine oben rechts,
  // weicher Doppel-Glow. Farben folgen der Nutzer-Primärfarbe.
  background:
    conic-gradient(
      from 210deg,
      color-mix(in srgb, var(--q-primary) 45%, black),
      var(--q-primary),
      color-mix(in srgb, var(--q-primary) 18%, white),
      var(--q-primary),
      color-mix(in srgb, var(--q-primary) 45%, black)
    );

  box-shadow:
    0 0 0 1px color-mix(in srgb, var(--q-primary) 55%, white),
    0 0 14px color-mix(in srgb, var(--q-primary) 40%, transparent),
    0 0 36px color-mix(in srgb, var(--q-primary) 16%, transparent),
    inset 0 0 10px rgba(0, 0, 0, 0.55);

  animation: skill-class-node-glow 7s ease-in-out infinite;
}

.skill-class-node__inner {
  position: relative;

  width: 100%;
  height: 100%;

  overflow: hidden;

  border-radius: 50%;

  border: 1px solid rgba(255, 255, 255, 0.12);

  background:
    radial-gradient(
      circle at 32% 26%,
      color-mix(in srgb, var(--q-primary) 22%, #141019) 0%,
      #171122 55%,
      #0b0811 100%
    );

  box-shadow:
    inset 0 0 18px rgba(0, 0, 0, 0.65),
    inset 0 0 4px color-mix(in srgb, var(--q-primary) 35%, transparent);
}

.skill-class-node__image {
  display: block;

  width: 100%;
  height: 100%;

  object-fit: cover;
  object-position: center;

  user-select: none;
  -webkit-user-drag: none;
}

.skill-class-node__fallback {
  display: flex;
  align-items: center;
  justify-content: center;

  width: 100%;
  height: 100%;

  color: color-mix(in srgb, var(--q-primary) 22%, white);

  text-shadow: 0 0 12px color-mix(in srgb, var(--q-primary) 65%, transparent);
}

.skill-class-node__emoji {
  font-size: 54px;
  line-height: 1;
}

/* Wandernder Schein über dem Ring (dezent). */
.skill-class-node__shine {
  position: absolute;
  inset: -2px;

  border-radius: 50%;

  pointer-events: none;

  background:
    radial-gradient(
      circle at 30% 20%,
      rgba(255, 255, 255, 0.18),
      transparent 45%
    );

  mix-blend-mode: screen;
  opacity: 0.6;
}

@keyframes skill-class-node-glow {
  0%, 100% {
    box-shadow:
      0 0 0 1px color-mix(in srgb, var(--q-primary) 50%, white),
      0 0 12px color-mix(in srgb, var(--q-primary) 34%, transparent),
      0 0 32px color-mix(in srgb, var(--q-primary) 12%, transparent),
      inset 0 0 10px rgba(0, 0, 0, 0.55);
  }

  50% {
    box-shadow:
      0 0 0 1px color-mix(in srgb, var(--q-primary) 70%, white),
      0 0 18px color-mix(in srgb, var(--q-primary) 52%, transparent),
      0 0 44px color-mix(in srgb, var(--q-primary) 22%, transparent),
      inset 0 0 10px rgba(0, 0, 0, 0.55);
  }
}

/* ── Titel ──────────────────────────────────────────────── */
.skill-class-node__title {
  max-width: 190px;

  overflow: hidden;

  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.1em;
  text-align: center;
  text-transform: uppercase;
  white-space: nowrap;
  text-overflow: ellipsis;

  color: color-mix(in srgb, currentColor 88%, transparent);

  text-shadow: 0 0 12px color-mix(in srgb, var(--q-primary) 40%, transparent);
}

.skill-class-node__title-input {
  width: 170px;
}

/* ── Edit-Menü ──────────────────────────────────────────── */
.skill-class-node__menu-button {
  position: absolute;
  top: -10px;
  right: -10px;
  z-index: 6;
}

.skill-class-node__menu {
  display: flex;
  flex-direction: column;
  gap: 8px;

  width: 260px;
  padding: 12px;
}

.skill-class-node__menu-title {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.7;
}

.skill-class-node__menu-hint {
  font-size: 11px;
  line-height: 1.35;
  opacity: 0.6;
}

.skill-class-node__menu-actions {
  display: flex;
  justify-content: space-between;
  gap: 8px;

  padding-top: 4px;

  border-top: 1px solid color-mix(in srgb, currentColor 10%, transparent);
}

/* ── Handles (wie Header/Text) ──────────────────────────── */
.skill-class-node :deep(.skill-class-node__handle-anchor) {
  width: 0;
  height: 0;
  min-width: 0;
  min-height: 0;

  border: 0;
  background: transparent;
  box-shadow: none;
}

.skill-class-node :deep(.skill-class-node__handle-grab) {
  width: 10px;
  height: 10px;

  border: 1px solid rgba(255, 255, 255, 0.5);
  background: rgba(20, 12, 32, 0.8);
  box-shadow: 0 0 6px color-mix(in srgb, var(--q-primary) 60%, transparent);

  opacity: 0;
  pointer-events: none;
}

.skill-tree--edit-mode
  .skill-class-node :deep(.skill-class-node__handle-grab) {
  opacity: 1;
  pointer-events: auto;
}
.skill-class-node__title--cyclable {
  cursor: pointer;
}
</style>
