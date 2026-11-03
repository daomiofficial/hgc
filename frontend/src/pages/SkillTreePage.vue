<template>
  <q-page
    class="skill-tree-page"
    :style-fn="pageStyle"
  >
    <SkillTree />
  </q-page>
</template>

<script setup>
import SkillTree from '@/components/skilltree/SkillTree.vue'

/*
 * Quasar übergibt hier die aktuelle Header-/Footer-Höhe sowie die
 * verfügbare Viewport-Höhe. Die Seite füllt damit exakt den sichtbaren
 * Bereich – 90vh + Header erzeugte sonst einen vertikalen Scrollbalken.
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
.skill-tree-page {
  overflow: hidden;
}
</style>
