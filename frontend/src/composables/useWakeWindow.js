/**
 * -------------------------------------------------------------------------
 * Dynamic Wake Window Composable
 *
 * Bündelt den Store-Zugriff für `services/sleep/wakeWindow.js`, damit
 * Questline-Runner und Questline-Editor dieselbe effektive Fenster-Logik
 * (Single Source of Truth) nutzen:
 * - Präsenz-Tage aus `hgc-config.sleepPresenceDays` (nur wenn der lokale
 *   Präsenz-Tracker aktiv ist),
 * - echte `wake`-Einträge aus `useStoreSleep`.
 *
 * Reine Berechnung/Formatierung bleibt im Service (testbar).
 * -------------------------------------------------------------------------
 */

import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreSleep} from '@/stores/RLG/storeSleep'
import {
  computeWakeWindow,
  getEffectiveWakeWindow as resolveEffectiveWakeWindow
} from '@/services/sleep/wakeWindow'

/**
 * @returns {{
 *   getEffectiveWakeWindow: (questline: Object, now?: number) => Object,
 *   getDynamicWakeWindow: (now?: number) => Object
 * }}
 */
export function useWakeWindow() {
  const storeConfig = useStoreConfig()
  const sleepStore = useStoreSleep()

  function buildContext(now = Date.now()) {
    return {
      presenceDays: storeConfig.settings.sleepPresenceDays,
      wakeEntries: sleepStore.entries,
      presenceEnabled: storeConfig.settings.sleepPresenceEnabled === true,
      now
    }
  }

  function getEffectiveWakeWindow(questline, now = Date.now()) {
    return resolveEffectiveWakeWindow(questline, buildContext(now))
  }

  function getDynamicWakeWindow(now = Date.now()) {
    return computeWakeWindow(buildContext(now))
  }

  return {
    getEffectiveWakeWindow,
    getDynamicWakeWindow
  }
}
