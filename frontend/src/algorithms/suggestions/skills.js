/**
 * -------------------------------------------------------------------------
 * Skill-Vorschläge
 *
 * Reine Auswahl: erhält fertige Skill-Kandidaten (inkl. Fokusstufe und
 * letzter Nutzung) und liefert eine gewichtete Zufallsauswahl zurück.
 * Keine Store-, Storage- oder Router-Abhängigkeit.
 * -------------------------------------------------------------------------
 */

import {recencyWeight, weightedSample} from '../random'

export const SKILL_SUGGESTION_MODES = ['focus', 'recent']

/**
 * Metadaten für den Algorithmus-Katalog (System Map). Die Gewichte sind
 * Beispielwerte für die Visualisierung; die echte Auswahl normalisiert
 * sie über die tatsächlich vorhandenen Kandidaten.
 */
export const SKILL_SUGGESTION_DEFINITION = {
  id: 'suggest-skills',
  title: 'Skill-Vorschläge',
  description:
    'Wählt bis zu drei Skills aus dem Skilltree – nach Fokus oder letzter Nutzung.',
  inputs: [
    'Skills des gewählten Trees (oder aller Trees)',
    'focusTier am Skill-Node',
    'letzte Skill-Buchung aus der Statistik'
  ],
  filters: [
    'Kein Fokus (focusTier 0) wird ausgeschlossen',
    'Ausgeblendete Trees werden ohne expliziten Scope übersprungen',
    'Pro Lauf keine doppelten Vorschläge'
  ],
  modes: [
    {
      id: 'focus',
      title: 'Fokus',
      formula: 'Gewicht = focusTier',
      note: 'Beispiel: je ein Kandidat pro Fokus-Level.',
      weights: [
        {label: 'Primärer Fokus (3)', weight: 3},
        {label: 'Sekundärer Fokus (2)', weight: 2},
        {label: 'Beobachten (1)', weight: 1},
        {label: 'Kein Fokus (0)', weight: 0, excluded: true}
      ],
      result:
        'Gewichtete Zufallsauswahl ohne Wiederholung (Default 3, max. 5).'
    },
    {
      id: 'recent',
      title: 'Zuletzt genutzt',
      formula: 'Gewicht = 0,5 ^ (Alter in Tagen / 14)',
      note:
        'Beispielhafte Altersstufen; echte Werte hängen von der letzten Buchung ab.',
      weights: [
        {label: 'Heute', weight: 1},
        {label: 'vor 7 Tagen', weight: 0.71},
        {label: 'vor 14 Tagen', weight: 0.5},
        {label: 'vor 30 Tagen', weight: 0.23}
      ],
      result:
        'Ohne Nutzungshistorie fällt die Auswahl auf die Fokus-Gewichtung zurück.'
    }
  ]
}

/**
 * @typedef {Object} SkillCandidate
 * @property {string} treeId
 * @property {string} skillId
 * @property {string} title
 * @property {number} focusTier 3 = Primär, 2 = Sekundär, 1 = Beobachten, 0 = keiner
 * @property {number|null} lastUsedAt
 */

/**
 * @param {{
 *   skills: SkillCandidate[],
 *   mode?: 'focus'|'recent',
 *   count?: number,
 *   rng?: () => number,
 *   now?: number
 * }} options
 * @returns {Array<SkillCandidate & {weight: number}>}
 */
export function suggestSkills({
  skills = [],
  mode = 'focus',
  count = 3,
  rng = Math.random,
  now = Date.now()
} = {}) {
  const normalizedMode = SKILL_SUGGESTION_MODES.includes(mode) ? mode : 'focus'

  const candidates = skills
    .map(skill => {
      const focusTier = Math.max(0, Math.min(4, Number(skill.focusTier) || 0))
      const weight = normalizedMode === 'recent'
        ? recencyWeight(skill.lastUsedAt, now)
        : focusTier

      return {...skill, focusTier, weight}
    })
    .filter(skill => skill.weight > 0)

  const picked = weightedSample(candidates, count, {
    getWeight: skill => skill.weight,
    rng
  })

  // „Recent“ ohne Nutzungshistorie fällt auf die Fokus-Gewichtung zurück.
  if (picked.length === 0 && normalizedMode === 'recent') {
    return suggestSkills({skills, mode: 'focus', count, rng, now})
  }

  return picked.sort((a, b) => b.weight - a.weight)
}
