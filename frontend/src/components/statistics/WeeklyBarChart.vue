<template>
  <ChartLegend
    v-if="hasSeries"
    :series="seriesList"
  />

  <div
    ref="chartRef"
    class="weekly-chart"
  >
    <div class="text-subtitle2 q-mb-xs">
      {{ weekLabel }}
    </div>

    <div class="text-caption text-grey q-mb-sm">
      <span v-if="summary">{{ summary }}</span>
      <span v-if="summary && hasGoal"> · </span>
      <span v-if="hasGoal">{{ goalStatusText }}</span>
    </div>

    <svg
      class="chart-svg"
      viewBox="0 0 640 250"
      role="img"
      :aria-label="ariaLabel"
    >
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
          {{ tick }}
        </text>
      </g>

      <g
        v-for="day in chartDays"
        :key="day.date"
      >
        <rect
          v-for="segment in day.segments"
          :key="segment.key"
          :x="xScale(day.label)"
          :y="yScale(segment.end)"
          :width="xScale.bandwidth()"
          :height="Math.max(0, yScale(segment.start) - yScale(segment.end))"
          :rx="hasSeries ? 0 : 3"
          class="bar"
          :style="hasSeries ? { fill: segment.color } : undefined"
          @mouseenter="showTooltip($event, day.label, tooltipItems(day))"
          @mousemove="moveTooltip"
          @mouseleave="hideTooltip"
        />

        <text
          :x="xScale(day.label) + xScale.bandwidth() / 2"
          :y="chartHeight + 24"
          text-anchor="middle"
          class="axis-label"
        >
          {{ day.label }}
        </text>
      </g>

      <!-- Daily goal -->
      <g v-if="hasGoal">
        <line
          :x1="margin.left"
          :x2="width - margin.right"
          :y1="yScale(goalValue)"
          :y2="yScale(goalValue)"
          class="goal-line"
        />

        <text
          :x="width - margin.right - 4"
          :y="Math.max(yScale(goalValue) - 5, margin.top + 12)"
          text-anchor="end"
          class="goal-label"
        >
          {{ goal.label ?? 'Ziel' }}
        </text>
      </g>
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
import { computed, ref } from 'vue'
import { scaleBand, scaleLinear, max, ticks } from 'd3'

import ChartLegend from './ChartLegend.vue'
import ChartTooltip from './ChartTooltip.vue'
import { useChartTooltip } from '@/composables/useChartTooltip'

const props = defineProps({
  // Woche mit lückenlosen Tageswerten: { startDate, endDate, days: [{ date, value }] }
  // Im Kategorien-Modus enthalten die Tage stattdessen `values: { key: value }`.
  week: {
    type: Object,
    required: true
  },
  // Optional: eine Reihe pro Kategorie. Ohne Angabe wird ein Einzelwert gezeichnet.
  series: {
    type: Array,
    default: null
  },
  // Zeile unter dem Titel, z. B. "Gesamt: 1h 30min".
  summary: {
    type: String,
    default: ''
  },
  // Formatiert einen Tageswert für Tooltip und Gesamtzeile.
  formatValue: {
    type: Function,
    required: true
  },
  ariaLabel: {
    type: String,
    default: 'Wochendiagramm'
  },
  // Ganzzahlige Achsen (z. B. für Anzahlen statt Minuten).
  integerTicks: {
    type: Boolean,
    default: false
  },
  // Optionales Tagesziel: { value, label }. Wird als gestrichelte
  // Linie eingezeichnet und fließt in die Y-Skalierung ein.
  goal: {
    type: Object,
    default: null
  }
})

const width = 640
const height = 250

const chartRef = ref(null)

const {
  tooltip,
  showTooltip,
  moveTooltip,
  hideTooltip
} = useChartTooltip(chartRef)

const margin = {
  top: 12,
  right: 16,
  bottom: 36,
  left: 52
}

const chartHeight = height - margin.bottom

const weekdayFormatter = new Intl.DateTimeFormat('de-DE', {
  weekday: 'short',
  timeZone: 'UTC'
})

const hasSeries = computed(() => (
  Array.isArray(props.series) && props.series.length > 0
))

const seriesList = computed(() => (
  hasSeries.value
    ? props.series
    : [{ key: '__value', color: null }]
))

const chartDays = computed(() => {
  const existingDays = new Map(
    (props.week.days ?? []).map(day => [day.date, day])
  )

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${props.week.startDate}T12:00:00Z`)
    date.setUTCDate(date.getUTCDate() + index)

    const dateKey = date.toISOString().slice(0, 10)
    const day = existingDays.get(dateKey)

    const values = Object.fromEntries(
      seriesList.value.map(series => [
        series.key,
        Number(
          hasSeries.value
            ? day?.values?.[series.key]
            : day?.value
        ) || 0
      ])
    )

    let cumulative = 0

    const segments = seriesList.value.map(series => {
      const value = values[series.key]
      const segment = {
        key: series.key,
        color: series.color,
        value,
        start: cumulative,
        end: cumulative + value
      }

      cumulative += value

      return segment
    })

    return {
      date: dateKey,
      label: weekdayFormatter.format(date).replace('.', ''),
      values,
      segments,
      total: cumulative
    }
  })
})

const maxValue = computed(() =>
  max(chartDays.value, day => day.total) ?? 0
)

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
  `${goalDays.value}/7 Tage erreicht`
))

const yMax = computed(() => {
  const dataMax = Math.max(
    maxValue.value,
    hasGoal.value ? goalValue.value : 0
  )

  if (props.integerTicks) {
    return Math.max(4, Math.ceil(dataMax / 4) * 4)
  }

  return dataMax > 0
    ? Math.ceil(dataMax / 10) * 10
    : 10
})

const xScale = computed(() =>
  scaleBand()
  .domain(chartDays.value.map(day => day.label))
  .range([margin.left, width - margin.right])
  .padding(0.25)
)

const yScale = computed(() =>
  scaleLinear()
  .domain([0, yMax.value])
  .range([chartHeight, margin.top])
  .nice()
)

const yTicks = computed(() => {
  const values = ticks(0, yMax.value, 4)

  if (!props.integerTicks) {
    return values
  }

  return [...new Set(values.map(value => Math.round(value)))]
})

const weekLabel = computed(() => {
  const start = formatDate(props.week.startDate)
  const end = formatDate(props.week.endDate)

  return `${start} – ${end}`
})

function tooltipItems(day) {
  if (!hasSeries.value) {
    return [{ value: props.formatValue(day.total) }]
  }

  return seriesList.value
    .filter(series => day.values[series.key] > 0)
    .map(series => ({
      label: series.label,
      value: props.formatValue(day.values[series.key]),
      color: series.color
    }))
}

function formatDate(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit'
  })
}
</script>

<style scoped>
.weekly-chart {
  position: relative;
  width: 100%;
  min-width: 0;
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

.axis-label {
  fill: currentColor;
  font-size: 12px;
}

.goal-line {
  /*noinspection CssUnresolvedCustomProperty*/
  stroke: var(--q-warning);
  stroke-width: 1.5;
  stroke-dasharray: 6 4;
  pointer-events: none;
}

.goal-label {
  /*noinspection CssUnresolvedCustomProperty*/
  fill: var(--q-warning);
  font-size: 12px;
  font-weight: 600;
}

.bar {
  fill: var(--q-primary);
  opacity: 0.85;
  transition: opacity 0.15s ease;
}

.bar:hover {
  opacity: 1;
}
</style>
