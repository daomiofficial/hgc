<template>
  <WeeklyLineChart
    :week="chartWeek"
    :series="categorySeries"
    :summary="summary"
    :format-value="formatMinutes"
    :goal="goal"
    :period="period"
    :aria-label="$t('statistics.charts.trainingTrendAria')"
  />
</template>

<script setup>
import { useDurationChart } from '@/composables/useDurationChart'

import WeeklyLineChart from './WeeklyLineChart.vue'

const props = defineProps({
  week: {
    type: Object,
    required: true
  },
  // Optional: Kategorien für mehrere Linien.
  categorySeries: {
    type: Array,
    default: null
  },
  // Optionales Tagesziel in Minuten: { value, label }.
  goal: {
    type: Object,
    default: null
  },
  // 'week' oder 'month' für Achsenlabels und Tagesanzahl.
  period: {
    type: String,
    default: 'week',
    validator: value => ['week', 'month'].includes(value)
  }
})

const { chartWeek, summary, formatMinutes } = useDurationChart(props)
</script>
