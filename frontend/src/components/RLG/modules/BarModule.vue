<template>
  <q-card
    class="rlg-module"
    :square="windowWidth < contentMaxWidth"
  >
    <!-- SECTION: Bar -->
    <q-card-section class="row items-center q-py-sm">
      <div
        class="h-2 q-px-sm"
        :style="'font-size:' + rlgSettingsStore.settings.moduleTitleSize + 'px'"
      >
        {{ modelData.title }}
      </div>

      <!-- BAR -->
      <q-slider
        class="col rlg-bar"
        :style="{ '--bar-color': modelData.barColor }"
        thumb-size="0px"
        track-size="30px"
        v-model="modelData.barValue"
        label-always
        :label-value="modelData.title + ': ' + modelData.barValue + '%'"
      />

      <!-- SETTINGS BUTTON -->
      <q-btn
        flat
        round
        class="toolbar-btn q-ml-sm"
        :dense="rlgSettingsStore.settings.modulesDense"
        icon="settings"
        @click="openDialog.settings = true"
      >
        <q-tooltip :delay="500">{{ $t('global.label.settings') }}</q-tooltip>
      </q-btn>
    </q-card-section>
  </q-card>

  <!-- DIALOG: Settings -->
  <q-dialog v-model="openDialog.settings">
    <q-card style="min-width: 300px">
      <!-- HEADER -->
      <div class="row q-ml-md q-my-sm q-mr-sm">
        <div class="h-2">{{ $t('global.label.settings') }}</div>
      </div>

      <q-card-section>
        <color-input-field
          class="col-12 q-mr-sm q-mt-sm"
          style="max-width: 350px"
          label="bar color"
          :dense="rlgSettingsStore.settings.dense"
          :modelValue="modelData.barColor"
          @update:model-value="(color) => updateBarColor(color)"
        />
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {onMounted, reactive, ref, watch} from 'vue'
import {debounce} from 'quasar'

import ColorInputField from "@/components/general/ColorInputField.vue";

import {useRLGSettingsStore} from "@/stores/RLG/settings-store";
import {useRLGPagesStore} from "@/stores/RLG/page-store";
import {contentMaxWidth} from "@/utils/layoutUtils";

const props = defineProps({
  id: {
    type: String,
    required: true
  }
})

// region VARIABLES

// framework
const rlgSettingsStore = useRLGSettingsStore()
const rlgPagesStore = useRLGPagesStore()

const modelData = ref({})

const windowWidth = ref(window.innerWidth)

const openDialog = reactive({
  settings: false
})

// endregion

// region LIFECYCLE HOOKS

/**
 * Load the data for the module once initially
 */
onMounted(() => {
  for (const entry of rlgPagesStore.moduleLayout) {
    if (entry.id === props.id) {
      modelData.value = entry.data[0]
      console.log(modelData.value)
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
 * Every time the module is changed, write it into the local storage
 */
watch(() => modelData.value.barValue, () => {
  for (const entry of rlgPagesStore.moduleLayout) {
    if (entry.id === props.id) {
      entry.data[0].barValue = modelData.value.barValue
      rlgPagesStore.saveStore()
    }
  }
})

// endregion

// region FUNCTIONS
function updateBarColor(color) {
  modelData.value.barColor = color

  for (const entry of rlgPagesStore.moduleLayout) {
    if (entry.id === props.id) {
      entry.data[0].barColor = color
      rlgPagesStore.saveStore()
    }
  }
}

// endregion
</script>

<style lang="scss">
.rlg-bar {
  --bar-track: color-mix(in srgb, var(--bar-color) 30%, transparent);
  --bar-highlight: color-mix(in srgb, var(--bar-color) 80%, white 20%);
}

.rlg-bar .q-slider__selection {
  background-color: var(--bar-color) !important; // silder color
}

.rlg-bar .q-slider__thumb {
  background-color: var(--bar-highlight) !important; // thumb color
}

.rlg-bar .q-slider__label {
  color: var(--bar-highlight) !important; // label color
}

.rlg-bar .q-slider__track {
  color: var(--bar-highlight) !important; // arrow color
  background-color: var(--bar-track) !important; // track color
}
</style>
