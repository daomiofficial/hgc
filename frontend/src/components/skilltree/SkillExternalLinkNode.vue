<template>
  <div
    ref="rootRef"
    class="skill-external-link-node"
    :class="{'skill-external-link-node--edit': editMode}"
    :style="resizeStyle"
    :aria-label="`${data.title} öffnen`"
    role="link"
    tabindex="0"
    @pointerdown="rememberPointer"
    @pointerenter="onBranchPointerEnter"
    @pointerleave="onBranchPointerLeave"
    @click="openLink"
    @keydown.enter.prevent="emit('open-link', data.url)"
    @keydown.space.prevent="emit('open-link', data.url)"
  >
    <!-- Anker: nur Kantengeometrie, immer exakt am Rahmen. -->
    <Handle
      id="anchor-top"
      type="target"
      :position="Position.Top"
      :connectable="false"
      class="skill-external-link-node__handle-anchor"
    />

    <Handle
      id="grab-top"
      type="target"
      :position="Position.Top"
      class="skill-external-link-node__handle-grab"
    />

    <div class="skill-external-link-node__icon">
      <q-icon
        name="mdi-link-variant"
        size="18px"
      />
    </div>

    <div class="skill-external-link-node__body">
      <div
        class="skill-external-link-node__title"
        :class="{'skill-external-link-node__title--cyclable': hasTitleVariants}"
        @click="handleTitleClick"
      >
        {{ data.title }}
      </div>

      <div class="skill-external-link-node__url">
        {{ displayUrl }}
      </div>
    </div>

    <q-icon
      class="skill-external-link-node__arrow"
      name="mdi-open-in-new"
      size="16px"
    />

    <Handle
      id="anchor-bottom"
      type="source"
      :position="Position.Bottom"
      :connectable="false"
      class="skill-external-link-node__handle-anchor"
    />

    <Handle
      id="grab-bottom"
      type="source"
      :position="Position.Bottom"
      class="skill-external-link-node__handle-grab"
    />

    <!-- 3-Punkte-Menü: gleiches Design wie bei den Skill-Nodes. -->
    <div
      v-if="editMode && !data.embeddedTreeId"
      class="skill-external-link-node__menu"
      :class="{'skill-external-link-node__menu--open': isMenuOpen}"
      @pointerdown.stop
      @click.stop
    >
      <q-btn
        class="skill-external-link-node__menu-button toolbar-btn"
        icon="mdi-dots-vertical"
        dense
        flat
        round
        aria-label="Link-Menü"
        @click.stop
      >
        <q-menu
          anchor="bottom right"
          self="top right"
          @show="isMenuOpen = true"
          @hide="isMenuOpen = false"
        >
          <q-list dense style="min-width: 190px">
            <q-item
              clickable
              v-close-popup
              @click="emit('edit-node', data.id)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-pencil-outline"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Bearbeiten
              </q-item-section>
            </q-item>

            <q-separator/>

            <q-item
              clickable
              v-close-popup
              class="text-negative"
              @click="emit('delete-node', data.id)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-trash-can-outline"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Löschen
              </q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
    </div>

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
      @click.stop
      @start="startResize"
      @toggle-default="toggleDefaultSize"
    />
  </div>
</template>

<script setup>
import {computed, inject, ref} from 'vue'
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

  // Canvas-Zoom für 1:1-Resize (Maus-Delta / Zoom).
  zoom: {
    type: Number,
    default: 1
  }
})

const emit = defineEmits([
  'open-link',
  'edit-node',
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

// Einklapp-Chevrons: gleiche Hover-/Auswahl-Logik wie der Skill-Node.
const {reveal: branchReveal, onPointerenter: onBranchPointerEnter, onPointerleave: onBranchPointerLeave} =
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

const editMode = inject('skillTreeEditMode', ref(false))
const isMenuOpen = ref(false)
const rootRef = ref(null)

const resizableSize = computed(
  () => nodeSizeFromData(props.data, 160, 48)
)

const {style: resizeStyle, resizing, startResize, toggleDefaultSize} = useNodeResize({
  enabled: () => editMode.value,
  size: resizableSize,
  rootRef,
  zoom: () => props.zoom,
  minWidth: 160,
  minHeight: 48,
  onEnd: size => emit('resize', size),
  onReset: () => emit('resize', null)
})

// Klick öffnet den Link – aber nicht nach einem Drag (Multi-Select).
let pointerStart = null

function rememberPointer(event) {
  pointerStart = {
    x: event.clientX,
    y: event.clientY
  }
}

function openLink(event) {
  if (!props.data?.url) {
    return
  }

  if (pointerStart) {
    const moved = Math.hypot(
      event.clientX - pointerStart.x,
      event.clientY - pointerStart.y
    )

    pointerStart = null

    if (moved > 4) {
      return
    }
  }

  emit('open-link', props.data.url)
}

const displayUrl = computed(() => {
  const raw = String(props.data?.url ?? '').trim()

  if (!raw) {
    return 'Kein Link hinterlegt'
  }

  return raw
    .replace(/^https?:\/\//i, '')
    .replace(/\/$/, '')
})
</script>

<style scoped lang="scss">
.skill-external-link-node {
  position: relative;

  display: flex;
  align-items: center;
  gap: 10px;

  width: 240px;
  padding: 12px 14px;

  border: 1px solid color-mix(in srgb, var(--q-primary) 45%, transparent);
  border-radius: 14px;

  background: color-mix(in srgb, var(--q-primary) 8%, transparent);

  color: inherit;

  cursor: pointer;
  user-select: none;

  transition:
    border-color 0.15s ease,
    background 0.15s ease,
    box-shadow 0.15s ease;

  &:hover {
    border-color: var(--q-primary);
    background: color-mix(in srgb, var(--q-primary) 14%, transparent);
    box-shadow: 0 0 12px color-mix(in srgb, var(--q-primary) 28%, transparent);
  }

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;

    flex-shrink: 0;

    width: 34px;
    height: 34px;

    border-radius: 10px;

    background: color-mix(in srgb, var(--q-primary) 16%, transparent);
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__title {
    font-size: 14px;
    font-weight: 700;
    line-height: 1.25;

    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    line-clamp: 2;

    max-height: 2.5em;

    overflow: hidden;
    overflow-wrap: anywhere;
  }

  &__url {
    margin-top: 3px;

    font-size: 11px;
    line-height: 1.3;

    opacity: 0.6;

    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__arrow {
    flex-shrink: 0;

    opacity: 0.55;
  }

  // Anker: unsichtbar und nur für die Kantengeometrie.
  :deep(.skill-external-link-node__handle-anchor) {
    width: 0;
    height: 0;
    min-width: 0;
    min-height: 0;

    border: 0;
    background: transparent;
    box-shadow: none;

    opacity: 0;
  }

  :deep(.skill-external-link-node__handle-anchor.vue-flow__handle-top) {
    top: -1px;
  }

  :deep(.skill-external-link-node__handle-anchor.vue-flow__handle-bottom) {
    bottom: -1px;
  }

  // Greifpunkte: außerhalb des Rahmens, im Edit-Modus sichtbar.
  :deep(.skill-external-link-node__handle-grab) {
    width: 10px;
    height: 10px;

    border: 2px solid var(--q-primary);
    background: rgba(255, 255, 255, 0.9);
  }

  &:not(&--edit) :deep(.skill-external-link-node__handle-grab) {
    visibility: hidden;
    pointer-events: none;
  }

  &--edit :deep(.skill-external-link-node__handle-grab.vue-flow__handle-top) {
    top: -14px;
  }

  &--edit :deep(.skill-external-link-node__handle-grab.vue-flow__handle-bottom) {
    bottom: -14px;
  }

  // 3-Punkte-Menü: gleiche Bubble wie an den Skill-Nodes.
  &__menu {
    position: absolute;
    top: -15px;
    right: -15px;
    z-index: 6;

    opacity: 0;
    pointer-events: none;

    transition: opacity 0.15s ease;
  }

  &:hover &__menu,
  &:focus-within &__menu,
  &__menu--open {
    opacity: 1;
    pointer-events: auto;
  }

  &__menu-button {
    width: calc(20px * var(--skilltree-menu-scale, 1));
    height: calc(20px * var(--skilltree-menu-scale, 1));
    min-width: calc(20px * var(--skilltree-menu-scale, 1)) !important;
    min-height: calc(20px * var(--skilltree-menu-scale, 1));
    padding: 0;

    background: var(--sk-overlay-bg, rgba(255, 255, 255, 0.82));
    color: inherit;
    border: var(--sk-overlay-border, 1px solid transparent) !important;

    font-size: calc(12px * var(--skilltree-menu-scale, 1)) !important;

    backdrop-filter: blur(4px);

    transition: background 0.15s ease;

    &:hover {
      background: var(--sk-overlay-bg-hover, rgba(255, 255, 255, 0.95));
    }
  }
}

@media (hover: none) {
  .skill-external-link-node__menu {
    opacity: 1;
    pointer-events: auto;
  }
}
.skill-external-link-node__title--cyclable {
  cursor: pointer;
}
</style>
