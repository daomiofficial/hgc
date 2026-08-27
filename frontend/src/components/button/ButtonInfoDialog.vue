<template>
  <q-btn
    flat round dense
    size="md"
    icon="mdi-help-circle-outline"
    @click="show = !show"
  >
    <q-tooltip :delay="300">{{ $t('global.label.moreinformation') }}</q-tooltip>
  </q-btn>

  <confirm-dialog
    :visible="show"
    disable-ok-event
    @onCloseEvent="show = !show"
  >
    <div class="q-px-lg q-py-md">
      <slot/>
    </div>
  </confirm-dialog>
</template>

<script setup>
import { ref } from 'vue'
import ConfirmDialog from '@/components/dialog/ConfirmDialog.vue'

const show = ref(false)
</script>
