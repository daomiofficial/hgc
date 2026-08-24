<template>
  <q-card-section class="q-pt-lg">
    <q-separator/>
    <div class="text-h6 text-weight-bolder text-primary">
      {{ label }}
    </div>
    <q-separator/>
  </q-card-section>
</template>

<script setup>
defineProps({
  label: {
    type: String,
    required: true
  }
})
</script>
