/**
 * -------------------------------------------------------------------------
 * Catalog Cache (IndexedDB)
 *
 * Beschreibung:
 * Dauerhafter Offline-Speicher für die nutrition Katalogdateien.
 *
 * WARUM NICHT localStorage?
 * Der volle Katalog ist ~12 MB. localStorage ist (a) meist auf 5–10 MB
 * begrenzt, (b) synchron und blockiert damit den Main-Thread beim
 * Lesen/Schreiben so großer Strings. IndexedDB ist asynchron und für
 * genau solche Datenmengen gebaut.
 *
 * WARUM NICHT DER SERVICE-WORKER-CACHE?
 * Workbox precacht per Default alle Dateien aus dist/ — aber nur bis
 * 2 MB pro Datei. Der Katalog fällt raus. Man könnte das Limit anheben,
 * dann läge der Katalog aber zusätzlich im SW-Cache und wir hätten
 * dieselben 12 MB doppelt auf dem Gerät (SW-Cache + IndexedDB).
 * Deshalb: `globIgnores` in quasar.config.js hält data/ aus dem
 * Precache fern, und dieser Service ist die EINZIGE Quelle für offline.
 *
 * ROLLE IM SYSTEM:
 * - KEIN Nutzerdatum. Der Katalog ist read-only Fremddaten und gehört
 *   weder ins Backup noch in den Sync (siehe fullBackupService /
 *   syncService nutzen absichtlich nur STORAGE_KEYS).
 * - KEIN Ersatz für den Netzwerkzugriff, sondern ein Beschleuniger:
 *   Ist IndexedDB nicht verfügbar (Safari privat, Quota-Fehler),
 *   funktioniert alles normal weiter über fetch().
 *
 * Wird verwendet von:
 * - services/nutrition/nutritionCatalogService.js
 * -------------------------------------------------------------------------
 */

const DB_NAME = 'hgc-nutrition-cache'
const DB_VERSION = 1
const STORE_NAME = 'files'

/**
 * Öffnet die Datenbank. Wird gecacht: ein Promise für die gesamte
 * Sitzung, damit nicht bei jedem Zugriff neu geöffnet wird.
 *
 * @returns {Promise<IDBDatabase|null>} null = IndexedDB nicht nutzbar
 */
let dbPromise = null

function openDatabase() {
  if (dbPromise !== null) {
    return dbPromise
  }

  dbPromise = new Promise(resolve => {
    // Feature-Test: Safari im privaten Modus stellt indexedDB bereit,
    // das Öffnen schlägt aber fehl. Deshalb der try/catch.
    if (typeof indexedDB === 'undefined' || indexedDB === null) {
      resolve(null)

      return
    }

    let request

    try {
      request = indexedDB.open(DB_NAME, DB_VERSION)
    } catch (error) {
      console.warn('Katalog-Cache (IndexedDB) nicht verfügbar:', error)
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

      // Wird die Verbindung von außen geschlossen (Tab-Wechsel,
      // Version-Wechsel), beim nächsten Aufruf neu öffnen.
      db.onclose = () => {
        dbPromise = null
      }

      resolve(db)
    }

    request.onerror = () => {
      console.warn(
        'Katalog-Cache (IndexedDB) konnte nicht geöffnet werden:',
        request.error
      )
      resolve(null)
    }

    request.onblocked = () => {
      // Ein anderer Tab hält eine ältere Version – Cache einfach
      // überspringen, die App läuft über fetch weiter.
      resolve(null)
    }
  })

  return dbPromise
}

/**
 * Führt eine Transaktion aus und liefert das Ergebnis.
 * Fehler werden zu null – der Cache darf die App nie stören.
 *
 * @param {'readonly'|'readwrite'} mode
 * @param {(store: IDBObjectStore) => IDBRequest} operation
 * @returns {Promise<*>} Ergebnis oder null bei jedem Fehler
 */
async function run(mode, operation) {
  const db = await openDatabase()

  if (db === null) {
    return null
  }

  return await new Promise(resolve => {
    let request

    try {
      const transaction = db.transaction(STORE_NAME, mode)
      request = operation(transaction.objectStore(STORE_NAME))
    } catch (error) {
      console.warn('Katalog-Cache-Zugriff fehlgeschlagen:', error)
      resolve(null)

      return
    }

    request.onsuccess = () => resolve(request.result)

    request.onerror = () => {
      console.warn('Katalog-Cache-Zugriff fehlgeschlagen:', request.error)
      resolve(null)
    }

    // Bei readwrite kann der Fehler auch auf der Transaktion landen
    // (z.B. QuotaExceededError beim Commit).
    request.transaction.onabort = () => {
      console.warn(
        'Katalog-Cache-Schreibvorgang abgebrochen (Speicher voll?):',
        request.transaction.error
      )
      resolve(null)
    }
  })
}

/**
 * Liest einen zwischengespeicherten Wert.
 *
 * @param {string} key z.B. 'catalog' oder 'index'
 * @returns {Promise<*|null>} Wert oder null (nicht vorhanden / kein Cache)
 */
export async function readCache(key) {
  const entry = await run('readonly', store => store.get(key))

  return entry ?? null
}

/**
 * Schreibt einen Wert in den Cache. Fehler (kein IndexedDB, Speicher
 * voll) werden geschluckt: der Cache ist optional.
 *
 * @param {string} key z.B. 'catalog' oder 'index'
 * @param {*} value Geparste Daten (wird strukturiert geklont)
 * @returns {Promise<boolean>} true = gespeichert
 */
export async function writeCache(key, value) {
  const result = await run(
    'readwrite',
    store => store.put(value, key)
  )

  // put() liefert den Key zurück; null bedeutet "nicht geschrieben".
  return result !== null
}

/**
 * Entfernt einen einzelnen Cache-Eintrag (z. B. den alten Monolithen
 * `catalog` nach der Shard-Umstellung). Fehler werden wie beim Rest des
 * Caches geschluckt.
 *
 * @param {string} key
 * @returns {Promise<boolean>} true = gelöscht
 */
export async function removeCache(key) {
  const result = await run('readwrite', store => store.delete(key))

  // delete() liefert undefined; null ist der Fehler-/Kein-DB-Fall.
  return result !== null
}

/**
 * Leert den kompletten Katalog-Cache – für künftige
 * "Daten neu laden"-Funktionen.
 *
 * @returns {Promise<boolean>} true = geleert
 */
export async function clearCache() {
  const result = await run('readwrite', store => store.clear())

  return result !== null
}

/**
 * Prüft grob, ob im Browser genug Platz für den Katalog ist.
 * Nur eine Vorwarnung – das eigentliche Schreiben entscheidet.
 *
 * @param {number} bytes Benötigte Bytes
 * @returns {Promise<boolean>} true = genug Platz oder nicht prüfbar
 */
export async function hasSpaceFor(bytes) {
  if (!navigator.storage?.estimate) {
    // Kein Schätzwert verfügbar → Schreiben einfach versuchen.
    return true
  }

  try {
    const {quota = 0, usage = 0} = await navigator.storage.estimate()

    if (quota === 0) {
      return true
    }

    return quota - usage > bytes
  } catch {
    return true
  }
}

export const catalogCache = {
  readCache,
  writeCache,
  removeCache,
  clearCache,
  hasSpaceFor
}
