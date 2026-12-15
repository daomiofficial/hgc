<template>
  <wrapper-card>
    <q-card-section class="row items-center q-gutter-sm">
      <q-select
        v-model="metricKey"
        :options="metricOptions"
        option-label="label"
        option-value="value"
        emit-value
        map-options
        :label="$t('statistics.character.statistic')"
        dense
        outlined
        options-dense
        class="col"
      />

      <q-select
        v-model="rangeDays"
        :options="rangeOptions"
        option-label="label"
        option-value="value"
        emit-value
        map-options
        :label="$t('statistics.character.range')"
        dense
        outlined
        options-dense
        style="width: 130px"
      />
    </q-card-section>

    <q-separator/>

    <q-card-section>
      <WeeklyLineChart
        v-if="historyRange"
        :week="historyRange"
        :summary="chartSummary"
        :format-value="formatValue"
        :tooltip-items="historyTooltipItems"
        :integer-ticks="selectedMetric.integer"
        period="range"
        :aria-label="$t('statistics.character.historyAria', {label: selectedMetric.label})"
      />

    </q-card-section>
  </wrapper-card>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WeeklyLineChart from '@/components/statistics/WeeklyLineChart.vue'
import {useCharacterHistory} from '@/composables/useCharacterHistory'
import {CHARACTER_POINT_STATS} from '@/data/profile/characterPoints'
import {getDateKeyRange, getLocalDateKey} from '@/utils/dateUtils'

const {t} = useI18n({useScope: 'global'})
const numberFormatter = new Intl.NumberFormat('de-DE')

const {days: allHistoryDays} = useCharacterHistory()

const metricKey = ref('xp')
const rangeDays = ref('90')

const rangeOptions = computed(() => [
  {label: t('statistics.character.ranges.days30'), value: '30'},
  {label: t('statistics.character.ranges.days90'), value: '90'},
  {label: t('statistics.character.ranges.year1'), value: '365'}
])

const metricOptions = computed(() => [
  {
    value: 'xp',
    label: t('statistics.character.metrics.xp'),
    format: value => `${numberFormatter.format(value)} XP`
  },
  {
    value: 'level',
    label: t('statistics.character.metrics.level'),
    integer: true,
    format: value => t('statistics.character.level', {level: value})
  },
  {
    value: 'masteryTotal',
    label: t('statistics.character.metrics.masteryTotal'),
    format: value => numberFormatter.format(value)
  },
  {
    value: 'masteryAveragePercent',
    label: t('statistics.character.metrics.masteryAverage'),
    format: value => `${value} %`
  },
  {
    value: 'skillXpTotal',
    label: t('statistics.character.metrics.skillXp'),
    format: value => `${numberFormatter.format(value)} XP`
  },
  {
    value: 'characterPointTotal',
    label: t('statistics.character.metrics.characterPointsTotal'),
    integer: true,
    format: value => numberFormatter.format(value)
  },
  ...CHARACTER_POINT_STATS.map(stat => ({
    value: `point:${stat.id}`,
    label: t('statistics.character.metrics.point', {label: stat.label}),
    integer: true,
    format: value => numberFormatter.format(value)
  }))
])

const selectedMetric = computed(() => (
  metricOptions.value.find(option => option.value === metricKey.value)
  ?? metricOptions.value[0]
))

const historyDays = computed(() => {
  const range = Math.max(1, Number(rangeDays.value) || 90)
  const today = getLocalDateKey()
  const startDate = new Date(`${today}T12:00:00`)
  startDate.setDate(startDate.getDate() - (range - 1))

  const byDate = new Map(
    allHistoryDays.value.map(day => [day.date, day])
  )
  const firstDay = allHistoryDays.value[0]
  const firstValue = firstDay
    ? dayValue(firstDay, metricKey.value)
    : 0

  return getDateKeyRange(
    getLocalDateKey(startDate),
    today
  ).map(date => {
    const day = byDate.get(date)

    if (day) {
      return {
        date,
        value: dayValue(day, metricKey.value)
      }
    }

    // Vor dem ersten Statistik-Eintrag: XP startet bei 0, Level bei 1,
    // Mastery/CP auf der Baseline des ersten Tages.
    let value = firstValue

    if (metricKey.value === 'xp') {
      value = 0
    } else if (metricKey.value === 'level') {
      value = 1
    }

    return {date, value}
  })
})

const historyRange = computed(() => {
  const days = historyDays.value

  if (days.length === 0) {
    return null
  }

  return {
    startDate: days[0].date,
    endDate: days[days.length - 1].date,
    days
  }
})

const historyByDate = computed(() => (
  new Map(allHistoryDays.value.map(day => [day.date, day]))
))

const historyIndexByDate = computed(() => (
  new Map(allHistoryDays.value.map((day, index) => [day.date, index]))
))

function previousDayValue(date) {
  const index = historyIndexByDate.value.get(date)

  if (index == null || index <= 0) {
    return null
  }

  return dayValue(allHistoryDays.value[index - 1], metricKey.value)
}

function historyTooltipItems(day) {
  const source = historyByDate.value.get(day.date)
  const currentValue = source
    ? dayValue(source, metricKey.value)
    : day.values?.__value ?? 0
  const previousValue = previousDayValue(day.date)
  const valueText = previousValue == null
    ? formatValue(currentValue)
    : `${formatValue(previousValue)} → ${formatValue(currentValue)}`
  const items = [
    {label: selectedMetric.value.label, value: valueText}
  ]
  const sources = source?.sources ?? []

  sources.slice(0, 4).forEach(entry => {
    const parts = []

    if (entry.xp > 0) {
      parts.push(`${numberFormatter.format(entry.xp)} XP`)
    }

    if (entry.mastery > 0) {
      parts.push(`${numberFormatter.format(entry.mastery)} Mastery`)
    }

    items.push({
      label: entry.count
        ? `${shortLabel(entry.label)} (${entry.count})`
        : shortLabel(entry.label),
      value: parts.join(' · ')
    })
  })

  if (sources.length > 4) {
    items.push({
      label: `+${sources.length - 4} weitere`,
      value: ''
    })
  }

  return items
}

const chartSummary = computed(() => {
  const latest = historyDays.value[historyDays.value.length - 1]

  if (!latest) {
    return ''
  }

  return `Aktuell: ${formatValue(latest.value)}`
})

function shortLabel(label) {
  const text = String(label ?? '')

  return text.length > 30
    ? `${text.slice(0, 29)}…`
    : text
}

function dayValue(day, key) {
  if (!day) {
    return 0
  }

  if (key.startsWith('point:')) {
    return Number(day.characterPoints?.[key.slice(6)]) || 0
  }

  return Number(day[key]) || 0
}

function formatValue(value) {
  return selectedMetric.value.format(
    Math.max(0, Math.round(Number(value) || 0))
  )
}
</script>
