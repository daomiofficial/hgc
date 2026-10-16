```vue
<!--
  Component: DateNavigation.vue
  Description: Reusable date navigation for weeks, months and years.
  Initial implementation: Week navigation.
-->

<template>
  <div class="date-navigation">
    <!-- Previous week -->
    <q-btn
      flat
      dense
      round
      class="toolbar-btn"
      icon="chevron_left"
      @click="previousWeek"
    />

    <!-- Selected week -->
    <div class="column items-center q-px-sm">
      <div>
        KW {{ getCalendarWeek(weekStart) }}
      </div>

      <div class="week-date">
        {{ formatWeekRange(weekStart) }}
      </div>
    </div>

    <!-- Next week -->
    <q-btn
      flat
      dense
      round
      class="toolbar-btn"
      icon="chevron_right"
      @click="nextWeek"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  modelValue: {
    type: Date,
    required: true
  }
})

const emit = defineEmits(['update:modelValue'])

const weekStart = computed(() => getWeekStart(props.modelValue))

function previousWeek() {
  changeWeek(-1)
}

function nextWeek() {
  changeWeek(1)
}

function changeWeek(amount) {
  const date = new Date(props.modelValue)
  date.setDate(date.getDate() + amount * 7)

  emit('update:modelValue', date)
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
</style>
```
