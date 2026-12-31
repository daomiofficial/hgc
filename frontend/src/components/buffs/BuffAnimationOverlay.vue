<!--
  Brücke zwischen Buff-Definition und Animations-Overlay.

  `animation.kind` wählt das Overlay (`fire` = FireOverlay, `light-coins` =
  LightCoinsOverlay, `heal` = HealOverlay, `damage` = DamageOverlay); alle
  übrigen Felder werden als Props durchgereicht. Die globale Buff-Layer nutzt
  dieselbe Brücke.
-->
<template>
  <FireOverlay
    v-if="animation?.kind === 'fire'"
    :active="active"
    :variant="animation.variant || 'embers'"
    :over-header="overHeader"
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
    :over-header="overHeader"
  />

  <HealOverlay
    v-else-if="animation?.kind === 'heal'"
    :active="active"
    :variant="animation.variant || 'neon'"
    :loop="loop"
    :over-header="overHeader"
    :fade-out="fadeOut"
  />

  <DamageOverlay
    v-else-if="animation?.kind === 'damage'"
    :active="active"
    :variant="animation.variant || 'edge'"
    :over-header="overHeader"
    :fade-out="fadeOut"
  />
</template>

<script setup>
import FireOverlay from '@/components/overlay/FireOverlay.vue'
import LightCoinsOverlay from '@/components/overlay/LightCoinsOverlay.vue'
import HealOverlay from '@/components/overlay/HealOverlay.vue'
import DamageOverlay from '@/components/overlay/DamageOverlay.vue'

defineProps({
  active: {type: Boolean, default: false},
  animation: {type: Object, default: null},
  loop: {type: Boolean, default: false},
  overHeader: {type: Boolean, default: false},
  fadeOut: {type: Number, default: 900}
})
</script>
