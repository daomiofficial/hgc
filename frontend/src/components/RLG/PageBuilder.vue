<template>
  <!-- Alle drei Seiten bleiben gemountet (v-show statt v-if), damit
       laufende Module – vor allem der Timer mit seinem Worker – beim
       Seitenwechsel nicht abreißen. Sichtbar ist nur die aktive Seite. -->
  <div
    v-for="(layout, pageIndex) in pageLayouts"
    :key="pageIndex"
    :ref="element => setPageRef(pageIndex, element)"
    v-show="pageIndex === rlgPagesStore.activePage"
  >
    <div v-for="(module, index) in layout" :key="module.id">
      <module-selector
        :type="module.type"
        :id="module.id"
        :data="module.data"
        :index="index"
      />
    </div>
  </div>
</template>

<script setup>
import {computed, nextTick, watch} from 'vue'

import ModuleSelector from '@/components/RLG/ModuleSelector.vue'

import {provideModulePageStore} from '@/composables/useModuleInstance'
import {useRLGPagesStore} from "@/stores/RLG/page-store";

// region VARIABLES

// framework
const rlgPagesStore = useRLGPagesStore()

// Module auf den RLG-Seiten lösen ihren Eintrag über diesen Kontext auf.
provideModulePageStore(rlgPagesStore)

// local
const pageLayouts = computed(() => rlgPagesStore.pageLayouts)

// Sichtbare Seiten-DOM-Knoten für die Wechsel-Animation
const pageRefs = []

function setPageRef(index, element) {
  if (element) {
    pageRefs[index] = element
    return
  }

  delete pageRefs[index]
}

const prefersReducedMotion =
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false

const PAGE_SLIDE_DISTANCE = 36
const PAGE_SLIDE_DURATION = 240

/**
 * Neue Seite gleitet richtungsabhängig herein (rechts = vor, links = zurück).
 * Alles bleibt gemountet; animiert wird nur der eingehende Wrapper.
 */
function animatePage(element, direction) {
  if (
    !element ||
    prefersReducedMotion ||
    typeof element.animate !== 'function'
  ) {
    return
  }

  const offset = direction === 'next'
    ? PAGE_SLIDE_DISTANCE
    : -PAGE_SLIDE_DISTANCE

  element.animate(
    [
      {transform: `translateX(${offset}px)`, opacity: 0},
      {transform: 'translateX(0)', opacity: 1}
    ],
    {
      duration: PAGE_SLIDE_DURATION,
      easing: 'cubic-bezier(0.2, 0.7, 0.3, 1)'
    }
  )
}

watch(
  () => rlgPagesStore.activePage,
  (to, from) => {
    if (to === from) {
      return
    }

    const direction = to > from ? 'next' : 'previous'

    nextTick(() => animatePage(pageRefs[to], direction))
  }
)

watch(
  () => rlgPagesStore.activeLayout,
  (newValue) => {
    console.log('[RLG] aktive Seite wurde aktualisiert:', newValue)
  },
  { deep: true }
)

// endregion
</script>
