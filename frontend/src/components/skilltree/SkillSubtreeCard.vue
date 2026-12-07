<template>
  <div
    class="skill-subtree-card"
    :class="{
      'skill-subtree-card--missing': data.missing,
      'skill-subtree-card--editable': data.editable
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
      class="skill-subtree-card__handle-anchor"
    />

    <Handle
      id="anchor-bottom"
      type="source"
      :position="Position.Bottom"
      :connectable="false"
      class="skill-subtree-card__handle-anchor"
    />

    <!-- Greifpunkte: nur im Edit-Modus sichtbar. -->
    <Handle
      id="grab-top"
      type="target"
      :position="Position.Top"
      class="skill-subtree-card__handle-grab"
    />

    <Handle
      id="grab-bottom"
      type="source"
      :position="Position.Bottom"
      class="skill-subtree-card__handle-grab"
    />

    <div class="skill-subtree-card__icon">
      <q-icon
        :name="data.missing ? 'mdi-alert-outline' : 'mdi-file-link-outline'"
        size="24px"
      />
    </div>

    <div class="skill-subtree-card__body">
      <div class="skill-subtree-card__title">
        {{ data.title }}
      </div>

      <div class="skill-subtree-card__meta">
        <template v-if="data.missing">
          Sub-Tree fehlt
        </template>
        <template v-else>
          Referenz
          · Verlinkung
          · {{ data.skillCount }} Skills
        </template>
      </div>

      <div
        v-if="!data.missing"
        class="skill-subtree-card__progress"
      >
        <div
          class="skill-subtree-card__progress-value"
          :style="{width: `${data.progress}%`}"
        />
      </div>
    </div>

    <div class="skill-subtree-card__actions">
      <q-btn
        class="toolbar-btn"
        flat
        round
        dense
        :icon="data.missing ? 'mdi-alert-outline' : 'mdi-arrow-top-right'"
        aria-label="Sub-Tree einzeln öffnen"
        @pointerdown.stop
        @click.stop="emit('open', data.treeId)"
      >
        <q-tooltip>Sub-Tree einzeln öffnen</q-tooltip>
      </q-btn>
    </div>

    <!-- 3-Punkte-Menü: gleiches Design/Position wie bei den Skill-Nodes -->
    <div
      v-if="data.editable"
      class="skill-subtree-card__menu"
      :class="{'skill-subtree-card__menu--open': isMenuOpen}"
      @pointerdown.stop
    >
      <q-btn
        class="skill-subtree-card__menu-button toolbar-btn"
        flat
        round
        dense
        icon="mdi-dots-vertical"
        aria-label="Referenz-Menü"
        @click.stop
      >
        <q-menu
          anchor="bottom right"
          self="top right"
          @show="isMenuOpen = true"
          @hide="isMenuOpen = false"
        >
          <q-list dense style="min-width: 230px">
            <q-item
              v-if="!data.missing"
              clickable
              v-close-popup
              @click="emit('embed', data.treeId)"
            >
              <q-item-section avatar>
                <q-icon
                  name="mdi-file-tree-outline"
                  size="18px"
                />
              </q-item-section>

              <q-item-section>
                Als aufklappbaren Subtree einbetten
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
import {computed, ref} from 'vue'
import {Handle, Position} from '@vue-flow/core'
import NodeBranchControls from '@/components/skilltree/NodeBranchControls.vue'
import {useNodeBranchReveal} from '@/composables/useNodeBranchReveal'

const props = defineProps({
  data: {
    type: Object,
    required: true
  }
})

// Einklapp-Chevrons: gleiche Hover-/Auswahl-Logik wie der Skill-Node.
const {reveal: branchReveal, onPointerenter: onBranchPointerEnter, onPointerleave: onBranchPointerLeave} =
  useNodeBranchReveal(computed(() => props.data?.detailSelected))

const emit = defineEmits([
  'open',
  'remove',
  'embed',
  'toggle-collapse',
  'toggle-isolate',
  'toggle-self-collapse',
  'expand-all',
  'expand-keep-folded',
  'expand-tree',
  'expand-folded'
])

const isMenuOpen = ref(false)
</script>

<style scoped lang="scss">
.skill-subtree-card {
  position: relative;

  display: flex;
  align-items: center;
  gap: 12px;

  width: 300px;
  padding: 12px 14px;

  border: 1px solid color-mix(in srgb, var(--q-primary) 42%, transparent);
  border-radius: 14px;

  background: color-mix(in srgb, var(--q-primary) 7%, transparent);

  color: inherit;

  cursor: default;
  user-select: none;

  transition:
    border-color 0.15s ease,
    background 0.15s ease;

  &:hover {
    border-color: var(--q-primary);
    background: color-mix(in srgb, var(--q-primary) 12%, transparent);
  }

  &--missing {
    border-color: var(--q-warning);
    cursor: default;
  }

  &--editable {
    cursor: grab;

    &:active {
      cursor: grabbing;
    }
  }

  &__icon {
    display: flex;
    align-items: center;
    justify-content: center;

    flex-shrink: 0;

    width: 38px;
    height: 38px;

    border-radius: 10px;

    background: color-mix(in srgb, currentColor 9%, transparent);

    opacity: 0.85;
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__title {
    font-size: 14px;
    font-weight: 700;
    line-height: 1.25;

    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  &__meta {
    margin-top: 3px;

    font-size: 11px;
    line-height: 1.3;

    opacity: 0.62;
  }

  &__progress {
    height: 4px;

    margin-top: 8px;

    border-radius: 999px;

    background: color-mix(in srgb, currentColor 14%, transparent);

    overflow: hidden;
  }

  &__progress-value {
    height: 100%;

    border-radius: inherit;

    background: var(--q-primary);

    transition: width 0.25s ease;
  }

  &__actions {
    display: flex;
    align-items: center;
    flex-shrink: 0;
    gap: 2px;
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
  .skill-subtree-card__menu {
    opacity: 1;
    pointer-events: auto;
  }
}

// Verbindungspunkte (wie Skill-/Header-Nodes)
.skill-subtree-card :deep(.skill-subtree-card__handle-anchor) {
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

.skill-subtree-card :deep(.skill-subtree-card__handle-anchor.vue-flow__handle-top) {
  top: -1px;
}

.skill-subtree-card :deep(.skill-subtree-card__handle-anchor.vue-flow__handle-bottom) {
  bottom: -1px;
}

.skill-subtree-card:not(.skill-subtree-card--editable) :deep(.skill-subtree-card__handle-grab) {
  visibility: hidden;
  pointer-events: none;
}

.skill-subtree-card--editable :deep(.skill-subtree-card__handle-grab.vue-flow__handle-top) {
  top: -14px;
}

.skill-subtree-card--editable :deep(.skill-subtree-card__handle-grab.vue-flow__handle-bottom) {
  bottom: -14px;
}
</style>
