<template>
  <QSelectWrapper
    class="library-list-view-select"
    design="chip"
    :model-value="view"
    :options="options"
    emit-value
    map-options
    hide-bottom-space
    @update:model-value="value => emit('update:view', value)"
  />
</template>

<script setup>
import QSelectWrapper from '@/components/general/QSelectWrapper.vue'

// Auswahl für die Listen-Ansicht; der Wert wird per `update:view` gehalten
// (Quelle z. B. `hgc-config.libraryListView`).
defineProps({
  view: {
    type: String,
    default: 'standard'
  }
})

const emit = defineEmits(['update:view'])

const options = [
  {label: 'Standard (4 Zeilen)', value: 'standard'},
  {label: 'Kompakt (2 Zeilen)', value: 'compact'}
]
</script>
