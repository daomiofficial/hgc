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
      <!-- Glow wird an der unteren Diagrammkante abgeschnitten. -->
      <defs>
        <clipPath :id="glowClipId">
          <rect
            x="0"
            y="0"
            :width="width"
            :height="chartHeight"
          />
        </clipPath>
      </defs>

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
        v-for="day in renderDays"
        :key="day.date"
      >
        <g :clip-path="`url(#${glowClipId})`">
          <g :class="{ 'bar-group--goal-reached': isGoalReached(day) }">
            <path
              v-for="segment in day.renderSegments"
              :key="segment.key"
              :d="segment.path"
              class="bar"
              :style="hasSeries ? { fill: segment.color } : undefined"
              @mouseenter="showTooltip($event, day.tooltipLabel, tooltipItems(day))"
              @mousemove="moveTooltip"
              @mouseleave="hideTooltip"
            />
          </g>
        </g>

        <text
          v-show="visibleLabelDates.has(day.date)"
          :x="day.x + day.width / 2"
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
import { computed, ref, useId } from 'vue'
import { scaleBand, scaleLinear, max } from 'd3'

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
  // Formatiert einen Tageswert für Tooltip und Gesamtzeile.
  formatValue: {
    type: Function,
    required: true
  },
  ariaLabel: {
    type: String,
    default: 'Zeitraumdiagramm'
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

const glowClipId = `weekly-bar-glow-${useId()}`

// Leichte Rundung nur an der Oberseite der Balken.
const BAR_CORNER_RADIUS = 4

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

const {
  hasSeries,
  seriesList,
  chartDays: baseDays,
  visibleLabelDates,
  hasGoal,
  goalValue,
  goalStatusText
} = useDailyChart(props)

const chartDays = computed(() => (
  baseDays.value.map(day => {
    let cumulative = 0

    const segments = seriesList.value.map(seriesItem => {
      const value = day.values[seriesItem.key]
      const segment = {
        key: seriesItem.key,
        color: seriesItem.color,
        value,
        start: cumulative,
        end: cumulative + value
      }

      cumulative += value

      return segment
    })

    return {
      ...day,
      segments
    }
  })
))

const maxValue = computed(() =>
  max(chartDays.value, day => day.total) ?? 0
)

function isGoalReached(day) {
  return hasGoal.value && day.total >= goalValue.value
}

/**
 * Im gestapelten Balken wird nur das oberste nicht-leere Segment
 * abgerundet – sonst entstünden Rundungen an den Zwischenkanten.
 */
function isTopBarSegment(segments, index) {
  for (let i = segments.length - 1; i >= 0; i--) {
    if (segments[i].value > 0) {
      return i === index
    }
  }

  return false
}

/**
 * Zeichnet ein Balkensegment mit gerader Unterkante und optional
 * abgerundeten oberen Ecken.
 */
function barPath(x, barWidth, segment, rounded) {
  const top = yScale.value(segment.end)
  const bottom = yScale.value(segment.start)
  const barHeight = Math.max(0, bottom - top)

  if (barHeight <= 0) {
    return ''
  }

  const radius = rounded
    ? Math.min(BAR_CORNER_RADIUS, barWidth / 2, barHeight / 2)
    : 0

  if (radius <= 0) {
    return `M ${x} ${top} h ${barWidth} v ${barHeight} h ${-barWidth} Z`
  }

  return [
    `M ${x} ${bottom}`,
    `L ${x} ${top + radius}`,
    `Q ${x} ${top} ${x + radius} ${top}`,
    `L ${x + barWidth - radius} ${top}`,
    `Q ${x + barWidth} ${top} ${x + barWidth} ${top + radius}`,
    `L ${x + barWidth} ${bottom}`,
    'Z'
  ].join(' ')
}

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

/**
 * Pfade werden vorab berechnet, damit Hover-Events (Tooltip) keine
 * erneute Geometrieberechnung auslösen.
 */
const renderDays = computed(() => {
  const bandwidth = xScale.value.bandwidth()

  return chartDays.value.map(day => {
    const x = xScale.value(day.label)

    return {
      ...day,
      x,
      width: bandwidth,
      renderSegments: day.segments
        .map((segment, index) => ({
          ...segment,
          path: barPath(
            x,
            bandwidth,
            segment,
            isTopBarSegment(day.segments, index)
          )
        }))
        .filter(segment => segment.path)
    }
  })
})

const yTicks = computed(() => (
  getChartYTicks(yMax.value, props.integerTicks)
))

const rangeLabel = computed(() => (
  getChartRangeLabel(
    props.week.startDate,
    props.week.endDate,
    props.period
  )
))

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

/* Achievement-Feedback: Tagesziel erreicht → goldener Glow. */
.bar-group--goal-reached {
  filter:
    drop-shadow(0 0 4px rgba(255, 193, 7, 0.95))
    drop-shadow(0 0 10px rgba(255, 193, 7, 0.55));
}
</style>
