<!--
  Component: DatePeriodPicker.vue
  Description: Month/year picker used by DateNavigation. Lets the user
  browse years and jump to a month while keeping the active period.
-->

<template>
  <q-dialog
    :model-value="true"
    @update:model-value="onDialogVisibility"
  >
    <q-card class="date-period-picker">
      <q-card-section class="row items-center q-pb-sm">
        <div class="text-h6">
          {{ $t('dateNavigation.pickPeriod') }}
        </div>

        <q-space/>

        <q-btn
          flat
          round
          dense
          icon="close"
          @click="emit('close')"
        />
      </q-card-section>

      <q-card-section
        v-if="periodOptions.length > 1"
        class="q-pt-none"
      >
        <q-btn-toggle
          :model-value="pickerPeriod"
          :options="periodOptions"
          spread
          no-caps
          unelevated
          toggle-color="primary"
          @update:model-value="onPeriodChange"
        />
      </q-card-section>

      <q-card-section class="q-pt-none">
        <div class="row items-center no-wrap">
          <q-btn
            flat
            round
            dense
            icon="chevron_left"
            @click="stepYears(-1)"
          >
            <q-tooltip>{{ $t('dateNavigation.previous') }}</q-tooltip>
          </q-btn>

          <div class="col text-center">
            <q-btn
              v-if="view === 'months'"
              flat
              dense
              no-caps
              :label="String(cursorYear)"
              @click="view = 'years'"
            >
              <q-tooltip>{{ $t('dateNavigation.pickYear') }}</q-tooltip>
            </q-btn>

            <span v-else>
              {{ yearBlockStart }} – {{ yearBlockStart + 11 }}
            </span>
          </div>

          <q-btn
            flat
            round
            dense
            icon="chevron_right"
            @click="stepYears(1)"
          >
            <q-tooltip>{{ $t('dateNavigation.next') }}</q-tooltip>
          </q-btn>
        </div>

        <div
          v-if="view === 'months'"
          class="picker-grid q-mt-sm"
        >
          <q-btn
            v-for="(month, index) in monthOptions"
            :key="month"
            no-caps
            class="picker-cell"
            :flat="!isSelectedMonth(index)"
            :unelevated="isSelectedMonth(index)"
            :color="isSelectedMonth(index) ? 'primary' : undefined"
            :text-color="isSelectedMonth(index) ? 'white' : undefined"
            :label="month"
            @click="selectMonth(index)"
          />
        </div>

        <div
          v-else
          class="picker-grid q-mt-sm"
        >
          <q-btn
            v-for="year in yearOptions"
            :key="year"
            no-caps
            class="picker-cell"
            :flat="!isSelectedYear(year)"
            :unelevated="isSelectedYear(year)"
            :color="isSelectedYear(year) ? 'primary' : undefined"
            :text-color="isSelectedYear(year) ? 'white' : undefined"
            :label="String(year)"
            @click="selectYear(year)"
          />
        </div>
      </q-card-section>

      <q-card-actions align="right">
        <q-btn
          flat
          no-caps
          :label="$t('dateNavigation.today')"
          @click="goToToday"
        />
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'

const props = defineProps({
  modelValue: {
    type: Date,
    required: true
  },
  period: {
    type: String,
    required: true
  },
  availablePeriods: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits([
  'update:modelValue',
  'update:period',
  'close'
])

const { t } = useI18n()

const PERIOD_KEYS = ['day', 'week', 'month', 'year']

const pickerPeriod = ref(props.period)
const view = ref(props.period === 'year' ? 'years' : 'months')
const cursorYear = ref(props.modelValue.getFullYear())

const periodOptions = computed(() => (
  props.availablePeriods
    .filter(period => PERIOD_KEYS.includes(period))
    .map(period => ({
      label: t(`dateNavigation.period.${period}`),
      value: period
    }))
))

const monthOptions = computed(() => (
  Array.from({ length: 12 }, (_, month) => (
    new Date(2020, month, 1).toLocaleDateString('de-DE', {
      month: 'short'
    })
  ))
))

const yearBlockStart = computed(() => (
  Math.floor(cursorYear.value / 12) * 12
))

const yearOptions = computed(() => (
  Array.from(
    { length: 12 },
    (_, index) => yearBlockStart.value + index
  )
))

function onDialogVisibility(visible) {
  if (!visible) {
    emit('close')
  }
}

function onPeriodChange(period) {
  pickerPeriod.value = period
  view.value = period === 'year' ? 'years' : 'months'

  emit('update:period', period)
}

function stepYears(amount) {
  cursorYear.value += view.value === 'years'
    ? amount * 12
    : amount
}

function isSelectedMonth(month) {
  return (
    cursorYear.value === props.modelValue.getFullYear() &&
    month === props.modelValue.getMonth()
  )
}

function isSelectedYear(year) {
  return year === cursorYear.value
}

function selectMonth(month) {
  const day = props.modelValue.getDate()
  const lastDay = new Date(
    cursorYear.value,
    month + 1,
    0
  ).getDate()

  const date = new Date(props.modelValue)
  date.setFullYear(
    cursorYear.value,
    month,
    Math.min(day, lastDay)
  )

  emit('update:modelValue', date)
  emit('update:period', pickerPeriod.value)
  emit('close')
}

function selectYear(year) {
  cursorYear.value = year

  if (pickerPeriod.value === 'year') {
    const date = new Date(props.modelValue)
    date.setFullYear(year, 0, 1)

    emit('update:modelValue', date)
    emit('update:period', pickerPeriod.value)
    emit('close')
    return
  }

  view.value = 'months'
}

function goToToday() {
  emit('update:modelValue', new Date())
  emit('update:period', pickerPeriod.value)
  emit('close')
}
</script>

<style scoped>
.date-period-picker {
  width: 340px;
  max-width: 92vw;
}

.picker-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 4px;
}

.picker-cell {
  min-height: 40px;
}
</style>
