/**
 * -------------------------------------------------------------------------
 * Quest Classification
 *
 * Beschreibung:
 * Zentrale Definition der drei unabhängigen Klassifikations-Achsen einer
 * Quest: Schwierigkeit (Titelfarbe), Typen (Badges), Priorität (Flagge).
 * Die Reihenfolge der Arrays ist auch die Anzeige-Reihenfolge.
 *
 * Genutzt von QuestsModule.vue (Edit-Dialog) und QuestRow.vue (Anzeige).
 * -------------------------------------------------------------------------
 */

const DIFFICULTIES = ['trivial', 'easy', 'normal', 'hard', 'veryHard']
const QUEST_TYPES = ['solo', 'group', 'elite', 'chain', 'daily', 'repeatable']
const PRIORITIES = [1, 2, 3, 4]

/**
 * CSS-Klasse der Schwierigkeit für den Titel (leer = Standard-Textfarbe)
 * @param difficulty Schwierigkeits-ID
 */
function difficultyClass(difficulty) {
  if (!difficulty || difficulty === 'unclear') {
    return ''
  }

  return `quest-difficulty--${difficulty === 'veryHard' ? 'very-hard' : difficulty}`
}

/**
 * CSS-Klasse der Prioritäts-Flagge: dieselben Farben wie die Titel-Farben
 * (P1 = very hard, P2 = hard, P3 = normal, P4 = neutral/trivial)
 * @param priority 1-4
 */
function priorityClass(priority) {
  return `quest-priority--p${priority}`
}

/**
 * Bekannte Typen einer Quest in Anzeige-Reihenfolge (unbekannte IDs ignorieren)
 * @param quest Quest-Datensatz
 */
function questTypes(quest) {
  const types = quest.types ?? []

  return QUEST_TYPES.filter(id => types.includes(id))
}

export {
  DIFFICULTIES,
  QUEST_TYPES,
  PRIORITIES,
  difficultyClass,
  priorityClass,
  questTypes
}
