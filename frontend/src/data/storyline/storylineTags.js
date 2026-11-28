/**
 * -------------------------------------------------------------------------
 * Storyline-Tags (Kategorie-Filter)
 *
 * Beginnt die Eingabe mit einem Tag (z. B. „movement"), zeigt die
 * Vorschlagsliste nur die Befehle dieses Tags. Der Tag selbst wird beim
 * Absenden ignoriert – ausgeführt wird der Befehl dahinter
 * („movement walk 30 min" → Walk buchen).
 * -------------------------------------------------------------------------
 */

import {normalizeStorylineText} from '@/data/storyline/storylineIntents'

/**
 * @typedef {Object} StorylineTag
 * @property {string} value
 * @property {string} label
 * @property {string} icon
 * @property {string} description
 * @property {string[]} synonyms
 * @property {string[]} commands Intent-/Aktivitäts-/Subbefehl-Schlüssel
 * @property {Array<Object>} [extras] Zusätzliche feste Befehle
 */

/** @type {StorylineTag[]} */
export const STORYLINE_TAGS = [
  {
    value: 'movement',
    label: 'Movement',
    icon: 'mdi-run',
    description: 'Bewegung, Tracking & Training',
    synonyms: ['move', 'bewegung', 'activity'],
    commands: ['walk', 'cycle', 'jog', 'sprint', 'driving', 'train', 'workout']
  },
  {
    value: 'tasks',
    label: 'Tasks',
    icon: 'mdi-checkbox-marked-circle-auto-outline',
    description: 'Aufgaben, Journal & Auswertung',
    synonyms: ['task', 'todo', 'aufgaben'],
    commands: ['task', 'journal', 'stats', 'questline']
  },
  {
    value: 'release',
    label: 'Release',
    icon: 'mdi-leaf',
    description: 'Loslassen, Musik & Videos',
    synonyms: ['loslassen', 'entspannen'],
    commands: ['release', 'video', 'music']
  },
  {
    value: 'food',
    label: 'Food',
    icon: 'mdi-food-apple',
    description: 'Ernährung & Rezepte',
    synonyms: ['essen', 'nutrition', 'ernährung', 'ernaehrung'],
    commands: ['food'],
    extras: [
      {
        insert: 'skilltree: Rezepte',
        label: 'Skilltree: Rezepte',
        icon: 'mdi-file-tree',
        description: 'Rezepte-Tree öffnen'
      }
    ]
  },
  {
    value: 'day',
    label: 'Day',
    icon: 'mdi-weather-sunset',
    description: 'Tagesstart, Tagesende & Todos',
    synonyms: ['tagesablauf', 'tagesstart'],
    commands: ['wake', 'sleep', 'task']
  },
  {
    value: 'social',
    label: 'Social',
    icon: 'mdi-account-group-outline',
    description: 'Freunde, Profil & Challenges',
    synonyms: ['community', 'sozial'],
    commands: ['friends', 'profile', 'challenges', 'social', 'shares']
  }
]

const TAG_LOOKUP = new Map()

for (const tag of STORYLINE_TAGS) {
  for (const term of [tag.value, tag.label, ...(tag.synonyms ?? [])]) {
    const key = normalizeStorylineText(term)

    if (key) {
      TAG_LOOKUP.set(key, tag)
    }
  }
}

// Umkehrung: Befehlsschlüssel → Tags (für Badges in der Befehlsliste).
const TAGS_BY_COMMAND = new Map()

for (const tag of STORYLINE_TAGS) {
  for (const command of tag.commands ?? []) {
    const key = String(command || '').trim()

    if (!key) {
      continue
    }

    if (!TAGS_BY_COMMAND.has(key)) {
      TAGS_BY_COMMAND.set(key, [])
    }

    TAGS_BY_COMMAND.get(key).push(tag)
  }
}

/**
 * Tags eines Befehls (für die Badges in der Befehlsliste).
 *
 * @param {string} command Befehlswert (Intent, Aktivität oder Subbefehl-Prefix)
 * @returns {Array<Object>}
 */
export function storylineTagsForCommand(command) {
  return TAGS_BY_COMMAND.get(String(command || '').trim()) ?? []
}

/**
 * Erkennt ein Tag als erstes Wort.
 *
 * @param {string} raw
 * @returns {{tag: StorylineTag, rest: string}|null}
 */
export function parseStorylineTagPrefix(raw) {
  const value = String(raw || '').trim()

  if (!value) {
    return null
  }

  const match = value.match(/^([^\s:]+)(?:\s+([\s\S]*))?$/)

  if (!match) {
    return null
  }

  const tag = TAG_LOOKUP.get(normalizeStorylineText(match[1]))

  if (!tag) {
    return null
  }

  return {tag, rest: String(match[2] || '').trim()}
}
