<!--
  QDatePickerWrapper – Label-Feld für Datumswerte (`YYYY-MM-DD`).

  Öffnet per Klick ein QMenuWrapper mit BtnTabs:
  - „Woche“ (Default): eine Wochenzeile mit Pfeilen.
  - „3 Wochen“: Vor-/aktuelle/Folgewoche um das gewählte Datum.
  - „Monat“: volles Quasar-QDate.

  Die zuletzt genutzte Ansicht wird gerätespezifisch in
  `hgc-config.datePickerView` gespeichert (Default „week“).
  Modellwert bleibt `YYYY-MM-DD`; Anzeige im Feld `DD.MM.YYYY`.
-->
<template>
  <div class="q-date-picker-wrapper">
    <div
      class="q-date-picker-wrapper__field"
      @click="openMenu"
      @keydown.enter.prevent="openMenu"
      @keydown.space.prevent="openMenu"
    >
      <q-input
        :model-value="displayValue"
        :label="label"
        :dense="dense"
        :outlined="outlined"
        :disable="disable"
        :hide-bottom-space="hideBottomSpace"
        readonly
        class="q-date-picker-input"
      >
        <template #append>
          <q-icon name="mdi-calendar-month-outline" size="18px"/>
        </template>
      </q-input>
    </div>

    <QMenuWrapper
      v-model="menuOpen"
      no-parent-event
      footer-padding
      class="q-date-picker-menu"
    >
      <template #header>
        <BtnTabs
          v-model="view"
          :options="viewOptions"
          spread
          class="toolbar-btn q-date-picker-menu__tabs"
        />
      </template>

      <div class="q-date-picker-menu__content">
        <q-date
          v-if="view === 'month'"
          :model-value="selectedDateKey"
          mask="YYYY-MM-DD"
          :locale="dateLocale"
          :first-day-of-week="1"
          flat
          color="primary"
          class="q-date-picker-month"
          @update:model-value="onMonthSelect"
          @navigation="onMonthNavigation"
        />

        <div
          v-else
          class="q-date-picker-weeks"
        >
          <div class="q-date-picker-week__head">
            <BtnWrapper
              icon="mdi-chevron-left"
              square
              :radius="6"
              :size="26"
              icon-size="18px"
              :aria-label="shiftLabel(-1)"
              @click="shiftWeeks(-1)"
            />
            <div class="q-date-picker-week__label">
              {{ visibleRangeLabel }}
            </div>
            <BtnWrapper
              icon="mdi-chevron-right"
              square
              :radius="6"
              :size="26"
              icon-size="18px"
              :aria-label="shiftLabel(1)"
              @click="shiftWeeks(1)"
            />
          </div>

          <div class="q-date-picker-weekdays">
            <span
              v-for="label in weekdayHeaders"
              :key="label"
            >{{ label }}</span>
          </div>

          <div
            v-for="week in visibleWeeks"
            :key="week.startKey"
            class="q-date-picker-week"
          >
            <BtnWrapper
              v-for="day in week.days"
              :key="day.key"
              class="q-date-picker-day"
              :class="{
                'q-date-picker-day--today': day.isToday,
                'q-date-picker-day--selected': day.isSelected
              }"
              square
              :radius="8"
              :size="36"
              :aria-label="day.ariaLabel"
              :title="day.ariaLabel"
              :aria-current="day.isToday ? 'date' : undefined"
              @click="selectDate(day.key)"
            >
              <span class="q-date-picker-day__num">{{ day.dayNumber }}</span>
              <span
                v-if="day.showMonth"
                class="q-date-picker-day__month"
              >{{ day.monthShort }}</span>
            </BtnWrapper>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="q-date-picker-footer">
          <BtnWrapper
            :label="$t('datePicker.today')"
            icon="mdi-calendar-today"
            icon-size="15px"
            :size="26"
            @click="selectToday"
          />
        </div>
      </template>
    </QMenuWrapper>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'
import {useI18n} from 'vue-i18n'

import deLang from 'quasar/lang/de'
import enLang from 'quasar/lang/en-US'

import BtnTabs from '@/components/button/BtnTabs.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import {useStoreConfig} from '@/stores/storeConfig'
import {
  getCalendarWeek,
  getLocalDateKey,
  getWeekStart
} from '@/utils/dateUtils'

const DATE_VIEWS = ['week', 'three-weeks', 'month']
const DATE_KEY_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/
const WEEKDAY_DATA = {
  de: {
    sundayFirst: ['So.', 'Mo.', 'Di.', 'Mi.', 'Do.', 'Fr.', 'Sa.'],
    mondayFirst: ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'],
    monthsShort: [
      'Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun',
      'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'
    ]
  },
  en: {
    sundayFirst: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    mondayFirst: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    monthsShort: [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'
    ]
  }
}

const props = defineProps({
  modelValue: {
    type: String,
    default: null
  },

  label: {
    type: String,
    default: ''
  },

  dense: {
    type: Boolean,
    default: true
  },

  outlined: {
    type: Boolean,
    default: true
  },

  hideBottomSpace: {
    type: Boolean,
    default: false
  },

  disable: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['update:modelValue'])

const {t, locale} = useI18n()
const configStore = useStoreConfig()

const menuOpen = ref(false)
const anchorWeekStart = ref(getWeekStart(new Date()))

function pad2(value) {
  return String(Number(value) || 0).padStart(2, '0')
}

function parseDateKey(value) {
  if (typeof value !== 'string') {
    return null
  }

  const match = DATE_KEY_PATTERN.exec(value.trim())

  if (!match) {
    return null
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(year, month - 1, day)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null
  }

  return date
}

function addDays(date, days) {
  const result = new Date(date)

  result.setDate(result.getDate() + days)

  return result
}

function formatShortDate(date) {
  return `${pad2(date.getDate())}.${pad2(date.getMonth() + 1)}.`
}

function formatFullDate(date) {
  return `${formatShortDate(date)}${date.getFullYear()}`
}

const langKey = computed(() => (
  String(locale.value || '').toLowerCase().startsWith('de') ? 'de' : 'en'
))

const localeData = computed(() => WEEKDAY_DATA[langKey.value])

const weekdayHeaders = computed(() => localeData.value.mondayFirst)

const dateLocale = computed(() => (
  langKey.value === 'de' ? deLang.date : enLang.date
))

// Zuletzt genutzte Ansicht gerätespezifisch in hgc-config.
const view = computed({
  get: () => (
    DATE_VIEWS.includes(configStore.settings.datePickerView)
      ? configStore.settings.datePickerView
      : 'week'
  ),
  set: value => {
    const next = DATE_VIEWS.includes(value) ? value : 'week'

    configStore.settings.datePickerView = next
    configStore.saveStore()
  }
})

const viewOptions = computed(() => [
  {label: t('datePicker.views.week'), value: 'week'},
  {label: t('datePicker.views.threeWeeks'), value: 'three-weeks'},
  {label: t('datePicker.views.month'), value: 'month'}
])

const selectedDate = computed(() => parseDateKey(props.modelValue))

const selectedDateKey = computed(() => (
  selectedDate.value ? getLocalDateKey(selectedDate.value) : null
))

const displayValue = computed(() => (
  selectedDate.value ? formatFullDate(selectedDate.value) : ''
))

const todayKey = computed(() => getLocalDateKey(new Date()))

const visibleWeeks = computed(() => {
  if (view.value === 'month') {
    return []
  }

  const weekCount = view.value === 'three-weeks' ? 3 : 1
  const firstWeekStart = view.value === 'three-weeks'
    ? addDays(anchorWeekStart.value, -7)
    : anchorWeekStart.value
  const monthsShort = localeData.value.monthsShort
  const dayNames = localeData.value.sundayFirst
  const currentTodayKey = todayKey.value
  const currentSelectedKey = selectedDateKey.value

  return Array.from({length: weekCount}, (_, weekIndex) => {
    const weekStart = addDays(firstWeekStart, weekIndex * 7)

    return {
      startKey: getLocalDateKey(weekStart),
      weekNumber: getCalendarWeek(weekStart),
      days: Array.from({length: 7}, (_, dayIndex) => {
        const date = addDays(weekStart, dayIndex)
        const key = getLocalDateKey(date)
        const dayNumber = date.getDate()
        const isFirstVisible = weekIndex === 0 && dayIndex === 0
        const monthShort = monthsShort[date.getMonth()]
        const ariaLabel = `${dayNames[date.getDay()]}, ${formatFullDate(date)}`

        return {
          key,
          date,
          dayNumber,
          monthShort,
          showMonth: isFirstVisible || dayNumber === 1,
          isToday: key === currentTodayKey,
          isSelected: key === currentSelectedKey,
          ariaLabel
        }
      })
    }
  })
})

const visibleRangeLabel = computed(() => {
  const weeks = visibleWeeks.value

  if (!weeks.length) {
    return ''
  }

  const startDay = weeks[0].days[0].date
  const lastWeek = weeks[weeks.length - 1]
  const endDay = lastWeek.days[lastWeek.days.length - 1].date
  const sameYear = startDay.getFullYear() === endDay.getFullYear()
  const startText = sameYear
    ? formatShortDate(startDay)
    : formatFullDate(startDay)
  const range = `${startText} – ${formatFullDate(endDay)}`

  if (view.value === 'week') {
    return `${t('datePicker.weekShort', {week: weeks[0].weekNumber})} · ${range}`
  }

  return range
})

function shiftLabel(direction) {
  const isWeeks = view.value === 'three-weeks'

  if (direction < 0) {
    return t(isWeeks ? 'datePicker.previousWeeks' : 'datePicker.previousWeek')
  }

  return t(isWeeks ? 'datePicker.nextWeeks' : 'datePicker.nextWeek')
}

function openMenu() {
  if (props.disable || menuOpen.value) {
    return
  }

  anchorWeekStart.value = getWeekStart(selectedDate.value || new Date())
  menuOpen.value = true
}

function shiftWeeks(direction) {
  const weeks = view.value === 'three-weeks' ? 3 : 1

  anchorWeekStart.value = addDays(anchorWeekStart.value, direction * weeks * 7)
}

function selectDate(key) {
  emit('update:modelValue', key)
  menuOpen.value = false
}

function selectToday() {
  selectDate(todayKey.value)
}

function onMonthSelect(value) {
  const date = parseDateKey(String(value ?? ''))

  if (!date) {
    return
  }

  selectDate(getLocalDateKey(date))
}

function onMonthNavigation({year, month} = {}) {
  const safeYear = Number(year)
  const safeMonth = Number(month)

  if (!Number.isInteger(safeYear) || !Number.isInteger(safeMonth)) {
    return
  }

  anchorWeekStart.value = getWeekStart(new Date(safeYear, safeMonth - 1, 1))
}
</script>

<style scoped>
.q-date-picker-wrapper {
  position: relative;
}

.q-date-picker-input {
  width: 100%;
}

.q-date-picker-wrapper__field {
  cursor: pointer;
}

.q-date-picker-wrapper__field :deep(input) {
  cursor: pointer;
}

.q-date-picker-menu__tabs {
  width: 100%;
}

.q-date-picker-menu__content {
  padding: 8px;
}

.q-date-picker-weeks {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 280px;
}

.q-date-picker-week__head {
  display: flex;
  align-items: center;
  gap: 6px;
}

.q-date-picker-week__label {
  flex: 1 1 auto;
  min-width: 0;
  font-size: 0.7rem;
  font-weight: 500;
  text-align: center;
  white-space: nowrap;
}

.q-date-picker-weekdays,
.q-date-picker-week {
  display: grid;
  grid-template-columns: repeat(7, 36px);
  gap: 4px;
  justify-content: center;
}

.q-date-picker-weekdays {
  font-size: 0.58rem;
  text-align: center;
  opacity: 0.55;
}

.q-date-picker-day {
  font-size: 0.78rem;
}

.q-date-picker-day :deep(.btn-wrapper__content) {
  flex-direction: column;
  gap: 0;
  line-height: 1;
}

.q-date-picker-day__num {
  font-weight: 500;
  font-variant-numeric: tabular-nums;
}

.q-date-picker-day__month {
  font-size: 0.48rem;
  line-height: 1;
  opacity: 0.7;
}

.q-date-picker-day:not(.q-date-picker-day--today):not(.q-date-picker-day--selected):hover {
  background: color-mix(in srgb, var(--q-primary) 10%, transparent) !important;
}

.q-date-picker-day.q-date-picker-day--today {
  background: color-mix(in srgb, var(--q-primary) 14%, transparent) !important;
  color: var(--q-primary) !important;
}

.q-date-picker-day.q-date-picker-day--selected {
  background: var(--q-primary) !important;
  color: #fff !important;
}

.q-date-picker-footer {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}
</style>
