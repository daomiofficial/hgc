/**
 * Admin-Zugriff (Layer 1–3): Supabase-Session + `is_admin` + gemeinsames
 * Admin-Passwort. Die eigentliche Autorisierung bleibt in der Datenbank
 * (admin_users + RLS); hier nur die UI-Prüfung.
 */

import {supabase} from '@/services/supabase'
import {getSessionEmail} from '@/services/sync/syncService'

/**
 * @returns {Promise<{signedIn: boolean, email: string, isAdmin: boolean, error: string}>}
 */
export async function getAdminAccessStatus() {
  const email = (await getSessionEmail()) ?? ''

  if (!email) {
    return {signedIn: false, email: '', isAdmin: false, error: ''}
  }

  try {
    const {data, error} = await supabase.rpc('is_admin')

    if (error) {
      throw error
    }

    return {
      signedIn: true,
      email,
      isAdmin: data === true,
      error: ''
    }
  } catch (error) {
    console.error('Admin-Status konnte nicht geladen werden', error)

    return {
      signedIn: true,
      email,
      isAdmin: false,
      error: 'admin_unavailable'
    }
  }
}

/**
 * Prüft das gemeinsame Admin-Passwort über die SECURITY-DEFINER-RPC.
 *
 * @param {string} password
 * @returns {Promise<{ok: boolean, reason: string}>}
 */
export async function verifyAdminPassword(password) {
  const {data, error} = await supabase.rpc('verify_admin_password', {
    p_password: password
  })

  if (error) {
    throw error
  }

  return data ?? {ok: false, reason: 'unknown'}
}
