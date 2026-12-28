/**
 * -------------------------------------------------------------------------
 * Buff-Runtime (Memory)
 *
 * Aktive Buffs für HUD, Animationen und spätere Trigger (Phase B).
 * Bewusst kein Storage/Sync/Editor: aktive Buffs leben nur in der laufenden
 * App-Session und laufen automatisch über `expiresAt` ab. Ein Reload leert
 * den Zustand; die echte Buff-Engine folgt in Phase 4.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref, watch} from 'vue'

import {
  BUFF_PREVIEW_DURATION_MS,
  getBuffById
} from '@/data/buffs/buffCatalog'
import {useStoreConfig} from '@/stores/storeConfig'

const TICK_MS = 200

export const useStoreBuffRuntime = defineStore('storeBuffRuntime', () => {

  // region STATE

  const config = useStoreConfig()

  const active = ref([])
  const now = ref(Date.now())
  let tickTimer = null

  // endregion STATE

  // region TIMER

  function stopTimer() {
    if (tickTimer === null) {
      return
    }

    clearInterval(tickTimer)
    tickTimer = null
  }

  function pruneExpired() {
    const current = Date.now()

    now.value = current

    if (!active.value.length) {
      stopTimer()
      return
    }

    const next = active.value.filter(entry => entry.expiresAt > current)

    if (next.length !== active.value.length) {
      active.value = next
    }

    if (!active.value.length) {
      stopTimer()
    }
  }

  function startTimer() {
    if (tickTimer !== null || typeof window === 'undefined') {
      return
    }

    tickTimer = setInterval(pruneExpired, TICK_MS)
  }

  // endregion TIMER

  // region ACTIONS

  function buffsEnabled() {
    return config.settings.buffAnimationsEnabled === true
  }

  function findEntry(buffId) {
    return active.value.find(entry => entry.buffId === buffId) ?? null
  }

  function isBuffActive(buffId) {
    return buffsEnabled() && Boolean(findEntry(buffId))
  }

  /**
   * Aktiviert oder erneuert einen Buff. Pro Gruppe bleibt nur ein Eintrag
   * aktiv: ein Buff derselben Gruppe (z. B. Feuer 2) ersetzt den bisherigen
   * (Feuer 1) statt zu stapeln. Gleiche `buffId`/`triggerKey` ersetzen
   * ebenfalls, statt zu duplizieren.
   */
  function activate(buffId, {
    durationMs = BUFF_PREVIEW_DURATION_MS,
    source = 'manual',
    triggerKey = ''
  } = {}) {
    if (!buffsEnabled()) {
      return null
    }

    const buff = getBuffById(buffId)

    if (!buff) {
      return null
    }

    const duration = Math.max(1, Math.round(Number(durationMs) || BUFF_PREVIEW_DURATION_MS))
    const startedAt = Date.now()
    const key = String(triggerKey || '')
    const groupId = String(buff.group || buffId)
    const entry = {
      id: `${buffId}:${startedAt}:${Math.random().toString(36).slice(2, 8)}`,
      buffId,
      groupId,
      tier: Number(buff.tier) || 0,
      startedAt,
      expiresAt: startedAt + duration,
      durationMs: duration,
      source: String(source || 'manual'),
      triggerKey: key
    }

    active.value = [
      ...active.value.filter(item => (
        item.groupId !== groupId &&
        (!key || item.triggerKey !== key)
      )),
      entry
    ]

    now.value = startedAt
    startTimer()

    return entry
  }

  function deactivate(buffId) {
    const next = active.value.filter(entry => entry.buffId !== buffId)

    if (next.length === active.value.length) {
      return
    }

    active.value = next

    if (!next.length) {
      stopTimer()
    }
  }

  function clear() {
    active.value = []
    stopTimer()
    now.value = Date.now()
  }

  /**
   * Restzeit in ms; liest `now`, damit Computeds beim Timer-Tick reagieren.
   * Akzeptiert einen Eintrag oder eine `buffId`.
   */
  function remainingMs(entryOrId) {
    const entry = typeof entryOrId === 'string'
      ? findEntry(entryOrId)
      : entryOrId

    if (!entry) {
      return 0
    }

    return Math.max(0, Number(entry.expiresAt) - now.value)
  }

  function progress(entryOrId) {
    const entry = typeof entryOrId === 'string'
      ? findEntry(entryOrId)
      : entryOrId

    if (!entry || !entry.durationMs) {
      return 0
    }

    return Math.min(1, Math.max(0, remainingMs(entry) / entry.durationMs))
  }

  // Ausschalten der Buffs beendet alle aktiven Instanzen (HUD, Animationen,
  // spätere Modifikatoren) – die Runtime ist dann vollständig leer.
  watch(
    () => config.settings.buffAnimationsEnabled,
    enabled => {
      if (enabled !== true) {
        clear()
      }
    }
  )

  // endregion ACTIONS

  return {
    active,
    now,
    isBuffActive,
    activate,
    deactivate,
    clear,
    remainingMs,
    progress
  }
})
