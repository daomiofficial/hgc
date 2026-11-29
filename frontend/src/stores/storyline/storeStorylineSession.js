/**
 * -------------------------------------------------------------------------
 * Storyline-Ausflug (Memory)
 *
 * Sammelt XP/Mastery, die der Nutzer außerhalb der Storyline sammelt
 * (z. B. in einem Tool), bis er zur Storyline zurückkehrt. Dort wird
 * einmalig eine Summary-Bubble angezeigt; danach ist der Speicher leer.
 *
 * Kein Storage, kein Sync: ein Reload verwirft den Ausflug.
 * -------------------------------------------------------------------------
 */

import {computed, ref} from 'vue'
import {defineStore} from 'pinia'

export const useStoreStorylineSession = defineStore(
  'storeStorylineSession',
  () => {
    const active = ref(false)
    const startedAt = ref(0)
    const targetPath = ref('')
    const currentPath = ref('')
    // label -> {xp, mastery}
    const rewards = ref({})
    // pagePath -> {xp, mastery}
    const pages = ref({})

    // Test-/Spielwiesen zählen nicht in die Ausflug-Summary.
    const IGNORED_PATHS = new Set(['/tools-test', '/design-test'])

    const totalXp = computed(() =>
      Object.values(rewards.value).reduce((sum, entry) => sum + (entry.xp || 0), 0)
    )
    const totalMastery = computed(() =>
      Object.values(rewards.value).reduce(
        (sum, entry) => sum + (entry.mastery || 0),
        0
      )
    )
    const hasAny = computed(() => totalXp.value > 0 || totalMastery.value > 0)

    /**
     * Startet einen Ausflug (beim Verlassen der Storyline).
     *
     * @param {{path?: string}} [options]
     */
    function startSession({path = ''} = {}) {
      active.value = true
      startedAt.value = Date.now()
      targetPath.value = String(path || '')
      currentPath.value = targetPath.value
      rewards.value = {}
      pages.value = {}
    }

    /**
     * Aktuelle Seite für die Pro-Page-Zuordnung setzen.
     *
     * @param {string} path
     */
    function setPage(path) {
      currentPath.value = String(path || '')
    }

    /**
     * Erfasst eine Belohnung, solange der Ausflug läuft.
     *
     * @param {{type: 'xp'|'mastery'|string, amount?: number, label?: string}} reward
     */
    function addReward({type, amount = 0, label = ''} = {}) {
      if (!active.value || IGNORED_PATHS.has(targetPath.value)) {
        return
      }

      const axis = type === 'mastery' ? 'mastery' : (type === 'xp' ? 'xp' : '')
      const value = Math.max(0, Math.round(Number(amount) || 0))

      if (!axis || value <= 0) {
        return
      }

      const key = String(label || 'Sonstiges').trim() || 'Sonstiges'
      const entry = rewards.value[key] ?? {xp: 0, mastery: 0}

      rewards.value = {
        ...rewards.value,
        [key]: {...entry, [axis]: (entry[axis] || 0) + value}
      }

      const pageKey = currentPath.value || targetPath.value || 'Seite'
      const page = pages.value[pageKey] ?? {xp: 0, mastery: 0}

      pages.value = {
        ...pages.value,
        [pageKey]: {...page, [axis]: (page[axis] || 0) + value}
      }
    }

    /**
     * Gibt die Summary zurück und leert den Ausflug (immer).
     *
     * @returns {{hasAny: boolean, xp: number, mastery: number,
     *   sources: Array<{label: string, xp: number, mastery: number}>,
     *   startedAt: number, path: string}}
     */
    function consumeSummary() {
      const summary = {
        hasAny: hasAny.value,
        xp: totalXp.value,
        mastery: totalMastery.value,
        sources: Object.entries(rewards.value)
          .map(([label, entry]) => ({
            label,
            xp: entry.xp || 0,
            mastery: entry.mastery || 0
          }))
          .sort((a, b) => (b.xp + b.mastery) - (a.xp + a.mastery)),
        startedAt: startedAt.value,
        path: targetPath.value,
        pages: Object.entries(pages.value).map(([path, entry]) => ({
          path,
          xp: entry.xp || 0,
          mastery: entry.mastery || 0
        }))
      }

      active.value = false
      startedAt.value = 0
      targetPath.value = ''
      currentPath.value = ''
      rewards.value = {}
      pages.value = {}

      return summary
    }

    return {
      active,
      startedAt,
      targetPath,
      currentPath,
      rewards,
      pages,
      totalXp,
      totalMastery,
      hasAny,
      startSession,
      setPage,
      addReward,
      consumeSummary
    }
  }
)
