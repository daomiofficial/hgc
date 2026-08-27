<template>
  <q-dialog
    @update:model-value="$emit('update:visible')"
    :model-value="visible"
    :persistent="isPersistent"
    transition-show="scale"
    transition-hide="scale">
    <q-card :style="StoreConfig.darkmodeActive ? 'box-shadow: white 0 0 15px 5px' : ''">
      <slot class="scroll"/>

      <q-separator/>

      <q-card-actions class="q-pa-none q-gutter-x-xs row">
        <q-btn
          v-if="!disableCloseEvent"
          flat square
          class="col"
          style="min-width: 100px"
          label="close"
          @click="$emit('onCloseEvent')"
        />

        <q-btn
          v-if="!disableOkEvent"
          flat square
          class="col"
          :class="StoreConfig.darkmodeActive ? 'bg-primary' : 'bg-accent'"
          style="min-width: 100px"
          label="ok"
          @click="$emit('onOkEvent')"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { storeConfig } from '@/stores/storeConfig'

// PROPS
defineProps({
  visible: {
    type: Boolean,
    required: true
  },
  isPersistent: {
    type: Boolean
  },
  disableCloseEvent: {
    type: Boolean
  },
  disableOkEvent: {
    type: Boolean
  }
})

// EMITS
defineEmits(['onCloseEvent', 'onOkEvent', 'update:visible'])

// VARIABLES
const StoreConfig = storeConfig()
</script>
