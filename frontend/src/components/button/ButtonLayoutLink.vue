<template>
  <q-btn
    flat dense stretch
    class="row q-py-sm"
    :class="$q.screen.lt.sm ? '' : 'q-px-md'"
    :to="to"
    :label="label"
    :icon="icon || undefined"
  >
    <slot/>
  </q-btn>
</template>

<script setup>
import {useQuasar} from 'quasar'

defineProps({
  to: { type: String, required: true },
  label: { type: String, required: false },
  icon: { type: String, required: false }
})

const $q = useQuasar()
</script>
