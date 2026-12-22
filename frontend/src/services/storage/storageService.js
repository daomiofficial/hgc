/**
 * -------------------------------------------------------------------------
 * Storage Service
 *
 * Beschreibung:
 * Zentraler Zugang zur lokalen Persistenz (Persistenz-Schicht A).
 *
 * Dieser Service ist die EINZIGE Stelle in der App, die localStorage
 * liest oder schreibt. Stores rufen ausschließlich storageService.load()
 * und storageService.save() auf.
 *
 * Beim Laden:
 * - rohen Wert lesen und parsen
 * - Schema-Version erkennen (detectSchemaVersion)
 * - bei Bedarf MigrationService ausführen
 * - erst NACH erfolgreicher Migration das Ergebnis persistieren
 * - bei Fehlern Originaldaten erhalten und keine Schreibvorgänge machen
 *
 * Beim Speichern:
 * - Envelope bauen: { schemaVersion, data, sync }
 * - sync-Metadaten (lastSyncedAt, lastSyncedRevision) aus einem
 *   vorhandenen Envelope übernehmen, updatedAt aktuallisieren
 * - optional mit syncPatch: Sync-Metadaten ZUSAMMEN mit den Daten
 *   in einem Schreibvorgang setzen (V0.4-Sync)
 *
 * Zusätzlich liest getSyncInfo() nur die Sync-Hülle – der
 * Sync-Service (V0.4) braucht "wann zuletzt, welcher Zählstand",
 * ohne die Store-Daten anzufassen.
 *
 * Die API ist bewusst async, auch wenn das localStorage-Backend
 * synchron ist. Dadurch kann später IndexedDB als Backend getauscht
 * werden, ohne die Stores erneut umzubauen.
 *
 * -------------------------------------------------------------------------
 */

import {STORAGE_KEYS} from './storageKeys'
import {
  CURRENT_SCHEMA_VERSION,
  detectSchemaVersion,
  migrate
} from '@/migration/migrationService'
import {deleteIdbItem, readIdbItem, writeIdbItem} from './storageIdb'

/**
 * Die Device-ID lebt bewusst AUSSERHALB der Key-Registry:
 * Sie ist keine Nutzerdaten-Dokument und darf weder in Backups
 * exportiert noch synchronisiert werden – sonst hätten zwei Geräte
 * dieselbe ID und spätere Konflikte wären nicht mehr zuordenbar.
 */
const DEVICE_ID_KEY = 'hgc-device-id'

let cachedDeviceId = null


// region DEVICE ID

/**
 * Liefert die stabile ID dieses Browsers/Geräts.
 * Wird einmalig generiert und danach wiederverwendet.
 *
 * Liegt in der Public API, weil Import-Migrationen (fullBackupService)
 * und später V0.4-Sync den Kontext deviceId brauchen.
 * WICHTIG: Die ID darf NIE in Backup-Dateien geschrieben werden.
 *
 * @returns {string} deviceId
 */
function getDeviceId() {
  if (cachedDeviceId !== null) {
    return cachedDeviceId
  }

  let deviceId = null

  try {
    deviceId = localStorage.getItem(DEVICE_ID_KEY)
  } catch (error) {
    console.error('Device-ID konnte nicht gelesen werden:', error)
  }

  if (!deviceId) {
    deviceId = crypto.randomUUID()

    try {
      localStorage.setItem(DEVICE_ID_KEY, deviceId)
    } catch (error) {
      console.error('Device-ID konnte nicht gespeichert werden:', error)
    }
  }

  cachedDeviceId = deviceId

  return deviceId
}

// endregion DEVICE ID


// region CHANGE LISTENERS (Auto-Sync, V0.5+)

/**
 * Liste der angemeldeten Zuhörer auf normale Speichervorgänge.
 * Der Auto-Sync hängt sich hier ein – die Stores selbst müssen
 * nichts vom Sync wissen.
 */
const changeListeners = new Set()

/**
 * Meldet einen Speichervorgang an alle Zuhörer. Fehler eines
 * Zuhörers dürfen das Speichern nie stören (reine Benachrichtigung).
 *
 * @param {string} key Der gespeicherte Storage-Key
 */
function notifyStoreChanged(key) {
  for (const listener of changeListeners) {
    try {
      listener(key)
    } catch (error) {
      console.error('Auto-Sync-Benachrichtigung fehlgeschlagen:', error)
    }
  }
}

/**
 * Meldet einen Zuhörer an: wird bei jedem normalen save() aufgerufen
 * (nicht bei Sync-internen Speichervorgängen). Der Auto-Sync nutzt
 * das als Netz 1 (Änderung → entprellter Sync).
 *
 * @param {(key: string) => void} listener Zuhörer
 * @returns {() => void} Abmelde-Funktion
 */
function onStoreChanged(listener) {
  changeListeners.add(listener)

  return () => {
    changeListeners.delete(listener)
  }
}

// endregion CHANGE LISTENERS


// region RAW ACCESS

// Ab dieser Größe wird ein Store direkt in IndexedDB statt localStorage
// gehalten (asynchron, kein ~5-MB-Limit; z. B. Musikbibliothek >10.000 Titel).
// Kleine Stores bleiben für schnellen Zugriff in localStorage.
const LOCAL_STORAGE_SOFT_LIMIT_CHARS = 250000

// Keys, die in dieser Sitzung bereits aus localStorage nach IndexedDB
// ausgelagert wurden. Danach wird direkt in IndexedDB geschrieben.
const idbBackedKeys = new Set()

// Serielle Schreibkette pro Storage-Key: save/remove/restoreRawSnapshot
// und die Migrations-Persistenz in load laufen je Key nacheinander in
// Aufrufreihenfolge. So kann kein älterer Save einen neueren überschreiben
// oder Sync-Metadaten aus einem veralteten Envelope übernehmen.
const keyWriteQueues = new Map()

function isQuotaError(error) {
  return error?.name === 'QuotaExceededError' ||
    error?.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error?.code === 22 ||
    error?.code === 1014
}

/**
 * Reiht einen Schreibvorgang in die Promise-Kette des Keys ein.
 * Fehler eines Vorgängers blockieren die Kette nicht; der Fehler des
 * eigenen Vorgangs wird an den Aufrufer weitergegeben.
 */
function enqueueKeyWrite(key, task) {
  const previous = keyWriteQueues.get(key) ?? Promise.resolve()
  const run = previous.then(() => task())
  const settled = run.catch(() => {})
  const tail = settled.then(() => {
    if (keyWriteQueues.get(key) === tail) {
      keyWriteQueues.delete(key)
    }
  })

  keyWriteQueues.set(key, tail)

  return run
}

/**
 * Entfernt einen IndexedDB-Eintrag und verifiziert das Ergebnis.
 * `deleteIdbItem` meldet nur bestätigte Commits als true; bei false wird
 * nachgelesen, damit kein alter Rest (z. B. aus einem anderen Tab) einen
 * neueren localStorage-Stand beim Lesen überschatten kann.
 */
async function clearIdbItemVerified(key) {
  const deleted = await deleteIdbItem(key)

  if (deleted) {
    return true
  }

  try {
    return (await readIdbItem(key)) === null
  } catch {
    return false
  }
}

async function readRaw(key) {
  const fromIdb = await readIdbItem(key)

  if (fromIdb !== null) {
    idbBackedKeys.add(key)
    return fromIdb
  }

  idbBackedKeys.delete(key)

  try {
    return localStorage.getItem(key)
  } catch (error) {
    console.error(`Daten unter "${key}" konnten nicht gelesen werden:`, error)
    return null
  }
}

async function writeRawString(key, raw) {
  const preferIdb = idbBackedKeys.has(key) ||
    raw.length >= LOCAL_STORAGE_SOFT_LIMIT_CHARS

  if (preferIdb) {
    const stored = await writeIdbItem(key, raw)

    if (stored) {
      idbBackedKeys.add(key)

      try {
        localStorage.removeItem(key)
      } catch {
        // Auslagerung ist auch mit altem localStorage-Rest gültig.
      }

      return
    }

    // IndexedDB nicht verfügbar: localStorage als letzter Versuch.
    // Vorher muss ein alter IDB-Rest weg sein, sonst würde er beim
    // nächsten Lesen (IDB zuerst) den frischen localStorage-Stand
    // überschatten.
    const cleared = await clearIdbItemVerified(key)

    if (!cleared) {
      const error = new Error(
        `Daten unter "${key}" konnten weder in IndexedDB geschrieben ` +
        'noch ein alter IndexedDB-Rest entfernt werden.'
      )
      console.error(error)
      throw error
    }

    try {
      localStorage.setItem(key, raw)
      idbBackedKeys.delete(key)
      return
    } catch (error) {
      console.error(
        `Daten unter "${key}" konnten nicht gespeichert werden ` +
        '(Speicher voll?):',
        error
      )
      throw error
    }
  }

  try {
    localStorage.setItem(key, raw)
  } catch (localError) {
    const stored = await writeIdbItem(key, raw)

    if (!stored) {
      console.error(
        `Daten unter "${key}" konnten nicht gespeichert werden ` +
        '(Speicher voll?):',
        localError
      )
      throw localError
    }

    try {
      localStorage.removeItem(key)
    } catch {
      // ignorieren
    }

    idbBackedKeys.add(key)

    if (!isQuotaError(localError)) {
      console.warn(
        `localStorage-Schreiben für "${key}" fehlgeschlagen; ` +
        'nach IndexedDB ausgelagert:',
        localError
      )
    }

    return
  }

  // localStorage ist geschrieben. Ein alter IDB-Rest (z. B. aus einem
  // anderen Tab oder einer früheren Sitzung) muss weg, weil readRaw IDB
  // zuerst liest und sonst der alte Stand gewinnen würde.
  const cleared = await clearIdbItemVerified(key)

  if (!cleared) {
    // Löschen fehlgeschlagen: aktuellen Stand nach IDB nachziehen, damit
    // beide Backends denselben Wert tragen; sonst klar fehlschlagen.
    const synced = await writeIdbItem(key, raw)

    if (!synced) {
      const error = new Error(
        `Daten unter "${key}" wurden in localStorage gespeichert, aber ` +
        'ein alter IndexedDB-Rest konnte weder entfernt noch ' +
        'überschrieben werden.'
      )
      console.error(error)
      throw error
    }

    idbBackedKeys.add(key)

    try {
      localStorage.removeItem(key)
    } catch {
      // IDB trägt den aktuellen Stand; Rest in localStorage ist unkritisch.
    }

    return
  }

  idbBackedKeys.delete(key)
}

async function writeRaw(key, value) {
  await writeRawString(key, JSON.stringify(value))
}

/**
 * Entfernt beide Backends. Reihenfolge: localStorage zuerst, dann IDB
 * verifiziert löschen. Schlägt das IDB-Löschen fehl, wird klar geworfen –
 * sonst würde der alte IDB-Eintrag beim nächsten Lesen wieder auftauchen.
 */
async function removeKeyInternal(key) {
  let localError = null

  try {
    localStorage.removeItem(key)
  } catch (error) {
    localError = error
    console.error(
      `Daten unter "${key}" konnten nicht entfernt werden:`,
      error
    )
  }

  const cleared = await clearIdbItemVerified(key)
  idbBackedKeys.delete(key)

  if (!cleared) {
    const error = new Error(
      `Daten unter "${key}" konnten nicht aus IndexedDB entfernt werden; ` +
      'ein alter Stand würde sonst wieder auftauchen.'
    )
    console.error(error)
    throw error
  }

  if (localError) {
    throw localError
  }
}

// endregion RAW ACCESS


// region HELPERS

/**
 * Wirft einen klaren Fehler bei Tippfehlern im Storage-Key.
 * Ohne Registry-Prüfung würde ein falscher Key stillschweigend EINEN
 * NEUEN Speicherbereich anlegen – die alten Daten lägen brach unter
 * dem alten Key und wären für die App unsichtbar.
 */
function assertKnownKey(key) {
  if (!Object.values(STORAGE_KEYS).includes(key)) {
    throw new Error(
      `Unbekannter Storage-Key "${key}". ` +
      'Bitte in services/storage/storageKeys.js registrieren.'
    )
  }
}

/**
 * Best effort: Daten zurückgeben, auch wenn die Version unbekannt
 * ist oder eine Migration fehlschlägt. So bleibt die App nutzbar,
 * ohne die Originaldaten anzutasten.
 */
function getDataBestEffort(value) {
  if (
    value !== null &&
    typeof value === 'object' &&
    'data' in value
  ) {
    return value.data
  }

  return value
}

/**
 * Liest die Sync-Metadaten eines vorhandenen Envelopes,
 * damit sie beim Speichern nicht verloren gehen.
 */
async function readExistingSyncInfo(key) {
  const raw = await readRaw(key)

  if (raw === null) {
    return null
  }

  try {
    const parsed = JSON.parse(raw)

    if (
      detectSchemaVersion(parsed) >= 1 &&
      parsed.sync !== null &&
      typeof parsed.sync === 'object'
    ) {
      return parsed.sync
    }
  } catch {
    // Kaputtes JSON wird beim Speichern ohnehin überschrieben.
  }

  return null
}

// endregion HELPERS


// region PUBLIC API

/**
 * Lädt die Daten für einen Storage-Key.
 *
 * @param {string} key Eintrag aus STORAGE_KEYS
 * @returns {Promise<*>} Der Datenstand (data) oder null, wenn nichts
 *   gespeichert ist oder die Daten nicht gelesen werden konnten.
 */
async function load(key) {
  assertKnownKey(key)

  const raw = await readRaw(key)

  if (raw === null) {
    return null
  }

  let parsed

  try {
    parsed = JSON.parse(raw)
  } catch (error) {
    console.error(
      `Gespeicherte Daten unter "${key}" enthalten kein gültiges JSON:`,
      error
    )
    return null
  }

  const storedVersion = detectSchemaVersion(parsed)

  // Altdaten → Migration ausführen
  if (storedVersion < CURRENT_SCHEMA_VERSION) {
    let migrated

    try {
      migrated = migrate(parsed, {
        deviceId: getDeviceId(),
        now: Date.now(),
        key
      })
    } catch (error) {
      console.error(
        `Migration der Daten unter "${key}" ist fehlgeschlagen. ` +
        'Die Originaldaten bleiben unverändert:',
        error
      )

      return getDataBestEffort(parsed)
    }

    // Erst nach erfolgreicher Migration persistieren.
    // Schlägt das Speichern fehl, bleiben die Originaldaten im
    // Storage und die migrierten Daten gelten zumindest für
    // diese Sitzung. Persistenz läuft in der Key-Queue; hat ein
    // inzwischen gelaufener save/remove den Rohstand geändert, darf
    // die alte Migration den neueren Stand nicht überschreiben.
    try {
      await enqueueKeyWrite(key, async () => {
        const currentRaw = await readRaw(key)

        if (currentRaw !== raw) {
          return
        }

        await writeRaw(key, migrated)
      })
    } catch {
      // Fehler wurde in writeRaw bereits geloggt.
    }

    return migrated.data
  }

  // Gespeicherte Version ist NEUER als die App:
  // darf nicht überschrieben werden.
  if (storedVersion > CURRENT_SCHEMA_VERSION) {
    console.error(
      `Daten unter "${key}" haben die Schema-Version ${storedVersion}, ` +
      `diese App kennt nur ${CURRENT_SCHEMA_VERSION}. ` +
      'Die Daten werden nicht verändert.'
    )

    return getDataBestEffort(parsed)
  }

  // Aktuelle Version – direkt zurückgeben.
  return parsed.data
}

/**
 * Speichert die Daten für einen Storage-Key als Envelope.
 *
 * @param {string} key Eintrag aus STORAGE_KEYS
 * @param {*} data Der komplette Datenstand des Stores
 * @param {{lastSyncedAt?: number, lastSyncedRevision?: number,
 *   lastSyncedAccountId?: string|null,
 *   lastSyncedData?: Object|null, lastSyncSummary?: string|null}|null}
 *   [syncPatch] Nur vom Sync-Service (V0.4/V0.5): setzt die
 *   Sync-Metadaten ZUSAMMEN mit den Daten in einem Schreibvorgang.
 *   WICHTIG: updatedAt und lastSyncedAt bekommen dabei denselben
 *   Zeitpunkt – nur dann ist die Prüfung "updatedAt > lastSyncedAt
 *   (seit dem letzten Sync lokal geändert?)" direkt nach einem
 *   erfolgreichen Sync wieder falsch.
 *   lastSyncedData (V0.5) ist die Basis für den Dreier-Merge: der
 *   Inhalt, wie er beim letzten Sync auf beiden Seiten identisch war.
 *   Fehlt ein Patch-Feld, bleibt der Bestandswert stehen.
 * @param {{silent?: boolean}} [options] `silent` unterdrückt die
 *   Auto-Sync-Benachrichtigung. Nur für interne Reparatur-/Migrations-
 *   Speichervorgänge, die keinen Nutzer-Änderungsimpuls auslösen sollen.
 * @returns {Promise<void>}
 */
async function save(key, data, syncPatch = null, {silent = false} = {}) {
  assertKnownKey(key)

  if (data === undefined) {
    throw new Error(
      `storageService.save("${key}"): data darf nicht undefined sein.`
    )
  }

  await enqueueKeyWrite(key, async () => {
    const existingSync = await readExistingSyncInfo(key)
    const now = Date.now()

    // Ohne Patch: updatedAt = jetzt, Bestands-Sync-Metadaten bleiben.
    // Mit Patch: updatedAt = lastSyncedAt = derselbe Sync-Stempel.
    const syncStamp = syncPatch ? (syncPatch.lastSyncedAt ?? now) : now

    const patch = syncPatch ?? {}

    const envelope = {
      schemaVersion: CURRENT_SCHEMA_VERSION,
      data,
      sync: {
        deviceId: getDeviceId(),
        updatedAt: syncStamp,
        lastSyncedAt: syncPatch
          ? ('lastSyncedAt' in patch ? patch.lastSyncedAt : syncStamp)
          : existingSync?.lastSyncedAt ?? null,
        // V0.5: Basis des Dreier-Merges + kurze Sync-Zusammenfassung
        // für die Statuszeile. Explizit per "in" geprüft, damit ein
        // Patch ohne diese Felder den Bestand NICHT auf null setzt.
        lastSyncedRevision: 'lastSyncedRevision' in patch
          ? patch.lastSyncedRevision
          : existingSync?.lastSyncedRevision ?? null,
        // Account-Guard: zu welchem Konto gehört die Vergleichsbasis?
        // Fehlt der Wert (Altbestand), bleibt er null; der nächste
        // erfolgreiche Sync trägt die aktuelle Konto-ID ein.
        lastSyncedAccountId: 'lastSyncedAccountId' in patch
          ? patch.lastSyncedAccountId
          : existingSync?.lastSyncedAccountId ?? null,
        lastSyncedData: 'lastSyncedData' in patch
          ? patch.lastSyncedData
          : existingSync?.lastSyncedData ?? null,
        lastSyncSummary: 'lastSyncSummary' in patch
          ? patch.lastSyncSummary
          : existingSync?.lastSyncSummary ?? null
      }
    }

    await writeRaw(key, envelope)

    // Auto-Sync (V0.5+): ein normaler Speichervorgang (OHNE syncPatch)
    // gilt als "Nutzer hat etwas geändert". Die Meldung ist bewusst
    // still – der Auto-Sync entscheidet selbst, ob und wann er
    // synchronisiert. Sync-interne Speichervorgänge (mit Patch) sind
    // hier absichtlich stumm, sonst würde sich der Sync selbst wecken.
    // Nur nach erfolgreichem Write benachrichtigen.
    if (!syncPatch && !silent) {
      notifyStoreChanged(key)
    }
  })
}

/**
 * Liest NUR die Sync-Metadaten (Envelope.sync) eines Keys – die
 * Store-Daten bleiben unberührt. Wird vom Sync-Service (V0.4)
 * genutzt, um zu prüfen: "wann zuletzt synchronisiert und bei
 * welchem Zählstand?"
 *
 * @param {string} key Eintrag aus STORAGE_KEYS
 * @returns {Promise<Object|null>} sync-Objekt (Kopie) oder null,
 *   wenn kein Envelope gespeichert ist
 */
async function getSyncInfo(key) {
  assertKnownKey(key)

  const sync = await readExistingSyncInfo(key)

  return sync === null ? null : {...sync}
}

/**
 * Liest die Schema-/Datenversion eines Stores für die Protokoll-
 * Anzeige – ohne Store-Daten in den Arbeitsspeicher zu holen.
 *
 * - `schemaVersion`: Version der Storage-Hülle (globale Migrationskette)
 * - `dataVersion`: optionales `schemaVersion` INNERHALB der Store-Daten
 *   (z. B. Skilltrees: eigenes Datenmodell unabhängig von der Hülle)
 *
 * @param {string} key Eintrag aus STORAGE_KEYS
 * @returns {Promise<{schemaVersion: number, dataVersion: number|null}|null>}
 *   null, wenn nichts gespeichert ist oder das JSON kaputt ist.
 */
async function getStoreMeta(key) {
  assertKnownKey(key)

  const raw = await readRaw(key)

  if (raw === null) {
    return null
  }

  try {
    const parsed = JSON.parse(raw)
    const data = getDataBestEffort(parsed)

    return {
      schemaVersion: detectSchemaVersion(parsed),
      dataVersion: Number.isInteger(data?.schemaVersion)
        ? data.schemaVersion
        : null
    }
  } catch {
    return null
  }
}

/**
 * Entfernt die Daten für einen Storage-Key.
 * Wird vom Admin-Reset (LayoutSettings) und vom 1:1-Backup-Import
 * genutzt: Registry-Keys ohne Eintrag in der Backup-Datei werden
 * entfernt, damit der Zustand exakt der Datei entspricht.
 *
 * @param {string} key Eintrag aus STORAGE_KEYS
 * @returns {Promise<void>}
 */
async function remove(key) {
  assertKnownKey(key)

  await enqueueKeyWrite(key, () => removeKeyInternal(key))
}

/**
 * Prüft nur, ob unter einem Key überhaupt ein Rohwert liegt (ohne Parsen
 * oder Migrieren). Für Store-Guards, die vorhandene Altbestände niemals
 * versehentlich mit Defaults überschreiben dürfen.
 *
 * @param {string} key Eintrag aus STORAGE_KEYS
 * @returns {Promise<boolean>}
 */
async function hasStoredValue(key) {
  assertKnownKey(key)

  return (await readRaw(key)) !== null
}

/**
 * Roh-Snapshot eines Keys (nur für atomaren Full-Import-Rollback).
 * Umgeht Migration/Parsing, damit der exakte Vorzustand wiederherstellbar ist.
 */
async function getRawSnapshot(key) {
  assertKnownKey(key)

  return await readRaw(key)
}

/** Stellt einen zuvor gesicherten Roh-Snapshot wieder her (Rollback). */
async function restoreRawSnapshot(key, raw) {
  assertKnownKey(key)

  try {
    await enqueueKeyWrite(key, async () => {
      if (raw === null) {
        await removeKeyInternal(key)
      } else {
        await writeRawString(key, raw)
      }
    })
  } catch (error) {
    console.error(`Rollback für "${key}" fehlgeschlagen:`, error)
    throw error
  }
}

export const storageService = {
  load,
  save,
  remove,
  hasStoredValue,
  getSyncInfo,
  getStoreMeta,
  getDeviceId,
  getRawSnapshot,
  restoreRawSnapshot,
  onStoreChanged
}

// endregion PUBLIC API
