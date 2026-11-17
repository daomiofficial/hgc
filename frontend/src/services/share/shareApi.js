/**
 * -------------------------------------------------------------------------
 * Share API
 *
 * Beschreibung:
 * Dünner Supabase-RPC-Wrapper für das zentrale Share-System.
 * Fachlogik (Sanitize, Größencheck, Gast-Speicher) liegt in
 * `shareService.js`; die Kind-Importer in `@/data/share/shareKinds`.
 *
 * Konzept: `./README - Share.md`
 * Tabellen/RPCs: `supabase/migrations/20261117_share_links.sql`
 * -------------------------------------------------------------------------
 */

import {supabase} from '@/services/supabase'
import {toFriendlyMessage} from '@/services/supabaseErrors'

/**
 * Fehler mit stabilem Share-Code. Die UI kann damit gezielt reagieren
 * (z. B. 256-KB-Meldung statt allgemeinem Fehler).
 */
export class ShareError extends Error {
  constructor(code, message, details = {}) {
    super(message)

    this.name = 'ShareError'
    this.code = code

    Object.assign(this, details)
  }
}

/**
 * Zieht den Share-Code aus einer PostgREST-Fehlermeldung.
 *
 * @param {string} message
 * @returns {string} z. B. `share_not_found`
 */
function extractShareCode(message) {
  const match = String(message ?? '').match(/share_[a-z_]+/i)

  return match ? match[0].toLowerCase() : 'share_request_failed'
}

/**
 * RPC aufrufen und Fehler in `ShareError` übersetzen.
 *
 * @param {string} name
 * @param {Object} [args]
 * @returns {Promise<*>}
 */
async function callRpc(name, args = {}) {
  const {data, error} = await supabase.rpc(name, args)

  if (error) {
    const code = extractShareCode(error.message)
    const friendly = new ShareError(code, toFriendlyMessage(error), {
      cause: error
    })

    throw friendly
  }

  return data
}

/**
 * Eingeloggten, dauerhaften Share anlegen.
 *
 * @param {{
 *   kind: string,
 *   payload: Object,
 *   title: string,
 *   description?: string|null,
 *   payloadVersion?: number
 * }} input
 * @returns {Promise<Object>}
 */
export async function createShareLink(input) {
  return callRpc('create_share_link', {
    p_kind: input.kind,
    p_payload: input.payload,
    p_title: input.title,
    p_description: input.description ?? null,
    p_payload_version: input.payloadVersion ?? 1
  })
}

/**
 * Gast-Share ohne Login anlegen. Liefert einmalig den Manage-Token.
 *
 * @param {{
 *   kind: string,
 *   payload: Object,
 *   title: string,
 *   description?: string|null,
 *   payloadVersion?: number
 * }} input
 * @returns {Promise<Object>}
 */
export async function createGuestShareLink(input) {
  return callRpc('create_guest_share_link', {
    p_kind: input.kind,
    p_payload: input.payload,
    p_title: input.title,
    p_description: input.description ?? null,
    p_payload_version: input.payloadVersion ?? 1
  })
}

/**
 * Öffentliche Vorschau inkl. Payload lesen.
 *
 * @param {string} slug
 * @returns {Promise<Object>}
 */
export async function getSharedLink(slug) {
  return callRpc('get_shared_link', {p_slug: slug})
}

/**
 * Import-Zähler erhöhen. Fehler dürfen den Import nicht blockieren.
 *
 * @param {string} slug
 * @returns {Promise<Object>}
 */
export async function trackShareImport(slug) {
  return callRpc('track_share_import', {p_slug: slug})
}

/**
 * Link widerrufen. Owner über die Session, Gast über Manage-Token.
 *
 * @param {string} slug
 * @param {string|null} [manageToken]
 * @returns {Promise<Object>}
 */
export async function revokeShareLink(slug, manageToken = null) {
  return callRpc('revoke_share_link', {
    p_slug: slug,
    p_manage_token: manageToken
  })
}

/**
 * Link endgültig löschen (nur Owner).
 *
 * @param {string} slug
 * @returns {Promise<Object>}
 */
export async function deleteShareLink(slug) {
  return callRpc('delete_share_link', {p_slug: slug})
}

/**
 * Eigene, eingeloggte Links inkl. Status.
 *
 * @returns {Promise<Array>}
 */
export async function listMyShareLinks() {
  const data = await callRpc('list_my_share_links')

  return Array.isArray(data) ? data : []
}
