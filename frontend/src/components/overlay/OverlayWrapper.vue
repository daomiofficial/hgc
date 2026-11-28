<!--
  OVERLAY-WRAPPER

  Basis für alle unten liegenden Overlays (Questlog groß/mini/peek,
  Audio-Player, künftige Overlay-Dialoge).

  Der Wrapper misst seine sichtbare Höhe selbst (ResizeObserver, Layout-
  Höhe ohne Transform) und meldet sie an `useOverlayLayer`. Seiten-Wrapper
  (`WrapperCard`) und der globale Spacer nehmen daraus ihren Freiraum
  unten — nur so viel, wie der aktuell offene Overlay wirklich braucht.

  Visuelle Gestaltung kommt vollständig von außen über Klassen/Props; der
  Wrapper selbst ist ein neutraler Block.
-->
<template>
  <div
    ref="root"
    class="overlay-wrapper"
  >
    <slot/>
  </div>
</template>

<script setup>
import {nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'

import {
  createOverlayId,
  removeOverlay,
  setOverlayHeight
} from '@/composables/useOverlayLayer'

const props = defineProps({
  /*
   * false = Overlay zählt nicht (z. B. Audio-Player ohne Titel oder
   * Inline-Variante). Die gemeldete Höhe fällt dann auf 0.
   */
  active: {
    type: Boolean,
    default: true
  },

  // Zusätzlicher Abstand oberhalb des Overlays (z. B. 16 px Narrator-Rand).
  gap: {
    type: Number,
    default: 0
  }
})

const id = createOverlayId()
const root = ref(null)

let observer = null

/** Meldet die Layout-Höhe (nicht die transformierte) an den Layer. */
function measure() {
  if (!props.active || !root.value) {
    setOverlayHeight(id, 0)

    return
  }

  setOverlayHeight(id, root.value.offsetHeight + props.gap)
}

onMounted(() => {
  observer = new ResizeObserver(measure)

  if (root.value) {
    observer.observe(root.value)
  }

  measure()
})

watch(
  () => [props.active, props.gap],
  async () => {
    await nextTick()
    measure()
  },
  {flush: 'post'}
)

onBeforeUnmount(() => {
  observer?.disconnect()
  observer = null
  removeOverlay(id)
})
</script>
