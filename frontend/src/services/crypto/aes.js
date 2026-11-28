/**
 * -------------------------------------------------------------------------
 * AES-GCM-Bausteine (globaler Krypto-Kern)
 *
 * Beschreibung:
 * Ein-/Ausschalten von AES-GCM-256 plus Base64-Helfer. GCM authentifiziert:
 * falscher Schlüssel oder verbogene Bytes werfen – der Tresor nutzt das als
 * „Passwort falsch"-Erkennung, ohne das Passwort selbst zu prüfen.
 * -------------------------------------------------------------------------
 */

const encoder = new TextEncoder()
const decoder = new TextDecoder()

export function bytesToBase64(bytes) {
  let binary = ''

  for (const byte of bytes) {
    binary += String.fromCharCode(byte)
  }

  return btoa(binary)
}

export function base64ToBytes(b64) {
  const binary = atob(b64)
  const bytes = new Uint8Array(binary.length)

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }

  return bytes
}

/**
 * @param {CryptoKey} key AES-GCM-Key
 * @param {Uint8Array} bytes Klartext-Bytes
 * @param {Uint8Array} iv 12 Bytes
 * @returns {Promise<Uint8Array>} Cipher-Bytes
 */
export async function aesGcmEncrypt(key, bytes, iv) {
  const buffer = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, bytes)

  return new Uint8Array(buffer)
}

/**
 * Wirft bei falschem Schlüssel oder manipuliertem Ciphertext.
 *
 * @param {CryptoKey} key AES-GCM-Key
 * @param {Uint8Array} iv 12 Bytes
 * @param {Uint8Array} cipherBytes
 * @returns {Promise<Uint8Array>} Klartext-Bytes
 */
export async function aesGcmDecrypt(key, iv, cipherBytes) {
  const buffer = await crypto.subtle.decrypt(
    {name: 'AES-GCM', iv},
    key,
    cipherBytes
  )

  return new Uint8Array(buffer)
}

export function utf8Bytes(text) {
  return encoder.encode(text)
}

export function utf8Text(bytes) {
  return decoder.decode(bytes)
}
