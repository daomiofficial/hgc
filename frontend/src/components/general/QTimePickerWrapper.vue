<!--
  QTimePickerWrapper – Label-Feld für Uhrzeiten (`HH:MM`, 24 h).

  Öffnet per Klick ein QMenuWrapper mit BtnTabs:
  - „Uhr“ (Default): Quasars QTime im 24-h-Format.
  - „Scroll“: zwei scrollbare Zahlen-Spalten (Stunden/Minuten).

  Die zuletzt genutzte Ansicht wird gerätespezifisch in
  `hgc-config.timePickerView` gespeichert (Default „clock“).
  Modellwert bleibt „HH:MM“.
-->
<template>
  <div class="q-time-picker-wrapper">
    <div
      class="q-time-picker-wrapper__field"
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
        class="q-time-picker-input"
      >
        <template #append>
          <q-icon name="mdi-clock-outline" size="18px"/>
        </template>
      </q-input>
    </div>

    <QMenuWrapper
      v-model="menuOpen"
      no-parent-event
      footer-padding
      class="q-time-picker-menu"
    >
      <template #header>
        <BtnTabs
          v-model="view"
          :options="viewOptions"
          spread
          class="toolbar-btn q-time-picker-menu__tabs"
        />
      </template>

      <div class="q-time-picker-menu__content">
        <q-time
          v-if="view === 'clock'"
          :model-value="timeDraft"
          mask="HH:mm"
          format24h
          flat
          color="primary"
          :locale="dateLocale"
          class="q-time-picker-clock"
          @update:model-value="onClockUpdate"
        />

        <div
          v-else
          class="q-time-picker-scroll"
        >
          <div class="q-time-picker-scroll__col">
            <div class="q-time-picker-scroll__title">
              {{ $t('timePicker.hours') }}
            </div>

            <div
              ref="hourScrollRef"
              class="q-time-picker-scroll__scroll"
            >
              <q-list dense>
                <q-item
                  v-for="hour in HOUR_OPTIONS"
                  :key="`hour-${hour}`"
                  clickable
                  dense
                  class="q-time-picker-scroll__item"
                  :class="{'q-time-picker-scroll__item--selected': hour === draftHour}"
                  :data-selected="hour === draftHour ? 'true' : undefined"
                  @click="selectHour(hour)"
                >
                  <q-item-section class="text-center">
                    {{ pad2(hour) }}
                  </q-item-section>
                </q-item>
              </q-list>
            </div>
          </div>

          <div class="q-time-picker-scroll__col">
            <div class="q-time-picker-scroll__title">
              {{ $t('timePicker.minutes') }}
            </div>

            <div
              ref="minuteScrollRef"
              class="q-time-picker-scroll__scroll"
            >
              <q-list dense>
                <q-item
                  v-for="minute in MINUTE_OPTIONS"
                  :key="`minute-${minute}`"
                  clickable
                  dense
                  class="q-time-picker-scroll__item"
                  :class="{'q-time-picker-scroll__item--selected': minute === draftMinute}"
                  :data-selected="minute === draftMinute ? 'true' : undefined"
                  @click="selectMinute(minute)"
                >
                  <q-item-section class="text-center">
                    {{ pad2(minute) }}
                  </q-item-section>
                </q-item>
              </q-list>
            </div>
          </div>
        </div>
      </div>

      <template #footer>
        <div class="q-time-picker-footer">
          <BtnWrapper
            :label="$t('timePicker.now')"
            :size="26"
            @click="selectNow"
          />
          <BtnWrapper
            :label="$t('timePicker.done')"
            icon="mdi-check"
            icon-size="15px"
            :size="26"
            color="primary"
            background="var(--q-primary)"
            foreground="#fff"
            @click="confirmTime"
          >
            <template #label>
              <span class="q-time-picker-done-label">
                {{ $t('timePicker.done') }}
              </span>
            </template>
          </BtnWrapper>
        </div>
      </template>
    </QMenuWrapper>
  </div>
</template>

<script setup>
import {computed, nextTick, ref, watch} from 'vue'
import {useI18n} from 'vue-i18n'

import deLang from 'quasar/lang/de'
import enLang from 'quasar/lang/en-US'

import BtnTabs from '@/components/button/BtnTabs.vue'
import BtnWrapper from '@/components/button/BtnWrapper.vue'
import QMenuWrapper from '@/components/general/QMenuWrapper.vue'
import {useStoreConfig} from '@/stores/storeConfig'

const TIME_VIEWS = ['clock', 'scroll']
const HOUR_OPTIONS = Array.from({length: 24}, (_, index) => index)
const MINUTE_OPTIONS = Array.from({length: 60}, (_, index) => index)
const TIME_PATTERN = /^(\d{1,2}):(\d{2})(?::\d{2})?$/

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
const draftHour = ref(0)
const draftMinute = ref(0)
const hourScrollRef = ref(null)
const minuteScrollRef = ref(null)

function pad2(value) {
  return String(Number(value) || 0).padStart(2, '0')
}

function parseTime(value) {
  if (typeof value !== 'string') {
    return null
  }

  const match = TIME_PATTERN.exec(value.trim())

  if (!match) {
    return null
  }

  const hour = Number(match[1])
  const minute = Number(match[2])

  if (
    !Number.isInteger(hour) ||
    !Number.isInteger(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return null
  }

  return {hour, minute}
}

function formatTime(hour, minute) {
  return `${pad2(hour)}:${pad2(minute)}`
}

// Zuletzt genutzte Ansicht gerätespezifisch in hgc-config.
const view = computed({
  get: () => (
    TIME_VIEWS.includes(configStore.settings.timePickerView)
      ? configStore.settings.timePickerView
      : 'clock'
  ),
  set: value => {
    const next = TIME_VIEWS.includes(value) ? value : 'clock'

    configStore.settings.timePickerView = next
    configStore.saveStore()
  }
})

const viewOptions = computed(() => [
  {label: t('timePicker.views.clock'), value: 'clock'},
  {label: t('timePicker.views.scroll'), value: 'scroll'}
])

const dateLocale = computed(() => (
  String(locale.value || '').toLowerCase().startsWith('de')
    ? deLang.date
    : enLang.date
))

const displayValue = computed(() => {
  const parsed = parseTime(props.modelValue)

  return parsed ? formatTime(parsed.hour, parsed.minute) : ''
})

const timeDraft = computed(() => formatTime(draftHour.value, draftMinute.value))

function openMenu() {
  if (props.disable || menuOpen.value) {
    return
  }

  const parsed = parseTime(props.modelValue)
  const now = new Date()

  draftHour.value = parsed ? parsed.hour : now.getHours()
  draftMinute.value = parsed ? parsed.minute : now.getMinutes()
  menuOpen.value = true
}

function emitDraft() {
  emit('update:modelValue', formatTime(draftHour.value, draftMinute.value))
}

function applyDraft(hour, minute) {
  draftHour.value = Math.max(0, Math.min(23, Math.trunc(Number(hour) || 0)))
  draftMinute.value = Math.max(0, Math.min(59, Math.trunc(Number(minute) || 0)))
  emitDraft()
}

function onClockUpdate(value) {
  const parsed = parseTime(String(value ?? ''))

  if (!parsed) {
    return
  }

  applyDraft(parsed.hour, parsed.minute)
}

function selectHour(hour) {
  applyDraft(hour, draftMinute.value)
}

function selectMinute(minute) {
  applyDraft(draftHour.value, minute)
}

function selectNow() {
  const now = new Date()

  applyDraft(now.getHours(), now.getMinutes())
  menuOpen.value = false
}

function confirmTime() {
  emitDraft()
  menuOpen.value = false
}

function scrollColumnToSelection(element) {
  if (!element) {
    return
  }

  const target = element.querySelector('[data-selected="true"]')

  if (!target) {
    return
  }

  element.scrollTop = Math.max(
    0,
    target.offsetTop - ((element.clientHeight - target.offsetHeight) / 2)
  )
}

function scrollColumnsToSelection() {
  scrollColumnToSelection(hourScrollRef.value)
  scrollColumnToSelection(minuteScrollRef.value)
}

watch(menuOpen, isOpen => {
  if (isOpen) {
    nextTick(scrollColumnsToSelection)
  }
})

watch(view, () => {
  if (menuOpen.value && view.value === 'scroll') {
    nextTick(scrollColumnsToSelection)
  }
})
</script>

<style scoped>
.q-time-picker-wrapper {
  position: relative;
}

.q-time-picker-input {
  width: 100%;
}

.q-time-picker-wrapper__field {
  cursor: pointer;
}

.q-time-picker-wrapper__field :deep(input) {
  cursor: pointer;
}

.q-time-picker-menu__tabs {
  width: 100%;
}

.q-time-picker-menu__content {
  padding: 8px;
}

.q-time-picker-clock.q-time {
  width: 236px;
  min-width: 236px;
}

.q-time-picker-clock :deep(.q-time__header) {
  padding: 8px 12px;
}

.q-time-picker-clock :deep(.q-time__header-label) {
  font-size: 22px;
}

.q-time-picker-clock :deep(.q-time__content) {
  padding: 4px;
}

.q-time-picker-clock :deep(.q-time__container-parent) {
  padding: 6px;
}

.q-time-picker-clock :deep(.q-time__clock) {
  padding: 10px;
}

.q-time-picker-clock :deep(.q-time__clock-position) {
  width: 26px;
  height: 26px;
  min-height: 26px;
  font-size: 10px;
  line-height: 26px;
}

.q-time-picker-scroll {
  display: flex;
  gap: 8px;
  min-width: 240px;
}

.q-time-picker-scroll__col {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  min-width: 0;
}

.q-time-picker-scroll__title {
  padding-bottom: 4px;
  font-size: 0.65rem;
  text-align: center;
  opacity: 0.6;
}

.q-time-picker-scroll__scroll {
  position: relative;
  height: 188px;
  overflow-y: auto;
  border-radius: 8px;
  background: color-mix(in srgb, var(--q-primary) 5%, transparent);
  scrollbar-width: thin;
}

.q-time-picker-scroll__item {
  min-height: 28px;
  padding: 0 6px;
  font-size: 0.8rem;
  font-variant-numeric: tabular-nums;
}

.q-time-picker-scroll__item--selected {
  background: var(--q-primary) !important;
  color: #fff !important;
}

.q-time-picker-footer {
  display: flex;
  justify-content: flex-end;
  gap: 6px;
}

.q-time-picker-footer :deep(.btn-wrapper__content) {
  width: auto;
}

.q-time-picker-footer :deep(.btn-wrapper__label),
.q-time-picker-done-label {
  overflow: visible;
  white-space: nowrap;
}

.q-time-picker-done-label {
  font-size: 12px;
  color: inherit;
}
</style>
