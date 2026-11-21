/**
 * -------------------------------------------------------------------------
 * Algorithmen (zentraler Zugriffspunkt)
 *
 * Reine Funktionen ohne Pinia/Storage/Router. Aufrufer übergeben fertige
 * Kandidaten und erhalten eine Auswahl zurück; Vorschläge werden nie
 * persistiert, erst die gewählte Aktion.
 * -------------------------------------------------------------------------
 */

export {
  recencyWeight,
  weightedPick,
  weightedSample
} from './random'

export {
  SKILL_SUGGESTION_MODES,
  suggestSkills
} from './suggestions/skills'

export {
  WORKOUT_SUGGESTION_MODES,
  suggestWorkouts
} from './suggestions/workouts'

export {
  ALGORITHM_DEFINITIONS
} from './registry'
