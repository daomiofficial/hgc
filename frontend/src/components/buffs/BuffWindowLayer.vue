<!--
  Globales Buff-Fenster (HUD) unten rechts. Zeigt aktive Buffs als
  quadratische Kacheln mit ablaufendem Rand; Sichtbarkeit über
  `storeConfig.settings.showBuffWindow`.
-->
<template>
  <Teleport to="body">
    <TransitionGroup
      v-if="showWindow && visibleEntries.length"
      name="buff-window-list"
      tag="div"
      class="buff-window-layer"
      :style="layerStyle"
      role="list"
      :aria-label="ariaLabel"
    >
      <BuffWindowTile
        v-for="item in visibleEntries"
        :key="item.entry.groupId || item.entry.id"
        :buff="item.buff"
        :entry="item.entry"
      />
    </TransitionGroup>
  </Teleport>
</template>

<script setup>
import {computed} from 'vue'

import BuffWindowTile from '@/components/buffs/BuffWindowTile.vue'
import {overlayBottomSpace} from '@/composables/useOverlayLayer'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreBuffRuntime} from '@/stores/buffs/storeBuffRuntime'
import {BUFF_CATALOG} from '@/data/buffs/buffCatalog'
import {getGlobalLanguage} from '@/utils/browserUtils'

const MAX_VISIBLE_TILES = 6

const config = useStoreConfig()
const runtime = useStoreBuffRuntime()

const buffById = new Map(BUFF_CATALOG.map(buff => [buff.id, buff]))

const showWindow = computed(() => (
  config.settings.buffAnimationsEnabled === true &&
  config.settings.showBuffWindow !== false
))

const visibleEntries = computed(() => (
  runtime.active
    .map(entry => ({entry, buff: buffById.get(entry.buffId)}))
    .filter(item => Boolean(item.buff))
    .slice(-MAX_VISIBLE_TILES)
))

const layerStyle = computed(() => ({
  '--buff-window-offset': `${overlayBottomSpace.value}px`
}))

const ariaLabel = computed(() => (
  getGlobalLanguage() === 'de' ? 'Aktive Buffs' : 'Active buffs'
))
</script>

<style scoped lang="scss">
.buff-window-layer {
  position: fixed;
  right: max(12px, env(safe-area-inset-right, 0px));
  bottom: calc(
    12px + env(safe-area-inset-bottom, 0px) + var(--buff-window-offset, 0px) +
    var(--workout-summary-reserve, 0px)
  );
  z-index: 1100;

  display: flex;
  flex-direction: column;
  gap: 8px;

  pointer-events: none;
  transition: bottom 220ms ease;
}

.buff-window-list-enter-active,
.buff-window-list-leave-active {
  transition: opacity 200ms ease, transform 200ms ease;
}

.buff-window-list-enter-from,
.buff-window-list-leave-to {
  opacity: 0;
  transform: translateY(8px) scale(0.94);
}

@media (prefers-reduced-motion: reduce) {
  .buff-window-layer,
  .buff-window-list-enter-active,
  .buff-window-list-leave-active {
    transition: none;
  }
}
</style>
