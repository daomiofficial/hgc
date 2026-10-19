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


// region RAW ACCESS

function readRaw(key) {
  try {
    return localStorage.getItem(key)
  } catch (error) {
    console.error(`Daten unter "${key}" konnten nicht gelesen werden:`, error)
    return null
  }
}

function writeRaw(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch (error) {
    console.error(
      `Daten unter "${key}" konnten nicht gespeichert werden ` +
      '(Speicher voll?):',
      error
    )

    throw error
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
function readExistingSyncInfo(key) {
  const raw = readRaw(key)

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

  const raw = readRaw(key)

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
        now: Date.now()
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
    // diese Sitzung.
    try {
      writeRaw(key, migrated)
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
 * @returns {Promise<void>}
 */
async function save(key, data) {
  assertKnownKey(key)

  if (data === undefined) {
    throw new Error(
      `storageService.save("${key}"): data darf nicht undefined sein.`
    )
  }

  const existingSync = readExistingSyncInfo(key)

  const envelope = {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    data,
    sync: {
      deviceId: getDeviceId(),
      updatedAt: Date.now(),
      lastSyncedAt: existingSync?.lastSyncedAt ?? null,
      lastSyncedRevision: existingSync?.lastSyncedRevision ?? null
    }
  }

  writeRaw(key, envelope)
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

  try {
    localStorage.removeItem(key)
  } catch (error) {
    console.error(
      `Daten unter "${key}" konnten nicht entfernt werden:`,
      error
    )

    throw error
  }
}

export const storageService = {
  load,
  save,
  remove,
  getDeviceId
}

// endregion PUBLIC API
