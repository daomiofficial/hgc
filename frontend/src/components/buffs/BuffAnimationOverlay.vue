<!--
  Brücke zwischen Buff-Definition und Animations-Overlay.

  `animation.kind` wählt das Overlay (`fire` = FireOverlay, `light-coins` =
  LightCoinsOverlay); alle übrigen Felder werden als Props durchgereicht.
  Später kann dieselbe Brücke von der globalen Buff-Layer genutzt werden.
-->
<template>
  <FireOverlay
    v-if="animation?.kind === 'fire'"
    :active="active"
    :variant="animation.variant || 'embers'"
    :fade-out="fadeOut"
  />

  <LightCoinsOverlay
    v-else-if="animation?.kind === 'light-coins'"
    :active="active"
    :loop="Boolean(animation.loop)"
    :lite="Boolean(animation.lite)"
    :size-scale="Number(animation.sizeScale) || 1"
    :spin-scale="Number(animation.spinScale) || 1"
    :fall-scale="Number(animation.fallScale) || 1"
  />
</template>

<script setup>
import FireOverlay from '@/components/overlay/FireOverlay.vue'
import LightCoinsOverlay from '@/components/overlay/LightCoinsOverlay.vue'

defineProps({
  active: {type: Boolean, default: false},
  animation: {type: Object, default: null},
  fadeOut: {type: Number, default: 900}
})
</script>
