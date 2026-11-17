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
      {{ rangeLabel }}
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

      <path
        v-for="series in linePaths"
        :key="series.key"
        :d="series.path"
        class="trend-line"
        :style="hasSeries ? { stroke: series.color } : undefined"
      />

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

      <template v-if="hasSeries">
        <rect
          v-for="day in hoverBands"
          :key="`hit-${day.date}`"
          :x="day.x"
          :y="margin.top"
          :width="day.width"
          :height="chartHeight - margin.top"
          class="hover-target"
          @mouseenter="showTooltip($event, day.tooltipLabel, tooltipItemsFor(day))"
          @mousemove="moveTooltip"
          @mouseleave="hideTooltip"
        />
      </template>

      <template v-else>
        <circle
          v-for="day in chartDays"
          :key="`hit-${day.date}`"
          :cx="xScale(day.label)"
          :cy="yScale(day.values.__value)"
          r="12"
          class="hover-target"
          @mouseenter="showTooltip($event, day.tooltipLabel, tooltipItemsFor(day))"
          @mousemove="moveTooltip"
          @mouseleave="hideTooltip"
        />
      </template>

      <g
        v-for="day in chartDays"
        :key="day.date"
      >
        <text
          v-show="visibleLabelDates.has(day.date)"
          :x="xScale(day.label)"
          :y="chartHeight + 24"
          text-anchor="middle"
          class="axis-label"
        >
          {{ day.label }}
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
import { scalePoint, scaleLinear, max, line } from 'd3'

import {
  getChartRangeLabel,
  getChartYMax,
  getChartYTicks
} from '@/utils/chartUtils'
import { useDailyChart } from '@/composables/useDailyChart'

import ChartLegend from './ChartLegend.vue'
import ChartTooltip from './ChartTooltip.vue'
import { useChartTooltip } from '@/composables/useChartTooltip'

const props = defineProps({
  // Zeitraum (Woche oder Monat) mit lückenlosen Tageswerten:
  // { startDate, endDate, days: [{ date, value }] }.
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
  // Formatiert einen Tageswert für den Hover-Tooltip.
  formatValue: {
    type: Function,
    required: true
  },
  // Optional: eigene Tooltip-Zeilen (z. B. Tages-Aufschlüsselung).
  tooltipItems: {
    type: Function,
    default: null
  },
  ariaLabel: {
    type: String,
    default: 'Zeitraumverlauf'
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
  },
  // 'week' oder 'month': steuert Achsenlabels und die Tagesanzahl.
  period: {
    type: String,
    default: 'week',
    validator: value => ['week', 'month', 'range'].includes(value)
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
  right: 28,
  bottom: 36,
  left: 52
}

const chartHeight = height - margin.bottom

const {
  hasSeries,
  seriesList,
  chartDays,
  visibleLabelDates,
  hasGoal,
  goalValue,
  goalStatusText
} = useDailyChart(props)

const maxValue = computed(() =>
  max(
    chartDays.value.flatMap(day =>
      seriesList.value.map(series => day.values[series.key])
    )
  ) ?? 0
)

const yMax = computed(() => (
  getChartYMax(
    Math.max(
      maxValue.value,
      hasGoal.value ? goalValue.value : 0
    ),
    props.integerTicks
  )
))

const xScale = computed(() =>
  scalePoint()
  .domain(chartDays.value.map(day => day.label))
  .range([margin.left + 8, width - margin.right - 8])
)

const yScale = computed(() =>
  scaleLinear()
  .domain([0, yMax.value])
  .range([chartHeight, margin.top])
  .nice()
)

const yTicks = computed(() => (
  getChartYTicks(yMax.value, props.integerTicks)
))

const linePaths = computed(() => {
  const chartData = chartDays.value

  return seriesList.value.map(series => {
    const createLine = line()
      .x(day => xScale.value(day.label))
      .y(day => yScale.value(day.values[series.key]))

    return {
      key: series.key,
      color: series.color,
      path: createLine(chartData) ?? ''
    }
  })
})

const hoverBands = computed(() => {
  const days = chartDays.value

  if (days.length === 0) {
    return []
  }

  const step = days.length > 1
    ? xScale.value(days[1].label) - xScale.value(days[0].label)
    : width - margin.left - margin.right

  return days.map(day => {
    const center = xScale.value(day.label)
    const left = Math.max(margin.left, center - step / 2)
    const right = Math.min(width - margin.right, center + step / 2)

    return {
      ...day,
      x: left,
      width: right - left
    }
  })
})

const rangeLabel = computed(() => (
  getChartRangeLabel(
    props.week.startDate,
    props.week.endDate,
    props.period
  )
))

function tooltipItemsFor(day) {
  return props.tooltipItems
    ? props.tooltipItems(day)
    : defaultTooltipItems(day)
}

function defaultTooltipItems(day) {
  if (!hasSeries.value) {
    return [{ value: props.formatValue(day.values.__value) }]
  }

  return seriesList.value
    .filter(series => day.values[series.key] > 0)
    .map(series => ({
      label: series.label,
      value: props.formatValue(day.values[series.key]),
      color: series.color
    }))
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

.trend-line {
  fill: none;
  stroke: var(--q-primary);
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.hover-target {
  fill: transparent;
  pointer-events: all;
}
</style>
