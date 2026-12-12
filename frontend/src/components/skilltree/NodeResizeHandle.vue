<!--
  NODE-RESIZE-HANDLE

  Einheitlicher Griff unten rechts für alle Skilltree-Node-Typen.
  Optik und Geste kommen aus `useNodeResize`; die Node-Komponente
  liefert nur `data.size`, Zoom und den Speicher-Callback.
-->
<template>
  <div
    class="node-resize-handle"
    :class="{'node-resize-handle--active': active}"
    role="separator"
    aria-label="Größe ändern (Doppelklick: Standardgröße umschalten)"
    aria-orientation="horizontal"
    @pointerdown.prevent.stop="handlePointerDown"
  />
</template>

<script setup>
let lastPointerDown = 0

defineProps({
  active: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['start', 'toggle-default'])

function handlePointerDown(event) {
  const now = Date.now()

  // Zweiter Klick innerhalb des Fensters = Doppelklick → Reset/Restore.
  if (event.button === 0 && now - lastPointerDown < 320) {
    lastPointerDown = 0
    emit('toggle-default')

    return
  }

  lastPointerDown = now
  emit('start', event)
}
</script>

<style scoped lang="scss">
.node-resize-handle {
  position: absolute;
  right: 2px;
  bottom: 2px;
  z-index: 6;

  width: 14px;
  height: 14px;

  border-right: 2px solid currentColor;
  border-bottom: 2px solid currentColor;
  border-radius: 0 0 4px 0;

  opacity: 0.35;

  cursor: nwse-resize;
  touch-action: none;

  &:hover,
  &--active {
    opacity: 0.9;
  }

  &--active {
    cursor: grabbing;
  }
}
</style>
