<template>
  <WeeklyLineChart
    :week="chartWeek"
    :series="categorySeries"
    :summary="summary"
    :format-value="formatMinutes"
    :goal="goal"
    aria-label="Trainingsverlauf pro Woche"
  />
</template>

<script setup>
import { computed } from 'vue'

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
  }
})

const hasCategories = computed(() => (
  Array.isArray(props.categorySeries) && props.categorySeries.length > 0
))

/**
 * Die Basischarts rechnen in Minuten. Die Workout-Statistik speichert
 * Dauern in Sekunden, daher hier umrechnen.
 */
const chartWeek = computed(() => ({
  startDate: props.week.startDate,
  endDate: props.week.endDate,
  days: (props.week.days ?? []).map(day => {
    if (!hasCategories.value) {
      return {
        date: day.date,
        value: (Number(day.totalDuration) || 0) / 60
      }
    }

    return {
      date: day.date,
      values: Object.fromEntries(
        props.categorySeries.map(series => [
          series.key,
          (Number(day.categories?.[series.key]) || 0) / 60
        ])
      )
    }
  })
}))

const summary = computed(() =>
  `Gesamt: ${formatMinutes((Number(props.week.totalDuration) || 0) / 60)}`
)

function formatMinutes(minutes) {
  const totalMinutes = Math.round(Number(minutes) || 0)
  const hours = Math.floor(totalMinutes / 60)
  const remainingMinutes = totalMinutes % 60

  if (hours === 0) {
    return `${remainingMinutes} min`
  }

  return remainingMinutes === 0
    ? `${hours} h`
    : `${hours} h ${remainingMinutes} min`
}
</script>
