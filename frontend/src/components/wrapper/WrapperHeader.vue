<template>
  <div class="q-pa-md row">
    <div v-if="enableBackButton" class="col q-my-auto">
      <q-btn
        flat
        icon="mdi-arrow-left"
        :to="backButtonRouteTo"
      >
        <q-tooltip>{{ $t('global.label.back') }}</q-tooltip>
      </q-btn>
    </div>

    <div class="text-h4 text-weight-bolder text-uppercase text-center full-width">
      {{ title }}
    </div>
  </div>
  <q-separator/>
</template>

<script setup>
defineProps({
  title: {
    type: String,
    required: true
  },
  enableBackButton: {
    type: Boolean,
    default: false
  },
  backButtonRouteTo: {
    type: String,
    default: ''
  }
})
</script>
