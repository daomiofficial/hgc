<template>
  <q-page
    class="skill-tree-focus-page"
    :style-fn="pageStyle"
  >
    <SkillTreeFocusView />
  </q-page>
</template>

<script setup>
import SkillTreeFocusView from '@/components/skilltree/SkillTreeFocusView.vue'

/*
 * Wie bei der normalen Skilltree-Seite: Die Fokus-Ansicht füllt exakt den
 * sichtbaren Bereich unter dem Header, damit die drei Spalten ohne
 * Seiten-Scrollbalken nebeneinander passen.
 */
function pageStyle(offset, height) {
  const available = Math.max(0, height - offset)

  return {
    height: `${available}px`,
    minHeight: `${available}px`
  }
}
</script>

<style scoped>
.skill-tree-focus-page {
  overflow: hidden;
}
</style>
