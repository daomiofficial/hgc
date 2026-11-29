/**
 * -------------------------------------------------------------------------
 * Storyline-Eingabe erkennen
 *
 * Eine Stelle, die entscheidet, ob eine Eingabe absendbar ist und welcher
 * Art sie ist. Genutzt von `canSend`, `handleInput`, `handleBlur` und
 * `sendMessage` in der Storyline – so können neue Prompt-Modelle (heute:
 * Walk, Tags, Subbefehle) an genau einem Ort ergänzt werden.
 *
 * Reihenfolge ist Absicht: Tags (Kategorie-Filter) außen vor, dann
 * strukturierte Modelle (mit Argumenten), dann der Intent-Katalog.
 * -------------------------------------------------------------------------
 */

import {parseActivityInput} from '@/services/activities/activityTracking'
import {parseStorylineSubcommand} from '@/services/input/storylineSubcommands'
import {parseSleepTimeInput} from '@/services/input/sleepInput'
import {resolveStorylineIntentExact} from '@/data/storyline/storylineIntents'
import {parseStorylineTagPrefix} from '@/data/storyline/storylineTags'

/**
 * @typedef {Object} StorylineInput
 * @property {'activity'|'intent'|'subcommand'|'sleep'|'tag'|'text'} kind Art der Eingabe
 * @property {Object} [activity] Ergebnis von `parseActivityInput`
 * @property {Object} [subcommand] Ergebnis von `parseStorylineSubcommand`
 * @property {Object} [sleepCommand] Ergebnis von `parseSleepTimeInput`
 * @property {Object} [intent] Eintrag aus `STORYLINE_INTENTS`
 * @property {Object} [tag] Eintrag aus `STORYLINE_TAGS` (nur Filter)
 * @property {string} [text] Freitext, wenn nichts anderes passt
 * @property {boolean} sendable true = darf abgeschickt werden
 */

/**
 * Kern-Erkennung ohne Tag-Behandlung.
 *
 * @param {string} raw
 * @returns {StorylineInput|null}
 */
function resolveStorylineCore(raw) {
  // Direkte Sleep-/Wach-Buchungen mit Uhrzeit (`sleep 22:30`, `wake 7:15`).
  const sleep = parseSleepTimeInput(raw)

  if (sleep) {
    return {kind: 'sleep', sleepCommand: sleep, sendable: true}
  }

  // Explizite Subbefehle (`skilltree: strength`) gewinnen: Der Doppelpunkt
  // ist eine bewusste Ansage, kein Fließtext.
  const subcommand = parseStorylineSubcommand(raw)

  if (subcommand) {
    return {kind: 'subcommand', subcommand, sendable: true}
  }

  const activity = parseActivityInput(raw)

  if (activity) {
    // „walk" allein wird erkannt (Autocomplete/Blur), ist aber nicht
    // absendbar – es fehlt Dauer oder Distanz.
    return {
      kind: 'activity',
      activity,
      sendable: activity.durationSeconds > 0 || activity.distanceKm > 0
    }
  }

  const intent = resolveStorylineIntentExact(raw)

  if (intent) {
    return {kind: 'intent', intent, sendable: true}
  }

  const text = String(raw || '').trim()

  return text
    ? {kind: 'text', text, sendable: true}
    : null
}

/**
 * Erkennt die Eingabeart. Ein führendes Tag (`movement …`) wird nur als
 * Filter behandelt; ausgeführt wird der Befehl dahinter. Ein Tag allein ist
 * nicht absendbar (außer das Wort ist selbst ein Befehl, z. B. `release`).
 *
 * @param {string} raw Roheingabe aus dem Chat-Feld
 * @returns {StorylineInput|null} null = leere Eingabe
 */
export function resolveStorylineInput(raw) {
  const value = String(raw || '').trim()

  if (!value) {
    return null
  }

  const tagged = parseStorylineTagPrefix(value)

  if (tagged) {
    if (tagged.rest) {
      const inner = resolveStorylineCore(tagged.rest)

      if (!inner) {
        return null
      }

      // Tag + Freitext ist kein Befehl: nicht absendbar, nur Filter.
      return inner.kind === 'text'
        ? {...inner, tag: tagged.tag, sendable: false}
        : {...inner, tag: tagged.tag}
    }

    const direct = resolveStorylineCore(value)

    // Einzelnes Tag, das gleichzeitig ein Befehl ist (`release`, `food`).
    if (direct && direct.kind !== 'text') {
      return direct
    }

    return {kind: 'tag', tag: tagged.tag, sendable: false}
  }

  return resolveStorylineCore(value)
}
