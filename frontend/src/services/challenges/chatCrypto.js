/**
 * -------------------------------------------------------------------------
 * Chat-Crypto (Demo-E2EE)
 *
 * ECDH P-256 + AES-GCM über die Web Crypto API.
 *
 * Multi-Device (A):
 * - Der private Schlüssel liegt als JWK im lokalen IndexedDB.
 * - Für andere Geräte wird er mit einer Nutzer-Passphrase
 *   (PBKDF2-SHA-256) und AES-GCM verschlüsselt als Backup gespeichert.
 * - Der Server sieht nur den Ciphertext, nie die Passphrase.
 *
 * Bewusste Demo-Grenzen:
 * - keine Forward Secrecy, kein Signal-Protokoll
 * - Passphrase vergessen = Backup nicht mehr entschlüsselbar
 * - der entsperrte Key liegt lokal in IndexedDB (XSS kann ihn lesen)
 * -------------------------------------------------------------------------
 */

const DB_NAME = 'hgc-chat-crypto'
const DB_VERSION = 1
const STORE_NAME = 'identities'
const ECDH_CURVE = 'P-256'
const ALGORITHM = 'ECDH-P256-AES-GCM'
const WRAP_ALGORITHM = 'PBKDF2-SHA256-AES-GCM'
const WRAP_ITERATIONS = 250000

const encoder = new TextEncoder()
const decoder = new TextDecoder()

let databasePromise = null
const identityCache = new Map()

function openDatabase() {
  if (databasePromise) {
    return databasePromise
  }

  databasePromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const database = request.result

      if (!database.objectStoreNames.contains(STORE_NAME)) {
        database.createObjectStore(STORE_NAME)
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })

  return databasePromise
}

async function readStoredIdentity(userId) {
  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    const request = database
      .transaction(STORE_NAME, 'readonly')
      .objectStore(STORE_NAME)
      .get(`identity:${userId}`)

    request.onsuccess = () => resolve(request.result ?? null)
    request.onerror = () => reject(request.error)
  })
}

async function writeStoredIdentity(userId, identity) {
  const database = await openDatabase()

  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE_NAME, 'readwrite')

    transaction.objectStore(STORE_NAME).put(
      identity,
      `identity:${userId}`
    )

    transaction.oncomplete = () => resolve()
    transaction.onerror = () => reject(transaction.error)
  })
}

async function generateIdentity() {
  // Kurzzeitig extrahierbar, damit öffentlicher und privater JWK für
  // das Passphrase-Backup exportiert werden können. Für den Alltag wird
  // der private Schlüssel nicht-extrahierbar neu importiert.
  const temporaryPair = await crypto.subtle.generateKey(
    {name: 'ECDH', namedCurve: ECDH_CURVE},
    true,
    ['deriveKey']
  )

  const publicJwk = await crypto.subtle.exportKey(
    'jwk',
    temporaryPair.publicKey
  )
  const privateJwk = await crypto.subtle.exportKey(
    'jwk',
    temporaryPair.privateKey
  )

  const privateKey = await crypto.subtle.importKey(
    'jwk',
    privateJwk,
    {name: 'ECDH', namedCurve: ECDH_CURVE},
    false,
    ['deriveKey']
  )

  return {
    privateKey,
    publicJwk,
    privateJwk
  }
}

/**
 * Wahr, wenn der lokale Datensatz den privaten JWK für ein Backup enthält.
 * Altbestände (vor dem Passphrase-Backup) haben nur den CryptoKey.
 *
 * @param {Object} identity Lokale Identität
 * @returns {boolean}
 */
export function hasPrivateJwk(identity) {
  return Boolean(
    identity?.privateJwk?.d &&
    identity.privateJwk.kty === 'EC' &&
    identity.privateJwk.crv === ECDH_CURVE
  )
}

async function cacheIdentity(userId, identity) {
  await writeStoredIdentity(userId, identity)
  identityCache.set(userId, Promise.resolve(identity))

  return identity
}

/**
 * Erzeugt bewusst ein NEUES Schlüsselpaar und ersetzt den lokalen
 * Datensatz. Wird nur benötigt, wenn ein Altbestand kein Backup
 * erzeugen kann (privater JWK fehlte).
 *
 * @param {string} userId Supabase-Auth-User-ID
 * @returns {Promise<Object>} Neue Identität
 */
export async function createChatIdentity(userId) {
  if (!userId) {
    throw new Error('Chat-Schlüssel benötigt eine angemeldete Sitzung.')
  }

  return cacheIdentity(userId, await generateIdentity())
}

/**
 * Speichert eine (z. B. aus dem Backup entsperrte) Identität lokal.
 */
export async function saveChatIdentity(userId, identity) {
  if (!userId) {
    throw new Error('Chat-Schlüssel benötigt eine angemeldete Sitzung.')
  }

  return cacheIdentity(userId, identity)
}

/**
 * Liefert das lokale Schlüsselpaar des Nutzers oder erzeugt es einmalig.
 *
 * @param {string} userId Supabase-Auth-User-ID
 * @returns {Promise<{privateKey: CryptoKey, publicJwk: Object}>}
 */
export async function ensureChatIdentity(userId) {
  if (!userId) {
    throw new Error('Chat-Schlüssel benötigt eine angemeldete Sitzung.')
  }

  if (identityCache.has(userId)) {
    return identityCache.get(userId)
  }

  const promise = (async () => {
    const stored = await readStoredIdentity(userId)

    if (stored?.privateKey && stored?.publicJwk) {
      return stored
    }

    const identity = await generateIdentity()

    await writeStoredIdentity(userId, identity)

    return identity
  })()

  identityCache.set(userId, promise)

  try {
    return await promise
  } catch (error) {
    identityCache.delete(userId)
    throw error
  }
}

export function publicKeyText(identity) {
  return JSON.stringify(identity.publicJwk)
}

function normalizePublicJwk(value) {
  if (!value) {
    return null
  }

  let jwk = value

  if (typeof jwk === 'string') {
    try {
      jwk = JSON.parse(jwk)
    } catch {
      return null
    }
  }

  if (
    jwk?.kty !== 'EC' ||
    jwk?.crv !== ECDH_CURVE ||
    !jwk.x ||
    !jwk.y
  ) {
    return null
  }

  return {
    kty: jwk.kty,
    crv: jwk.crv,
    x: jwk.x,
    y: jwk.y
  }
}

/**
 * Vergleicht zwei öffentliche EC-Schlüssel semantisch.
 * JSON-Reihenfolge und Zusatzfelder (ext, key_ops) dürfen abweichen.
 *
 * @param {Object|string} a JWK oder JSON-String
 * @param {Object|string} b JWK oder JSON-String
 * @returns {boolean} gleiche EC-Koordinaten
 */
export function publicKeyMatches(a, b) {
  const left = normalizePublicJwk(a)
  const right = normalizePublicJwk(b)

  return Boolean(
    left &&
    right &&
    left.kty === right.kty &&
    left.crv === right.crv &&
    left.x === right.x &&
    left.y === right.y
  )
}

/**
 * Öffentliche JWK-Felder aus einem privaten EC-JWK ableiten.
 */
export function publicJwkFromPrivateJwk(privateJwk) {
  return {
    kty: privateJwk.kty,
    crv: privateJwk.crv,
    x: privateJwk.x,
    y: privateJwk.y
  }
}

async function deriveWrapKey(
  passphrase,
  salt,
  usages,
  iterations = WRAP_ITERATIONS
) {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  )

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      hash: 'SHA-256',
      salt,
      iterations
    },
    baseKey,
    {name: 'AES-GCM', length: 256},
    false,
    usages
  )
}

/**
 * Verschlüsselt den privaten JWK mit der Nutzer-Passphrase.
 * Ergebnis ist der Server-Backup-Datensatz (Base64-Felder).
 *
 * @param {Object} privateJwk Privater EC-JWK
 * @param {string} passphrase Nutzer-Passphrase
 * @returns {Promise<Object>} Backup-Felder
 */
export async function wrapPrivateKey(privateJwk, passphrase) {
  if (!hasPrivateJwk({privateJwk})) {
    throw new Error('Für dieses Schlüsselpaar fehlt der private JWK.')
  }

  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const wrapKey = await deriveWrapKey(passphrase, salt, ['encrypt'])
  const encrypted = await crypto.subtle.encrypt(
    {name: 'AES-GCM', iv},
    wrapKey,
    encoder.encode(JSON.stringify(privateJwk))
  )

  return {
    wrappedPrivateKey: bytesToBase64(new Uint8Array(encrypted)),
    wrapSalt: bytesToBase64(salt),
    wrapIv: bytesToBase64(iv),
    wrapIterations: WRAP_ITERATIONS,
    wrapAlg: WRAP_ALGORITHM
  }
}

/**
 * Entsperrt den Backup-Datensatz mit der Passphrase.
 * Wirft bei falscher Passphrase (AES-GCM-Authentifizierung).
 *
 * @param {Object} backup Felder aus `get_my_chat_key_backup`
 * @param {string} passphrase Nutzer-Passphrase
 * @returns {Promise<Object>} Identität inkl. privateKey
 */
export async function unwrapPrivateKey(backup, passphrase) {
  if (!backup?.wrappedPrivateKey || !backup?.wrapSalt || !backup?.wrapIv) {
    throw new Error('Das Chat-Backup ist unvollständig.')
  }

  if (backup.wrapAlg && backup.wrapAlg !== WRAP_ALGORITHM) {
    throw new Error('Das Chat-Backup hat ein unbekanntes Format.')
  }

  const iterations = Number(backup.wrapIterations) || WRAP_ITERATIONS
  const wrapKey = await deriveWrapKey(
    passphrase,
    base64ToBytes(backup.wrapSalt),
    ['decrypt'],
    iterations
  )
  const decrypted = await crypto.subtle.decrypt(
    {name: 'AES-GCM', iv: base64ToBytes(backup.wrapIv)},
    wrapKey,
    base64ToBytes(backup.wrappedPrivateKey)
  )

  let privateJwk

  try {
    privateJwk = JSON.parse(decoder.decode(decrypted))
  } catch {
    throw new Error('Das Chat-Backup ist beschädigt.')
  }

  if (
    privateJwk?.kty !== 'EC' ||
    privateJwk?.crv !== ECDH_CURVE ||
    !privateJwk?.d
  ) {
    throw new Error('Das Chat-Backup enthält keinen gültigen Schlüssel.')
  }

  // Nur die EC-Felder übernehmen – keine key_ops/ext-Artefakte.
  const normalizedJwk = {
    kty: privateJwk.kty,
    crv: privateJwk.crv,
    x: privateJwk.x,
    y: privateJwk.y,
    d: privateJwk.d
  }

  const privateKey = await crypto.subtle.importKey(
    'jwk',
    normalizedJwk,
    {name: 'ECDH', namedCurve: ECDH_CURVE},
    false,
    ['deriveKey']
  )

  return {
    privateKey,
    privateJwk: normalizedJwk,
    publicJwk: publicJwkFromPrivateJwk(normalizedJwk)
  }
}

async function importFriendPublicKey(publicKeyTextValue) {
  let jwk

  try {
    jwk = JSON.parse(publicKeyTextValue)
  } catch {
    throw new Error('Der Chat-Schlüssel des Freundes ist ungültig.')
  }

  if (jwk?.kty !== 'EC' || jwk?.crv !== ECDH_CURVE) {
    throw new Error('Der Chat-Schlüssel des Freundes hat ein unbekanntes Format.')
  }

  // Nur die öffentlichen EC-Felder übernehmen – keine key_ops/ext-Artefakte.
  return crypto.subtle.importKey(
    'jwk',
    {
      kty: jwk.kty,
      crv: jwk.crv,
      x: jwk.x,
      y: jwk.y
    },
    {name: 'ECDH', namedCurve: ECDH_CURVE},
    false,
    []
  )
}

/**
 * Leitet aus dem eigenen privaten Schlüssel und dem öffentlichen Schlüssel
 * des Freundes einen AES-GCM-Schlüssel ab.
 */
export async function deriveChatKey(identity, friendPublicKeyText) {
  const friendPublicKey = await importFriendPublicKey(friendPublicKeyText)

  /*
   * Demo-Vereinfachung: ECDH-Schlüssel direkt als AES-GCM-Key nutzen.
   * Das passt zu den bereits gespeicherten Private-Key-Usages
   * (deriveKey). Eine HKDF-Stufe kann später ergänzt werden, benötigt
   * dann aber eine Key-Rotation bzw. Migration.
   */
  return crypto.subtle.deriveKey(
    {name: 'ECDH', public: friendPublicKey},
    identity.privateKey,
    {name: 'AES-GCM', length: 256},
    false,
    ['encrypt', 'decrypt']
  )
}

function bytesToBase64(bytes) {
  let binary = ''

  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }

  return btoa(binary)
}

function base64ToBytes(value) {
  const binary = atob(value)
  const bytes = new Uint8Array(binary.length)

  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index)
  }

  return bytes
}

/**
 * Verschlüsselt Klartext. Jede Nachricht bekommt einen frischen IV.
 */
export async function encryptChatText(aesKey, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const encrypted = await crypto.subtle.encrypt(
    {name: 'AES-GCM', iv},
    aesKey,
    encoder.encode(text)
  )

  return {
    ciphertext: bytesToBase64(new Uint8Array(encrypted)),
    iv: bytesToBase64(iv),
    alg: ALGORITHM
  }
}

export async function decryptChatText(aesKey, ciphertext, iv) {
  const decrypted = await crypto.subtle.decrypt(
    {name: 'AES-GCM', iv: base64ToBytes(iv)},
    aesKey,
    base64ToBytes(ciphertext)
  )

  return decoder.decode(decrypted)
}

export const CHAT_ENCRYPTION_ALGORITHM = ALGORITHM
