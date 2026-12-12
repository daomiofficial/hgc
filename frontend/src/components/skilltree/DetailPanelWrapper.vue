<template>
  <!--
    Reusable Detail-Panel-Hülle: nur Rahmen, 3 Sections (Header, Inhalt,
    Footer), Separatoren, Scroll-Logik, Mobile-Sheet und Drag-Handle.
    Keine Fachlogik – Header/Footer/Content kommen als Slots.
  -->
  <div
    v-if="show"
    class="skill-detail-panel"
    :class="positionClass"
    :style="panelVars"
  >
    <div
      v-if="draggable"
      class="skill-detail-panel__drag-handle"
      @pointerdown="emit('dragstart', $event)"
      @pointermove="emit('dragmove', $event)"
      @pointerup="emit('dragend', $event)"
      @pointercancel="emit('dragend', $event)"
    >
      <div class="skill-detail-panel__drag-bar" />
    </div>

    <slot name="header" />

    <q-separator class="skill-detail-panel__separator" />

    <div class="skill-detail-panel__scroll">
      <slot name="content" />
    </div>

    <template v-if="showFooter">
      <q-separator class="skill-detail-panel__separator" />

      <div class="skill-detail-panel__footer">
        <slot name="footer" />
      </div>
    </template>
  </div>
</template>

<script setup>
import {computed} from 'vue'

const props = defineProps({
  show: {
    type: Boolean,
    default: true
  },

  // Footer-Section (Trenner + fixierter Bereich) nur rendern, wenn Inhalt kommt.
  showFooter: {
    type: Boolean,
    default: false
  },

  // Mobil: Drag-Handle zum Ziehen des Sheets.
  draggable: {
    type: Boolean,
    default: false
  },

  // Ecke des Viewports: top-right (Default), top-left,
  // bottom-right, bottom-left.
  position: {
    type: String,
    default: 'top-right',
    validator: value => [
      'top-right',
      'top-left',
      'bottom-right',
      'bottom-left'
    ].includes(value)
  },

  // Abstand zum Viewport-Rand (px oder CSS-Länge).
  edgePadding: {
    type: [Number, String],
    default: 24
  },

  // Panelbreite (px oder CSS-Länge); mobil immer 100 %.
  width: {
    type: [Number, String],
    default: 360
  }
})

const emit = defineEmits(['dragstart', 'dragmove', 'dragend'])

function cssLength(value) {
  return typeof value === 'number' ? `${value}px` : String(value)
}

const positionClass = computed(
  () => `skill-detail-panel--pos-${props.position}`
)

const panelVars = computed(() => ({
  '--detail-panel-width': cssLength(props.width),
  '--detail-panel-offset': cssLength(props.edgePadding)
}))
</script>

<style scoped lang="scss">
.skill-detail-panel {
  position: absolute;
  z-index: 1000;

  display: flex;
  flex-direction: column;

  width: var(--detail-panel-width, 360px);
  max-height: calc(100% - var(--detail-panel-offset, 24px) * 2);
  overflow: hidden;
  padding: 0;

  --skill-detail-pad-x: 16px;
  --skill-detail-pad-y: 12px;

  background: white;

  border: 2px solid var(--skill-detail-rarity-color);

  border-radius: 16px;

  box-shadow: var(--skill-detail-glow),
  0 8px 30px rgba(0, 0, 0, 0.15);

  color: #222;

  // Stats: feste Farben, nie Theme/Primary/Secondary.
  --skill-detail-rarity-color: var(--skill-node-color-common, #9ca3af);
  // Mastery-Balken/-Buttons im Panel folgen der Reward-Animation,
  // nicht der Rarity (Quelle: data/rewardStyles.js → mastery.color).
  --skill-stat-mastery-color: #ed4102;
  --skill-stat-xp-color: #38bdf8;

  // Optionsblock im Header-Panel: theme-aware, sehr zurückhaltend.
  --skill-detail-option-border: rgba(0, 0, 0, 0.12);
  --skill-detail-option-background: rgba(0, 0, 0, 0.035);

  transition: border-color 0.2s ease,
  box-shadow 0.2s ease;
}

body.body--dark .skill-detail-panel {
  --skill-detail-option-border: rgba(255, 255, 255, 0.14);
  --skill-detail-option-background: rgba(255, 255, 255, 0.045);

  background: #1d1d1d;
  color: #ffffff;

  border-color: var(--skill-detail-rarity-color);

  box-shadow: var(--skill-detail-glow),
  0 8px 30px rgba(0, 0, 0, 0.5);
}

// Position: Ecke + Abstand zum Viewport-Rand.
.skill-detail-panel--pos-top-right {
  top: var(--detail-panel-offset, 24px);
  right: var(--detail-panel-offset, 24px);
}

.skill-detail-panel--pos-top-left {
  top: var(--detail-panel-offset, 24px);
  left: var(--detail-panel-offset, 24px);
}

.skill-detail-panel--pos-bottom-right {
  right: var(--detail-panel-offset, 24px);
  bottom: var(--detail-panel-offset, 24px);
}

.skill-detail-panel--pos-bottom-left {
  bottom: var(--detail-panel-offset, 24px);
  left: var(--detail-panel-offset, 24px);
}

.skill-detail-panel__drag-handle {
  display: none;
}

.skill-detail-panel__scroll {
  flex: 1 1 auto;

  min-height: 0;

  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;

  padding: 16px var(--skill-detail-pad-x);
}

.skill-detail-panel__footer {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;

  padding: var(--skill-detail-pad-y) var(--skill-detail-pad-x);
}

// Trennlinien: Header/Footer bleiben stehen, nur der Inhalt scrollt.
.skill-detail-panel__separator {
  flex: 0 0 1px;

  width: 100%;
  height: 1px;
  min-height: 1px;
  max-height: 1px;
  margin: 0;

  box-sizing: border-box;

  border: 0 !important;
  background: color-mix(
    in srgb,
    var(--skill-detail-rarity-color) 55%,
    transparent
  ) !important;

  opacity: 0.5;
}

// Default/Weiß (common): Trennlinie noch zurückhaltender; gemeisterte
// Common-Skills behalten den Gold-Trenner (mastered überschreibt Rarity).
.skill-detail-panel--rarity-common:not(.skill-detail-panel--mastered)
  .skill-detail-panel__separator {
  opacity: 0.3;
}

// Rarity-/Typ-Farben als CSS-Variablen für alle Slot-Inhalte.
.skill-detail-panel--rarity-common {
  --skill-detail-rarity-color: var(--skill-node-color-common);
  --skill-detail-rarity-label-color: var(--skill-node-color-common);
  --skill-detail-rarity-label-glow: var(--skill-node-glow-common);
  --skill-detail-glow: var(--skill-node-glow-common);
}

.skill-detail-panel--header-node {
  --skill-detail-rarity-color: #7C3AED;
  --skill-detail-glow: 0 0 10px rgba(124, 58, 237, 0.3);
}

.skill-detail-panel--rarity-uncommon {
  --skill-detail-rarity-color: var(--skill-node-color-uncommon);
  --skill-detail-rarity-label-color: var(--skill-node-color-uncommon);
  --skill-detail-rarity-label-glow: var(--skill-node-glow-uncommon);
  --skill-detail-glow: var(--skill-node-glow-uncommon);
}

.skill-detail-panel--rarity-rare {
  --skill-detail-rarity-color: var(--skill-node-color-rare);
  --skill-detail-rarity-label-color: var(--skill-node-color-rare);
  --skill-detail-rarity-label-glow: var(--skill-node-glow-rare);
  --skill-detail-glow: var(--skill-node-glow-rare);
}

.skill-detail-panel--rarity-epic {
  --skill-detail-rarity-color: var(--skill-node-color-epic);
  --skill-detail-rarity-label-color: var(--skill-node-color-epic);
  --skill-detail-rarity-label-glow: var(--skill-node-glow-epic);
  --skill-detail-glow: var(--skill-node-glow-epic);
}

.skill-detail-panel--rarity-legendary {
  --skill-detail-rarity-color: var(--skill-node-color-legendary);
  --skill-detail-rarity-label-color: var(--skill-node-color-legendary);
  --skill-detail-rarity-label-glow: var(--skill-node-glow-legendary);
  --skill-detail-glow: var(--skill-node-glow-legendary);
}

.skill-detail-panel--mastered {
  --skill-detail-rarity-color: var(--skill-node-color-mastered);
  --skill-detail-glow: var(--skill-node-glow-mastered);
}

// MOBILE LAYOUT
@media (max-width: 600px) {
  .skill-detail-panel__separator {
    display: block;

    flex-shrink: 0;
  }

  .skill-detail-panel {
    top: auto;
    right: 0;
    bottom: 0;
    left: 0;

    width: 100%;
    height: var(--mobile-sheet-height);

    max-height: none;

    padding: 0;

    border: none;
    border-radius: 18px 18px 0 0;

    overflow: hidden;

    display: flex;
    flex-direction: column;

    transition: height 0.25s ease;

    box-shadow: 0 -8px 30px rgba(0, 0, 0, 0.2);
  }

  .skill-detail-panel--mobile-dragging {
    transition: none;
  }

  .skill-detail-panel__drag-handle {
    flex-shrink: 0;

    display: flex;
    align-items: center;
    justify-content: center;

    height: 32px;

    cursor: grab;

    touch-action: none;
    user-select: none;
  }

  .skill-detail-panel__drag-handle:active {
    cursor: grabbing;
  }

  .skill-detail-panel__drag-bar {
    width: 42px;
    height: 4px;

    border-radius: 999px;

    background: #bbb;
  }

  body.body--dark .skill-detail-panel__drag-bar {
    background: #666;
  }

  .skill-detail-panel__scroll {
    flex: 1;

    min-height: 0;

    overflow-y: auto;
    overflow-x: hidden;

    padding: 16px;

    overscroll-behavior: contain;
    -webkit-overflow-scrolling: touch;
  }

  .skill-detail-panel__footer {
    margin-top: 0;
    padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px));

    background: inherit;
  }
}
</style>
