
<template>
  <div class="weekly-chart">
    <div class="text-subtitle2 q-mb-xs">
      {{ weekLabel }}
    </div>

    <div class="text-caption text-grey q-mb-sm">
      Gesamt: {{ formatMinutes(week.totalDuration) }}
    </div>

    <svg
      class="chart-svg"
      viewBox="0 0 640 250"
      role="img"
      :aria-label="`Trainingsverlauf für ${weekLabel}`"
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
        :d="linePath"
        class="trend-line"
      />

      <g
        v-for="day in chartDays"
        :key="day.date"
      >
        <circle
          :cx="xScale(day.label)"
          :cy="yScale(day.minutes)"
          r="4"
          class="data-point"
        >
          <title>
            {{ day.label }}: {{ formatMinutes(day.seconds) }}
          </title>
        </circle>

        <text
          :x="xScale(day.label)"
          :y="chartHeight + 24"
          text-anchor="middle"
          class="axis-label"
        >
          {{ day.label }}
        </text>
      </g>
    </svg>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { scalePoint, scaleLinear, max, ticks, line } from 'd3'

const props = defineProps({
  week: {
    type: Object,
    required: true
  }
})

const width = 640
const height = 250

const margin = {
  top: 12,
  right: 28,
  bottom: 36,
  left: 52
}

const chartHeight = height - margin.bottom

const weekdayFormatter = new Intl.DateTimeFormat('de-DE', {
  weekday: 'short',
  timeZone: 'UTC'
})

const chartDays = computed(() => {
  const existingDays = new Map(
    (props.week.days ?? []).map(day => [day.date, day])
  )

  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(`${props.week.startDate}T12:00:00Z`)
    date.setUTCDate(date.getUTCDate() + index)

    const dateKey = date.toISOString().slice(0, 10)
    const day = existingDays.get(dateKey)
    const seconds = Number(day?.totalDuration) || 0

    return {
      date: dateKey,
      label: weekdayFormatter.format(date).replace('.', ''),
      seconds,
      minutes: seconds / 60
    }
  })
})

const maxMinutes = computed(() =>
  max(chartDays.value, day => day.minutes) ?? 0
)

const yMax = computed(() =>
  maxMinutes.value > 0
    ? Math.ceil(maxMinutes.value / 10) * 10
    : 10
)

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

const yTicks = computed(() =>
  ticks(0, yMax.value, 4)
)

const linePath = computed(() => {
  const createLine = line()
  .x(day => xScale.value(day.label))
  .y(day => yScale.value(day.minutes))

  return createLine(chartDays.value) ?? ''
})

const weekLabel = computed(() =>
  `${formatDate(props.week.startDate)} – ${formatDate(props.week.endDate)}`
)

function formatDate(date) {
  return new Date(`${date}T12:00:00`).toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit'
  })
}

function formatMinutes(seconds) {
  const totalMinutes = Math.round((Number(seconds) || 0) / 60)
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (hours === 0) {
    return `${minutes} min`
  }

  return minutes === 0
    ? `${hours} h`
    : `${hours} h ${minutes} min`
}
</script>

<style scoped>
.weekly-chart {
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

.trend-line {
  fill: none;
  stroke: var(--q-primary);
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.data-point {
  fill: var(--q-primary);
  /*noinspection CssUnresolvedCustomProperty*/
  stroke: var(--q-page);
  stroke-width: 2;
}
</style>
