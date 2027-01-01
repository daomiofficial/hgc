<!--
  DJ-Overlay-Fenster: schwebende Bühne für Spektren, Surfer-Canvas und
  Live-Controls. Position/Größe/Drag/Resize kommen per Fallthrough-Attrs aus
  dem AudioPlayer; der Inhalt wird als Default-Slot gerendert.
-->
<template>
  <div class="dj-overlay">
    <slot />
  </div>
</template>

<script setup>
import {ref} from 'vue'

const rootEl = ref(null)

defineExpose({rootEl})
</script>
