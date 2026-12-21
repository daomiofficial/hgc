<template>
  <!--
    Flache Listen-Leiste: sitzt innerhalb der Listen-Sektion direkt über der
    Liste (außerhalb des Scrollbereichs) und bleibt beim Scrollen stehen.
  -->
  <div class="library-list-bar">
    <slot />
  </div>
</template>

<script setup>
// Reine Layout-Hülle; Inhalte kommen über den Default-Slot.
</script>

<style scoped>
.library-list-bar {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: flex-end;
  gap: 8px;
  min-height: 30px;
  padding: 3px 8px;
  border-bottom: 1px solid color-mix(in srgb, currentColor 12%, transparent);
}
</style>
