<!--
  Component: StatisticsHeatmap.vue
  Description: Kalender-Heatmap (GitHub-Stil) für Tageswerte. Die Intensität
  ist relativ zum Durchschnitt der aktiven Tage: 0 = neutral, darüber vier
  Grünstufen bis zum Maximum. Erwartet eine lückenlose Tagesreihe.
-->

<template>
  <div
    class="heatmap"
    :class="sizeClass"
    :style="rootStyle"
  >
    <!-- Legende + Durchschnitt -->
    <div class="heatmap__summary">
      <span
        v-if="average > 0"
        class="text-caption text-grey"
      >
        {{ $t('statistics.heatmap.average', {
          value: formatValue(average),
          days: activeDayCount,
          total: filledDays.length
        }) }}
      </span>

      <q-space/>

      <div class="heatmap__legend">
        <span class="text-caption text-grey">
          {{ $t('statistics.heatmap.less') }}
        </span>

        <span
          v-for="level in 4"
          :key="level"
          class="heatmap__cell"
          :class="`heatmap__cell--l${level}`"
        />

        <span class="text-caption text-grey">
          {{ $t('statistics.heatmap.more') }}
        </span>
      </div>
    </div>

    <div
      v-if="cells.length > 0"
      class="heatmap__body"
    >
      <!-- Wochentage links -->
      <div class="heatmap__side">
        <div class="heatmap__months-spacer"/>

        <div class="heatmap__weekdays">
          <span
            v-for="(label, index) in weekdayLabels"
            :key="index"
            class="heatmap__weekday"
          >
            {{ label }}
          </span>
        </div>
      </div>

      <!-- Monatslabels + Raster -->
      <div class="heatmap__scroll">
        <div
          class="heatmap__months"
          :style="gridStyle"
        >
          <div
            v-for="segment in monthSegments"
            :key="segment.key"
            class="heatmap__month"
            :style="{ gridColumn: `span ${segment.span}` }"
          >
            {{ segment.label }}
          </div>
        </div>

        <div
          class="heatmap__grid"
          :style="gridStyle"
          role="img"
          :aria-label="$t('statistics.heatmap.label')"
        >
          <!--
            Native `title` statt q-tooltip: bei bis zu ~370 Zellen wären das
            ebenso viele Tooltip-Komponenten. Die Zellen sind reine Anzeige.
          -->
          <div
            v-for="cell in cells"
            :key="cell.date"
            class="heatmap__cell"
            :class="[
              `heatmap__cell--l${cell.level}`,
              {
                'heatmap__cell--today': cell.isToday,
                'heatmap__cell--future': cell.isFuture
              }
            ]"
            :title="cell.label"
            :aria-label="cell.label"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import {
  getDateKeyRange,
  getLocalDateKey,
  getWeekEnd,
  getWeekStart
} from '@/utils/dateUtils'

const props = defineProps({
  // Lückenlose oder lückenhafte Tagesreihe: [{date: 'YYYY-MM-DD', value: Number}]
  days: {
    type: Array,
    default: () => []
  },
  // Formatiert einen Tageswert für Tooltip und Durchschnittszeile.
  formatValue: {
    type: Function,
    default: value => String(value)
  },
  // Grundfarbe der Stufen (Standard: Theme-Primär). Für Nährwerte die
  // Reihenfarbe bzw. eine Mischfarbe.
  color: {
    type: String,
    default: ''
  },
  // Bei Werten, die schon ein Verhältnis sind (z. B. „% des Schnitts“),
  // blendet der Tooltip den zusätzlichen Ø-Vergleich aus.
  showRelative: {
    type: Boolean,
    default: true
  }
})

const {t, locale} = useI18n()

const todayKey = getLocalDateKey()

const rootStyle = computed(() => (
  props.color ? {'--heatmap-base': props.color} : {}
))

function parseDateKey (dateKey) {
  return new Date(`${dateKey}T12:00:00`)
}

function intl (options) {
  return new Intl.DateTimeFormat(
    locale.value === 'en' ? 'en-US' : 'de-DE',
    options
  )
}

const dateFormatter = computed(() => intl({
  weekday: 'short',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric'
}))

const monthFormatter = computed(() => intl({month: 'short'}))

// Raster beginnt montags und endet sonntags, damit jede Spalte eine Woche ist.
const filledDays = computed(() => {
  const entries = props.days
    .filter(day => day?.date)
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))

  if (entries.length === 0) {
    return []
  }

  const valuesByDate = new Map(
    entries.map(day => [day.date, Number(day.value) || 0])
  )

  return getDateKeyRange(entries[0].date, entries[entries.length - 1].date)
    .map(date => ({
      date,
      value: valuesByDate.get(date) ?? 0
    }))
})

// Durchschnitt nur über aktive Tage: sonst würde ein einzelner Trainingstag
// in einem sonst leeren Zeitraum sofort als Maximum leuchten.
const activeDays = computed(() => (
  filledDays.value.filter(day => day.value > 0)
))

const activeDayCount = computed(() => activeDays.value.length)

const average = computed(() => {
  if (activeDays.value.length === 0) {
    return 0
  }

  const total = activeDays.value.reduce(
    (sum, day) => sum + day.value,
    0
  )

  return total / activeDays.value.length
})

function levelFor (value) {
  if (value <= 0 || average.value <= 0) {
    return 0
  }

  const ratio = value / average.value

  if (ratio <= 0.5) {
    return 1
  }

  if (ratio <= 1) {
    return 2
  }

  if (ratio <= 2) {
    return 3
  }

  return 4
}

function cellLabel (day) {
  const dateLabel = dateFormatter.value.format(parseDateKey(day.date))

  if (day.value <= 0 || average.value <= 0 || !props.showRelative) {
    return `${dateLabel} · ${props.formatValue(day.value)}`
  }

  const percent = Math.round((day.value / average.value) * 100)

  return `${dateLabel} · ${props.formatValue(day.value)} · ${t(
    'statistics.heatmap.relativeToAverage',
    {percent}
  )}`
}

const gridStart = computed(() => {
  const first = filledDays.value[0]?.date

  return first
    ? getLocalDateKey(getWeekStart(parseDateKey(first)))
    : null
})

const gridEnd = computed(() => {
  const last = filledDays.value[filledDays.value.length - 1]?.date

  return last
    ? getLocalDateKey(getWeekEnd(parseDateKey(last)))
    : null
})

const cells = computed(() => {
  if (!gridStart.value || !gridEnd.value) {
    return []
  }

  const valuesByDate = new Map(
    filledDays.value.map(day => [day.date, day.value])
  )

  return getDateKeyRange(gridStart.value, gridEnd.value).map(date => {
    const value = valuesByDate.get(date) ?? 0
    const isFuture = date > todayKey

    return {
      date,
      value,
      isToday: date === todayKey,
      isFuture,
      level: isFuture ? 0 : levelFor(value),
      label: isFuture
        ? dateFormatter.value.format(parseDateKey(date))
        : cellLabel({date, value})
    }
  })
})

const weekCount = computed(() => Math.ceil(cells.value.length / 7))

// Weniger Felder = größere Zellen (Woche/Monat), aber nur moderat.
const sizeClass = computed(() => {
  if (weekCount.value <= 2) {
    return 'heatmap--week'
  }

  if (weekCount.value <= 6) {
    return 'heatmap--month'
  }

  return ''
})

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${weekCount.value}, var(--heatmap-cell))`
}))

// Monatslabel über der Woche, in der die Monatsmitte (Donnerstag) liegt.
const monthSegments = computed(() => {
  const segments = []

  for (let week = 0; week < weekCount.value; week += 1) {
    const thursday = cells.value[week * 7 + 3]

    if (!thursday) {
      continue
    }

    const date = parseDateKey(thursday.date)
    const key = `${date.getFullYear()}-${date.getMonth()}`
    const label = monthFormatter.value.format(date)
    const previous = segments[segments.length - 1]

    if (previous && previous.key === key) {
      previous.span += 1
    } else {
      segments.push({key, label, span: 1})
    }
  }

  return segments
})

// Nur Mo/Mi/Fr/So beschriften, sonst kollidieren die Labels bei 12-px-Zellen.
const weekdayLabels = computed(() => {
  const labels = intl({weekday: 'short'})
  const monday = parseDateKey('2024-01-01')
  const visibleRows = new Set([0, 2, 4, 6])

  return Array.from({length: 7}, (unused, index) => {
    if (!visibleRows.has(index)) {
      return ''
    }

    const date = new Date(monday)
    date.setDate(monday.getDate() + index)

    return labels.format(date).replace('.', '')
  })
})
</script>

<style scoped>
.heatmap {
  --heatmap-cell: 12px;
  --heatmap-gap: 3px;

  /* Light: Grundfarbe mit transparenter Deckkraft über der hellen Karte. */
  --heatmap-level-1: color-mix(in srgb, var(--heatmap-base, var(--q-primary)) 22%, transparent);
  --heatmap-level-2: color-mix(in srgb, var(--heatmap-base, var(--q-primary)) 40%, transparent);
  --heatmap-level-3: color-mix(in srgb, var(--heatmap-base, var(--q-primary)) 64%, transparent);
  --heatmap-level-4: color-mix(in srgb, var(--heatmap-base, var(--q-primary)) 90%, transparent);
  --heatmap-glow: color-mix(in srgb, var(--heatmap-base, var(--q-primary)) 45%, transparent);
  --heatmap-empty: rgba(0, 0, 0, 0.07);

  display: flex;
  flex-direction: column;
  gap: 8px;
}

/*
  Dark: Alpha über dunklem Grund wirkt grau/ausgewaschen. Deshalb wird die
  Primärfarbe mit der dunklen Kartenfarbe gemischt (gleiches Muster wie
  DailiesModule) – die Stufen bleiben dadurch erkennbar grün.
*/
.body--dark .heatmap {
  --heatmap-level-1: color-mix(in srgb, var(--heatmap-base, var(--q-primary)) 34%, var(--q-dark));
  --heatmap-level-2: color-mix(in srgb, var(--heatmap-base, var(--q-primary)) 55%, var(--q-dark));
  --heatmap-level-3: color-mix(in srgb, var(--heatmap-base, var(--q-primary)) 78%, var(--q-dark));
  --heatmap-level-4: var(--heatmap-base, var(--q-primary));
  --heatmap-glow: color-mix(in srgb, var(--heatmap-base, var(--q-primary)) 65%, transparent);
  --heatmap-empty: rgba(255, 255, 255, 0.06);
}

/* Woche/Monat haben wenige Felder – dort dürfen die Zellen etwas größer sein. */
.heatmap--week {
  --heatmap-cell: 22px;
  --heatmap-gap: 4px;
}

.heatmap--month {
  --heatmap-cell: 15px;
  --heatmap-gap: 4px;
}

.heatmap--week .heatmap__weekday,
.heatmap--week .heatmap__month {
  font-size: 10px;
}

.heatmap__summary {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.heatmap__legend {
  display: flex;
  align-items: center;
  gap: 4px;
}

.heatmap__body {
  display: flex;
  gap: 6px;
}

.heatmap__side {
  flex: 0 0 auto;
}

.heatmap__months-spacer {
  height: 16px;
}

.heatmap__weekdays {
  display: grid;
  grid-template-rows: repeat(7, var(--heatmap-cell));
  gap: var(--heatmap-gap);
}

.heatmap__weekday {
  font-size: 9px;
  line-height: var(--heatmap-cell);
  color: rgba(0, 0, 0, 0.45);
  text-align: right;
}

.body--dark .heatmap__weekday {
  color: rgba(255, 255, 255, 0.45);
}

.heatmap__scroll {
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  padding-bottom: 2px;
}

.heatmap__months {
  display: grid;
  gap: var(--heatmap-gap);
  height: 16px;
  margin-bottom: 0;
}

.heatmap__month {
  font-size: 9px;
  line-height: 16px;
  color: rgba(0, 0, 0, 0.45);
  white-space: nowrap;
  overflow: hidden;
}

.body--dark .heatmap__month {
  color: rgba(255, 255, 255, 0.45);
}

.heatmap__grid {
  display: grid;
  grid-auto-flow: column;
  grid-template-rows: repeat(7, var(--heatmap-cell));
  gap: var(--heatmap-gap);
}

.heatmap__cell {
  width: var(--heatmap-cell);
  height: var(--heatmap-cell);
  border-radius: 2px;
  background: var(--heatmap-empty);
}

.heatmap__cell--l1 {
  background: var(--heatmap-level-1);
}

.heatmap__cell--l2 {
  background: var(--heatmap-level-2);
}

.heatmap__cell--l3 {
  background: var(--heatmap-level-3);
}

.heatmap__cell--l4 {
  background: var(--heatmap-level-4);
  box-shadow: 0 0 5px var(--heatmap-glow);
}

.heatmap__cell--future {
  background: transparent;
  box-shadow: inset 0 0 0 1px rgba(128, 128, 128, 0.16);
}

.heatmap__cell--today {
  box-shadow: inset 0 0 0 1.5px var(--heatmap-base, var(--q-primary));
}

@media (max-width: 599px) {
  .heatmap {
    --heatmap-cell: 10px;
  }

  .heatmap--week {
    --heatmap-cell: 18px;
  }

  .heatmap--month {
    --heatmap-cell: 13px;
  }
}
</style>
