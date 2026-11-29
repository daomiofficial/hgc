/**
 * -------------------------------------------------------------------------
 * Quest Classification
 *
 * Beschreibung:
 * Zentrale Definition der drei unabhängigen Klassifikations-Achsen einer
 * Quest: Schwierigkeit, Typen (Badges), Priorität (Flagge). Die Titelfarbe
 * folgt dem höheren Dringlichkeitsgrad aus Priorität und Schwierigkeit.
 * Die Reihenfolge der Arrays ist auch die Anzeige-Reihenfolge.
 *
 * Genutzt von QuestsModule.vue (Edit-Dialog) und QuestRow.vue (Anzeige).
 * -------------------------------------------------------------------------
 */

const DIFFICULTIES = ['trivial', 'easy', 'normal', 'hard', 'veryHard']
const QUEST_TYPES = ['solo', 'group', 'elite', 'chain', 'daily', 'repeatable']
const PRIORITIES = [1, 2, 3, 4]

// Dringlichkeits-Rang für die Titelfarbe. Priorität und Schwierigkeit liegen
// auf derselben Skala; der höhere Rang gewinnt.
// 0 = neutral/grau, 1 = grün, 2 = gelb, 3 = orange, 4 = rot
const SEVERITY_BY_DIFFICULTY = {
  trivial: 0,
  easy: 1,
  normal: 2,
  hard: 3,
  veryHard: 4
}
const SEVERITY_BY_PRIORITY = {1: 4, 2: 3, 3: 2, 4: 0}
const SEVERITY_DIFFICULTY_IDS = [
  'trivial',
  'easy',
  'normal',
  'hard',
  'veryHard'
]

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
 * Dringlichkeits-Rang einer Quest: Maximum aus Priorität und Schwierigkeit.
 * Unbestätigte Schwierigkeit trägt nichts bei; keine Angabe = -1.
 * @param {Object} quest
 * @returns {number} -1 (neutral) bis 4 (rot)
 */
function questSeverity(quest) {
  const difficulty = quest?.difficultyConfirmed === false
    ? ''
    : quest?.difficulty
  const difficultyRank = SEVERITY_BY_DIFFICULTY[difficulty] ?? -1
  const priorityRank = SEVERITY_BY_PRIORITY[Number(quest?.priority)] ?? -1

  return Math.max(difficultyRank, priorityRank)
}

/**
 * CSS-Klasse der Titelfarbe: höherer Grad aus Priorität und Schwierigkeit.
 * Nutzt bewusst die bestehenden Difficulty-Klassen (gleiche Palette).
 * @param {Object} quest
 * @returns {string} Klasse oder leer
 */
function questSeverityClass(quest) {
  const rank = questSeverity(quest)

  if (rank < 0) {
    return ''
  }

  return difficultyClass(SEVERITY_DIFFICULTY_IDS[rank])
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
  questSeverity,
  questSeverityClass,
  questTypes
}
