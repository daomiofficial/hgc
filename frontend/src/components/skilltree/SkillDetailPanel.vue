<template>
  <!--
    Skill-spezifisches Detail-Panel: baut auf der generischen Hülle auf.
    Phase 1: Sections werden noch von der SkillTree-Seite gefüllt
    (`header`, `content`, `footer`); die Hülle liefert Rahmen, Scroll,
    Separatoren und Mobile-Sheet.
  -->
  <DetailPanelWrapper
    v-bind="$attrs"
    :show="show"
    :show-footer="showFooter"
    :draggable="draggable"
    :position="position"
    :edge-padding="edgePadding"
    :width="width"
    @dragstart="emit('dragstart', $event)"
    @dragmove="emit('dragmove', $event)"
    @dragend="emit('dragend', $event)"
  >
    <template #header>
      <slot name="header" />
    </template>

    <template #content>
      <slot name="content" />
    </template>

    <template #footer>
      <slot name="footer" />
    </template>
  </DetailPanelWrapper>
</template>

<script setup>
import DetailPanelWrapper from '@/components/skilltree/DetailPanelWrapper.vue'

defineOptions({inheritAttrs: false})

defineProps({
  show: {
    type: Boolean,
    default: true
  },

  showFooter: {
    type: Boolean,
    default: false
  },

  draggable: {
    type: Boolean,
    default: false
  },

  // Ecke des Viewports; das Skill-Panel bleibt rechts oben.
  position: {
    type: String,
    default: 'top-right'
  },

  // Abstand zum Viewport-Rand.
  edgePadding: {
    type: [Number, String],
    default: 24
  },

  width: {
    type: [Number, String],
    default: 360
  }
})

const emit = defineEmits(['dragstart', 'dragmove', 'dragend'])
</script>
