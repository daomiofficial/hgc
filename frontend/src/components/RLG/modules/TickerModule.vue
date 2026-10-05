<template>
  <q-card
    :square="windowWidth < 450"
    class="rlg-module"
    style="max-width: 450px; margin-left: auto; margin-right: auto;"
  >
    <q-input
      :dense="rlgSettingsStore.settings.tickerModuleDense"
      borderless class="q-px-xs"
      v-model="modelData.tickerValue"
      :label="modelData.title"
      style="font-size: 1.25em"
      type="number"
      input-class="text-primary"
    >
      <template v-slot:prepend>
        <q-btn
          flat dense
          :size="rlgSettingsStore.settings.tickerModuleDense ? 'md' : 'lg'"
          class="row toolbar-btn" icon="add" @click="modelData.tickerValue++"/>
      </template>

      <template v-slot:append>
        <q-btn
          flat dense
          :size="rlgSettingsStore.settings.tickerModuleDense ? 'md' : 'lg'"
          class="row toolbar-btn" icon="remove" @click="modelData.tickerValue--"/>
      </template>
    </q-input>
  </q-card>
</template>

<script setup>
import {onMounted, ref, watch} from 'vue'
import {debounce} from 'quasar'

import {useRLGPagesStore} from "@/stores/RLG/page-store";
import {useRLGSettingsStore} from "@/stores/RLG/settings-store";

// region PROPS

const props = defineProps({
  id: {
    type: String,
    required: true
  }
})

// endregion

// region VARIABLES

// framework
const rlgPagesStore = useRLGPagesStore()
const rlgSettingsStore = useRLGSettingsStore()

// local
const windowWidth = ref(window.innerWidth)
const modelData = ref({})

// endregion

// region LIFECYCLE HOOKS

/**
 * Load the data for the module once initially
 */
onMounted(() => {
  for (const entry of rlgPagesStore.moduleLayout) {
    if (entry.id === props.id) {
      modelData.value = entry.data[0]
    }
  }

  // set windowWidth on resize
  addEventListener('resize',
    debounce(() => {
      windowWidth.value = window.innerWidth
    }, 100)
  )
})

/**
 * Every time the ticker is changed, write it into the local storage
 */
watch(() => modelData.value.tickerValue, () => {
  for (const entry of rlgPagesStore.moduleLayout) {
    if (entry.id === props.id) {
      entry.data[0].tickerValue = modelData.value.tickerValue
      rlgPagesStore.saveStore()
    }
  }
})

// endregion
</script>
