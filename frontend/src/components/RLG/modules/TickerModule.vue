<template>
  <q-card
    :square="windowWidth < 450"
    class="rlg-module"
    style="max-width: 450px; margin-left: auto; margin-right: auto;"
  >
    <q-input
      :dense="rlgSettingsStore.settings.tickerModuleDense"
      borderless
      class="q-px-xs ticker-input"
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
import {computed, onMounted, onUnmounted, ref, watch} from 'vue'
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

const modelData = computed(() => {
  return rlgPagesStore.moduleLayout
  .find(entry => entry.id === props.id)
    ?.data?.[0] ?? {}
})

// endregion

// region LIFECYCLE HOOKS

const handleResize = debounce(() => {
  windowWidth.value = window.innerWidth
}, 100)

/**
 * Load the data for the module once initially
 */
onMounted(() => {
  window.addEventListener('resize', handleResize)
})

onUnmounted(() => {
  window.removeEventListener('resize', handleResize)
})

/**
 * Every time the ticker is changed, write it into the local storage
 */
watch(
  () => modelData.value.tickerValue,
  () => {
    rlgPagesStore.saveStore()
  },
)

// endregion
</script>

<style scoped lang="scss">
/* Hide native number input spin buttons */
.ticker-input :deep(input::-webkit-inner-spin-button),
.ticker-input :deep(input::-webkit-outer-spin-button) {
  -webkit-appearance: none;
  appearance: none;
  margin: 0;
}

.ticker-input :deep(input[type="number"]) {
  appearance: textfield;
  -moz-appearance: textfield;
}
</style>
