/**
 * -------------------------------------------------------------------------
 * Storyline-Subbefehle
 *
 * Eingaben der Form `präfix: argument` öffnen direkt ein Ziel innerhalb
 * einer Seite – z. B. `skilltree: strength`, `skill: push-ups` oder
 * `workout: push day`.
 *
 * Die Erkennung ist bewusst rein textlich (kein Store-Zugriff); die
 * Auflösung von Tree/Skill/Template passiert in der Storyline-Page, weil
 * dort die Stores leben.
 * -------------------------------------------------------------------------
 */

import {normalizeStorylineText} from '@/data/storyline/storylineIntents'

// Präfix (normalisiert) → Zieltyp. Deutsche/englische Schreibweisen teilen
// sich denselben Typ.
const SUBCOMMAND_PREFIXES = {
  skilltree: 'skilltree',
  skilltrees: 'skilltree',
  'skill tree': 'skilltree',
  'skill trees': 'skilltree',
  skillbaum: 'skilltree',
  tree: 'skilltree',
  skill: 'skill',
  skills: 'skill',
  value: 'value',
  values: 'value',
  workout: 'workout',
  training: 'workout',
  'work out': 'workout',
  template: 'workout'
}

/**
 * Zerlegt `präfix: argument` in Typ und Suchtext – auch bei noch leerem
 * Argument (wird für die Live-Vorschläge beim Tippen gebraucht).
 *
 * @param {string} raw Roheingabe aus dem Chat-Feld
 * @returns {{type: 'skilltree'|'skill'|'workout', query: string}|null}
 */
export function parseStorylineSubcommandDraft(raw) {
  const value = String(raw || '').trim()

  if (!value.includes(':')) {
    return null
  }

  const match = value.match(/^([^:]+):\s*(.*)$/)

  if (!match) {
    return null
  }

  const type = SUBCOMMAND_PREFIXES[normalizeStorylineText(match[1])]

  if (!type) {
    return null
  }

  return {type, query: String(match[2] || '').trim()}
}

/**
 * Zerlegt `präfix: argument` in Typ und Suchtext.
 *
 * @param {string} raw Roheingabe aus dem Chat-Feld
 * @returns {{type: 'skilltree'|'skill'|'workout', query: string}|null}
 */
export function parseStorylineSubcommand(raw) {
  const draft = parseStorylineSubcommandDraft(raw)

  if (!draft || !draft.query) {
    return null
  }

  return draft
}
