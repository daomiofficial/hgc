/**
 * -------------------------------------------------------------------------
 * KDF-Bausteine (globaler Krypto-Kern)
 *
 * Beschreibung:
 * Schlüssel-Ableitung aus Passwörtern (PBKDF2) und aus bereits
 * hochentropischem Material (HKDF). Genutzt vom Daten-Tresor
 * (`dataVault.js`); der Freund-Chat nutzt dieselbe PBKDF2-Mechanik
 * über `deriveWrapKey` (bytetreu kompatible Parameter).
 *
 * bewusst keine eigenen Geheimnisse – nur Funktionen.
 * -------------------------------------------------------------------------
 */

const encoder = new TextEncoder()

export const VAULT_ITERATIONS = 250000

/**
 * PBKDF2-SHA-256 → 256 Bit Rohmaterial (AES-Master).
 *
 * @param {string} password Nutzer-Passwort
 * @param {Uint8Array} salt Geräte-/Nutzer-Salt
 * @param {number} iterations
 * @returns {Promise<Uint8Array>} 32 Bytes
 */
export async function pbkdf2Bits(password, salt, iterations = VAULT_ITERATIONS) {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  const bits = await crypto.subtle.deriveBits(
    {name: 'PBKDF2', hash: 'SHA-256', salt, iterations},
    baseKey,
    256
  )

  return new Uint8Array(bits)
}

/**
 * PBKDF2 → fertiger AES-GCM-Key (Wrap/Unwrap wie im Chat).
 *
 * @param {string} passphrase
 * @param {Uint8Array} salt
 * @param {string[]} usages
 * @param {number} iterations
 * @returns {Promise<CryptoKey>}
 */
export async function deriveWrapKey(
  passphrase,
  salt,
  usages,
  iterations = VAULT_ITERATIONS
) {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  )

  return crypto.subtle.deriveKey(
    {name: 'PBKDF2', hash: 'SHA-256', salt, iterations},
    baseKey,
    {name: 'AES-GCM', length: 256},
    false,
    usages
  )
}

/**
 * HKDF-SHA-256 aus Master-Rohmaterial → AES-GCM-Key (Domain-Trennung
 * pro Store;info trennt den Verwendungszweck).
 *
 * @param {Uint8Array} masterBits 32 Bytes Master-Material
 * @param {string} info Kontext-String, z. B. 'hgc-sync:v1:<storeKey>'
 * @returns {Promise<CryptoKey>} nicht extrahierbarer AES-GCM-Key
 */
export async function hkdfAesKey(masterBits, info) {
  const baseKey = await crypto.subtle.importKey(
    'raw',
    masterBits,
    'HKDF',
    false,
    ['deriveKey']
  )

  return crypto.subtle.deriveKey(
    {
      name: 'HKDF',
      hash: 'SHA-256',
      salt: new Uint8Array(0),
      info: encoder.encode(info)
    },
    baseKey,
    {name: 'AES-GCM', length: 256},
    false,
    ['encrypt', 'decrypt']
  )
}
