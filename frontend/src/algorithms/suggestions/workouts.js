/**
 * -------------------------------------------------------------------------
 * Workout-Vorschläge
 *
 * Reine Auswahl: erhält fertige Template-Kandidaten (Perioden-Status,
 * Erledigt-Status, letzte Nutzung) und liefert eine gewichtete Auswahl.
 * keine Store-, Storage- oder Router-Abhängigkeit.
 * -------------------------------------------------------------------------
 */

import {recencyWeight, weightedSample} from '../random'

export const WORKOUT_SUGGESTION_MODES = ['period', 'recent']

/**
 * Metadaten für den Algorithmus-Katalog (System Map).
 */
export const WORKOUT_SUGGESTION_DEFINITION = {
  id: 'suggest-workouts',
  title: 'Workout-Vorschläge',
  description:
    'Wählt bis zu drei Workout-Templates – nach Periode oder letzter Nutzung.',
  inputs: [
    'Alle Workout-Templates',
    'trackingPeriod des Templates',
    'Erledigt-Status je Playlist-Video',
    'letzte Nutzung aus der Statistik'
  ],
  filters: [
    'Erledigte Templates werden ausgeschlossen',
    'Leere Templates ohne Playlist werden ausgeschlossen',
    'Pro Lauf keine doppelten Vorschläge'
  ],
  modes: [
    {
      id: 'period',
      title: 'Periode',
      formula: 'Gewicht = weekly 3 / daily 2 / session 1',
      note:
        'Zusätzlich wird mindestens ein Session-Vorschlag eingebaut, wenn verfügbar.',
      weights: [
        {label: 'Weekly', weight: 3},
        {label: 'Daily', weight: 2},
        {label: 'Session', weight: 1}
      ],
      result:
        'Gewichtete Zufallsauswahl ohne Wiederholung (Default 3, max. 5).'
    },
    {
      id: 'recent',
      title: 'Zuletzt genutzt',
      formula: 'Gewicht = 0,5 ^ (Alter in Tagen / 14)',
      note:
        'Beispielhafte Altersstufen; echte Werte hängen von der letzten Nutzung ab.',
      weights: [
        {label: 'Heute', weight: 1},
        {label: 'vor 7 Tagen', weight: 0.71},
        {label: 'vor 14 Tagen', weight: 0.5},
        {label: 'vor 30 Tagen', weight: 0.23}
      ],
      result:
        'Ohne Nutzungshistorie fällt die Auswahl auf die Perioden-Gewichtung zurück.'
    }
  ]
}

// Längere Zyklen zuerst: weekly vor daily vor session.
const PERIOD_WEIGHTS = {
  weekly: 3,
  daily: 2,
  session: 1
}

/**
 * @typedef {Object} WorkoutCandidate
 * @property {string} templateId
 * @property {string} title
 * @property {'session'|'daily'|'weekly'} trackingPeriod
 * @property {boolean} completed
 * @property {number|null} lastUsedAt
 */

/**
 * @param {{
 *   templates: WorkoutCandidate[],
 *   mode?: 'period'|'recent',
 *   count?: number,
 *   rng?: () => number,
 *   now?: number
 * }} options
 * @returns {Array<WorkoutCandidate & {weight: number}>}
 */
export function suggestWorkouts({
  templates = [],
  mode = 'period',
  count = 3,
  rng = Math.random,
  now = Date.now()
} = {}) {
  const normalizedMode = WORKOUT_SUGGESTION_MODES.includes(mode)
    ? mode
    : 'period'
  const candidates = templates
    .filter(template => !template.completed)
    .map(template => {
      const trackingPeriod = ['session', 'daily', 'weekly'].includes(
        template.trackingPeriod
      )
        ? template.trackingPeriod
        : 'session'
      const weight = normalizedMode === 'recent'
        ? recencyWeight(template.lastUsedAt, now)
        : (PERIOD_WEIGHTS[trackingPeriod] ?? 1)

      return {...template, trackingPeriod, weight}
    })
    .filter(template => template.weight > 0)

  const picked = weightedSample(candidates, count, {
    getWeight: template => template.weight,
    rng
  })

  // „Recent“ ohne Nutzungshistorie fällt auf die Perioden-Gewichtung zurück.
  if (picked.length === 0 && normalizedMode === 'recent') {
    return suggestWorkouts({templates, mode: 'period', count, rng, now})
  }

  // Mindestens ein schneller Session-Vorschlag, wenn vorhanden.
  if (
    normalizedMode === 'period' &&
    count > 1 &&
    !picked.some(template => template.trackingPeriod === 'session')
  ) {
    const sessionCandidate = candidates.find(
      template => template.trackingPeriod === 'session'
    )

    if (sessionCandidate) {
      if (picked.length >= count) {
        picked[picked.length - 1] = sessionCandidate
      } else {
        picked.push(sessionCandidate)
      }
    }
  }

  return picked.sort((a, b) => b.weight - a.weight)
}
