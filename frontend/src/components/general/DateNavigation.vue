<!--
  Component: DateNavigation.vue
  Description: Reusable date navigation for weeks, months and years.
  Initial implementation: Week navigation.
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
    />

    <!-- Selected period -->
    <div class="column items-center q-px-sm">
      <div v-if="isDayMode">
        {{ dayTitle }}
      </div>

      <template v-else>
        <div>
          KW {{ getCalendarWeek(weekStart) }}
        </div>

        <div class="week-date">
          {{ formatWeekRange(weekStart) }}
        </div>
      </template>
    </div>

    <!-- Next step -->
    <q-btn
      flat
      dense
      round
      class="toolbar-btn"
      icon="chevron_right"
      @click="changeStep(1)"
    />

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
      <q-tooltip>Heute</q-tooltip>
    </q-btn>
  </div>
</template>

<script setup>
import { computed } from 'vue'

import { getLocalDateKey } from '@/utils/dateUtils'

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
  // Zeigt einen "Heute"-Button, sobald ein anderer Zeitraum gewählt ist.
  showToday: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])

const isDayMode = computed(() => props.mode === 'day')

const weekStart = computed(() => getWeekStart(props.modelValue))

const isCurrentPeriod = computed(() => {
  if (isDayMode.value) {
    return getLocalDateKey(props.modelValue) ===
      getLocalDateKey(new Date())
  }

  return getLocalDateKey(weekStart.value) ===
    getLocalDateKey(getWeekStart(new Date()))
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

  if (isDayMode.value) {
    date.setDate(date.getDate() + amount)
  } else {
    date.setDate(date.getDate() + amount * 7)
  }

  emit('update:modelValue', date)
}

/**
 * Springt zurück in den aktuellen Tag bzw. die aktuelle Woche.
 */
function goToToday() {
  emit('update:modelValue', new Date())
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

function getWeekStart(date) {
  const result = new Date(date)
  const day = result.getDay()
  const difference = day === 0 ? -6 : 1 - day

  result.setDate(result.getDate() + difference)
  result.setHours(0, 0, 0, 0)

  return result
}

function formatWeekRange(startDate) {
  const endDate = new Date(startDate)
  endDate.setDate(endDate.getDate() + 6)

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

function getCalendarWeek(date) {
  const target = new Date(date)
  target.setHours(0, 0, 0, 0)

  target.setDate(
    target.getDate() + 3 - ((target.getDay() + 6) % 7)
  )

  const firstThursday = new Date(target.getFullYear(), 0, 4)

  return 1 + Math.round(
    (target - firstThursday) / 86400000 / 7
  )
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

.today-btn {
  position: absolute;
  left: calc(100% + 4px);
}
</style>
