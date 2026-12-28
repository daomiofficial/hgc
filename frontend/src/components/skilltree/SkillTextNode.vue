<template>
  <div
    class="skill-text-node"
    :class="{
      'skill-text-node--edit': editMode,
      'skill-text-node--selected': selected
    }"
    :style="resizeStyle"
    @pointerdown.stop
    @pointerenter="onBranchPointerEnter"
    @pointerleave="onBranchPointerLeave"
  >
    <!-- ANKER: unsichtbar, exakt am Rahmen (Kantengeometrie). -->
    <Handle
      id="anchor-top"
      type="target"
      :position="Position.Top"
      :connectable="false"
      class="skill-text-node__handle-anchor"
    />

    <Handle
      id="grab-top"
      type="target"
      :position="Position.Top"
      class="skill-text-node__handle-grab"
    />

    <!-- INHALT -->
    <div class="skill-text-node__body">
      <template v-if="editMode">
        <input
          class="skill-text-node__title-input nodrag"
          :value="data.title"
          type="text"
          placeholder="Titel"
          @input="emit('update-title', $event.target.value)"
          @pointerdown.stop
        />

        <div
          ref="editorWrapRef"
          class="skill-text-node__editor nodrag"
          :class="{ 'nowheel': editorScrollable }"
          @pointerdown.stop
          @click="focusDescription"
        >
          <RichTextInput
            ref="descriptionRef"
            :model-value="data.description || ''"
            placeholder="Text …"
            @update:model-value="emit('update-description', $event)"
          />
        </div>
      </template>

      <template v-else>
        <div
          v-if="data.title"
          class="skill-text-node__title"
          :class="{'skill-text-node__title--cyclable': hasTitleVariants}"
          @click="handleTitleClick"
        >
          {{ data.title }}
        </div>

        <div
          ref="viewScrollRef"
          class="skill-text-node__scroll"
          :class="{ 'nowheel': viewScrollable }"
        >
          <RichTextView
            v-if="data.description"
            :model-value="data.description"
          />

          <div
            v-else
            class="skill-text-node__empty"
          >
            Kein Text
          </div>
        </div>
      </template>
    </div>

    <!-- MENÜ (Edit) -->
    <div
      v-if="editMode && !data.embeddedTreeId"
      class="skill-text-node__menu"
      @pointerdown.stop
    >
      <q-btn
        class="skill-text-node__menu-button toolbar-btn"
        icon="mdi-dots-vertical"
        dense
        flat
        round
        aria-label="Text-Menü"
        @click.stop
      >
        <q-menu anchor="bottom right" self="top right">
          <q-list dense style="min-width: 160px">
            <q-item
              clickable
              v-close-popup
              @click="emit('replace-node', {id: data.id, type: 'skill'})"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-swap-horizontal"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>In Skill umwandeln</q-item-section>
            </q-item>

            <q-item
              clickable
              v-close-popup
              @click="emit('duplicate-node', data.id)"
            >
              <q-item-section avatar>
                <q-icon name="mdi-content-duplicate" size="18px" />
              </q-item-section>
              <q-item-section>Duplizieren</q-item-section>
            </q-item>

            <q-item
              clickable
              v-close-popup
              @click="emit('delete-node', data.id)"
            >
              <q-item-section avatar>
                <q-icon name="mdi-delete-outline" size="18px" />
              </q-item-section>
              <q-item-section>Löschen</q-item-section>
            </q-item>
          </q-list>
        </q-menu>
      </q-btn>
    </div>

    <!-- RESIZE (nur Edit) -->
    <NodeResizeHandle
      v-if="editMode && !data.embeddedTreeId"
      :active="resizing"
      @start="startResize"
      @toggle-default="toggleDefaultSize"
    />

    <Handle
      id="anchor-bottom"
      type="source"
      :position="Position.Bottom"
      :connectable="false"
      class="skill-text-node__handle-anchor"
    />

    <Handle
      id="grab-bottom"
      type="source"
      :position="Position.Bottom"
      class="skill-text-node__handle-grab"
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
  </div>
</template>

<script setup>
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch
} from 'vue'
import {Handle, Position} from '@vue-flow/core'
import RichTextInput from '@/components/general/RichTextInput.vue'
import RichTextView from '@/components/general/RichTextView.vue'
import NodeBranchControls from '@/components/skilltree/NodeBranchControls.vue'
import NodeResizeHandle from '@/components/skilltree/NodeResizeHandle.vue'
import {useNodeBranchReveal} from '@/composables/useNodeBranchReveal'
import {useNodeResize} from '@/composables/useNodeResize'
import {registerKeybind} from '@/services/keybinds/keybindService'

const props = defineProps({
  data: {
    type: Object,
    required: true
  },
  editMode: {
    type: Boolean,
    default: false
  },
  selected: {
    type: Boolean,
    default: false
  },
  // Canvas-Zoom: Maus-Deltas müssen in Weltkoordinaten umgerechnet werden.
  zoom: {
    type: Number,
    default: 1
  }
})

const emit = defineEmits([
  'update-title',
  'update-description',
  'resize',
  'duplicate-node',
  'delete-node',
  'replace-node',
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

const MIN_WIDTH = 160
// Mindesthöhe = Titel + Toolbar + zwei Zeilen Editor (siehe Styles).
const MIN_HEIGHT = 130

// Klick in die Beschreibungsfläche (auch neben dem Editor) setzt den Fokus
// in den Rich-Text-Editor. Die Node selbst fängt Pointerdown ab, damit
// Vue Flow beim Tippen nicht den Canvas zieht (zusätzlich `nodrag`).
const descriptionRef = ref(null)
const viewScrollRef = ref(null)
const editorWrapRef = ref(null)
const viewScrollable = ref(false)
const editorScrollable = ref(false)
let scrollObserver = null

/**
 * `nowheel` nur setzen, wenn der sichtbare Text tatsächlich scrollt – sonst
 * darf das Mausrad weiter den Vue-Flow-Canvas zoomen.
 */
function measureWheelScroll() {
  const viewEl = viewScrollRef.value

  viewScrollable.value = Boolean(
    viewEl && viewEl.scrollHeight > viewEl.clientHeight + 1
  )

  const editorContent = editorWrapRef.value?.querySelector?.('.q-editor__content')

  editorScrollable.value = Boolean(
    editorContent && editorContent.scrollHeight > editorContent.clientHeight + 1
  )
}

function observeWheelTargets() {
  if (typeof ResizeObserver === 'undefined') {
    return
  }

  if (!scrollObserver) {
    scrollObserver = new ResizeObserver(() => measureWheelScroll())
  }

  scrollObserver.disconnect()

  const viewEl = viewScrollRef.value

  if (viewEl) {
    scrollObserver.observe(viewEl)

    if (viewEl.firstElementChild) {
      scrollObserver.observe(viewEl.firstElementChild)
    }
  }

  const editorContent = editorWrapRef.value?.querySelector?.('.q-editor__content')

  if (editorContent) {
    scrollObserver.observe(editorContent)
  }
}

async function refreshWheelScroll() {
  await nextTick()
  observeWheelTargets()
  measureWheelScroll()
}

watch(
  () => [
    props.editMode,
    props.data?.description,
    props.data?.title,
    props.data?.size?.width,
    props.data?.size?.height
  ],
  refreshWheelScroll
)

/**
 * Pfeiltasten sowie W/S scrollen den ausgewählten Text-Node im
 * Ansichtsmodus, solange er tatsächlich scrollbar ist. Ohne Scrollbalken
 * bleiben die Tasten frei (z. B. für die Lern-Tour).
 */
function scrollTextByStep(direction) {
  const element = viewScrollRef.value

  if (!element) {
    return
  }

  const step = Math.max(24, Math.round(element.clientHeight * 0.18))
  const maxTop = Math.max(0, element.scrollHeight - element.clientHeight)

  element.scrollTop = direction < 0
    ? Math.max(0, element.scrollTop - step)
    : Math.min(maxTop, element.scrollTop + step)
}

const keybindDisposers = []

function registerTextNodeKeybinds() {
  const scopePrefix = `skilltree:text-node:${props.data?.id ?? 'unknown'}`
  const enabled = () => Boolean(
    props.selected && !props.editMode && viewScrollable.value
  )

  keybindDisposers.push(
    registerKeybind({
      id: `${scopePrefix}:scroll-up`,
      keys: ['ArrowUp', 'w'],
      label: 'Text nach oben scrollen',
      group: 'Skilltree',
      scope: 'skilltree',
      priority: 30,
      enabled,
      handler: () => scrollTextByStep(-1)
    }),
    registerKeybind({
      id: `${scopePrefix}:scroll-down`,
      keys: ['ArrowDown', 's'],
      label: 'Text nach unten scrollen',
      group: 'Skilltree',
      scope: 'skilltree',
      priority: 30,
      enabled,
      handler: () => scrollTextByStep(1)
    })
  )
}

function disposeTextNodeKeybinds() {
  while (keybindDisposers.length) {
    keybindDisposers.pop()()
  }
}

onMounted(() => {
  registerTextNodeKeybinds()
  refreshWheelScroll()
})

onBeforeUnmount(() => {
  disposeTextNodeKeybinds()
  scrollObserver?.disconnect()
  scrollObserver = null
})

function focusDescription(event) {
  const target = event?.target

  if (target?.closest?.('button, .q-btn, input, textarea, a')) {
    return
  }

  descriptionRef.value?.focus?.()
}

const size = computed(() => {
  const stored = props.data?.size ?? {}

  return {
    width: Math.max(MIN_WIDTH, Number(stored.width) || 300),
    height: Math.max(MIN_HEIGHT, Number(stored.height) || 160)
  }
})

const {style: resizeStyle, resizing, startResize, toggleDefaultSize} = useNodeResize({
  enabled: () => props.editMode,
  size,
  hasCustomSize: () => Boolean(props.data?.size?.width && props.data?.size?.height),
  zoom: () => props.zoom,
  minWidth: MIN_WIDTH,
  minHeight: MIN_HEIGHT,
  onEnd: size => emit('resize', size),
  onReset: () => emit('resize', null)
})
</script>

<style scoped lang="scss">
.skill-text-node {
  position: relative;

  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  min-width: 160px;
  min-height: 100px;
  padding: 10px 14px;

  border: 2px solid rgba(0, 0, 0, 0.18);
  border-radius: 18px;

  background: var(--skill-node-background, #ffffff);

  box-shadow: 0 4px 14px rgba(0, 0, 0, 0.16);

  color: #222;

  cursor: default;

  transition: border-color 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    border-color: rgba(0, 0, 0, 0.32);
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.16),
    0 0 12px rgba(0, 0, 0, 0.1);
  }

  &__body {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 6px;
    min-height: 0;
  }

  &__title {
    font-size: 14px;
    font-weight: 700;
    line-height: 1.3;

    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;

    font-size: 12.5px;
    line-height: 1.45;
  }

  &__empty {
    opacity: 0.5;
    font-style: italic;
  }

  &__title-input {
    width: 100%;
    padding: 4px 8px;

    border: 1px solid rgba(0, 0, 0, 0.16);
    border-radius: 8px;

    background: rgba(0, 0, 0, 0.03);
    color: inherit;

    font-size: 14px;
    font-weight: 700;

    &:focus {
      border-color: #a78bfa;
      outline: none;
    }
  }

  &__editor {
    display: flex;
    flex: 1;
    flex-direction: column;
    min-height: 0;
    overflow: hidden;

    // Der Rich-Text-Editor füllt die restliche Node-Höhe (Node ist frei
    // skalierbar). QEditor setzt seine Min-Höhe inline – hier aufheben und
    // stattdessen per Flex verteilen; der Inhalt scrollt intern.
    :deep(.rich-text-input),
    :deep(.q-editor) {
      display: flex;
      flex: 1;
      flex-direction: column;
      min-height: 0;
    }

    :deep(.q-editor__toolbar) {
      flex: 0 0 auto;
    }

    :deep(.q-editor__content) {
      flex: 1;
      // Mindestens zwei Zeilen (14 px × 1,5 Zeilenhöhe), damit der Editor
      // auch bei sehr kleiner Node nicht auf die Toolbar zusammenschrumpft.
      min-height: 42px !important;
      overflow-y: auto;
    }
  }

  &__menu {
    position: absolute;
    top: -15px;
    right: -15px;
    z-index: 6;

    opacity: 0;
    pointer-events: none;

    transition: opacity 0.15s ease;
  }

  &:hover .skill-text-node__menu,
  &:focus-within .skill-text-node__menu {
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
  }
}

@media (hover: none) {
  .skill-text-node__menu {
    opacity: 1;
    pointer-events: auto;
  }
}

// Verbindungspunkte
.skill-text-node :deep(.skill-text-node__handle-anchor) {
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

.skill-text-node :deep(.skill-text-node__handle-grab) {
  width: 10px;
  height: 10px;
  min-width: 0;
  min-height: 0;

  border: 1px solid rgba(0, 0, 0, 0.24);
  background: var(--skill-node-background, #ffffff);

  opacity: 0;

  transition: opacity 0.15s ease;
}

.skill-text-node:hover :deep(.skill-text-node__handle-grab),
.skill-text-node--edit :deep(.skill-text-node__handle-grab) {
  opacity: 1;
}

// DARK MODE
body.body--dark .skill-text-node {
  // Wie beim Header-Node: dunkle Fläche statt des weißen Designs.
  // Die Variable färbt auch die Greifpunkte und alle Kinder mit.
  --skill-node-background: #24212c;

  border-color: rgba(255, 255, 255, 0.18);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.45);
  color: #e5e7eb;

  &:hover {
    border-color: rgba(255, 255, 255, 0.34);
  }

  .skill-text-node__title-input {
    border-color: rgba(255, 255, 255, 0.18);
    background: rgba(255, 255, 255, 0.06);
  }

  .skill-text-node__menu-button {
    background: rgba(30, 30, 30, 0.85);
  }

  :deep(.skill-text-node__handle-grab) {
    border-color: rgba(255, 255, 255, 0.24);
  }
}
.skill-text-node__title--cyclable {
  cursor: pointer;
}
</style>
