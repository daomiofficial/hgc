<template>
  <!--
    Gerüst der Bibliotheks-Liste (rechts): q-list mit einheitlichen
    View-Klassen (Standard/Kompakt, 2 pro Zeile, Info oben/mittig),
    Separatoren und Zeilen-Slot. Die Zeilen-Designs liegen in den
    library-spezifischen Row-Komponenten.
  -->
  <q-list
    :separator="!twoColumnLayout"
    class="library-list"
    :class="[
      `library-list--${view}`,
      {'library-list--two-col': twoColumnLayout},
      {'library-list--sep-inset': inset},
      infoCentered ? 'library-list--info-center' : 'library-list--info-top'
    ]"
  >
    <template v-if="items.length">
      <template
        v-for="(item, index) in items"
        :key="itemKeyOf(item, index)"
      >
        <slot
          name="row"
          :item="item"
          :index="index"
          :mirror="mirrorActive && index % 2 === 0"
        />
      </template>

      <slot name="sentinel" />
    </template>

    <slot v-else name="empty" />
  </q-list>
</template>

<script setup>
import {computed} from 'vue'
import {useQuasar} from 'quasar'

import '@/css/library-list.css'

const props = defineProps({
  items: {
    type: Array,
    default: () => []
  },
  itemKey: {
    type: [String, Function],
    default: 'id'
  },
  view: {
    type: String,
    default: 'compact'
  },
  twoPerRow: {
    type: Boolean,
    default: false
  },
  mirrorLeftColumn: {
    type: Boolean,
    default: false
  },
  infoCentered: {
    type: Boolean,
    default: false
  },
  // Zeilen-Separatoren eingerückt (nicht randvoll), 16 px links/rechts.
  inset: {
    type: Boolean,
    default: true
  }
})

const $q = useQuasar()

function itemKeyOf(item, index) {
  if (typeof props.itemKey === 'function') {
    return props.itemKey(item, index)
  }

  return item?.[props.itemKey] ?? index
}

// Unter 600 px bleibt die Liste einspaltig (kein gequetschtes Raster).
const twoColumnLayout = computed(
  () => props.twoPerRow && $q.screen.width > 600
)

const mirrorActive = computed(
  () => twoColumnLayout.value && props.mirrorLeftColumn
)
</script>
