<template>
  <div
    class="world-peace-node"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
  >
    <Handle
      id="top"
      type="source"
      :position="Position.Top"
    />

    <Handle
      id="bottom"
      type="target"
      :position="Position.Bottom"
    />

    <div class="world-peace-node-paper">
      <div class="world-peace-node-label">
        {{ data.label }}
      </div>
    </div>

    <q-tooltip
      v-if="tooltipText"
      ref="tooltip"
      no-parent-event
      anchor="top middle"
      self="bottom middle"
      :offset="[0, 12]"
      class="world-peace-node-tooltip"
    >
      <div class="text-weight-bold">
        {{ data.label }}
      </div>

      <div class="world-peace-node-description">
        {{ tooltipText }}
      </div>

      <div class="world-peace-node-tooltip-hint">
        Klicken für Details
      </div>
    </q-tooltip>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'
import {Handle, Position} from '@vue-flow/core'

const props = defineProps({
  data: {
    type: Object,
    required: true
  }
})

const tooltip = ref(null)

// Kurzinfo für den Hover-Tooltip: summary bevorzugt, sonst gekürzte Beschreibung.
const TOOLTIP_MAX_LENGTH = 140

const tooltipText = computed(() => {
  const data = props.data

  if (data.summary) {
    return data.summary
  }

  const text = data.description ?? data.explanation ?? ''

  if (!text) {
    return ''
  }

  return text.length > TOOLTIP_MAX_LENGTH
    ? `${text.slice(0, TOOLTIP_MAX_LENGTH).trimEnd()}…`
    : text
})

const handleMouseEnter = event => {
  if (event.pointerType === 'touch') {
    return
  }

  tooltip.value?.show()
}

const handleMouseLeave = event => {
  if (event.pointerType === 'touch') {
    return
  }

  tooltip.value?.hide()
}
</script>

<style>
.world-peace-node {
  width: 100%;
  height: 100%;

  display: flex;
  align-items: center;
  justify-content: center;

  cursor: pointer;

  touch-action: manipulation;
}

.world-peace-node-paper {
  width: 88%;
  height: 88%;

  display: flex;
  align-items: center;
  justify-content: center;

  padding: 12px;

  text-align: center;

  background:
    radial-gradient(
      ellipse at center,
      #f4dfaa 0%,
      #e8c987 70%,
      #d5b36c 100%
    );

  color: #3d2a16;

  border: 2px solid #76552d;
  outline: 1px solid rgba(90, 55, 20, 0.35);
  outline-offset: 3px;

  box-shadow:
    2px 3px 5px rgba(40, 25, 10, 0.35),
    inset 0 0 12px rgba(90, 55, 20, 0.18);

  transform: rotate(-1deg);

  font-family: Georgia, 'Times New Roman', serif;
  font-weight: bold;
  font-size: 15px;

  position: relative;
}

.world-peace-node-paper::before {
  content: '';

  position: absolute;

  inset: 5px;

  border: 1px dashed rgba(90, 55, 20, 0.25);

  pointer-events: none;
}

.world-peace-node-label {
  position: relative;
  z-index: 1;
}

.world-peace-node-tooltip {
  max-width: 320px;

  padding: 12px 14px;

  background:
    radial-gradient(
      ellipse at center,
      #f4dfaa 0%,
      #e8c987 70%,
      #d5b36c 100%
    );

  color: #3d2a16;

  border: 2px solid #76552d;
  border-radius: 2px;

  box-shadow:
    3px 4px 8px rgba(40, 25, 10, 0.45),
    inset 0 0 14px rgba(90, 55, 20, 0.18);

  font-family: Georgia, 'Times New Roman', serif;
  font-size: 14px;
  line-height: 1.4;

  position: relative;
}

/* Innere gestrichelte "Kartenkante" */
.world-peace-node-tooltip::before {
  content: '';

  position: absolute;

  inset: 5px;

  border: 1px dashed rgba(90, 55, 20, 0.3);

  pointer-events: none;
}

/* Überschrift */
.world-peace-node-tooltip .text-weight-bold {
  position: relative;
  z-index: 1;

  margin-bottom: 5px;

  font-size: 16px;
  letter-spacing: 0.3px;
}

/* Beschreibung */
.world-peace-node-description {
  position: relative;
  z-index: 1;

  white-space: pre-line;

  margin-top: 4px;
}

/* Hinweis, dass ein Klick das Detail-Panel öffnet */
.world-peace-node-tooltip-hint {
  position: relative;
  z-index: 1;

  margin-top: 8px;
  padding-top: 6px;

  border-top: 1px solid rgba(90, 55, 20, 0.3);

  font-size: 11px;
  font-style: italic;

  opacity: 0.7;
}

@media (max-width: 600px) {
  .world-peace-node-tooltip {
    max-width: 220px;

    padding: 8px 10px;

    font-size: 10px;
    line-height: 1.35;
  }

  .world-peace-node-tooltip .text-weight-bold {
    font-size: 12px;
    margin-bottom: 3px;
  }

  .world-peace-node-description {
    margin-top: 2px;
  }
}

.world-peace-node-description {
  white-space: pre-line;
  margin-top: 4px;
}

.vue-flow__handle {
  opacity: 0;
}
</style>
