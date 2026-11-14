/**
 * -------------------------------------------------------------------------
 * Challenge API Service
 *
 * Beschreibung:
 * Kapselt alle Supabase-Aufrufe für geteilte Herausforderungen.
 * Die Identität wird serverseitig aus auth.uid() gelesen – es wird keine
 * User-ID des Teilnehmers vom Client übergeben.
 * -------------------------------------------------------------------------
 */

import {supabase} from '@/services/supabase'
import {toFriendlyMessage} from '@/services/supabaseErrors'

// region HELPERS

/**
 * Ruft eine Supabase-RPC auf und wirft bei Fehlern einen lesbaren Error.
 *
 * @param {string} name Funktionsname
 * @param {Object} [args] Parameter
 * @returns {Promise<*>} Rückgabewert
 */
async function callRpc(name, args = {}) {
  const {data, error} = await supabase.rpc(name, args)

  if (error) {
    const friendly = new Error(toFriendlyMessage(error))

    friendly.cause = error

    throw friendly
  }

  return data
}

// endregion HELPERS


// region CHALLENGES

/**
 * Alle Herausforderungen des aktuellen Users inkl. Teilnehmer und Einträge.
 *
 * @returns {Promise<Array>} Cloud-Challenges
 */
export async function getChallenges() {
  const data = await callRpc('challenge_overview')

  return Array.isArray(data) ? data : []
}

/**
 * Neue Herausforderung an einen Freund senden.
 *
 * @param {Object} payload Challenge-Konfiguration
 * @returns {Promise<{id: string, status: string}>}
 */
export async function createChallenge(payload) {
  return callRpc('challenge_create_multi', {
    p_friend_ids: payload.friendIds,
    p_type: payload.type,
    p_mode: payload.mode,
    p_rule: payload.rule,
    p_metric: payload.metric,
    p_aggregation: payload.aggregation,
    p_title: payload.title,
    p_description: payload.description,
    p_unit: payload.unit,
    p_target_value: payload.targetValue ?? null,
    p_time_window_seconds: payload.timeWindowSeconds ?? null,
    p_ends_at: payload.endsAt ?? null,
    p_config: payload.config ?? {}
  })
}

/**
 * Einladung annehmen oder ablehnen.
 *
 * @param {string} challengeId Challenge-ID
 * @param {boolean} accept true = annehmen
 * @returns {Promise<{id: string, status: string}>}
 */
export async function respondToChallenge(challengeId, accept) {
  return callRpc('challenge_respond', {
    p_challenge_id: challengeId,
    p_accept: accept
  })
}

/**
 * Eigenen Wert eintragen.
 *
 * @param {string} challengeId Challenge-ID
 * @param {number} amount Wert
 * @param {string} note Notiz
 * @param {string} clientId Idempotenz-ID
 * @param {string|null} [periodKey] Datum für Check-ins
 * @returns {Promise<Object>} Eintrag
 */
export async function addChallengeEntry(
  challengeId,
  amount,
  note,
  clientId,
  periodKey = null
) {
  return callRpc('challenge_add_entry', {
    p_challenge_id: challengeId,
    p_amount: amount,
    p_note: note,
    p_client_id: clientId,
    p_period_key: periodKey
  })
}

/**
 * Eigenen Eintrag löschen (Soft-Delete).
 *
 * @param {string} entryId Eintrags-ID
 * @returns {Promise<boolean>} true = gelöscht
 */
export async function deleteChallengeEntry(entryId) {
  return callRpc('challenge_delete_entry', {
    p_entry_id: entryId
  })
}

/**
 * Challenge beenden.
 *
 * @param {string} challengeId Challenge-ID
 * @returns {Promise<{id: string, status: string}>}
 */
export async function finishChallenge(challengeId) {
  return callRpc('challenge_finish', {
    p_challenge_id: challengeId
  })
}

/**
 * Beendete Challenge wieder öffnen.
 *
 * @param {string} challengeId Challenge-ID
 * @returns {Promise<{id: string, status: string}>}
 */
export async function reopenChallenge(challengeId) {
  return callRpc('challenge_reopen', {
    p_challenge_id: challengeId
  })
}

/**
 * Challenge löschen. Serverseitig nur Owner und nicht im Status "active".
 *
 * @param {string} challengeId Challenge-ID
 * @returns {Promise<boolean>} true = gelöscht
 */
export async function deleteChallenge(challengeId) {
  return callRpc('challenge_delete', {
    p_challenge_id: challengeId
  })
}

// endregion CHALLENGES
