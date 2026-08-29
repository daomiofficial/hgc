<template>
  <div>
    <!-- region button bananatime -->
    <q-btn
      flat dense stretch
      class="row q-px-md"
      :class="navigationDrawerSpecific ? 'full-width' : ''"
      @click="generateBananaTime()"
    >
      <q-img
        class="q-mr-sm"
        style="width: 50px;"
        :style="StoreConfig.darkmodeActive ? 'filter: invert(95%)' : ''"
        src="/custom/monkey.png"
      />

      <span class="layout-header-text q-my-auto">{{ $t('global.title.banana') }}<br>{{
          $t('global.title.time')
        }}?</span>
    </q-btn>
    <!-- endregion -->

    <!-- region dialog bananatime -->
    <ConfirmDialog
      :visible="visible"
      @update:visible="visible = !visible"
      @onOkEvent="visible = !visible"
      disable-close-event
    >
      <div class="row q-pa-sm">
        <q-space/>

        <q-img
          class="q-mr-sm"
          style="width: 50px;"
          :style="StoreConfig.darkmodeActive ? 'filter: invert(95%)' : ''"
          src="/custom/monkey.png"
        />

        <span class="layout-header-text q-my-auto">{{ $t('global.title.banana') }}<br>{{
            $t('global.title.time')
          }}?</span>

        <q-space/>
      </div>

      <q-separator/>

      <div class="q-pa-md">{{ bananaTimeText }}</div>
    </ConfirmDialog>
  </div>
  <!-- endregion -->
</template>

<script setup>
import {ref} from 'vue'
import {useI18n} from 'vue-i18n'

import {randomChoice} from '@//utils/mathUtils'
import {bananaTimes, bananaTimesDE} from '@/assets/bananaTimes'
import {storeConfig} from '@/stores/storeConfig'

import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'

// PROPS
defineProps({
  navigationDrawerSpecific: {
    type: Boolean
  }
})

// VARIABLES
const StoreConfig = storeConfig()
const i18n = useI18n()

const visible = ref(false)
const bananaTimeText = ref(i18n.t('label.itsbananatime'))

// FUNCTIONS
/**
 * Generate a random banana time
 */
function generateBananaTime() {
  // show dialog
  visible.value = !visible.value

  // set random text
  if (navigator.language === 'de-DE') {
    bananaTimeText.value = randomChoice(bananaTimesDE)
  } else {
    bananaTimeText.value = randomChoice(bananaTimes)
  }

  // showNotification('warning', randomChoice(bananaTimes), 8000)
}
</script>
