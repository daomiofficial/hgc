/**
 * -------------------------------------------------------------------------
 * Quest-XP nach Schwierigkeit
 *
 * Fundament: Punkte = Aufwand (Dauer) × Rate. Für Quests wird die Dauer aus
 * der Schwierigkeit abgeleitet (Demo-Stufen); die Rate kommt aus den
 * Profil-Tracking-Punkten (`pointsPerMinute`, Default 4).
 *
 * keine Angabe / „unklar" → 0 Minuten (0 XP).
 * -------------------------------------------------------------------------
 */

export const QUEST_DIFFICULTY_MINUTES = Object.freeze({
  trivial: 1.25,
  easy: 2.5,
  normal: 5,
  hard: 10,
  veryHard: 20
})

export const DEFAULT_QUEST_DURATION_MINUTES = QUEST_DIFFICULTY_MINUTES.normal

export function questDurationMinutes(difficulty) {
  if (!difficulty || difficulty === 'unclear') {
    return 0
  }

  return QUEST_DIFFICULTY_MINUTES[difficulty]
    ?? DEFAULT_QUEST_DURATION_MINUTES
}

/**
 * XP einer erledigten Quest: Dauer aus der Schwierigkeit × Punkte pro Minute.
 * @param {string} difficulty
 * @param {number} pointsPerMinute Profil-Rate (Default 4)
 * @returns {number} ganze XP
 */
export function questRewardXp(difficulty, pointsPerMinute = 4) {
  const rate = Math.max(0, Number(pointsPerMinute) || 0)

  return Math.round(questDurationMinutes(difficulty) * rate)
}
