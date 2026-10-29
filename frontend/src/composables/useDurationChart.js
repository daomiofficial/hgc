/**
 * -------------------------------------------------------------------------
 * useDurationChart
 *
 * Beschreibung:
 * Rechnet Workout-Dauern von Sekunden in Minuten um und liefert die
 * gemeinsamen Werte für Balken- und Liniendiagramm.
 * -------------------------------------------------------------------------
 */

import { computed } from 'vue'

export function useDurationChart(props) {
  const hasCategories = computed(() => (
    Array.isArray(props.categorySeries) && props.categorySeries.length > 0
  ))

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

  return { chartWeek, summary, formatMinutes }
}

export function formatMinutes(minutes) {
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
