<template>
  <div
    class="skill-subtree-frame"
    :class="{
      'skill-subtree-frame--collapsed': !data.expanded,
      'skill-subtree-frame--editable': data.editable
    }"
    :style="{
      width: `${data.width}px`,
      height: `${data.height}px`
    }"
    @pointerenter="onBranchPointerEnter"
    @pointerleave="onBranchPointerLeave"
  >
    <!-- Anker: exakt am Rahmen, nur für die Kantengeometrie. -->
    <Handle
      id="anchor-top"
      type="target"
      :position="Position.Top"
      :connectable="false"
      class="skill-subtree-frame__handle-anchor"
    />

    <Handle
      id="anchor-bottom"
      type="source"
      :position="Position.Bottom"
      :connectable="false"
      class="skill-subtree-frame__handle-anchor"
    />

    <!-- Greifpunkte: nur im Edit-Modus sichtbar. -->
    <Handle
      id="grab-top"
      type="target"
      :position="Position.Top"
      class="skill-subtree-frame__handle-grab"
    />

    <Handle
      id="grab-bottom"
      type="source"
      :position="Position.Bottom"
      class="skill-subtree-frame__handle-grab"
    />

    <!-- Pan-Fläche: Klicks/Ziehen im Sub-Canvas verschieben den
         Haupt-Canvas, nicht den Sub-Tree. Nur der Titel-Header zieht den
         Rahmen. Die eingebetteten Nodes liegen als eigene Vue-Flow-Nodes
         darüber und bleiben unberührt. -->
    <div
      class="skill-subtree-frame__pan"
      @pointerdown.stop="startCanvasPan"
    />

    <div
      class="skill-subtree-frame__header"
    >
      <div class="skill-subtree-frame__icon">
        <q-icon
          name="mdi-file-tree-outline"
          size="18px"
        />
      </div>

      <div class="skill-subtree-frame__body">
        <div class="skill-subtree-frame__title">
          {{ data.title }}
        </div>

        <div class="skill-subtree-frame__meta">
          Subtree
          · {{ data.skillCount }} Skills
          <template v-if="data.expanded">
            · {{ data.masteredCount }} gemeistert
          </template>
          <template v-else>
            · zugeklappt
          </template>
        </div>
      </div>

      <div class="skill-subtree-frame__actions">
        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          :icon="data.expanded ? 'mdi-chevron-up' : 'mdi-chevron-down'"
          :aria-label="data.expanded ? 'Sub-Tree zuklappen' : 'Sub-Tree aufklappen'"
          @pointerdown.stop
          @click.stop="emit('toggle', data.treeId)"
        >
          <q-tooltip>
            {{ data.expanded ? 'Sub-Tree zuklappen' : 'Sub-Tree aufklappen' }}
          </q-tooltip>
        </q-btn>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="mdi-arrow-top-right"
          aria-label="Sub-Tree einzeln öffnen"
          @pointerdown.stop
          @click.stop="emit('open', data.treeId)"
        >
          <q-tooltip>Sub-Tree einzeln öffnen</q-tooltip>
        </q-btn>
      </div>

      <!-- 3-Punkte-Menü: am Header (= Karte) oben rechts, wie bei SkillNodes -->
      <div
        v-if="data.editable"
        class="skill-subtree-frame__menu"
      :class="{'skill-subtree-frame__menu--open': isMenuOpen}"
      @pointerdown.stop
    >
      <q-btn
        class="skill-subtree-frame__menu-button toolbar-btn"
        flat
        round
        dense
        icon="mdi-dots-vertical"
        aria-label="Subtree-Menü"
        @click.stop
      >
        <q-menu
          anchor="bottom right"
          self="top right"
          @show="isMenuOpen = true"
          @hide="isMenuOpen = false"
        >
          <q-list dense style="min-width: 250px">
            <q-item
              clickable
              v-close-popup
              @click="emit('toggle', data.treeId)"
            >
              <q-item-section avatar>
                <q-icon
                  :name="data.expanded ? 'mdi-chevron-up' : 'mdi-chevron-down'"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                {{ data.expanded ? 'Subtree zuklappen' : 'Subtree aufklappen' }}
              </q-item-section>
            </q-item>

            <q-item
              clickable
              v-close-popup
              @click="emit('reference', data.treeId)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-card-text-outline"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Nur als Link anzeigen
              </q-item-section>
            </q-item>

            <q-item
              clickable
              v-close-popup
              @click="emit('remove', data.treeId)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-delete-outline"
                  size="18px"
                  color="negative"
                />
              </q-item-section>

              <q-item-section class="text-negative">
                „{{ data.title }}“ löschen
              </q-item-section>
            </q-item>
          </q-list>
        </q-menu>
        </q-btn>
      </div>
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
  </div>
</template>

<script setup>
import {computed, onUnmounted, ref} from 'vue'
import {Handle, Position, useVueFlow} from '@vue-flow/core'
import NodeBranchControls from '@/components/skilltree/NodeBranchControls.vue'
import {useNodeBranchReveal} from '@/composables/useNodeBranchReveal'

const props = defineProps({
  data: {
    type: Object,
    required: true
  }
})

const emit = defineEmits([
  'toggle',
  'open',
  'remove',
  'reference',
  'toggle-collapse',
  'toggle-isolate',
  'toggle-self-collapse',
  'expand-all',
  'expand-keep-folded',
  'expand-tree',
  'expand-folded'
])

// Einklapp-Chevrons: gleiche Hover-/Auswahl-Logik wie der Skill-Node.
const {reveal: branchReveal, onPointerenter: onBranchPointerEnter, onPointerleave: onBranchPointerLeave} =
  useNodeBranchReveal(computed(() => props.data?.detailSelected))

const isMenuOpen = ref(false)

// ── Pan im Sub-Canvas ─────────────────────────────────────────────────
// Ziehen auf der Fläche (außer Titel und Nodes) verschiebt den Haupt-
// Canvas. Nur der Header zieht den Sub-Tree-Rahmen selbst.
const {getViewport, setViewport} = useVueFlow()

let panState = null

function stopCanvasPan() {
  panState = null
  window.removeEventListener('pointermove', moveCanvasPan)
  window.removeEventListener('pointerup', stopCanvasPan)
  window.removeEventListener('pointercancel', stopCanvasPan)
  document.body.style.cursor = ''
}

function moveCanvasPan(event) {
  if (!panState) {
    return
  }

  event.preventDefault()

  setViewport({
    x: panState.viewport.x + (event.clientX - panState.x),
    y: panState.viewport.y + (event.clientY - panState.y),
    zoom: panState.viewport.zoom
  })
}

function startCanvasPan(event) {
  if (event.button !== 0) {
    return
  }

  event.preventDefault()
  event.stopPropagation()

  panState = {
    x: event.clientX,
    y: event.clientY,
    viewport: {...getViewport()}
  }

  document.body.style.cursor = 'grabbing'
  window.addEventListener('pointermove', moveCanvasPan)
  window.addEventListener('pointerup', stopCanvasPan)
  window.addEventListener('pointercancel', stopCanvasPan)
}

onUnmounted(stopCanvasPan)

</script>

<style scoped lang="scss">
.skill-subtree-frame {
  position: relative;

  border: 1px dashed color-mix(in srgb, currentColor 30%, transparent);
  border-radius: 18px;

  background: color-mix(in srgb, currentColor 2.5%, transparent);

  color: inherit;

  // Der Rahmen selbst darf keine Klicks abfangen – nur der Header.
  pointer-events: none;

  &--collapsed {
    width: 300px !important;
    height: 64px !important;

    background: color-mix(in srgb, currentColor 6%, transparent);
  }

  // Ausgeklappter Sub-Tree liegt als Top-Layer über dem Hauptbaum:
  // Blur auf alles darunter + sanfter Primary-Schleier/Tiefe.
  &:not(.skill-subtree-frame--collapsed) {
    background:
      linear-gradient(
        180deg,
        color-mix(in srgb, var(--q-primary) 7%, rgba(8, 8, 14, 0.24)),
        color-mix(in srgb, var(--q-primary) 3%, rgba(8, 8, 14, 0.34))
      );

    -webkit-backdrop-filter: blur(10px) saturate(1.05);
    backdrop-filter: blur(10px) saturate(1.05);

    border-color: color-mix(in srgb, var(--q-primary) 28%, transparent);

    box-shadow:
      0 18px 50px rgba(0, 0, 0, 0.35),
      inset 0 0 60px color-mix(in srgb, var(--q-primary) 8%, transparent);
  }

  /* Fläche zieht den Haupt-Canvas; der Header (z-index 2) den Rahmen. */
  &__pan {
    position: absolute;
    inset: 0;
    z-index: 1;

    border-radius: inherit;

    pointer-events: auto;
    cursor: grab;

    &:active {
      cursor: grabbing;
    }
  }

  &__header {
    position: absolute;
    top: 8px;
    left: 8px;
    z-index: 2;

    display: flex;
    align-items: center;
    gap: 8px;

    max-width: calc(100% - 16px);
    padding: 7px 9px;

    border: 1px dashed color-mix(in srgb, currentColor 32%, transparent);
    border-radius: 12px;

    background: color-mix(in srgb, currentColor 8%, transparent);

    pointer-events: auto;
    cursor: default;
  }

  &--collapsed &__header {
    top: 50%;
    right: 8px;
    max-width: none;

    // Zugeklappt vertikal zentrieren, damit der Abstand zum gestrichelten
    // Rahmen oben und unten gleich ist (die Höhe hängt vom Inhalt ab).
    transform: translateY(-50%);
  }

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;

    flex-shrink: 0;

    width: 30px;
    height: 30px;

    border-radius: 8px;

    background: color-mix(in srgb, currentColor 8%, transparent);

    opacity: 0.8;
  }

  &__body {
    min-width: 0;
  }

  &__title {
    max-width: 180px;

    font-size: 13px;
    font-weight: 700;
    line-height: 1.2;

    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__meta {
    margin-top: 2px;

    font-size: 10px;
    line-height: 1.3;

    opacity: 0.6;
  }

  &__actions {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: 1px;

    margin-left: auto;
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
  &__header:hover &__menu,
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
  .skill-subtree-frame__menu {
    opacity: 1;
    pointer-events: auto;
  }
}

// Verbindungspunkte (wie Skill-/Header-Nodes)
.skill-subtree-frame :deep(.skill-subtree-frame__handle-anchor) {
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

.skill-subtree-frame :deep(.skill-subtree-frame__handle-anchor.vue-flow__handle-top) {
  top: -1px;
}

.skill-subtree-frame :deep(.skill-subtree-frame__handle-anchor.vue-flow__handle-bottom) {
  bottom: -1px;
}

.skill-subtree-frame:not(.skill-subtree-frame--editable) :deep(.skill-subtree-frame__handle-grab) {
  visibility: hidden;
  pointer-events: none;
}

.skill-subtree-frame--editable :deep(.skill-subtree-frame__handle-grab.vue-flow__handle-top) {
  top: -14px;
}

.skill-subtree-frame--editable :deep(.skill-subtree-frame__handle-grab.vue-flow__handle-bottom) {
  bottom: -14px;
}
</style>
