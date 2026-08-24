<template>
  <q-btn
    flat dense stretch
    class="row q-px-md q-py-sm"
    :to="to"
    :label="label"
  >
    <slot/>
  </q-btn>
</template>

<script setup>
defineProps({
  to: { type: String, required: true },
  label: { type: String, required: false }
})
</script>
