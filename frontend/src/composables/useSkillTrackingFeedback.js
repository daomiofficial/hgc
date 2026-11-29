/**
 * -------------------------------------------------------------------------
 * useSkillTrackingFeedback
 *
 * Einheitliches Feedback nach einer Fortschritts-Buchung (siehe
 * `services/tracking/trackSkillProgress.js`):
 * - Belohnungszahlen (`+X Mastery` / `+X XP`) immer unten mittig.
 * - Stufen-Sprünge nur im Stufenmodus, direkt am auslösenden Button.
 *
 * Bewusst rein visuell: hier wird nichts gebucht oder gespeichert.
 * -------------------------------------------------------------------------
 */

import {useFloatingRewards} from '@/composables/useFloatingRewards'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'

const LEVEL_UP_OFFSET = 46

export function useSkillTrackingFeedback() {
  const {spawn, spawnSkillReward} = useFloatingRewards()
  const settings = useSkillTreeSettingsStore()

  /**
   * @param {Object} options
   * @param {Object} options.result Ergebnis aus `trackSkillProgress`
   * @param {{x: number, y: number}|null} [options.point] Button-Mittelpunkt
   * @param {{mastery?: string, xp?: string}} [options.displays] Anzeigemodi
   */
  function announce({result, point = null, displays = {}} = {}) {
    if (!result) {
      return
    }

    const individually = settings.trackingAnimateIndividually === true
    const rewards = result.rewards ?? {}
    const source = result.skill?.data?.title || result.skill?.title || 'Skill'

    if (rewards.mastery > 0) {
      spawnSkillReward({
        type: 'mastery',
        amount: rewards.mastery,
        individually,
        source,
        x: point?.x,
        y: point?.y
      })
    }

    if (rewards.xp > 0) {
      spawnSkillReward({
        type: 'xp',
        amount: rewards.xp,
        individually,
        source,
        x: point?.x,
        y: point?.y
      })
    }

    let offset = 0

    ;[
      {axis: 'mastery', display: displays.mastery},
      {axis: 'xp', display: displays.xp}
    ].forEach(({axis, display}) => {
      if (display !== 'levels') {
        return
      }

      const levels = result.levels?.[axis]

      if (!levels || levels.to <= levels.from) {
        return
      }

      spawn({
        type: 'skill-level',
        amount: levels.to,
        x: point?.x,
        y: point ? point.y - offset : undefined
      })

      offset += LEVEL_UP_OFFSET
    })
  }

  /**
   * Mittelpunkt des auslösenden Buttons aus einem Klick-Event.
   *
   * @param {MouseEvent|undefined} event
   * @returns {{x: number, y: number}|null}
   */
  function pointFromEvent(event) {
    const element = event?.currentTarget

    if (!element?.getBoundingClientRect) {
      return null
    }

    const rect = element.getBoundingClientRect()

    return {
      x: Math.round(rect.left + rect.width / 2),
      y: Math.round(rect.top + rect.height / 2)
    }
  }

  return {announce, pointFromEvent}
}
