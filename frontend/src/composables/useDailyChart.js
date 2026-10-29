/**
 * -------------------------------------------------------------------------
 * useDailyChart
 *
 * Beschreibung:
 * Gemeinsame Datenbasis für die Tages-Charts der Statistik (Balken und
 * Linien). Liefert lückenlose Tagespunkte, Achsenlabels und den Status
 * des optionalen Tagesziels.
 * -------------------------------------------------------------------------
 */

import { computed } from 'vue'

import {
  buildDailyChartDays,
  getVisibleLabelDates
} from '@/utils/chartUtils'

export function useDailyChart(props) {
  const hasSeries = computed(() => (
    Array.isArray(props.series) && props.series.length > 0
  ))

  const seriesList = computed(() => (
    hasSeries.value
      ? props.series
      : [{ key: '__value', color: null }]
  ))

  const chartDays = computed(() => (
    buildDailyChartDays({
      startDate: props.week.startDate,
      endDate: props.week.endDate,
      days: props.week.days,
      series: seriesList.value,
      hasSeries: hasSeries.value,
      period: props.period
    })
  ))

  const visibleLabelDates = computed(() => (
    getVisibleLabelDates(chartDays.value)
  ))

  const hasGoal = computed(() => (
    props.goal != null &&
    Number(props.goal.value) > 0
  ))

  const goalValue = computed(() => (
    hasGoal.value ? Number(props.goal.value) : 0
  ))

  const goalDays = computed(() => (
    hasGoal.value
      ? chartDays.value.filter(day => day.total >= goalValue.value).length
      : 0
  ))

  const goalStatusText = computed(() => (
    `${goalDays.value}/${chartDays.value.length} Tage erreicht`
  ))

  return {
    hasSeries,
    seriesList,
    chartDays,
    visibleLabelDates,
    hasGoal,
    goalValue,
    goalStatusText
  }
}
