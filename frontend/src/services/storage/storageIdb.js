/**
 * -------------------------------------------------------------------------
 * Storage IndexedDB Backend (Auslagerung großer Store-Envelopes)
 *
 * localStorage ist auf wenige MB pro Origin begrenzt und synchron. Große
 * Stores (z. B. `hgc-music` mit >10.000 Titeln) sprengen diese Grenze.
 * Diese kleine, optionale Ablage speichert den rohen Envelope-String unter
 * demselben Storage-Key in IndexedDB; `storageService` nutzt sie transparent
 * für große/überlaufende Werte. Kein Nutzerdatum geht verloren: fällt
 * IndexedDB aus, bleibt der localStorage-Pfad samt Fehler verantwortlich.
 * -------------------------------------------------------------------------
 */

const DB_NAME = 'hgc-local-storage'
const DB_VERSION = 1
const STORE_NAME = 'entries'

let dbPromise = null

function openDatabase() {
  if (dbPromise !== null) {
    return dbPromise
  }

  dbPromise = new Promise(resolve => {
    if (typeof indexedDB === 'undefined' || indexedDB === null) {
      resolve(null)
      return
    }

    let request

    try {
      request = indexedDB.open(DB_NAME, DB_VERSION)
    } catch (error) {
      console.warn('Storage-IndexedDB nicht verfügbar:', error)
      resolve(null)
      return
    }

    request.onupgradeneeded = () => {
      const db = request.result

      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME)
      }
    }

    request.onsuccess = () => {
      const db = request.result

      db.onclose = () => {
        dbPromise = null
      }

      db.onversionchange = () => {
        try {
          db.close()
        } catch {
          // ignorieren
        }

        dbPromise = null
      }

      resolve(db)
    }

    request.onerror = () => {
      console.warn(
        'Storage-IndexedDB konnte nicht geöffnet werden:',
        request.error
      )
      dbPromise = null
      resolve(null)
    }

    request.onblocked = () => {
      // Anderer Tab blockiert das Upgrade: IDB bleibt optional.
      resolve(null)
    }
  })

  return dbPromise
}

/**
 * Liest einen rohen Envelope-String. Fehler/unbekannte Keys → null.
 * @param {string} key
 * @returns {Promise<string|null>}
 */
export async function readIdbItem(key) {
  const db = await openDatabase()

  if (db === null) {
    return null
  }

  return await new Promise(resolve => {
    try {
      const transaction = db.transaction(STORE_NAME, 'readonly')
      const request = transaction.objectStore(STORE_NAME).get(key)

      request.onsuccess = () => {
        resolve(typeof request.result === 'string' ? request.result : null)
      }

      request.onerror = () => resolve(null)
      transaction.onabort = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

/**
 * Schreibt einen rohen Envelope-String. true nur nach bestätigtem Commit.
 * @param {string} key
 * @param {string} raw
 * @returns {Promise<boolean>}
 */
export async function writeIdbItem(key, raw) {
  const db = await openDatabase()

  if (db === null) {
    return false
  }

  return await new Promise(resolve => {
    try {
      const transaction = db.transaction(STORE_NAME, 'readwrite')
      let settled = false

      const finish = value => {
        if (settled) {
          return
        }

        settled = true
        resolve(value)
      }

      transaction.oncomplete = () => finish(true)
      transaction.onerror = () => finish(false)
      transaction.onabort = () => finish(false)

      transaction.objectStore(STORE_NAME).put(raw, key)
    } catch {
      resolve(false)
    }
  })
}

/**
 * Entfernt einen Eintrag. Fehler werden geschluckt (Aufräumbest effort).
 * @param {string} key
 * @returns {Promise<boolean>}
 */
export async function deleteIdbItem(key) {
  const db = await openDatabase()

  if (db === null) {
    return false
  }

  return await new Promise(resolve => {
    try {
      const transaction = db.transaction(STORE_NAME, 'readwrite')
      let settled = false

      const finish = value => {
        if (settled) {
          return
        }

        settled = true
        resolve(value)
      }

      transaction.oncomplete = () => finish(true)
      transaction.onerror = () => finish(false)
      transaction.onabort = () => finish(false)

      transaction.objectStore(STORE_NAME).delete(key)
    } catch {
      resolve(false)
    }
  })
}
