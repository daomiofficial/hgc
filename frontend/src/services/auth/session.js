/**
 * -------------------------------------------------------------------------
 * Supabase Session
 *
 * Beschreibung:
 * Kleiner gemeinsamer Helfer für die lokale Session (kein Netzwerk-Aufruf).
 * Wird von Freunde- und Challenge-Services/Stores genutzt.
 * -------------------------------------------------------------------------
 */

import {supabase} from '@/services/supabase'

/**
 * @returns {Promise<{userId: string, email: string}|null>} Session-Info
 */
export async function getSessionInfo() {
  const {data, error} = await supabase.auth.getSession()

  if (error) {
    return null
  }

  const session = data?.session

  if (!session?.user) {
    return null
  }

  return {
    userId: session.user.id,
    email: session.user.email ?? ''
  }
}
