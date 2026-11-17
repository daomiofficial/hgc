<template>
  <q-page
    class="skill-tree-page"
    :style-fn="pageStyle"
  >
    <SkillTree />
  </q-page>
</template>

<script setup>
import {onMounted, onUnmounted} from 'vue'
import SkillTree from '@/components/skilltree/SkillTree.vue'

/*
 * Quasar übergibt hier die aktuelle Header-/Footer-Höhe sowie die
 * verfügbare Viewport-Höhe. Die Seite füllt damit exakt den sichtbaren
 * Bereich – 90vh + Header erzeugte sonst einen vertikalen Scrollbalken.
 */
function pageStyle(offset, height) {
  // Abrunden: Quasar kann Header-/Viewport-Höhen fraktional liefern
  // (Skalierung, Zoom). Ein aufgerundeter Bruchteil erzeugt sonst einen
  // 1-px-Dokument-Scrollbalken auf der ganzen Seite.
  const available = Math.max(0, Math.floor(height - offset))

  return {
    height: `${available}px`,
    minHeight: `${available}px`
  }
}

// Der Skilltree braucht keinen Dokument-Scroll: Pannen/Zoomen läuft im
// Canvas. Damit kann auch ein einzelner Rundungs-Pixel keinen
// Scrollbalken am Fensterrand erzeugen.
const NO_SCROLL_CLASS = 'skill-tree-page-no-scroll'

onMounted(() => document.documentElement.classList.add(NO_SCROLL_CLASS))
onUnmounted(() => document.documentElement.classList.remove(NO_SCROLL_CLASS))
</script>

<style scoped>
.skill-tree-page {
  overflow: hidden;
}
</style>

<style>
html.skill-tree-page-no-scroll,
html.skill-tree-page-no-scroll body {
  overflow: hidden;
}
</style>
