/**
 * -------------------------------------------------------------------------
 * Video Categories
 *
 * Beschreibung:
 * Zentrale Liste der Video-Kategorien. Einzige Quelle der Wahrheit für
 * Video Library (Filter, Video anlegen) und Skill-Tracking.
 *
 * Wichtig: Die Strings sind Bestandteil persistierter Nutzerdaten
 * (Video-Library, Workout-Statistik). Schreibweise NICHT ändern.
 *
 * -------------------------------------------------------------------------
 */

export const videoCategories = [
  'Mixed',
  'Calisthenics',
  'Strength',
  'Yoga',
  'Qi Gong',
  'Dance',
  'Breathwork',
  'Meditation',
  'Music'
]

/**
 * Vorbelegung für das Skill-Tracking, solange der Nutzer noch keine
 * eigene Kategorie gewählt hat (danach gilt immer die letzte Wahl).
 */
export const DEFAULT_TRAINING_CATEGORY = 'Mixed'
