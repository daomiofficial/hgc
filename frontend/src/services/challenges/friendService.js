/**
 * -------------------------------------------------------------------------
 * Friend Service
 *
 * Beschreibung:
 * Kapselt alle Supabase-Aufrufe für Profile und Freundschaften.
 * Die Identität wird serverseitig aus auth.uid() gelesen – hier wird
 * niemals eine User-ID an die RPCs übergeben.
 *
 * Die Schreibpfade sind bewusst RPCs (Security Definer), damit
 * Freundschaftsregeln nicht an der UI hängen.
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


// region PROFILE

/**
 * Eigenes Profil.
 *
 * @returns {Promise<Object|null>} Profil oder null
 */
export async function getMyProfile() {
  return callRpc('my_profile')
}

/**
 * Anzeigename speichern.
 *
 * @param {string} displayName Neuer Name
 * @returns {Promise<Object>} Aktualisiertes Profil
 */
export async function saveMyProfile(displayName) {
  return callRpc('update_my_profile', {
    p_display_name: displayName
  })
}

/**
 * Neuen Freundescode erzeugen.
 *
 * @returns {Promise<string>} Neuer Code
 */
export async function regenerateFriendCode() {
  return callRpc('regenerate_friend_code')
}

/**
 * Profilbild am Cloud-Profil veröffentlichen (Data-URL).
 * Leerer String entfernt das Bild.
 *
 * @param {string} avatar Data-URL oder ''
 * @returns {Promise<void>}
 */
export async function publishProfileAvatar(avatar) {
  return callRpc('publish_profile_avatar', {
    p_avatar: avatar || ''
  })
}

/**
 * Öffentliche Primärfarbe am Cloud-Profil veröffentlichen.
 * Leerer String entfernt die Farbe; der Server prüft #rrggbb.
 *
 * @param {string} color Hex-Farbe oder ''
 * @returns {Promise<void>}
 */
export async function publishProfilePrimaryColor(color) {
  return callRpc('publish_profile_primary_color', {
    p_color: color || ''
  })
}

// endregion PROFILE


// region FRIENDS

/**
 * Freunde, eingehende und ausgehende Anfragen.
 *
 * @returns {Promise<{friends: Array, incoming: Array, outgoing: Array}>}
 */
export async function getFriendOverview() {
  const data = await callRpc('friend_overview')

  return {
    friends: data?.friends ?? [],
    incoming: data?.incoming ?? [],
    outgoing: data?.outgoing ?? []
  }
}

/**
 * Freundschaftsanfrage über einen Freundescode senden.
 *
 * @param {string} code Freundescode
 * @returns {Promise<Object>} {status, friendshipId?}
 */
export async function sendFriendRequest(code) {
  return callRpc('send_friend_request', {
    p_code: code
  })
}

/**
 * Eingehende Anfrage annehmen oder ablehnen.
 *
 * @param {string} friendshipId ID der Freundschaft
 * @param {boolean} accept true = annehmen
 * @returns {Promise<Object>} {status, friendshipId}
 */
export async function respondToFriendRequest(friendshipId, accept) {
  return callRpc('respond_friend_request', {
    p_friendship_id: friendshipId,
    p_accept: accept
  })
}

/**
 * Freund entfernen oder eigene offene Anfrage zurückziehen.
 *
 * @param {string} friendshipId ID der Freundschaft
 * @returns {Promise<boolean>} true = gelöscht
 */
export async function removeFriend(friendshipId) {
  return callRpc('remove_friend', {
    p_friendship_id: friendshipId
  })
}

// endregion FRIENDS
