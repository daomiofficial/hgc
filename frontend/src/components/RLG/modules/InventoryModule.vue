<template>
  <q-card
    class="rlg-module"
    :square="windowWidth < contentMaxWidth"
  >
    <!-- SECTION: Header -->
    <q-card-section class="row text-left">
      <div class="h-2 q-pl-sm">{{ modelData.title }}</div>

      <q-space/>

      <!-- BUTTON: Add Image -->
      <q-file dense outlined v-model="uploadedImage" :label="$t('RLG.inventory.uploadImage')" label-color="primary">
        <template v-slot:prepend>
          <q-icon name="attach_file"/>
        </template>
      </q-file>
    </q-card-section>

    <!-- SECTION: Content -->
    <q-card-section>
      <div class="q-pa-sm" style="border: 3px rgba(255, 215, 0, 0.25) dashed; border-radius: 0.2em">
        <q-btn
          v-for="item in modelData.items" :key="item.id"
          dense flat
          class="q-mx-md q-my-sm"
        >
          <div :class="item.rarity + '-frame'">
            <q-img v-if="item.img" :src="item.img" class="item"/>

            <div v-else class="q-pa-xs overflow-hidden item">
              {{ item.name }}
            </div>
          </div>

          <q-tooltip class="row" style="width: 400px;">
            <div class="col-2">
              <q-img v-if="item.img" :src="item.img" class="item"/>

              <div v-else class="q-pa-xs overflow-hidden item">
                {{ item.name }}
              </div>

              <div class="row full-width">
                {{ item.special }}
              </div>
            </div>

            <div class="col q-pl-sm">
              <span style="font-size: 1.25em"><strong>{{ item.name }}</strong></span>

              <br><br>

              <span><strong>{{ $t('RLG.inventory.description') }}:</strong> {{ item.description }}</span>

              <br><br>

              <span><strong>{{ $t('RLG.inventory.restriction') }}:</strong> {{ item.restriction }}</span>

              <br><br>

              <span><strong>{{ $t('RLG.inventory.stats') }}:</strong> {{ item.stats }}</span>
            </div>
          </q-tooltip>
        </q-btn>
      </div>
    </q-card-section>
  </q-card>
</template>

<script setup>
import { onMounted, ref, watch } from 'vue'
import { debounce } from 'quasar'

import {useModulePageStore} from "@/composables/useModuleInstance";
import {contentMaxWidth} from "@/utils/layoutUtils";

// region PROPS

const props = defineProps({
  id: {
    type: String,
    required:
    true
  }
})

// endregion

// region VARIABLES

// framework
const modulePageStore = useModulePageStore()

// local
const windowWidth = ref(window.innerWidth)
const modelData = ref({})
const uploadedImage = ref()

// endregion

// region LIFECYCLE HOOKS

/**
 * Load the data for the module once initially
 */
onMounted(() => {
  const entry = modulePageStore.findModule(props.id)

  if (entry?.data?.[0]) {
    modelData.value = entry.data[0]
  }
  console.log(modelData.value)

  // set windowWidth on resize
  addEventListener('resize',
    debounce(() => {
      windowWidth.value = window.innerWidth
    }, 100)
  )
})

watch(() => uploadedImage.value, () => {
  console.log(uploadedImage.value)
})

// /**
//  * Every time the ticker is changed, write it into the local storage
//  */
// watch(() => modelData.value.tickerValue, () => {
//   for (const entry of modulePageStore.moduleLayout) {
//     if (entry.id === props.id) {
//       entry.data[0].tickerValue = modelData.value.tickerValue
//       modulePageStore.saveStore()
//     }
//   }
// })

// endregion
</script>

<style lang="scss" scoped>
.item {
  width: 5em;
  height: 5em;
  border-radius: 0.25em;
}

.orange-frame {
  /*border: orange 0.6em ridge;*/
  border-radius: 0.25em;
  /* left, top, blur, width */
  box-shadow: orange 0 0 16px 8px;
}

.purple-frame {
  /*border: purple 0.6em ridge;*/
  /*border: purple 0.3em solid;*/
  border-radius: 0.25em;
  box-shadow: purple 0 0 12px 8px;
}

.blue-frame {
  /*border: blue 0.6em ridge;*/
  border-radius: 0.25em;
  box-shadow: blue 0 0 8px 4px;
}

.green-frame {
  /*border: green 0.6em ridge;*/
  border-radius: 0.25em;
  box-shadow: green 0 0 4px 4px;
}

.white-frame {
  /*border: white 0.6em ridge;*/
  border-radius: 0.25em;
  box-shadow: white 0 0 4px 3px;
}
</style>
