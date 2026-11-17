/**
 * -------------------------------------------------------------------------
 * App Logger
 *
 * Beschreibung:
 * Kleiner, serviceübergreifender Logger. Der Share-Service ist der erste
 * Nutzer; Sync, Chat, Skilltree usw. können denselben Weg später nutzen.
 *
 * Regeln:
 * - Logging darf nie den eigentlichen Ablauf stören (kein Throw).
 * - Keine Secrets, Nachrichteninhalte, E-Mails oder Tokens im Kontext.
 * - Nur relevante Fehler und wenige Produkt-Events (info) senden.
 *
 * Gegenstück: `public.app_logs` + RPC `log_app_event`
 * (supabase/migrations/20261117_share_links.sql).
 * -------------------------------------------------------------------------
 */

import {supabase} from '@/services/supabase'

const MAX_CONTEXT_BYTES = 8000

/**
 * Entfernt undefined-Werte und begrenzt den Kontext, damit ein einzelner
 * Log-Eintrag nicht unbegrenzt wächst. Zirkuläre Strukturen werden durch
 * JSON.stringify abgefangen.
 *
 * @param {Object|null|undefined} context
 * @returns {Object}
 */
function normalizeContext(context) {
  if (!context || typeof context !== 'object') {
    return {}
  }

  try {
    const compact = JSON.parse(JSON.stringify(context))

    if (JSON.stringify(compact).length > MAX_CONTEXT_BYTES) {
      return {truncated: true}
    }

    return compact
  } catch (error) {
    console.warn('[appLogger] Kontext konnte nicht serialisiert werden:', error)

    return {serializationFailed: true}
  }
}

/**
 * Schreibt einen Log-Eintrag, ohne den Aufrufer mit Fehlern zu belasten.
 *
 * @param {'error'|'warn'|'info'} level
 * @param {string} source Modul, z. B. `share`, `sync`, `chat`
 * @param {string} event Kurzer Ereignisname
 * @param {Object} [context] Zusatzdaten ohne personenbezogene Inhalte
 * @returns {Promise<void>}
 */
async function writeLog(level, source, event, context) {
  try {
    const {error} = await supabase.rpc('log_app_event', {
      p_source: source,
      p_level: level,
      p_event: event,
      p_context: normalizeContext(context)
    })

    if (error) {
      console.warn('[appLogger] Server-Log fehlgeschlagen:', error.message)
    }
  } catch (error) {
    console.warn('[appLogger] Server-Log nicht erreichbar:', error)
  }
}

/**
 * Fehler protokollieren. Zusätzlich landen Fehler in der Konsole, damit
 * die Entwicklung ohne Supabase-Verbindung nicht blind ist.
 *
 * @param {string} source
 * @param {string} event
 * @param {Object} [context]
 * @returns {Promise<void>}
 */
export function logError(source, event, context) {
  console.error(`[${source}] ${event}`, context ?? '')

  return writeLog('error', source, event, context)
}

/**
 * Warnung protokollieren.
 *
 * @param {string} source
 * @param {string} event
 * @param {Object} [context]
 * @returns {Promise<void>}
 */
export function logWarn(source, event, context) {
  console.warn(`[${source}] ${event}`, context ?? '')

  return writeLog('warn', source, event, context)
}

/**
 * Wichtiges Produkt-Event protokollieren (sparsam verwenden).
 *
 * @param {string} source
 * @param {string} event
 * @param {Object} [context]
 * @returns {Promise<void>}
 */
export function logEvent(source, event, context) {
  return writeLog('info', source, event, context)
}

export const appLogger = {
  logError,
  logWarn,
  logEvent
}
