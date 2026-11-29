/**
 * -------------------------------------------------------------------------
 * Vault-Unlock (Re-Unlock-Dialog)
 *
 * Wird gerufen, wenn ein Sync-Lauf auf den gesperrten Daten-Tresor trifft
 * (z. B. nach Ablauf des 12-h-Caches bei weiterhin gültiger Session).
 *
 * Der Nutzer gibt **sein Login-Passwort** ein (keinen separaten Schlüssel);
 * daraus wird der Master lokal neu abgeleitet. Danach läuft der angefragte
 * Sync einmal automatisch nach.
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'

import {supabase} from '@/services/supabase'
import {unlockWithPassword} from '@/services/crypto/dataVault'

const unlockOpen = ref(false)

let pendingRetry = null

/**
 * Öffnet den Dialog. Mehrfache Aufrufe während eines Sync-Laufs ändern den
 * Retry nicht.
 *
 * @param {Function} [retry] wird nach erfolgreichem Entsperren ausgeführt
 */
export function requestVaultUnlock(retry) {
  if (unlockOpen.value) {
    return
  }

  unlockOpen.value = true
  pendingRetry = typeof retry === 'function' ? retry : null
}

export function closeVaultUnlock() {
  unlockOpen.value = false
  pendingRetry = null
}

/**
 * Leitet den Master aus dem Login-Passwort ab und wiederholt den Sync.
 *
 * @param {string} password Login-Passwort (kein extra Schlüssel)
 * @returns {Promise<boolean>} true = entsperrt
 */
export async function submitVaultUnlock(password) {
  const value = String(password || '')

  if (!value) {
    return false
  }

  const {data} = await supabase.auth.getUser()
  const user = data?.user

  if (!user) {
    return false
  }

  const unlocked = await unlockWithPassword(user.id, value)

  if (!unlocked) {
    return false
  }

  unlockOpen.value = false

  const retry = pendingRetry

  pendingRetry = null

  if (retry) {
    await retry().catch(() => {})
  }

  return true
}

export function useVaultUnlock() {
  return {unlockOpen}
}
