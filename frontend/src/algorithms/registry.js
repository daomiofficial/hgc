/**
 * -------------------------------------------------------------------------
 * Algorithmus-Katalog
 *
 * Zentrale Liste für die Algorithmen-Seite und künftige Debug-/Lab-Views.
 * Jeder Algorithmus exportiert seine Definition direkt neben der Funktion;
 * hier werden sie gesammelt. Neue Algorithmen: Definition ergänzen und in
 * dieses Array aufnehmen – die Select-Liste aktualisiert sich automatisch.
 * -------------------------------------------------------------------------
 */

import {SKILL_SUGGESTION_DEFINITION} from './suggestions/skills'
import {WORKOUT_SUGGESTION_DEFINITION} from './suggestions/workouts'

export const ALGORITHM_DEFINITIONS = [
  SKILL_SUGGESTION_DEFINITION,
  WORKOUT_SUGGESTION_DEFINITION
]
