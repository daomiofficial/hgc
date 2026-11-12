<template>
  <q-card
    :square="windowWidth < 450"
    class="rlg-module"
    style="max-width: 450px; margin: 0 auto;"
  >
    <div class="q-pa-sm">
      <!-- Benachrichtigungsstatus -->
      <div
        v-if="notificationPermission !== 'granted'"
        class="row items-center justify-between q-mb-sm"
      >
        <div class="text-caption">
          {{ notificationPermission === 'denied'
          ? 'Benachrichtigungen sind blockiert'
          : 'Benachrichtigungen aktivieren?' }}
        </div>

        <q-btn
          flat
          dense
          color="primary"
          :icon="notificationPermission === 'denied' ? 'settings' : 'notifications'"
          :label="notificationPermission === 'denied' ? 'Einstellungen' : 'Aktivieren'"
          @click="notificationPermission === 'denied'
            ? showNotificationSettingsHint()
            : requestNotificationPermission()"
        />
      </div>

      <!-- Zeitauswahl -->
      <div v-if="!isDisplayMode">
        <!-- Stunden-, Minuten- und Sekunden-Picker -->
        <div class="timer-picker q-mt-sm">

          <!-- Stunden -->
          <div class="timer-picker-column">
            <div
              ref="hoursPicker"
              class="timer-picker-scroll"
              @scroll="handlePickerScroll('hours')"
            >
              <div class="timer-picker-spacer"></div>

              <div
                v-for="(hour, index) in hours"
                :key="index"
                class="timer-picker-item"
                :class="{ selected: durationHours === hour }"
                @click="selectPickerValue('hours', hour)"
              >
                {{ String(hour).padStart(2, '0') }}
              </div>

              <div class="timer-picker-spacer"></div>
            </div>

            <div class="timer-picker-label">h</div>
          </div>

          <!-- Minuten -->
          <div class="timer-picker-column">
            <div
              ref="minutesPicker"
              class="timer-picker-scroll"
              @scroll="handlePickerScroll('minutes')"
            >
              <div class="timer-picker-spacer"></div>

              <div
                v-for="(minute, index) in minutes"
                :key="index"
                class="timer-picker-item"
                :class="{ selected: durationMinutes === minute }"
                @click="selectPickerValue('minutes', index)"
              >
                {{ String(minute).padStart(2, '0') }}
              </div>

              <div class="timer-picker-spacer"></div>
            </div>

            <div class="timer-picker-label">min</div>
          </div>

          <!-- Sekunden -->
          <div class="timer-picker-column">
            <div
              ref="secondsPicker"
              class="timer-picker-scroll"
              @scroll="handlePickerScroll('seconds')"
            >
              <div class="timer-picker-spacer"></div>

              <div
                v-for="(second, index) in seconds"
                :key="index"
                class="timer-picker-item"
                :class="{ selected: durationSeconds === second }"
                @click="selectPickerValue('seconds', index)"
              >
                {{ String(second).padStart(2, '0') }}
              </div>

              <div class="timer-picker-spacer"></div>
            </div>

            <div class="timer-picker-label">s</div>
          </div>

        </div>

        <!-- Nachricht für Benachrichtigung -->
        <q-input
          v-model="modelData.message"
          :dense="rlgSettingsStore.settings.dense"
          outlined
          label="Nachricht"
          class="q-mt-xs q-pa-md"
        />

        <!-- Wiederholung der Benachrichtigung -->
        <div class="q-px-md">
          <q-toggle
            dense
            v-model="repeatEnabled"
            label="Erneut erinnern"
          />

          <q-select
            v-if="repeatEnabled"
            outlined dense
            class="q-mt-xs"
            emit-value map-options
            :options="repeatOptions"
            label="Intervall"
            v-model="repeatIntervalMinutes"
          />

          <div v-if="repeatEnabled" class="text-caption text-grey-6 q-mt-xs">
            Nach Ablauf alle {{ repeatIntervalMinutes }} Minuten erneut, bis du stoppst.
          </div>
        </div>

        <!-- Steuerung -->
        <div class="row justify-center q-mt-md">
          <!-- Start -->
          <q-btn
            v-if="!isRunning && !isPaused"
            color="primary"
            icon="play_arrow"
            round
            class="toolbar-btn"
            @click="startTimer"
          />
        </div>
      </div>

      <!-- Display-Ansicht -->
      <div v-else>
        <!-- Countdown -->
        <div
          class="text-center text-primary q-py-sm"
          style="font-size: 2.5em; line-height: 1;"
        >
          {{ formattedTime }}
        </div>

        <!-- Wiederholte Erinnerung läuft -->
        <div
          v-if="isRepeating"
          class="row items-center justify-center q-gutter-xs"
        >
          <q-icon name="notifications_active" size="16px" color="primary"/>
          <span class="text-caption">
            Erinnerung alle {{ repeatIntervalMinutes }} min
          </span>
          <q-btn
            flat dense size="sm"
            class="toolbar-btn"
            label="Stopp"
            @click="stopRepeatAndSave"
          />
        </div>

        <!-- Steuerung -->
        <div class="row justify-center q-mt-md" style="gap: 24px;">
          <!-- Abbrechen -->
          <q-btn
            icon="close"
            round
            unelevated
            outline
            class="toolbar-btn text-grey"
            @click="resetTimer"
          />

          <!-- Pause -->
          <q-btn
            v-if="isRunning"
            color="primary"
            icon="pause"
            round
            class="toolbar-btn"
            @click="pauseTimer"
          />

          <!-- Fortsetzen -->
          <q-btn
            v-if="isPaused"
            color="primary"
            icon="play_arrow"
            round
            class="toolbar-btn"
            @click="resumeTimer"
          />
        </div>
      </div>

    </div>
  </q-card>
</template>

<script setup>
import {computed, nextTick, onMounted, onUnmounted, ref, watch} from 'vue'
import {debounce, Notify} from 'quasar'

import {useRLGPagesStore} from '@/stores/RLG/page-store'
import {useRLGSettingsStore} from '@/stores/RLG/settings-store'

// region PROPS

const props = defineProps({
  id: {
    type: String,
    required: true
  }
})

// endregion

// region VARIABLES

// Stores und Einstellungen
const rlgPagesStore = useRLGPagesStore()
const rlgSettingsStore = useRLGSettingsStore()

const DEFAULT_DURATION_HOURS = 0
const DEFAULT_DURATION_MINUTES = 5
const DEFAULT_DURATION_SECONDS = 0

const ITEM_HEIGHT = 40
const PICKER_CYCLE_COUNT = 5
const PICKER_CENTER_CYCLE = 2
const PICKER_CYCLE_LENGTH = 60
const HOURS_CYCLE_LENGTH = 24

// Modul- und Timerzustand
const windowWidth = ref(window.innerWidth)
const isInitialized = ref(false)
const isDisplayMode = ref(false)
const isRunning = ref(false)
const isPaused = ref(false)

const durationHours = ref(DEFAULT_DURATION_HOURS)
const durationMinutes = ref(DEFAULT_DURATION_MINUTES)
const durationSeconds = ref(DEFAULT_DURATION_SECONDS)

const hours = Array.from(
  { length: PICKER_CYCLE_COUNT * HOURS_CYCLE_LENGTH },
  (_, i) => i % HOURS_CYCLE_LENGTH
)

const minutes = Array.from(
  { length: PICKER_CYCLE_COUNT * PICKER_CYCLE_LENGTH },
  (_, i) => i % PICKER_CYCLE_LENGTH
)

const seconds = Array.from(
  { length: PICKER_CYCLE_COUNT * PICKER_CYCLE_LENGTH },
  (_, i) => i % PICKER_CYCLE_LENGTH
)

const modelData = computed(() => {
  return rlgPagesStore.moduleLayout
  .find(entry => entry.id === props.id)
    ?.data?.[0] ?? {}
})

const pickerIndices = {
  hours: DEFAULT_DURATION_HOURS,
  minutes: PICKER_CENTER_CYCLE * PICKER_CYCLE_LENGTH + DEFAULT_DURATION_MINUTES,
  seconds: PICKER_CENTER_CYCLE * PICKER_CYCLE_LENGTH + DEFAULT_DURATION_SECONDS
}

const hoursPicker = ref(null)
const minutesPicker = ref(null)
const secondsPicker = ref(null)

const pickerScrollTimers = {}

const remainingSeconds = ref(
  calculateDurationInSeconds(
    DEFAULT_DURATION_HOURS,
    DEFAULT_DURATION_MINUTES,
    DEFAULT_DURATION_SECONDS
  )
)

const notificationPermission = ref(
  typeof Notification !== 'undefined'
    ? Notification.permission
    : 'denied'
)

let timerEndTime = null
let notificationPermissionStatus = null

// Wiederholte Benachrichtigung nach Ablauf
const repeatOptions = [5, 10, 15, 20, 30, 45, 60, 90, 120].map(minutes => ({
  value: minutes,
  label: `alle ${minutes} Minuten`
}))

const isRepeating = ref(false)
let repeatTimeoutId = null
// Zeitpunkt der nächsten Erinnerung (ms) – wird mitgespeichert
let repeatNextAt = null

const repeatEnabled = computed({
  get: () => !!modelData.value.repeatEnabled,
  set: (value) => {
    modelData.value.repeatEnabled = !!value

    if (!value) {
      stopRepeatAndSave()
    }
  }
})

const repeatIntervalMinutes = computed({
  get: () => Number(modelData.value.repeatIntervalMinutes) || 30,
  set: (value) => {
    modelData.value.repeatIntervalMinutes = clamp(value, 1, 720)

    // Laufende Wiederholung übernimmt das neue Intervall sofort
    if (isRepeating.value) {
      startRepeat()
    }
  }
})

const formattedTime = computed(() => {
  const hours = Math.floor(remainingSeconds.value / 3600)
  const minutes = Math.floor((remainingSeconds.value % 3600) / 60)
  const seconds = remainingSeconds.value % 60

  return [hours, minutes, seconds]
  .map(value => String(value).padStart(2, '0'))
  .join(':')
})

let timerWorker = null
let activeTimerRunId = 0

// region LIFECYCLE HOOKS

const handleResize = debounce(() => {
  windowWidth.value = window.innerWidth
}, 100)

/**
 * Load the module data and initialize notification handling
 */
onMounted(async () => {
  const entry = rlgPagesStore.moduleLayout.find(
    entry => entry.id === props.id
  )

  if (entry) {
    entry.data ??= []
    entry.data[0] ??= {}

    const data = entry.data[0]

    data.message ??= ''
    data.durationHours ??= DEFAULT_DURATION_HOURS
    data.durationMinutes ??= DEFAULT_DURATION_MINUTES
    data.durationSeconds ??= DEFAULT_DURATION_SECONDS
    data.repeatEnabled ??= false
    data.repeatIntervalMinutes ??= 30

    // Persistierter Lauf (Reload / PWA-Neustart)
    data.timerEndTime ??= null
    data.timerPaused ??= false
    data.timerRemaining ??= 0
    data.timerRepeating ??= false
    data.timerRepeatNextAt ??= null
  }

  // start timer worker
  timerWorker = new Worker(
    new URL('../../../worker/timer.worker.js', import.meta.url),
    { type: 'module' }
  )

  timerWorker.onmessage = ({ data }) => {
    if (data.runId !== activeTimerRunId) return

    if (data.type === 'tick' && isRunning.value) {
      remainingSeconds.value = data.remainingSeconds
    }

    if (data.type === 'paused' && isPaused.value) {
      remainingSeconds.value = data.remainingSeconds
    }

    if (data.type === 'finished') {
      finishTimer()
    }
  }

  timerWorker.onerror = (error) => {
    console.error('[HGC Timer] Worker-Fehler:', error)
  }

  // Set window width on resize
  window.addEventListener('resize', handleResize)

  document.addEventListener('visibilitychange', handleVisibilityChange)

  // Initial notification permission check
  checkNotificationPermission()

  // Monitor permission changes when supported by the browser
  if (navigator.permissions) {
    try {
      notificationPermissionStatus = await navigator.permissions.query({
        name: 'notifications'
      })

      notificationPermissionStatus.addEventListener(
        'change',
        checkNotificationPermission
      )
    } catch (error) {
      // Some browsers do not support querying notification permission.
      console.debug(
        '[HGC Timer] Notification-Permission kann nicht überwacht werden:',
        error
      )
    }
  }

  // Check again whenever the user returns to the app
  addEventListener('focus', checkNotificationPermission)

  durationHours.value =
    modelData.value.durationHours ?? DEFAULT_DURATION_HOURS
  durationMinutes.value =
    modelData.value.durationMinutes ?? DEFAULT_DURATION_MINUTES
  durationSeconds.value =
    modelData.value.durationSeconds ?? DEFAULT_DURATION_SECONDS

  updateDuration()

  await nextTick()

  pickerIndices.hours =
    PICKER_CENTER_CYCLE * HOURS_CYCLE_LENGTH + durationHours.value
  pickerIndices.minutes =
    PICKER_CENTER_CYCLE * PICKER_CYCLE_LENGTH + durationMinutes.value
  pickerIndices.seconds =
    PICKER_CENTER_CYCLE * PICKER_CYCLE_LENGTH + durationSeconds.value

  const pickers = [
    [hoursPicker.value, pickerIndices.hours],
    [minutesPicker.value, pickerIndices.minutes],
    [secondsPicker.value, pickerIndices.seconds]
  ]

  pickers.forEach(([picker, index]) => {
    picker?.scrollTo({ top: index * ITEM_HEIGHT })
  })

  // Lauf aus dem Speicher wiederherstellen (Reload / PWA-Neustart)
  restorePersistedRun()

  isInitialized.value = true
})

/**
 * Cleanup timer and notification listeners
 */
onUnmounted(() => {
  Object.values(pickerScrollTimers).forEach(clearTimeout)

  stopRepeat()

  timerWorker?.terminate()
  timerWorker = null

  removeEventListener('focus', checkNotificationPermission)
  window.removeEventListener('resize', handleResize)
  document.removeEventListener('visibilitychange', handleVisibilityChange)

  if (notificationPermissionStatus) {
    notificationPermissionStatus.removeEventListener(
      'change',
      checkNotificationPermission
    )
  }
})

/**
 * Save timer settings
 */
watch(
  [
    () => modelData.value.message,
    () => modelData.value.repeatEnabled,
    () => modelData.value.repeatIntervalMinutes,
    () => durationHours.value,
    () => durationMinutes.value,
    () => durationSeconds.value
  ],
  () => {
    if (!isInitialized.value) {
      return
    }

    modelData.value.durationHours = durationHours.value
    modelData.value.durationMinutes = durationMinutes.value
    modelData.value.durationSeconds = durationSeconds.value

    rlgPagesStore.saveStore()
  }
)

watch(isDisplayMode, async (displayMode) => {
  if (displayMode) return

  await nextTick()

  const pickers = [
    [hoursPicker.value, pickerIndices.hours],
    [minutesPicker.value, pickerIndices.minutes],
    [secondsPicker.value, pickerIndices.seconds]
  ]

  pickers.forEach(([picker, index]) => {
    picker?.scrollTo({
      top: index * ITEM_HEIGHT,
      behavior: 'auto'
    })
  })
})

// endregion

// region FUNCTIONS
/**
 * Handle scrolling of a duration picker
 */
function handlePickerScroll(type) {
  if (isRunning.value || isPaused.value) return

  clearTimeout(pickerScrollTimers[type])

  pickerScrollTimers[type] = setTimeout(() => {
    const picker = getPicker(type)
    if (!picker) return

    const index = Math.round(picker.scrollTop / ITEM_HEIGHT)
    const values = { hours, minutes, seconds }[type]
    const safeIndex = Math.max(0, Math.min(values.length - 1, index))

    applyPickerIndex(type, safeIndex)

    if (type === 'hours' || type === 'minutes' || type === 'seconds') {
      const value = values[safeIndex]
      const cycleLength = type === 'hours'
        ? HOURS_CYCLE_LENGTH
        : PICKER_CYCLE_LENGTH

      const centeredIndex = PICKER_CENTER_CYCLE * cycleLength + value

      if (safeIndex !== centeredIndex) {
        pickerIndices[type] = centeredIndex

        picker.scrollTo({
          top: centeredIndex * ITEM_HEIGHT,
          behavior: 'auto'
        })
      }
    }
  }, 100)
}

/**
 * Select a picker value by clicking it
 */

function selectPickerValue(type, index) {
  if (isRunning.value || isPaused.value) return

  const picker = getPicker(type)
  const values = { hours, minutes, seconds }[type]

  if (!picker) return

  // Stunden-Template übergibt den Wert, Minuten/Sekunden den Index.
  if (type === 'hours') {
    index = PICKER_CENTER_CYCLE * HOURS_CYCLE_LENGTH + index
  }

  if (index < 0 || index >= values.length) return

  applyPickerIndex(type, index)

  const selectedValue = values[index]
  const cycleLength = type === 'hours'
    ? HOURS_CYCLE_LENGTH
    : PICKER_CYCLE_LENGTH

  const centeredIndex =
    PICKER_CENTER_CYCLE * cycleLength + selectedValue

  pickerIndices[type] = centeredIndex

  picker.scrollTo({
    top: centeredIndex * ITEM_HEIGHT,
    behavior: 'auto'
  })
}


/**
 *
 * @param type
 * @param index
 */
function applyPickerIndex(type, index) {
  const values = { hours, minutes, seconds }[type]
  const value = values[index]

  if (type === 'hours') durationHours.value = value
  else if (type === 'minutes') durationMinutes.value = value
  else if (type === 'seconds') durationSeconds.value = value
  else return

  pickerIndices[type] = index
  updateDuration()
}


function startTimer() {
  if (remainingSeconds.value <= 0 || !timerWorker) return

  stopRepeat()

  isDisplayMode.value = true

  startWorker(remainingSeconds.value)

  persistRun()
}

/**
 * Start the worker for a given number of seconds
 * @param secondsLeft seconds to count down
 * @param endTime fixed end timestamp (restore); null = computed from now
 */
function startWorker(secondsLeft, endTime = null) {
  activeTimerRunId += 1

  isRunning.value = true
  isPaused.value = false
  remainingSeconds.value = secondsLeft
  timerEndTime = endTime ?? Date.now() + secondsLeft * 1000

  timerWorker.postMessage({
    type: 'start',
    runId: activeTimerRunId,
    durationSeconds: secondsLeft
  })
}

function updateCountdown() {
  if (!isRunning.value || timerEndTime === null) return

  const millisecondsLeft = timerEndTime - Date.now()

  remainingSeconds.value = Math.max(
    0,
    Math.ceil(millisecondsLeft / 1000)
  )

  if (millisecondsLeft <= 0) {
    finishTimer()
  }
}

function finishTimer() {
  if (!isRunning.value) return

  isRunning.value = false
  isPaused.value = false
  remainingSeconds.value = 0
  timerEndTime = null

  console.log('[HGC Timer] Timer abgelaufen – sende Notification.')
  void sendNotification()

  startRepeat()
  persistRun()
}

/**
 * Start repeating the notification in the configured interval
 */
function startRepeat() {
  clearRepeatTimeout()

  if (!modelData.value.repeatEnabled) {
    isRepeating.value = false
    repeatNextAt = null
    persistRun()
    return
  }

  scheduleNextRepeat()
  persistRun()
}

/**
 * Schedule the next reminder. Timeout chain instead of setInterval, so the
 * next due time can be persisted and resumed after a reload.
 * @param delayMs optional delay (used when restoring); null = configured interval
 */
function scheduleNextRepeat(delayMs = null) {
  clearRepeatTimeout()

  const delay = delayMs ?? repeatIntervalMinutes.value * 60 * 1000

  isRepeating.value = true
  repeatNextAt = Date.now() + delay

  repeatTimeoutId = setTimeout(() => {
    void sendNotification()
    scheduleNextRepeat()
    persistRun()
  }, delay)
}

function clearRepeatTimeout() {
  if (repeatTimeoutId !== null) {
    clearTimeout(repeatTimeoutId)
    repeatTimeoutId = null
  }
}

/**
 * Stop the repeated notification
 */
function stopRepeat() {
  clearRepeatTimeout()
  isRepeating.value = false
  repeatNextAt = null
}

/**
 * Stop the repeated notification and persist it ("Stopp" button)
 */
function stopRepeatAndSave() {
  stopRepeat()
  persistRun()
}

function pauseTimer() {
  if (!isRunning.value || !timerWorker) return

  // Sofort lokal aktualisieren, bevor der Worker antwortet.
  updateCountdown()

  if (!isRunning.value) return

  isRunning.value = false
  isPaused.value = true
  timerEndTime = null

  persistRun()

  timerWorker.postMessage({
    type: 'pause',
    runId: activeTimerRunId
  })
}

function resumeTimer() {
  if (!isPaused.value || !timerWorker) return

  isPaused.value = false
  isRunning.value = true
  timerEndTime = Date.now() + remainingSeconds.value * 1000

  persistRun()

  // Nach einem Reload lief im Worker noch kein Timer → neu starten
  if (activeTimerRunId === 0) {
    startWorker(remainingSeconds.value, timerEndTime)
    return
  }

  timerWorker.postMessage({
    type: 'resume',
    runId: activeTimerRunId
  })
}

function resetTimer() {
  activeTimerRunId += 1

  stopRepeat()

  timerWorker?.postMessage({
    type: 'reset',
    runId: activeTimerRunId
  })

  isRunning.value = false
  isPaused.value = false
  timerEndTime = null
  isDisplayMode.value = false

  updateDuration()

  persistRun()
}

/**
 * Persist the current run in the module data, so a reload can resume it
 */
function persistRun() {
  const data = modelData.value

  data.timerEndTime = isRunning.value ? timerEndTime : null
  data.timerPaused = isPaused.value
  data.timerRemaining = remainingSeconds.value
  data.timerRepeating = isRepeating.value
  data.timerRepeatNextAt = repeatNextAt

  rlgPagesStore.saveStore()
}

/**
 * Resume a run that was persisted before the reload:
 * running countdown → continue, finished in the meantime → notify once,
 * paused → stay paused, active repeat → reschedule.
 */
function restorePersistedRun() {
  const data = modelData.value

  if (!timerWorker) return

  const endTime = Number(data.timerEndTime) || null

  // 1) Countdown lief beim Verlassen noch
  if (endTime !== null && !data.timerPaused) {
    const secondsLeft = Math.ceil((endTime - Date.now()) / 1000)

    isDisplayMode.value = true

    if (secondsLeft > 0) {
      startWorker(secondsLeft, endTime)
      return
    }

    // Während der Abwesenheit abgelaufen → einmal nachfeuern
    isRunning.value = true
    remainingSeconds.value = 0
    finishTimer()
    return
  }

  // 2) Pausiert
  if (data.timerPaused) {
    isDisplayMode.value = true
    isPaused.value = true
    remainingSeconds.value = Math.max(0, Number(data.timerRemaining) || 0)
  }

  // 3) Wiederholung fortsetzen (verpasste Erinnerung feuert sofort einmal)
  if (data.timerRepeating) {
    const nextAt = Number(data.timerRepeatNextAt) || 0
    const delay = Math.max(0, nextAt - Date.now())

    isDisplayMode.value = true

    scheduleNextRepeat(delay)
  }
}

function handleVisibilityChange() {
  if (document.visibilityState === 'visible') {
    updateCountdown()
  }
}

// Browserbenachrichtigungen
/**
 * Check the current browser notification permission
 */
function checkNotificationPermission() {
  if (typeof Notification === 'undefined') {
    notificationPermission.value = 'denied'
    return
  }

  notificationPermission.value = Notification.permission
}

/**
 * Ask the user to enable browser notifications
 *
 * This function is only called from the "Aktivieren" button,
 * because browsers expect permission requests to originate
 * from a user interaction.
 */
async function requestNotificationPermission() {
  if (typeof Notification === 'undefined') {
    Notify.create({
      type: 'negative',
      message: 'Dieser Browser unterstützt keine Benachrichtigungen.'
    })
    return
  }

  if (Notification.permission === 'denied') {
    showNotificationSettingsHint()
    return
  }

  try {
    const permission = await Notification.requestPermission()
    notificationPermission.value = permission

    if (permission === 'granted') {
      Notify.create({
        type: 'positive',
        message: 'Benachrichtigungen aktiviert.'
      })
    }
  } catch (error) {
    console.error(
      '[HGC Timer] Notification-Berechtigung konnte nicht angefordert werden:',
      error
    )
  }
}

/**
 * Show a hint when notifications are blocked by the browser
 */
function showNotificationSettingsHint() {
  Notify.create({
    type: 'warning',
    message: 'Bitte Benachrichtigungen für HGC in den Browser-Einstellungen erlauben.'
  })
}

/**
 * Send notification through the Service Worker
 */
async function sendNotification() {
  try {
    if (!('serviceWorker' in navigator)) {
      throw new Error('Service Worker wird nicht unterstützt.')
    }

    if (Notification.permission !== 'granted') {
      throw new Error(
        `Benachrichtigungsberechtigung: ${Notification.permission}`
      )
    }

    const registration = await navigator.serviceWorker.ready

    await registration.showNotification('HGC Timer', {
      body: modelData.value.message || 'Der Timer ist abgelaufen.',
      tag: `hgc-timer-${Date.now()}-${activeTimerRunId}`,
      icon: '/icons/icon-192x192.png',
      requireInteraction: true,
      silent: false,
      vibrate: [200, 100, 200]
    })
  } catch (error) {
    console.error(
      '[HGC Timer] Notification konnte nicht gesendet werden:',
      error
    )
  }
}



/**
 * Update remaining time after changing the duration
 */
function updateDuration() {
  if (isRunning.value || isPaused.value) return

  durationHours.value = clamp(durationHours.value, 0, 23)
  durationMinutes.value = clamp(durationMinutes.value, 0, 59)
  durationSeconds.value = clamp(durationSeconds.value, 0, 59)

  remainingSeconds.value = calculateDurationInSeconds(
    durationHours.value,
    durationMinutes.value,
    durationSeconds.value
  )
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, Math.floor(Number(value) || 0)))
}

// endregion

// region HELPER FUNCTIONS
function calculateDurationInSeconds (hours, minutes, seconds) {
  return hours * 3600 + minutes * 60 + seconds
}

function getPicker(type) {
  return {
    hours: hoursPicker.value,
    minutes: minutesPicker.value,
    seconds: secondsPicker.value
  }[type]
}
// endregion
</script>

<style scoped lang="scss">
.timer-picker {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.timer-picker-column {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.timer-picker-scroll {
  width: 75px;
  height: 120px;
  overflow-x: hidden;
  overflow-y: auto;
  scroll-snap-type: y mandatory;
  overscroll-behavior-y: contain;
  scrollbar-width: none;

  /* weicher Übergang oben und unten */
  mask-image: linear-gradient(
    to bottom,
    transparent 0%,
    black 25%,
    black 75%,
    transparent 100%
  );
}

.timer-picker-scroll::-webkit-scrollbar {
  display: none;
}

.timer-picker-item {
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  scroll-snap-align: center;
  font-size: 1.25rem;
  opacity: 0.45;
  cursor: pointer;
  user-select: none;
}

.timer-picker-item.selected {
  font-size: 1.5rem;
  font-weight: 600;
  opacity: 1;
}

.timer-picker-spacer {
  height: 40px;
}

.timer-picker-label {
  margin-top: 2px;
  font-size: 0.75rem;
  opacity: 0.6;
}
</style>
