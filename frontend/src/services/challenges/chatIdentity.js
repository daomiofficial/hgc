/**
 * -------------------------------------------------------------------------
 * Chat-Identity (Multi-Device, Variante A)
 *
 * Beschreibung:
 * Ein Schlüsselpaar pro Nutzer, nicht pro Gerät. Der private Schlüssel
 * wird mit einer Nutzer-Passphrase verschlüsselt in Supabase abgelegt.
 * Ein neues Gerät lädt das Backup und entsperrt es einmalig mit der
 * Passphrase; danach liegt der Key lokal in IndexedDB.
 *
 * Der Server sieht nur Ciphertext + Salt + IV – nie die Passphrase und
 * nie den privaten Schlüssel im Klartext.
 * -------------------------------------------------------------------------
 */

import {
  getMyChatKeyBackup,
  publishChatKey,
  publishChatKeyBackup
} from '@/services/challenges/chatApi'
import {
  createChatIdentity,
  ensureChatIdentity,
  hasPrivateJwk,
  publicKeyMatches,
  publicKeyText,
  saveChatIdentity,
  unwrapPrivateKey,
  wrapPrivateKey
} from '@/services/challenges/chatCrypto'

export const PASSPHRASE_CANCELLED = 'passphrase_cancelled'
export const PASSPHRASE_INVALID = 'passphrase_invalid'
export const BACKUP_MISMATCH = 'backup_mismatch'

const UNLOCK_ATTEMPTS = 5

function createChatError(code, message) {
  const error = new Error(message)
  error.code = code

  return error
}

/**
 * Liest das eigene Backup. Fehlt die RPC (Migration noch nicht
 * eingespielt), bleibt der Chat ohne Backup nutzbar.
 */
async function readBackup() {
  try {
    return await getMyChatKeyBackup()
  } catch (error) {
    console.warn('Chat-Backup konnte nicht gelesen werden:', error)
    return null
  }
}

/**
 * Liefert die nutzbare Chat-Identität und richtet bei Bedarf das
 * Passphrase-Backup ein bzw. entsperrt es auf einem neuen Gerät.
 *
 * @param {string} userId Supabase-Auth-User-ID
 * @param {(context: {mode: string, error?: string}) => Promise<string|null>} requestPassphrase
 * @returns {Promise<Object>} Identität mit privateKey
 */
export async function prepareChatIdentity(userId, requestPassphrase) {
  const identity = await ensureChatIdentity(userId)
  const backup = await readBackup()

  // ---------------------------------------------------------------------
  // Noch kein Backup: optional einrichten (einmalig pro Nutzer).
  // ---------------------------------------------------------------------
  if (!backup) {
    if (typeof requestPassphrase !== 'function') {
      return identity
    }

    const passphrase = await requestPassphrase({mode: 'setup'})

    if (!passphrase) {
      return identity
    }

    // Altbestände haben keinen privaten JWK und können nicht gesichert
    // werden. Dafür einmalig rotieren (alte Nachrichten bleiben alt).
    const target = hasPrivateJwk(identity)
      ? identity
      : await createChatIdentity(userId)
    const wrapped = await wrapPrivateKey(target.privateJwk, passphrase)

    await publishChatKey(publicKeyText(target))
    await publishChatKeyBackup({
      ...wrapped,
      publicKey: publicKeyText(target)
    })

    return target
  }

  // ---------------------------------------------------------------------
  // Dieses Gerät hat bereits den passenden Schlüssel.
  // ---------------------------------------------------------------------
  if (publicKeyMatches(backup.backupPublicKey, identity.publicJwk)) {
    return identity
  }

  // ---------------------------------------------------------------------
  // Neues/anderes Gerät: Backup mit Passphrase entsperren.
  // ---------------------------------------------------------------------
  if (typeof requestPassphrase !== 'function') {
    throw createChatError(
      PASSPHRASE_CANCELLED,
      'Chat ist gesperrt. Bitte zuerst den Chat öffnen.'
    )
  }

  let unlocked = null

  for (let attempt = 0; attempt < UNLOCK_ATTEMPTS && !unlocked; attempt++) {
    const passphrase = await requestPassphrase({
      mode: 'unlock',
      error: attempt > 0 ? 'Passphrase falsch. Bitte erneut versuchen.' : ''
    })

    if (!passphrase) {
      throw createChatError(
        PASSPHRASE_CANCELLED,
        'Chat ist gesperrt. Die Passphrase wurde nicht eingegeben.'
      )
    }

    try {
      unlocked = await unwrapPrivateKey(backup, passphrase)
    } catch {
      unlocked = null
    }
  }

  if (!unlocked) {
    throw createChatError(
      PASSPHRASE_INVALID,
      'Die Passphrase ist falsch.'
    )
  }

  if (
    backup.backupPublicKey &&
    !publicKeyMatches(backup.backupPublicKey, unlocked.publicJwk)
  ) {
    throw createChatError(
      BACKUP_MISMATCH,
      'Das Chat-Backup passt nicht zum gespeicherten Schlüssel.'
    )
  }

  const saved = await saveChatIdentity(userId, unlocked)

  // Der öffentliche Schlüssel kann von einem anderen Gerät überschrieben
  // worden sein – nach dem Entsperren wieder auf den richtigen setzen.
  await publishChatKey(publicKeyText(saved))

  return saved
}
