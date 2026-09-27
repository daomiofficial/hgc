<template>
  <q-card
    class="rlg-module"
    :square="windowWidth < contentMaxWidth"
  >
    <!-- SECTION: Header -->
    <q-card-section class="row text-left">
      <q-space/>

      <!-- Button: Settings -->
      <q-btn
        flat
        round
        class="toolbar-btn"
        :dense="rlgSettingsStore.modulesDense"
        icon="settings"
        @click="openDialog.settings = true"
      >
        <q-tooltip :delay="500">{{ $t('global.label.settings') }}</q-tooltip>
      </q-btn>
    </q-card-section>

    <!-- SECTION: Bars -->
    <q-card-section>
      <div class="row">
        <div
          class="h-2 q-px-sm q-my-auto"
          :style="'font-size:' + rlgSettingsStore.moduleTitleSize + 'px'">
          {{ modelData.title }}
        </div>

        <q-slider
          class="col rlg-bar"
          color="primary"
          thumb-size="0px"
          track-size="30px"
          v-model="modelData.barValue"
          label-always
          :label-value="modelData.title + ': ' + modelData.barValue + '%'"
        >
        </q-slider>
      </div>
    </q-card-section>
  </q-card>

  <!-- DIALOG: Settings -->
  <q-dialog v-model="openDialog.settings">
    <q-card style="min-width: 300px">
      <!-- HEADER -->
      <div class="row q-ml-md q-my-sm q-mr-sm">
        <div class="h-2">{{ $t('global.label.settings') }}</div>
      </div>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {onMounted, reactive, ref, watch} from 'vue'
import {debounce} from 'quasar'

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
      rlgPagesStore.setLocalStorage()
    }
  }
})

// endregion
</script>

<style lang="scss">
.rlg-bar {
  :deep(.q-slider__track-container) {
    background: rgba(0, 0, 0, 0.15);
  }
}

.body--dark .rlg-bar {
  :deep(.q-slider__track-container) {
    background: rgba(255, 255, 255, 0.12);
  }
}
</style>
