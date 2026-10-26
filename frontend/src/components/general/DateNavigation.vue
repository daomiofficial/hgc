<!--
  Component: DateNavigation.vue
  Description: Reusable date navigation for days, weeks, months and years.
  The centre label opens a period picker when availablePeriods is set.
-->

<template>
  <div class="date-navigation">
    <!-- Previous step -->
    <q-btn
      flat
      dense
      round
      class="toolbar-btn"
      icon="chevron_left"
      @click="changeStep(-1)"
    >
      <q-tooltip>{{ $t('dateNavigation.previous') }}</q-tooltip>
    </q-btn>

    <!-- Selected period -->
    <q-btn
      v-if="pickerEnabled"
      flat
      dense
      no-caps
      class="date-nav-center toolbar-btn"
      @click="pickerOpen = true"
    >
      <div class="column items-center q-px-sm">
        <div class="row items-center no-wrap">
          {{ periodTitle }}
        </div>

        <div
          v-if="periodSubtitle"
          class="week-date q-pb-xs"
          style="font-weight: 300"
        >
          {{ periodSubtitle }}
        </div>
      </div>

      <q-tooltip>{{ $t('dateNavigation.pickPeriod') }}</q-tooltip>
    </q-btn>

    <div
      v-else
      class="column items-center q-px-sm"
    >
      <div>{{ periodTitle }}</div>

      <div
        v-if="periodSubtitle"
        class="week-date"
      >
        {{ periodSubtitle }}
      </div>
    </div>

    <!-- Next step -->
    <q-btn
      flat
      dense
      round
      class="toolbar-btn"
      icon="chevron_right"
      @click="changeStep(1)"
    >
      <q-tooltip>{{ $t('dateNavigation.next') }}</q-tooltip>
    </q-btn>

    <!-- Jump to today -->
    <q-btn
      v-if="showToday && !isCurrentPeriod"
      flat
      dense
      round
      class="toolbar-btn today-btn"
      icon="my_location"
      @click="goToToday"
    >
      <q-tooltip>{{ $t('dateNavigation.today') }}</q-tooltip>
    </q-btn>

    <!-- Period picker -->
    <DatePeriodPicker
      v-if="pickerOpen"
      :model-value="modelValue"
      :period="activePeriod"
      :available-periods="availablePeriods"
      @update:model-value="onPickerDate"
      @update:period="onPickerPeriod"
      @close="pickerOpen = false"
    />
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'

import {
  getCalendarWeek,
  getLocalDateKey,
  getMonthEnd,
  getMonthStart,
  getWeekEnd,
  getWeekStart
} from '@/utils/dateUtils'

import DatePeriodPicker from '@/components/general/DatePeriodPicker.vue'

const props = defineProps({
  modelValue: {
    type: Date,
    required: true
  },
  // 'week' schaltet in 7-Tage-Schritten (Standard, z. B. Statistik).
  // 'day' schaltet in Einzeltagen (Ernährungstagebuch).
  mode: {
    type: String,
    default: 'week',
    validator: value => ['week', 'day'].includes(value)
  },
  // Überschreibt die aktive Einheit (day | week | month | year).
  period: {
    type: String,
    default: null,
    validator: value => (
      value == null ||
      ['day', 'week', 'month', 'year'].includes(value)
    )
  },
  // Einheiten, die im Picker angeboten werden. Leer = kein Picker
  // (bestehende Aufrufe bleiben unverändert).
  availablePeriods: {
    type: Array,
    default: () => []
  },
  // Zeigt einen "Heute"-Button, sobald ein anderer Zeitraum gewählt ist.
  showToday: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:modelValue',
  'update:period'
])

const pickerOpen = ref(false)

const activePeriod = computed(() => (
  props.period ?? (props.mode === 'day' ? 'day' : 'week')
))

const pickerEnabled = computed(() => (
  props.availablePeriods.length > 0
))

const weekStart = computed(() => getWeekStart(props.modelValue))

const isCurrentPeriod = computed(() => {
  const today = new Date()

  if (activePeriod.value === 'day') {
    return getLocalDateKey(props.modelValue) ===
      getLocalDateKey(today)
  }

  if (activePeriod.value === 'week') {
    return getLocalDateKey(weekStart.value) ===
      getLocalDateKey(getWeekStart(today))
  }

  if (activePeriod.value === 'month') {
    return (
      props.modelValue.getFullYear() === today.getFullYear() &&
      props.modelValue.getMonth() === today.getMonth()
    )
  }

  return props.modelValue.getFullYear() === today.getFullYear()
})

const periodTitle = computed(() => {
  if (activePeriod.value === 'day') {
    return dayTitle.value
  }

  if (activePeriod.value === 'month') {
    return props.modelValue.toLocaleDateString('de-DE', {
      month: 'long',
      year: 'numeric'
    })
  }

  if (activePeriod.value === 'year') {
    return String(props.modelValue.getFullYear())
  }

  return `KW ${getCalendarWeek(weekStart.value)}`
})

const periodSubtitle = computed(() => {
  if (activePeriod.value === 'week') {
    return formatDateRange(
      weekStart.value,
      getWeekEnd(props.modelValue)
    )
  }

  if (activePeriod.value === 'month') {
    return formatDateRange(
      getMonthStart(props.modelValue),
      getMonthEnd(props.modelValue)
    )
  }

  return ''
})

/**
 * Überschrift im Tagesmodus: "Heute", "Morgen", "Gestern" – sonst das
 * Datum mit Wochentag (z. B. "Mo., 27.10.").
 */
const dayTitle = computed(() => {
  const offset = dayOffset(props.modelValue)

  if (offset === 0) {
    return 'Heute'
  }

  if (offset === 1) {
    return 'Morgen'
  }

  if (offset === -1) {
    return 'Gestern'
  }

  return props.modelValue.toLocaleDateString('de-DE', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit'
  })
})

function changeStep(amount) {
  const date = new Date(props.modelValue)

  if (activePeriod.value === 'day') {
    date.setDate(date.getDate() + amount)
  } else if (activePeriod.value === 'month') {
    addMonthsClamped(date, amount)
  } else if (activePeriod.value === 'year') {
    addYearsClamped(date, amount)
  } else {
    date.setDate(date.getDate() + amount * 7)
  }

  emit('update:modelValue', date)
}

/**
 * Monatsschritt mit Tagesklemme (31.01. + 1 Monat → 28./29.02.).
 */
function addMonthsClamped(date, amount) {
  const day = date.getDate()

  date.setDate(1)
  date.setMonth(date.getMonth() + amount)

  const lastDay = new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0
  ).getDate()

  date.setDate(Math.min(day, lastDay))
}

/**
 * Jahresschritt mit Tagesklemme (29.02. + 1 Jahr → 28.02.).
 */
function addYearsClamped(date, amount) {
  const day = date.getDate()

  date.setDate(1)
  date.setFullYear(date.getFullYear() + amount)

  const lastDay = new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0
  ).getDate()

  date.setDate(Math.min(day, lastDay))
}

/**
 * Springt zurück in den aktuellen Tag bzw. die aktuelle Woche / den
 * aktuellen Monat / das aktuelle Jahr.
 */
function goToToday() {
  emit('update:modelValue', new Date())
}

function onPickerDate(date) {
  emit('update:modelValue', date)
}

function onPickerPeriod(period) {
  emit('update:period', period)
}

/**
 * Unterschied in ganzen Tagen zwischen dem Datum und heute
 * (Mitternacht-basiert, damit Uhrzeiten keine Rolle spielen).
 */
function dayOffset(date) {
  const start = new Date(date)
  start.setHours(0, 0, 0, 0)

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  return Math.round((start - today) / 86400000)
}

function formatDateRange(startDate, endDate) {
  const start = startDate.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit'
  })

  const end = endDate.toLocaleDateString('de-DE', {
    day: '2-digit',
    month: '2-digit'
  })

  return `${start} – ${end}`
}
</script>

<style scoped>
.week-date {
  font-size: 0.65rem;
  opacity: 0.45;
  line-height: 1;
}

.date-navigation {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);

  display: flex;
  align-items: center;
}

.date-nav-center {
  padding: 0;
}

.today-btn {
  position: absolute;
  left: calc(100% + 4px);
}
</style>
