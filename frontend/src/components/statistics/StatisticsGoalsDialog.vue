<!--
  Component: StatisticsGoalsDialog.vue
  Description: Dialog wrapper around StatisticsGoalsForm. Can be opened
  from the statistics page and later reused from a settings page.
-->

<template>
  <q-dialog
    :model-value="modelValue"
    @update:model-value="value => emit('update:modelValue', value)"
  >
    <q-card style="width: 450px; max-width: 90vw;">
      <q-card-section class="row items-center">
        <div class="text-h6">
          {{ $t('statistics.goals.title') }}
        </div>

        <q-space/>

        <q-btn
          flat
          round
          dense
          icon="close"
          v-close-popup
        />
      </q-card-section>

      <q-separator/>

      <q-card-section>
        <StatisticsGoalsForm/>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>

<script setup>
import StatisticsGoalsForm from '@/components/statistics/StatisticsGoalsForm.vue'

defineProps({
  modelValue: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])
</script>
