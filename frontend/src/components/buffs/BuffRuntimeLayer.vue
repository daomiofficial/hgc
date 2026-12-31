<!--
  Globale Buff-Schicht: spielt die vorhandenen Buff-Animationen für aktive
  Einträge der Runtime und rendert das Buff-Fenster (HUD). Die Animationen
  laufen unabhängig vom HUD-Toggle, solange ein Buff aktiv ist.
-->
<template>
  <VignetteLayer
    :active="vignetteActive"
    @close="runtime.clear()"
  />

  <template
    v-for="buff in BUFF_CATALOG"
    :key="`buff-animation-${buff.id}`"
  >
    <BuffAnimationOverlay
      :active="animationsEnabled && runtime.isBuffActive(buff.id)"
      :animation="buff.animation"
      :loop="true"
      :over-header="overHeader"
    />
  </template>

  <BuffWindowLayer v-if="animationsEnabled"/>
</template>

<script setup>
import {computed} from 'vue'

import BuffAnimationOverlay from '@/components/buffs/BuffAnimationOverlay.vue'
import BuffWindowLayer from '@/components/buffs/BuffWindowLayer.vue'
import VignetteLayer from '@/components/overlay/VignetteLayer.vue'
import {BUFF_CATALOG} from '@/data/buffs/buffCatalog'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreBuffRuntime} from '@/stores/buffs/storeBuffRuntime'

const config = useStoreConfig()
const runtime = useStoreBuffRuntime()

const animationsEnabled = computed(() => config.settings.buffAnimationsEnabled === true)
const overHeader = computed(() => config.settings.animationOverHeader === true)
const vignetteActive = computed(() => (
  animationsEnabled.value &&
  config.settings.vignetteEnabled === true &&
  runtime.active.length > 0
))
</script>
