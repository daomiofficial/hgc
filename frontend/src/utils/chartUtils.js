/**
 * -------------------------------------------------------------------------
 * Chart Utilities
 *
 * Beschreibung:
 * Gemeinsame Helfer für die Tages-Charts der Statistik. Sie vereinheit-
 * lichen Achsenlabels, Zeitraumtitel und die Datenaufbereitung für
 * Wochen- und Monatsansichten.
 * -------------------------------------------------------------------------
 */

import {getDateKeyRange} from '@/utils/dateUtils'
import {ticks} from 'd3'

const weekdayFormatter = new Intl.DateTimeFormat('de-DE', {
  weekday: 'short'
})

const monthFormatter = new Intl.DateTimeFormat('de-DE', {
  month: 'long',
  year: 'numeric'
})

const shortDateFormatter = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit'
})

const fullDateFormatter = new Intl.DateTimeFormat('de-DE', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
})

function parseDateKey(dateKey) {
  return new Date(`${dateKey}T12:00:00`)
}

export function formatChartDate(dateKey) {
  return shortDateFormatter.format(parseDateKey(dateKey))
}

export function getChartDayLabel(dateKey, period) {
  const date = parseDateKey(dateKey)

  if (period === 'month') {
    return String(date.getDate())
  }

  if (period === 'range') {
    return formatChartDate(dateKey)
  }

  return weekdayFormatter.format(date).replace('.', '')
}

export function getChartTooltipLabel(dateKey, period) {
  if (period === 'month') {
    return formatChartDate(dateKey)
  }

  if (period === 'range') {
    return fullDateFormatter.format(parseDateKey(dateKey))
  }

  return getChartDayLabel(dateKey, period)
}

export function getChartRangeLabel(startDate, endDate, period) {
  if (period === 'month') {
    return monthFormatter.format(parseDateKey(startDate))
  }

  return `${formatChartDate(startDate)} – ${formatChartDate(endDate)}`
}

/**
 * Bei vielen Tagen (Monatsansicht) würden sich die Achsenlabels über-
 * lappen. Deshalb nur jeden n-ten Tag beschriften.
 */
export function getVisibleLabelDates(points, maxLabels = 8) {
  const step = points.length <= maxLabels + 4
    ? 1
    : Math.ceil(points.length / maxLabels)

  return new Set(
    points
      .filter((point, index) => index % step === 0)
      .map(point => point.date)
  )
}

/**
 * Obere Achsengrenze inkl. optionalem Tagesziel.
 */
export function getChartYMax(dataMax, integerTicks = false) {
  if (integerTicks) {
    return Math.max(4, Math.ceil(dataMax / 4) * 4)
  }

  return dataMax > 0 ? Math.ceil(dataMax / 10) * 10 : 10
}

/**
 * Achsen-Ticks; bei ganzzahligen Werten ohne Duplikate durch Rundung.
 */
export function getChartYTicks(yMax, integerTicks = false) {
  const values = ticks(0, yMax, 4)

  return integerTicks
    ? [...new Set(values.map(value => Math.round(value)))]
    : values
}

/**
 * Baut eine lückenlose Tagesreihe für Charts.
 *
 * @param {Object} options
 * @param {string} options.startDate Erster Tag (YYYY-MM-DD)
 * @param {string} options.endDate Letzter Tag (YYYY-MM-DD)
 * @param {Array} options.days Vorhandene Tageswerte
 * @param {Array} options.series Anzuzeigende Reihen
 * @param {boolean} options.hasSeries Ob Kategorien statt Einzelwerten genutzt werden
 * @param {string} options.period 'week' oder 'month'
 * @returns {Array} Tagespunkte mit Label, Werten und Gesamtwert
 */
export function buildDailyChartDays({
  startDate,
  endDate,
  days,
  series,
  hasSeries,
  period
}) {
  const existingDays = new Map(
    (days ?? []).map(day => [day.date, day])
  )

  return getDateKeyRange(startDate, endDate).map(dateKey => {
    const day = existingDays.get(dateKey)

    const values = Object.fromEntries(
      series.map(seriesItem => [
        seriesItem.key,
        Number(
          hasSeries
            ? day?.values?.[seriesItem.key]
            : day?.value
        ) || 0
      ])
    )

    return {
      date: dateKey,
      label: getChartDayLabel(dateKey, period),
      tooltipLabel: getChartTooltipLabel(dateKey, period),
      values,
      total: series.reduce(
        (sum, seriesItem) => sum + values[seriesItem.key],
        0
      )
    }
  })
}
