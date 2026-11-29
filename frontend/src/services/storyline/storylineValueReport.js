/**
 * -------------------------------------------------------------------------
 * Storyline-Wertebericht
 *
 * Kompakte Übersicht der Punkte-Regeln:
 * 1. Deine Einstellungen (XP/MP in L/M/H, Rep, Anzeige)
 * 2. Zuordnung/Formeln (Aktivitäten, Workout, Quests, Wissen)
 * 3. Systeme (Sleep, Level, Anzeige) – Stufe 2
 *
 * `values` = Stufe 1 (Einstellungen + Formeln) + System-Kurzfassung.
 * `value: <bereich>` = nur der jeweilige Block.
 * -------------------------------------------------------------------------
 */

import {ACTIVITY_MODELS} from '@/services/activities/activityTracking'
import {getTrackingRates} from '@/services/skilltree/trackingRewardSettings'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useStoreSleep} from '@/stores/RLG/storeSleep'
import {getLevelLabels} from '@/utils/skilltree/skillProgress'
import {QUEST_DIFFICULTY_MINUTES} from '@/data/RLG/questDifficultyRewards'
import {normalizeStorylineText} from '@/data/storyline/storylineIntents'

/*
 * Stufe 1 = Raten/Formeln (XP, Mastery) – immer komplett in `values`.
 * Stufe 2 = Systeme (Level, Anzeige, Sleep …) – einzeln über `value: …`.
 */
export const STORYLINE_VALUE_CATEGORIES = [
  {
    value: 'xp',
    label: 'XP',
    icon: 'mdi-star-four-points',
    stage: 1,
    synonyms: ['erfahrung', 'punkte', 'xp rate', 'experience', 'exp']
  },
  {
    value: 'mastery',
    label: 'Mastery',
    icon: 'mdi-dumbbell',
    stage: 1,
    synonyms: ['skillpunkte', 'fortschritt', 'mastery rate', 'mp']
  },
  {
    value: 'activities',
    label: 'Aktivitäten',
    icon: 'mdi-run',
    stage: 1,
    synonyms: ['bewegung', 'walk', 'cycle', 'sport']
  },
  {
    value: 'workout',
    label: 'Workout',
    icon: 'mdi-weight-lifter',
    stage: 1,
    synonyms: ['training', 'reps', 'saetze', 'sätze']
  },
  {
    value: 'quests',
    label: 'Quests',
    icon: 'mdi-checkbox-marked-circle-auto-outline',
    stage: 1,
    synonyms: ['aufgaben', 'dailies', 'schwierigkeit']
  },
  {
    value: 'systems',
    label: 'Systeme',
    icon: 'mdi-cog-outline',
    stage: 2,
    synonyms: ['system', 'systeme', 'alle systeme']
  },
  {
    value: 'sleep',
    label: 'Sleep',
    icon: 'mdi-power-sleep',
    stage: 2,
    synonyms: ['schlaf', 'schlafen', 'sleep tracker']
  },
  {
    value: 'level',
    label: 'Level',
    icon: 'mdi-chart-timeline-variant',
    stage: 2,
    synonyms: ['stufe', 'stufen', 'level up']
  },
  {
    value: 'display',
    label: 'Anzeige',
    icon: 'mdi-animation-outline',
    stage: 2,
    synonyms: ['animation', 'darstellung', 'effekte']
  }
]

/**
 * Findet eine Kategorie anhand Wert/Label/Synonym.
 *
 * @param {string} query
 * @returns {Object|null}
 */
export function resolveValueCategory(query) {
  const needle = normalizeStorylineText(query)

  if (!needle) {
    return null
  }

  return STORYLINE_VALUE_CATEGORIES.find(category => (
    [category.value, category.label, ...(category.synonyms ?? [])]
      .map(term => normalizeStorylineText(term))
      .some(term => term === needle || term.includes(needle) || needle.includes(term))
  )) ?? null
}

const IMPACT_ORDER = ['low', 'medium', 'high']
const IMPACT_LABEL = {low: 'low', medium: 'middle', high: 'high'}

function rateFor(rates, impact) {
  if (impact === 'low') {
    return rates.pointsPerMinuteLow
  }

  return impact === 'high' ? rates.pointsPerMinuteHigh : rates.pointsPerMinute
}

function impactGroups() {
  const groups = {low: [], medium: [], high: []}

  for (const model of Object.values(ACTIVITY_MODELS)) {
    const impact = model.impact ?? (model.lowImpact ? 'low' : 'medium')

    groups[impact]?.push(model.label)
  }

  return groups
}

function settingsLines(rates, store) {
  return [
    `XP/min: <strong>${rates.pointsPerMinuteLow} · ${rates.pointsPerMinute} · ${rates.pointsPerMinuteHigh}</strong> (low · middle · high)`,
    `Mastery/min: <strong>${rates.masteryPerMinuteLow} · ${rates.masteryPerMinute} · ${rates.masteryPerMinuteHigh}</strong> (low · middle · high)`,
    `Mastery/Rep: <strong>${rates.pointsPerRep}</strong>`,
    `Anzeige: ${store.trackingAnimateIndividually === true ? 'einzeln' : 'gesammelt'} · Charakterpunkte ${store.trackCharacterPoints === false ? 'aus' : 'an'}`
  ]
}

function activityLines(rates) {
  const groups = impactGroups()

  return IMPACT_ORDER
    .filter(impact => groups[impact].length > 0)
    .map(impact => (
      `${groups[impact].join(', ')} → <strong>${rateFor(rates, impact)} XP/min</strong> (${IMPACT_LABEL[impact]})`
    ))
}

function workoutLine(rates) {
  return `Workout → <strong>${rates.masteryPerMinute} MP/min</strong> (durchschnitt) · Reps ${rates.pointsPerRep} MP · Video-Impact low/middle/high`
}

function knowledgeLine(rates) {
  return `Wissen/Video → <strong>${rates.pointsPerMinute} XP/min</strong> (durchschnitt)`
}

function questLine(rates) {
  const questXp = Object.keys(QUEST_DIFFICULTY_MINUTES)
    .map(difficulty => (
      Math.round(QUEST_DIFFICULTY_MINUTES[difficulty] * rates.pointsPerMinute)
    ))
    .join('/')

  return `Quests → Dauer × ${rates.pointsPerMinute} XP: <strong>${questXp}</strong> (sehr leicht … sehr schwer)`
}

function formulaLines(rates) {
  return [
    ...activityLines(rates),
    workoutLine(rates),
    knowledgeLine(rates),
    questLine(rates)
  ]
}

function sleepLine() {
  const sleepStore = useStoreSleep()
  const entries = Array.isArray(sleepStore.entries) ? sleepStore.entries.length : 0
  const sessions = Array.isArray(sleepStore.sessions) ? sleepStore.sessions.length : 0
  const last = sleepStore.lastEntry
  const state = sleepStore.isSleeping && last
    ? `schläft seit ${new Date(last.at).toLocaleTimeString('de-DE', {hour: '2-digit', minute: '2-digit'})}`
    : 'wach'

  return `Sleep: <strong>${entries}</strong> Einträge · <strong>${sessions}</strong> Sessions · ${state}`
}

function systemLines(store) {
  const style = store.levelNamingStyle === 'gaming' ? 'Gaming' : 'Dreyfus'
  const labels = getLevelLabels(store.levelNamingStyle)

  return [
    sleepLine(),
    `Level (${style}): ${labels.join(' → ')}`,
    `Mastery-Anzeige: ${store.masteryDisplayMode === 'levels' ? '5 Stufen' : 'Balken'}`
  ]
}

function list(lines) {
  return `<ul>${lines.map(line => `<li>${line}</li>`).join('')}</ul>`
}

/**
 * Baut den kompakten HTML-Bericht.
 *
 * @param {string} [filter]
 * @returns {string|null}
 */
export function buildValuesHtml(filter = '') {
  const store = useSkillTreeSettingsStore()
  const rates = getTrackingRates()
  const category = resolveValueCategory(filter)

  if (filter && !category) {
    return null
  }

  const wanted = category?.value ?? ''
  const blocks = []

  if (!wanted) {
    blocks.push(`<p><strong>Deine Einstellungen</strong></p>${list(settingsLines(rates, store))}`)
    blocks.push(`<p><strong>Formeln</strong></p>${list(formulaLines(rates))}`)
    blocks.push(`<p><strong>Systeme</strong></p>${list(systemLines(store))}`)

    return `<p><strong>Werte</strong></p>${blocks.join('')}` +
      '<p><em>Einzelne Bereiche: <code>value: xp</code>, <code>value: mp</code>, <code>value: sleep</code> …</em></p>'
  }

  if (wanted === 'xp') {
    blocks.push(
      `<p><strong>Deine XP</strong></p>${list([
        settingsLines(rates, store)[0],
        knowledgeLine(rates)
      ])}`,
      `<p><strong>Aktivitäten</strong></p>${list(activityLines(rates))}`
    )
  }

  if (wanted === 'mastery') {
    blocks.push(
      `<p><strong>Deine Mastery</strong></p>${list([
        settingsLines(rates, store)[1],
        settingsLines(rates, store)[2]
      ])}`,
      `<p><strong>Workout</strong></p>${list([workoutLine(rates)])}`
    )
  }

  if (wanted === 'activities') {
    blocks.push(`<p><strong>Aktivitäten</strong></p>${list(activityLines(rates))}`)
  }

  if (wanted === 'workout') {
    blocks.push(
      `<p><strong>Workout</strong></p>${list([
        `${rates.masteryPerMinute} Mastery/min (durchschnitt)`,
        `${rates.pointsPerRep} Mastery/Rep`
      ])}`
    )
  }

  if (wanted === 'quests') {
    blocks.push(`<p><strong>Quests</strong></p>${list([questLine(rates)])}`)
  }

  if (wanted === 'display') {
    blocks.push(`<p><strong>Anzeige</strong></p>${list([
      settingsLines(rates, store)[3],
      `Mastery: ${store.masteryDisplayMode === 'levels' ? '5 Stufen' : 'Balken'}`
    ])}`)
  }

  if (wanted === 'sleep') {
    blocks.push(`<p><strong>Sleep-System</strong></p>${list([
      sleepLine(),
      'sleep startet eine Session, wake beendet sie; nur Paare ≤ 24 h zählen.'
    ])}`)
  }

  if (wanted === 'level') {
    blocks.push(`<p><strong>Level</strong></p>${list([systemLines(store)[1]])}`)
  }

  if (wanted === 'systems') {
    blocks.push(`<p><strong>Systeme</strong></p>${list(systemLines(store))}`)
  }

  return `<p><strong>Werte</strong></p>${blocks.join('')}` +
    '<p><em>Alles: <code>values</code></em></p>'
}

/**
 * Kurze Liste der Kategorien für Fehlermeldungen/Vorschläge.
 *
 * @returns {string}
 */
export function valueCategoryList() {
  return STORYLINE_VALUE_CATEGORIES.map(category => category.value).join(', ')
}
