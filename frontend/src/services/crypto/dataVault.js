/**
 * -------------------------------------------------------------------------
 * Daten-Tresor (globaler E2EE-Dienst, Stufe „Sync-Kanal")
 *
 * Beschreibung:
 * Ein Master-Schlüssel pro Konto, abgeleitet aus dem Login-Passwort
 * (PBKDF2-SHA-256, 250k Iterationen, deterministischer Salt aus der
 * User-ID). Jedes Gerät mit demselben Passwort leitet denselben
 * Schlüssel ab – es liegt kein Schlüsselmaterial auf dem Server.
 *
 * Pro Store wird per HKDF ein eigener AES-GCM-Schlüssel abgeleitet
 * (Domain-Trennung: ein kompromittierter Store-Key löst die anderen
 * nicht auf). `syncService` versiegelt damit die Sync-Payloads – der
 * Server sieht nur Ciphertext. Lokal bleibt alles Klartext (kein
 * Unlock-Zwang bei jedem Start; Gerätezugriff = Datenzugriff war
 * bereits vorher der akzeptierte Modellfall, SECURITY.md).
 *
 * Grenzen (bewusst, Phase 1):
 * - Passwortänderung ⇒ alter Cloud-Bestand ist nicht mehr lesbar.
 *   Der Reset-/Rotate-Flow ist als TODO dokumentiert.
 * - Bestehende Sessions (Login vor diesem Feature) bleiben gesperrt,
 *   bis der Nutzer sich einmal neu anmeldet.
 * -------------------------------------------------------------------------
 */

import {pbkdf2Bits, hkdfAesKey, VAULT_ITERATIONS} from '@/services/crypto/kdf'
import {
  aesGcmEncrypt,
  aesGcmDecrypt,
  bytesToBase64,
  base64ToBytes,
  utf8Bytes,
  utf8Text
} from '@/services/crypto/aes'

const DB_NAME = 'hgc-data-crypto'
const DB_VERSION = 1
const STORE_NAME = 'vault'
const SEAL_VERSION = 'v1'
const MEM_TTL_MS = 12 * 60 * 60 * 1000

let masterBits = null
let masterUserId = null
let masterAt = 0
let restoreTried = false

function openDb() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

async function idbPut(value) {
  const db = await openDb()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')

    tx.objectStore(STORE_NAME).put(value, 'master')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

async function idbGet() {
  const db = await openDb()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly')
    const request = tx.objectStore(STORE_NAME).get('master')

    request.onsuccess = () => resolve(request.result ?? null)
    request.onerror = () => reject(request.error)
  })
}

async function idbClear() {
  const db = await openDb()

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')

    tx.objectStore(STORE_NAME).delete('master')
    tx.oncomplete = () => resolve()
    tx.onerror = () => reject(tx.error)
  })
}

/** Deterministischer, Nutzer-gebundener Salt (nicht geheim, nur eindeutig). */
function vaultSalt(userId) {
  return utf8Bytes(`hgc-vault-salt:${SEAL_VERSION}:${userId}`)
}

function forgetMemory() {
  masterBits = null
  masterUserId = null
  masterAt = 0
}

/**
 * Leitet den Master aus dem Login-Passwort ab und merkt ihn fürs
 * Session-Fenster. Schlägt WebCrypto fehl (unsichere Herkunft), bleibt
 * der Tresor zu und der Sync verhält sich wie vorher.
 *
 * @param {string} userId Supabase-Auth-ID
 * @param {string} password Klartext-Passwort aus dem Login
 */
export async function unlockWithPassword(userId, password) {
  if (!userId || !password || !globalThis.crypto?.subtle) {
    return false
  }

  try {
    const bits = await pbkdf2Bits(password, vaultSalt(userId), VAULT_ITERATIONS)

    masterBits = bits
    masterUserId = userId
    masterAt = Date.now()

    await idbPut({
      userId,
      bits: Array.from(bits),
      iterations: VAULT_ITERATIONS,
      savedAt: masterAt
    })
    restoreTried = true

    return true
  } catch (error) {
    console.warn('[Vault] Master konnte nicht abgeleitet werden:', error)
    return false
  }
}

/**
 * Holt einen gecachten Master zurück (Reload ohne erneute Eingabe).
 *
 * @param {string} userId Aktuelle Auth-ID (Abgleich gegen Cache)
 * @returns {Promise<boolean>} true = Tresor entsperrt
 */
export async function restoreForUser(userId) {
  if (masterBits && masterUserId === userId) {
    return true
  }

  try {
    const cached = await idbGet()

    if (
      cached?.userId &&
      cached.userId === userId &&
      Array.isArray(cached.bits) &&
      Date.now() - (cached.savedAt ?? 0) < MEM_TTL_MS
    ) {
      masterBits = Uint8Array.from(cached.bits)
      masterUserId = cached.userId
      masterAt = Date.now()

      return true
    }
  } catch (error) {
    console.warn('[Vault] Cache konnte nicht gelesen werden:', error)
  }

  return false
}

/** Schlüssel aus dem Gedächtnis und aus dem lokalen Cache entfernen. */
export async function lockVault() {
  forgetMemory()
  restoreTried = false

  try {
    await idbClear()
  } catch (error) {
    console.warn('[Vault] Cache konnte nicht geleert werden:', error)
  }
}

/**
 * @returns {boolean} true, wenn ein Master für Versiegelungen bereitsteht
 */
export function isVaultUnlocked() {
  return Boolean(masterBits)
}

/**
 * Erkennt den „Tresor gesperrt"-Fehler (z. B. für den Re-Unlock-Dialog).
 *
 * @param {*} error
 * @returns {boolean}
 */
export function isVaultLockedError(error) {
  return /Daten-Tresor ist gesperrt/.test(String(error?.message ?? ''))
}

/**
 * Prüft, ob ein Server-Payload vom Tresor versiegelt ist.
 *
 * @param {*} payload
 * @returns {boolean}
 */
export function isSealedPayload(payload) {
  return Boolean(
    payload &&
    typeof payload === 'object' &&
    payload.enc === SEAL_VERSION &&
    typeof payload.ct === 'string' &&
    typeof payload.iv === 'string'
  )
}

async function deriveStoreKey(storeName) {
  return hkdfAesKey(masterBits, `hgc-sync:${SEAL_VERSION}:${storeName}`)
}

/**
 * Versiegelt einen Sync-Payload ({schemaVersion, data}) für den Store.
 *
 * @param {string} storeKey STORAGE_KEY des Stores
 * @param {Object} payload Klartext-Payload
 * @returns {Promise<Object>} {enc, alg, iv, ct}
 */
export async function sealSyncPayload(storeKey, payload) {
  if (!isVaultUnlocked()) {
    throw new Error('Daten-Tresor ist gesperrt – bitte neu anmelden.')
  }

  const key = await deriveStoreKey(storeKey)
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = await aesGcmEncrypt(key, utf8Bytes(JSON.stringify(payload)), iv)

  return {
    enc: SEAL_VERSION,
    alg: 'AES-GCM',
    iv: bytesToBase64(iv),
    ct: bytesToBase64(ct)
  }
}

/**
 * Öffnet einen versiegelten Payload; wirft bei falschem Schlüssel
 * (AES-GCM-Authentifikation) oder beschädigtem Format.
 *
 * @param {string} storeKey STORAGE_KEY des Stores
 * @param {Object} sealed Payload aus `hgc_sync_docs`
 * @returns {Promise<Object>} Klartext-Payload
 */
export async function openSyncPayload(storeKey, sealed) {
  if (!isVaultUnlocked()) {
    throw new Error('Daten-Tresor ist gesperrt – bitte neu anmelden.')
  }

  if (!isSealedPayload(sealed)) {
    throw new Error('Payload ist nicht vom Tresor versiegelt.')
  }

  const key = await deriveStoreKey(storeKey)
  const plain = await aesGcmDecrypt(
    key,
    base64ToBytes(sealed.iv),
    base64ToBytes(sealed.ct)
  )

  return JSON.parse(utf8Text(plain))
}

/**
 * Einmaliger Restore-Versuch pro App-Lebenszeit (Lazy, z. B. vor
 * einem Sync-Lauf). Danach cached.
 *
 * @param {string} userId aktuelle Auth-ID
 * @returns {Promise<boolean>}
 */
export async function ensureVaultRestored(userId) {
  if (masterBits && masterUserId === userId) {
    return true
  }

  if (restoreTried) {
    return Boolean(masterBits && masterUserId === userId)
  }

  restoreTried = true

  return restoreForUser(userId)
}
