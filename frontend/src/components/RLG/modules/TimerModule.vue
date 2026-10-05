<template>
  <q-card
    :square="windowWidth < 450"
    class="rlg-module"
    style="max-width: 450px; margin-left: auto; margin-right: auto;"
  >
    <div class="q-pa-sm">

      <!-- Notification status -->
      <div
        v-if="notificationPermission !== 'granted'"
        class="row items-center justify-between q-mb-sm"
      >
        <div class="text-caption">
          <template v-if="notificationPermission === 'denied'">
            Benachrichtigungen sind blockiert
          </template>

          <template v-else>
            Benachrichtigungen aktivieren?
          </template>
        </div>

        <q-btn
          v-if="notificationPermission !== 'denied'"
          flat
          dense
          color="primary"
          icon="notifications"
          label="Aktivieren"
          @click="requestNotificationPermission"
        />

        <q-btn
          v-else
          flat
          dense
          color="primary"
          icon="settings"
          label="Einstellungen"
          @click="showNotificationSettingsHint"
        />
      </div>

      <!-- Countdown -->
      <div
        class="text-center text-primary q-py-sm"
        style="font-size: 2.5em; line-height: 1;"
      >
        {{ formattedTime }}
      </div>

      <!-- Nachricht -->
      <q-input
        v-model="modelData.message"
        :dense="rlgSettingsStore.settings.dense"
        outlined
        label="Nachricht"
        class="q-mt-xs q-pa-md"
      />

      <!-- Dauer -->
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
              v-for="hour in hours"
              :key="hour"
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
              v-for="minute in minutes"
              :key="minute"
              class="timer-picker-item"
              :class="{ selected: durationMinutes === minute }"
              @click="selectPickerValue('minutes', minute)"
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
              v-for="second in seconds"
              :key="second"
              class="timer-picker-item"
              :class="{ selected: durationSeconds === second }"
              @click="selectPickerValue('seconds', second)"
            >
              {{ String(second).padStart(2, '0') }}
            </div>

            <div class="timer-picker-spacer"></div>
          </div>

          <div class="timer-picker-label">s</div>
        </div>

      </div>

      <!-- Steuerung -->
      <div
        class="row justify-center q-mt-md"
        style="gap: 24px;"
      >

        <!-- Start -->
        <q-btn
          v-if="!isRunning && !isPaused"
          color="primary"
          icon="play_arrow"
          round
          class="toolbar-btn"
          @click="startTimer"
        />

        <!-- Abbrechen -->
        <q-btn
          v-if="isRunning || isPaused"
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

// framework
const rlgPagesStore = useRLGPagesStore()
const rlgSettingsStore = useRLGSettingsStore()

// local
// Timer defaults
const DEFAULT_DURATION_HOURS = 0
const DEFAULT_DURATION_MINUTES = 5
const DEFAULT_DURATION_SECONDS = 0

const windowWidth = ref(window.innerWidth)

const modelData = ref({
  message: '',
  durationHours: DEFAULT_DURATION_HOURS,
  durationMinutes: DEFAULT_DURATION_MINUTES,
  durationSeconds: DEFAULT_DURATION_SECONDS
})

const durationHours = ref(DEFAULT_DURATION_HOURS)
const durationMinutes = ref(DEFAULT_DURATION_MINUTES)
const durationSeconds = ref(DEFAULT_DURATION_SECONDS)

const isInitialized = ref(false)

const hours = Array.from({length: 100}, (_, i) => i)
const minutes = Array.from({length: 60}, (_, i) => i)
const seconds = Array.from({length: 60}, (_, i) => i)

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

const isRunning = ref(false)
const isPaused = ref(false)

const notificationPermission = ref(
  typeof Notification !== 'undefined'
    ? Notification.permission
    : 'denied'
)

let timerInterval = null
let notificationPermissionStatus = null

// endregion

// region COMPUTED

/**
 * Format remaining seconds as HH:MM:SS
 */
const formattedTime = computed(() => {
  const totalSeconds = remainingSeconds.value

  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
    String(seconds).padStart(2, '0')
  ].join(':')
})

// endregion

// region METHODS
/**
 * Handle scrolling of a duration picker
 */
function handlePickerScroll(type) {
  if (isRunning.value || isPaused.value) {
    return
  }

  clearTimeout(pickerScrollTimers[type])

  pickerScrollTimers[type] = setTimeout(() => {
    const picker = {
      hours: hoursPicker.value,
      minutes: minutesPicker.value,
      seconds: secondsPicker.value
    }[type]

    if (!picker) {
      return
    }

    const itemHeight = 40

    const index = Math.round(
      picker.scrollTop / itemHeight
    )

    const values = {
      hours,
      minutes,
      seconds
    }[type]

    const value = Math.max(
      0,
      Math.min(values.length - 1, index)
    )

    // Sauber auf die Position einrasten
    picker.scrollTo({
      top: value * itemHeight,
      behavior: 'smooth'
    })

    if (type === 'hours') {
      durationHours.value = value
    }

    if (type === 'minutes') {
      durationMinutes.value = value
    }

    if (type === 'seconds') {
      durationSeconds.value = value
    }

    updateDuration()
  }, 100)
}

/**
 * Select a picker value by clicking it
 */
function selectPickerValue(type, value) {
  if (isRunning.value || isPaused.value) {
    return
  }

  const picker = {
    hours: hoursPicker.value,
    minutes: minutesPicker.value,
    seconds: secondsPicker.value
  }[type]

  if (!picker) {
    return
  }

  picker.scrollTo({
    top: value * 40,
    behavior: 'smooth'
  })

  if (type === 'hours') {
    durationHours.value = value
  }

  if (type === 'minutes') {
    durationMinutes.value = value
  }

  if (type === 'seconds') {
    durationSeconds.value = value
  }

  updateDuration()
}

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
    checkNotificationPermission()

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
 * Start a new timer
 */
function startTimer() {
  if (remainingSeconds.value <= 0) {
    return
  }

  isRunning.value = true
  isPaused.value = false

  startInterval()
}

/**
 * Start the countdown interval
 */
function startInterval() {
  clearInterval(timerInterval)

  timerInterval = setInterval(() => {
    if (remainingSeconds.value <= 1) {
      clearInterval(timerInterval)
      timerInterval = null

      isRunning.value = false
      isPaused.value = false

      sendNotification()

      // Timer nach Ablauf auf die eingestellte Dauer zurücksetzen
      updateDuration()

      return
    }

    remainingSeconds.value--
  }, 1000)
}

/**
 * Pause the timer
 */
function pauseTimer() {
  if (!isRunning.value) {
    return
  }

  clearInterval(timerInterval)
  timerInterval = null

  isRunning.value = false
  isPaused.value = true
}

/**
 * Resume a paused timer
 */
function resumeTimer() {
  if (!isPaused.value) {
    return
  }

  isPaused.value = false
  isRunning.value = true

  startInterval()
}

/**
 * Reset the timer
 */
function resetTimer() {
  clearInterval(timerInterval)
  timerInterval = null

  isRunning.value = false
  isPaused.value = false

  updateDuration()
}

/**
 * Send notification through the Service Worker
 */
async function sendNotification() {
  const message = modelData.value.message || 'Timer abgelaufen'

  try {
    const registration = await navigator.serviceWorker.ready

    await registration.showNotification('HGC Timer', {
      body: message,
      icon: '/icons/icon-192x192.png',
      requireInteraction: true,
      silent: false,
      vibrate: [200, 100, 200]
    })
  } catch (error) {
    console.error(
      '[HGC Timer] Notification konnte nicht angezeigt werden:',
      error
    )
  }
}

/**
 * Update remaining time after changing the duration
 */
function updateDuration() {
  if (isRunning.value || isPaused.value) {
    return
  }

  const hoursValue = Math.max(
    0,
    Math.min(99, Math.floor(Number(durationHours.value) || 0))
  )

  const minutesValue = Math.max(
    0,
    Math.min(59, Math.floor(Number(durationMinutes.value) || 0))
  )

  const secondsValue = Math.max(
    0,
    Math.min(59, Math.floor(Number(durationSeconds.value) || 0))
  )

  durationHours.value = hoursValue
  durationMinutes.value = minutesValue
  durationSeconds.value = secondsValue

  remainingSeconds.value = calculateDurationInSeconds(
    hoursValue,
    minutesValue,
    secondsValue
  )
}

// endregion

// region LIFECYCLE HOOKS

/**
 * Load the module data and initialize notification handling
 */
onMounted(async () => {
  for (const entry of rlgPagesStore.moduleLayout) {
    if (entry.id === props.id) {
      if (!entry.data) {
        entry.data = []
      }

      if (!entry.data[0]) {
        entry.data[0] = {
          message: '',
          durationHours: DEFAULT_DURATION_HOURS,
          durationMinutes: DEFAULT_DURATION_MINUTES,
          durationSeconds: DEFAULT_DURATION_SECONDS
        }
      }

      modelData.value = entry.data[0]

      // Fehlende Werte aus älteren Timer-Daten ergänzen
      if (modelData.value.durationHours === undefined) {
        modelData.value.durationHours = DEFAULT_DURATION_HOURS
      }

      if (modelData.value.durationMinutes === undefined) {
        modelData.value.durationMinutes = DEFAULT_DURATION_MINUTES
      }

      if (modelData.value.durationSeconds === undefined) {
        modelData.value.durationSeconds = DEFAULT_DURATION_SECONDS
      }
    }
  }

  // Set window width on resize
  addEventListener(
    'resize',
    debounce(() => {
      windowWidth.value = window.innerWidth
    }, 100)
  )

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

  hoursPicker.value?.scrollTo({
    top: durationHours.value * 40
  })

  minutesPicker.value?.scrollTo({
    top: durationMinutes.value * 40
  })

  secondsPicker.value?.scrollTo({
    top: durationSeconds.value * 40
  })

  isInitialized.value = true
})

/**
 * Save timer settings
 */
watch(
  [
    () => modelData.value.message,
    () => durationHours.value,
    () => durationMinutes.value,
    () => durationSeconds.value
  ],
  () => {
    // Während der Initialisierung noch nichts speichern
    if (!isInitialized.value) {
      return
    }

    for (const entry of rlgPagesStore.moduleLayout) {
      if (entry.id === props.id) {
        entry.data[0].message = modelData.value.message
        entry.data[0].durationHours = durationHours.value
        entry.data[0].durationMinutes = durationMinutes.value
        entry.data[0].durationSeconds = durationSeconds.value

        rlgPagesStore.saveStore()
      }
    }
  }
)

/**
 * Cleanup timer and notification listeners
 */
onUnmounted(() => {
  clearInterval(timerInterval)

  Object.values(pickerScrollTimers).forEach(clearTimeout)

  removeEventListener('focus', checkNotificationPermission)

  if (notificationPermissionStatus) {
    notificationPermissionStatus.removeEventListener(
      'change',
      checkNotificationPermission
    )
  }
})

// endregion

// region HELPER FUNCTIONS
function calculateDurationInSeconds (hours, minutes, seconds) {
  return hours * 3600 + minutes * 60 + seconds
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

  overflow-y: auto;

  scroll-snap-type: y mandatory;
  overscroll-behavior-y: contain;

  scrollbar-width: none;

  /* verhindert horizontales Verschieben */
  overflow-x: hidden;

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
