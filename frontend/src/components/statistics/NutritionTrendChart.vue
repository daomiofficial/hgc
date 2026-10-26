<template>
  <div
    ref="chartRef"
    class="nutrition-chart"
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
      aria-label="Verlauf der Tageswerte"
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
          {{ tick }}%
        </text>
      </g>

      <!-- Target line at 100 % -->
      <line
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
  // Sichtbare Reihen (siehe SERIES in der Seite).
  series: {
    type: Array,
    required: true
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
        percentOfTarget(day[series.key], props.target[series.key])
      ])
    )
  }))
))

const maxPercent = computed(() => (
  max(chartPoints.value, point => (
    max(props.series.map(series => point.values[series.key])) ?? 0
  )) ?? 0
))

const yMax = computed(() => {
  // Immer mindestens bis 120 % zeichnen, damit ein normaler Tag nicht
  // am oberen Rand klebt; danach auf 20er-Schritte aufrunden.
  const ceiling = Math.max(120, maxPercent.value)
  return Math.ceil(ceiling / 20) * 20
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
const labelStep = computed(() => (
  chartPoints.value.length <= 12
    ? 1
    : Math.ceil(chartPoints.value.length / 8)
))

const visibleLabelDates = computed(() => (
  new Set(
    chartPoints.value
      .filter((point, index) => index % labelStep.value === 0)
      .map(point => point.date)
  )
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
  return props.series.map(series => ({
    label: SERIES_SHORT_LABELS[series.key] ?? series.label,
    value: `${numberFormatter.format(
      Number(point.raw[series.key]) || 0
    )} ${series.suffix}`,
    color: series.color
  }))
}

function percentOfTarget(value, target) {
  const targetValue = Number(target)

  if (!Number.isFinite(targetValue) || targetValue <= 0) {
    return 0
  }

  return (Number(value) || 0) / targetValue * 100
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

.hover-target {
  fill: transparent;
  pointer-events: all;
}
</style>
