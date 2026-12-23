/**
 * -------------------------------------------------------------------------
 * Sleep Presence Tracker (composable)
 *
 * Hält die lokalen Browser-Listener für die Präsenz-Statistik des
 * Sleep-Moduls – nur solange `hgc-config.sleepPresenceEnabled` aktiv ist.
 * Wird einmal global in `MainLayout.vue` gestartet.
 *
 * - Sichtbarer Tab zählt: `visibilitychange` (visible), `focus`, `blur`
 *   und ein 60-s-Tick markieren den aktuellen 15-Minuten-Slot als
 *   sichtbar-idle (Grad 1; ein versteckter Tab zählt nie).
 * - Gedrosselte Interaktionen (`pointerdown`, `keydown`, `touchstart`,
 *   `scroll`) markieren sofort mit Grad 2 (max. 1× pro Sekunde). Ein Slot
 *   behält den höchsten Grad des Tages (2 gewinnt gegen 1).
 * - Beim Ausschalten: Listener + Timer sofort weg, gesammelte Samples in
 *   `hgc-config.sleepPresenceDays` löschen (Datenschutz, lokal only).
 * -------------------------------------------------------------------------
 */

import {onScopeDispose, watch} from 'vue'

import {useStoreConfig} from '@/stores/storeConfig'
import {
  PRESENCE_LEVEL_INTERACTION,
  PRESENCE_LEVEL_VISIBLE,
  addPresenceSlot,
  normalizePresenceDays
} from '@/services/sleep/sleepPresence'

const ACTIVITY_EVENTS = ['pointerdown', 'keydown', 'touchstart', 'scroll']
const ACTIVITY_THROTTLE_MS = 1000
const TICK_INTERVAL_MS = 60 * 1000

// Verhindert doppelte Listener, falls der Tracker mehrfach eingebunden wird.
let activeHandle = null

/**
 * Startet den globalen Präsenz-Tracker und räumt ihn am Scope-Ende auf.
 */
export function useSleepPresenceTracker() {
  const storeConfig = useStoreConfig()

  function savePresenceDays(days) {
    storeConfig.settings.sleepPresenceDays = days
    return storeConfig.saveStore()
  }

  /**
   * Löscht gesammelte Samples nur, wenn wirklich welche da sind.
   */
  function clearSamples() {
    const currentDays = Array.isArray(storeConfig.settings.sleepPresenceDays)
      ? storeConfig.settings.sleepPresenceDays
      : []
    const rawOverrides = storeConfig.settings.sleepPresencePhaseOverrides
    const hasOverrides = rawOverrides &&
      typeof rawOverrides === 'object' &&
      !Array.isArray(rawOverrides) &&
      Object.keys(rawOverrides).length > 0
    const hasCustom = Array.isArray(
      storeConfig.settings.sleepPresenceCustomPhases
    ) && storeConfig.settings.sleepPresenceCustomPhases.length > 0

    if (currentDays.length > 0 || hasOverrides || hasCustom) {
      storeConfig.settings.sleepPresenceDays = []
      storeConfig.settings.sleepPresencePhaseOverrides = {}
      storeConfig.settings.sleepPresenceCustomPhases = []
      storeConfig.saveStore()
    }
  }

  /**
   * Markiert den aktuellen Slot, sofern der Tab sichtbar ist.
   * Speichert nur, wenn der Slot neu ist oder sein Grad steigt
   * (z. B. 1 → 2 durch Interaktion).
   *
   * @param {number} [level] 1 = sichtbar-idle, 2 = Interaktion
   */
  function markPresence(level = PRESENCE_LEVEL_VISIBLE) {
    if (typeof document === 'undefined') {
      return
    }

    if (document.visibilityState !== 'visible') {
      return
    }

    const result = addPresenceSlot(
      storeConfig.settings.sleepPresenceDays,
      Date.now(),
      level
    )

    if (result.changed) {
      savePresenceDays(result.days)
    }
  }

  function stopTracking() {
    if (!activeHandle) {
      return
    }

    activeHandle.stop()
    activeHandle = null
  }

  function startTracking() {
    stopTracking()

    if (typeof window === 'undefined' || typeof document === 'undefined') {
      return
    }

    // Beim Start defensiv normalisieren/beschneiden (kaputte oder zu alte
    // Tage raus, ohne neue Samples zu erfinden).
    const rawDays = storeConfig.settings.sleepPresenceDays
    const normalized = normalizePresenceDays(rawDays, {now: Date.now()})

    if (
      JSON.stringify(normalized)
      !== JSON.stringify(Array.isArray(rawDays) ? rawDays : [])
    ) {
      savePresenceDays(normalized)
    }

    let lastActivityAt = 0

    const onActivity = () => {
      const now = Date.now()

      if (now - lastActivityAt < ACTIVITY_THROTTLE_MS) {
        return
      }

      lastActivityAt = now
      markPresence(PRESENCE_LEVEL_INTERACTION)
    }

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        markPresence()
      }
    }

    const onFocus = () => markPresence()
    const onBlur = () => markPresence()

    const onTick = () => markPresence(PRESENCE_LEVEL_VISIBLE)
    const timerId = window.setInterval(onTick, TICK_INTERVAL_MS)

    document.addEventListener('visibilitychange', onVisibilityChange)
    window.addEventListener('focus', onFocus)
    window.addEventListener('blur', onBlur)

    for (const eventName of ACTIVITY_EVENTS) {
      window.addEventListener(eventName, onActivity, {passive: true})
    }

    // Sichtbarer Tab beim Einschalten: laufenden Slot direkt erfassen.
    markPresence(PRESENCE_LEVEL_VISIBLE)

    activeHandle = {
      stop() {
        window.clearInterval(timerId)
        document.removeEventListener('visibilitychange', onVisibilityChange)
        window.removeEventListener('focus', onFocus)
        window.removeEventListener('blur', onBlur)

        for (const eventName of ACTIVITY_EVENTS) {
          window.removeEventListener(eventName, onActivity)
        }
      }
    }
  }

  watch(
    () => storeConfig.settings.sleepPresenceEnabled === true,
    (enabled) => {
      if (enabled) {
        startTracking()
        return
      }

      stopTracking()
      clearSamples()
    },
    {immediate: true}
  )

  // Nach dem asynchronen Config-Laden: bei ausgeschaltetem Toggle dürfen
  // keine Alt-Samples (z. B. aus einem Backup) liegen bleiben.
  if (storeConfig.ready?.then) {
    storeConfig.ready
    .then(() => {
      if (storeConfig.settings.sleepPresenceEnabled !== true) {
        clearSamples()
      }
    })
    .catch(() => {})
  }

  onScopeDispose(() => {
    stopTracking()
  })
}
