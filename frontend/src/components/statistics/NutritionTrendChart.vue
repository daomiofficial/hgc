<template>
  <div
    ref="chartRef"
    class="nutrition-chart"
    :class="{ 'nutrition-chart--dense': series.length > 10 }"
  >
    <!-- LEGEND -->
    <div class="legend">
      <div
        v-for="series in activeSeries"
        :key="series.key"
        class="legend-item"
      >
        <span
          class="legend-swatch"
          :style="{ background: series.color }"
        />
        {{ series.label }}
      </div>
    </div>

    <svg
      class="chart-svg"
      viewBox="0 0 640 260"
      role="img"
      :aria-label="$t('statistics.charts.dailyValuesTrendAria')"
    >
      <!-- Y grid + labels (as % of daily target) -->
      <g
        v-for="tick in yTicks"
        :key="tick"
      >
        <line
          :x1="margin.left"
          :x2="width - margin.right"
          :y1="yScale(tick)"
          :y2="yScale(tick)"
          class="grid-line"
        />

        <text
          :x="margin.left - 10"
          :y="yScale(tick) + 4"
          text-anchor="end"
          class="axis-label"
        >
          {{ formatAxisTick(tick) }}
        </text>
      </g>

      <!-- Target line at 100 % (nur in der Prozent-Ansicht) -->
      <line
        v-if="scale === 'percent'"
        :x1="margin.left"
        :x2="width - margin.right"
        :y1="yScale(100)"
        :y2="yScale(100)"
        class="target-line"
      />

      <!-- One line per series; calories is drawn last so it stays on top. -->
      <path
        v-for="series in orderedSeries"
        :key="series.key"
        :d="linePath(series)"
        :class="['trend-line', {'trend-line--main': series.key === 'calories'}]"
        :style="{ stroke: series.color }"
      />

      <!-- Hover-Bereiche: ein Streifen pro Tag -->
      <rect
        v-for="point in chartPoints"
        :key="`hit-${point.date}`"
        :x="xScale(point.date) - hoverBandWidth / 2"
        :y="margin.top"
        :width="hoverBandWidth"
        :height="chartHeight - margin.top"
        class="hover-target"
        @mouseenter="showTooltip($event, point.label, tooltipItems(point))"
        @mousemove="moveTooltip"
        @mouseleave="hideTooltip"
      />

      <!-- X labels (bei Monatsdaten ausgedünnt) -->
      <text
        v-for="point in chartPoints"
        v-show="visibleLabelDates.has(point.date)"
        :key="point.date"
        :x="xScale(point.date)"
        :y="chartHeight + 24"
        text-anchor="middle"
        class="axis-label"
      >
        {{ point.label }}
      </text>
    </svg>

    <ChartTooltip
      v-if="tooltip"
      :x="tooltip.x"
      :y="tooltip.y"
      :title="tooltip.title"
      :items="tooltip.items"
    />
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'
import {scalePoint, scaleLinear, max, ticks, line} from 'd3'

import ChartTooltip from './ChartTooltip.vue'
import {useChartTooltip} from '@/composables/useChartTooltip'
import {getVisibleLabelDates} from '@/utils/chartUtils'

const props = defineProps({
  // [{ date, label, calories, carbs, protein, fat }] – absolute Werte.
  days: {
    type: Array,
    required: true
  },
  // Tagesziele für die Prozent-Normierung.
  target: {
    type: Object,
    required: true
  },
  // Sichtbare Reihen (siehe SERIES in der Seite). Optional trägt jede
  // Reihe ein eigenes `target` (Mikronährstoffe: Referenzwert je Nährstoff).
  series: {
    type: Array,
    required: true
  },
  // 'percent' = % des Referenzwerts, 'absolute' = Rohwerte.
  scale: {
    type: String,
    default: 'percent'
  }
})

const width = 640
const height = 260

const margin = {
  top: 12,
  right: 28,
  bottom: 40,
  left: 52
}

const chartHeight = height - margin.bottom

const chartRef = ref(null)

const {
  tooltip,
  showTooltip,
  moveTooltip,
  hideTooltip
} = useChartTooltip(chartRef, { margin: 100 })

const numberFormatter = new Intl.NumberFormat('de-DE', {
  maximumFractionDigits: 0
})

const preciseFormatter = new Intl.NumberFormat('de-DE', {
  maximumFractionDigits: 2
})

const significantFormatter = new Intl.NumberFormat('de-DE', {
  maximumSignificantDigits: 3
})

// Kurzlabels wie in der Tagesliste unter dem Chart.
const SERIES_SHORT_LABELS = {
  calories: 'Kalorien',
  carbs: 'KH',
  protein: 'P',
  fat: 'F'
}

const activeSeries = computed(() => props.series)

/**
 * Kalorien zuletzt zeichnen, damit die Hauptlinie über den Makros liegt.
 */
const orderedSeries = computed(() => {
  const macroSeries = props.series.filter(
    item => item.key !== 'calories'
  )

  const caloriesSeries = props.series.find(
    item => item.key === 'calories'
  )

  return caloriesSeries
    ? [...macroSeries, caloriesSeries]
    : macroSeries
})

/**
 * Jeder Tag wird als Prozent des Tagesziels dargestellt. So lassen sich
 * Kalorien und Makros (sehr unterschiedliche Einheiten) in einem
 * Diagramm vergleichen: 100 % heißt "Tagesziel erreicht".
 */
const chartPoints = computed(() => (
  props.days.map(day => ({
    date: day.date,
    label: day.label,
    raw: day,
    values: Object.fromEntries(
      props.series.map(series => [
        series.key,
        props.scale === 'absolute'
          ? toNumber(day[series.key])
          : percentOfTarget(
              day[series.key],
              series.target ?? props.target[series.key]
            )
      ])
    )
  }))
))

const maxValue = computed(() => (
  max(chartPoints.value, point => (
    max(props.series.map(series => point.values[series.key])) ?? 0
  )) ?? 0
))

const yMax = computed(() => {
  if (props.scale === 'absolute') {
    return niceCeil(Math.max(1, maxValue.value))
  }

  // Immer mindestens bis 120 % zeichnen, damit ein normaler Tag nicht
  // am oberen Rand klebt; danach auf 20er-Schritte aufrunden.
  const ceiling = Math.max(120, maxValue.value)
  return Math.ceil(ceiling / 20) * 20
})

/**
 * Einheit der Y-Achse in der absoluten Ansicht – nur wenn alle Reihen
 * dieselbe Einheit teilen. Bei gemischten Einheiten bleibt sie leer.
 */
const axisUnit = computed(() => {
  if (props.scale !== 'absolute') {
    return ''
  }

  const units = new Set(
    props.series.map(series => series.suffix).filter(Boolean)
  )

  return units.size === 1 ? [...units][0] : ''
})

const xScale = computed(() => (
  scalePoint()
    .domain(chartPoints.value.map(point => point.date))
    .range([margin.left + 8, width - margin.right - 8])
))

/**
 * Bei 28–31 Tagen würden sich die Achsenlabels überlappen. Deshalb nur
 * jeden n-ten Tag beschriften (die Tooltips bleiben für alle Tage).
 */
const visibleLabelDates = computed(() => (
  getVisibleLabelDates(chartPoints.value)
))

const hoverBandWidth = computed(() => xScale.value.step())

const yScale = computed(() => (
  scaleLinear()
    .domain([0, yMax.value])
    .range([chartHeight, margin.top])
))

const yTicks = computed(() => ticks(0, yMax.value, 4))

function linePath(series) {
  const createLine = line()
    .x(point => xScale.value(point.date))
    .y(point => yScale.value(point.values[series.key]))

  return createLine(chartPoints.value) ?? ''
}

function tooltipItems(point) {
  const items = props.series.map(series => {
    const value = Number(point.raw[series.key]) || 0

    return {
      label: SERIES_SHORT_LABELS[series.key] ?? series.label,
      value: `${formatSeriesValue(series, value)} ${series.suffix}`,
      color: series.color,
      // Prozent statt Rohwert: bei Mikros haben die Reihen verschiedene
      // Einheiten und sind nur so sinnvoll sortierbar.
      sortValue: point.values[series.key] ?? 0
    }
  })

  // Bei vielen Reihen (Mikros) sprengt eine vollständige Tooltip-Liste
  // den Chart. Dann die stärksten acht plus Rest-Hinweis zeigen.
  if (items.length <= 10) {
    return items
  }

  const sorted = items.slice().sort((a, b) => b.sortValue - a.sortValue)
  const visible = sorted.slice(0, 8)

  return [
    ...visible,
    {
      label: '…',
      value: `+${items.length - visible.length} weitere`
    }
  ]
}

function percentOfTarget(value, target) {
  const targetValue = Number(target)

  if (!Number.isFinite(targetValue) || targetValue <= 0) {
    return 0
  }

  return (Number(value) || 0) / targetValue * 100
}

function toNumber(value) {
  const parsed = Number(value)

  return Number.isFinite(parsed) ? parsed : 0
}

/**
 * Y-Achsen-Beschriftung: Prozent oder absolute Zahl (mit Einheit, wenn
 * alle Reihen dieselbe tragen).
 */
function formatAxisTick(value) {
  if (props.scale === 'percent') {
    return `${value} %`
  }

  const label = Math.abs(value) < 1 && value !== 0
    ? significantFormatter.format(value)
    : preciseFormatter.format(value)

  return axisUnit.value ? `${label} ${axisUnit.value}` : label
}

/**
 * Rundet die absolute Y-Achse auf einen lesbaren Wert (1/2/2,5/5 × 10^n).
 */
function niceCeil(value) {
  const exponent = Math.floor(Math.log10(value))
  const base = 10 ** exponent

  for (const factor of [1, 2, 2.5, 5, 10]) {
    if (value <= factor * base) {
      return factor * base
    }
  }

  return 10 * base
}

/**
 * Tooltip-Zahl: Makros/Energie ganzzahlig, Mikros mit Nachkommastellen.
 * Unter 1 gilt die signifikante Schreibweise, damit aus 0,004 µg nicht
 * fälschlich "0" wird (gleiche Logik wie im Tracker).
 */
function formatSeriesValue(series, value) {
  if (!series.precision) {
    return numberFormatter.format(value)
  }

  return Math.abs(value) < 1
    ? significantFormatter.format(value)
    : preciseFormatter.format(value)
}
</script>

<style scoped>
.nutrition-chart {
  position: relative;
  width: 100%;
  min-width: 0;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 8px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.75rem;
  opacity: 0.8;
}

.legend-swatch {
  width: 10px;
  height: 10px;
  border-radius: 3px;
}

.chart-svg {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.grid-line {
  /*noinspection CssUnresolvedCustomProperty*/
  stroke: var(--q-separator-color, rgba(128, 128, 128, 0.25));
  stroke-dasharray: 3 4;
}

.target-line {
  /*noinspection CssUnresolvedCustomProperty*/
  stroke: var(--q-separator-color, rgba(128, 128, 128, 0.6));
  stroke-width: 1.5;
}

.axis-label {
  fill: currentColor;
  font-size: 12px;
}

.trend-line {
  fill: none;
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.trend-line--main {
  stroke-width: 4;
}

/* Mikros: viele dünne Linien statt weniger kräftiger. */
.nutrition-chart--dense .legend {
  gap: 4px 10px;
  font-size: 0.68rem;
}

.nutrition-chart--dense .legend-swatch {
  width: 8px;
  height: 8px;
}

.nutrition-chart--dense .trend-line {
  stroke-width: 1.5;
  opacity: 0.75;
}

.nutrition-chart--dense .trend-line--main {
  stroke-width: 2;
  opacity: 1;
}

.hover-target {
  fill: transparent;
  pointer-events: all;
}
</style>
