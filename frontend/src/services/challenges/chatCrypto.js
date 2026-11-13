/**
 * -------------------------------------------------------------------------
 * Chat-Crypto (Demo-E2EE)
 *
 * ECDH P-256 + HKDF-SHA-256 + AES-GCM über die Web Crypto API.
 *
 * Bewusste Demo-Grenzen:
 * - ein Schlüsselpaar pro Nutzer und Browser (IndexedDB)
 * - keine Forward Secrecy, kein Signal-Protokoll
 * - geht der Browser-Speicher verloren, sind alte Nachrichten nicht mehr
 *   entschlüsselbar
 * -------------------------------------------------------------------------
 */

const DB_NAME = 'hgc-chat-crypto'
const DB_VERSION = 1
const STORE_NAME = 'identities'
const ECDH_CURVE = 'P-256'
const ALGORITHM = 'ECDH-P256-AES-GCM'
const HKDF_SALT = 'hgc-chat-v1'
const HKDF_INFO = 'chat-message-aes-gcm'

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
  // Kurzzeitig extrahierbar, damit der öffentliche Schlüssel exportiert
  // werden kann. Der private Schlüssel wird danach nicht-extrahierbar
  // neu importiert und nur so gespeichert.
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
    publicJwk
  }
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

  const sharedBits = await crypto.subtle.deriveBits(
    {name: 'ECDH', public: friendPublicKey},
    identity.privateKey,
    256
  )

  const hkdfKey = await crypto.subtle.importKey(
    'raw',
    sharedBits,
    'HKDF',
    false,
    ['deriveKey']
  )

  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: encoder.encode(HKDF_SALT),
      info: encoder.encode(HKDF_INFO)
    },
    hkdfKey,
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
