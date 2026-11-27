/**
 * -------------------------------------------------------------------------
 * Full Backup Service (V0.2)
 *
 * Beschreibung:
 * Vollständiges HGC-Backup über die komplette Storage-Registry:
 * exportiert ALLE Stores als eine JSON-Datei und spielt sie 1:1 wieder ein.
 *
 * Prinzip:
 * - Export: pro Key storageService.load() → nur die Store-Daten (data),
 *   ohne Envelope-Hülle. deviceId/updatedAt sind Geräte-Sachen: Beim
 *   Import baut storageService.save() die Hülle für das Zielgerät frisch.
 * - Import: Datei prüfen (Format, Formatversion, Schema-Version),
 *   ALLE Stores zuerst im Speicher auf die aktuelle Schema-Version
 *   migrieren (all-or-nothing), erst danach schreiben. Ist die Validierung
 *   fehlgeschlagen, wurde noch nichts verändert.
 * - 1:1-Spiegel: Registry-Keys ohne Eintrag in der Datei werden entfernt,
 *   damit der Zustand exakt der Backup-Datei entspricht.
 *
 * Sicherheitsnetz (UI-Vertrag):
 * - LayoutSettings lädt VOR dem Import den aktuellen Stand automatisch
 *   als "...-preimport.json" herunter. Schlägt das Schreiben fehl
 *   (z.B. Speicher voll), ist diese Datei der Rettungsanker.
 *
 * Regeln:
 * - schreibt NICHT direkt auf localStorage (nur über storageService)
 * - die Device-ID wandert NIE in eine Backup-Datei
 *
 * Wird verwendet von:
 * - LayoutSettings.vue (Datenverwaltung)
 * -------------------------------------------------------------------------
 */

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {
  CURRENT_SCHEMA_VERSION,
  migrate
} from '@/migration/migrationService'
import {pendingMergeStore} from '@/services/sync/pendingMerge'

// Erkennungsmerkmale unserer Backup-Dateien.
// "format" identifiziert die Datei generell als HGC-Vollbackup,
// "formatVersion" versioniert diesen Dateiaufbau selbst (unabhängig
// von der Schema-Version der Stores darin).
const HGC_BACKUP_FORMAT = 'hgc-backup'
const CURRENT_HGC_BACKUP_FORMAT_VERSION = 1


// region EXPORT

/**
 * Liest alle registrierten Stores über den storageService aus.
 * Keys ohne gespeicherten Stand werden ausgelassen – fehlend im
 * Backup heißt "noch nie gespeichert", nicht "gelöscht".
 *
 * @returns {Promise<Object<string, *>>} Key → Store-Daten
 */
/**
 * Gerätespezifische Geheimnisse gehören nicht in die Klartext-Backup-Datei.
 * Der YouTube-API-Key bleibt lokal und wird beim Import bewahrt.
 *
 * @param {*} data
 * @returns {*}
 */
function stripDeviceSecrets(data) {
  if (!data || typeof data !== 'object' || !('youtubeApiKey' in data)) {
    return data
  }

  const copy = {...data}
  delete copy.youtubeApiKey

  return copy
}

async function collectAllStores() {
  const stores = {}

  for (const key of Object.values(STORAGE_KEYS)) {
    const data = await storageService.load(key)

    if (data !== null) {
      stores[key] = key === STORAGE_KEYS.config
        ? stripDeviceSecrets(data)
        : data
    }
  }

  return stores
}

/**
 * Baut die Backup-Datei im Speicher (ohne Download).
 * Verändert weder Stores noch gespeicherte Daten.
 *
 * @returns {Promise<Object>} Backup-Objekt
 */
async function createFullBackup() {
  return {
    format: HGC_BACKUP_FORMAT,
    formatVersion: CURRENT_HGC_BACKUP_FORMAT_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    stores: await collectAllStores()
  }
}

/**
 * @returns {string} Dateiname wie "hgc-backup-2026-10-19.json"
 */
function buildBackupFilename(suffix = '') {
  const now = new Date()

  const date = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0')
  ].join('-')

  return `hgc-backup-${date}${suffix}.json`
}

/**
 * Löst einen Browser-Download der übergebenen Daten als JSON-Datei aus.
 *
 * @param {*} data Geparste Daten (wird als JSON geschrieben)
 * @param {string} filename Ziel-Dateiname
 */
function downloadJsonAsFile(data, filename) {
  const json = JSON.stringify(data, null, 2)
  const blob = new Blob([json], {
    type: 'application/json;charset=utf-8'
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')

  link.href = url
  link.download = filename
  link.style.display = 'none'

  document.body.appendChild(link)

  try {
    link.click()
  } finally {
    link.remove()

    // Dem Browser Zeit geben, den Download zu übernehmen.
    window.setTimeout(() => {
      URL.revokeObjectURL(url)
    }, 1000)
  }
}

/**
 * Erstellt ein vollständiges Backup und startet den Download.
 *
 * @param {{suffix?: string}} options Zusatz für den Dateinamen
 *   (z.B. '-preimport' für das Sicherheitsnetz vor Importen)
 * @returns {Promise<{backup: Object, filename: string}>} Das
 *   Backup-Objekt (für UI-Rückmeldungen) und der verwendete
 *   Dateiname (für Hinweise, wo die Datei gelandet ist)
 */
async function downloadFullBackup({suffix = ''} = {}) {
  const backup = await createFullBackup()
  const filename = buildBackupFilename(suffix)

  downloadJsonAsFile(backup, filename)

  return {backup, filename}
}

/**
 * Baut aus einem beliebigen Datenstand eine formatkonforme
 * Backup-Datei und startet den Download. Wird vom Sync (V0.4)
 * genutzt, um den Server-Snapshot vor dem Überschreiben zu sichern –
 * dank identischem Format ist die Datei jederzeit über das
 * Vollbackup-Formular wieder einspielbar.
 *
 * @param {Object<string, *>} stores Key → Store-Daten
 * @param {{suffix?: string, schemaVersion?: number}} [options]
 *   suffix für den Dateinamen, schemaVersion der enthaltenen Daten
 * @returns {string} Der verwendete Dateiname
 */
function downloadStoresAsBackup(
  stores,
  {suffix = '', schemaVersion = CURRENT_SCHEMA_VERSION} = {}
) {
  const backup = {
    format: HGC_BACKUP_FORMAT,
    formatVersion: CURRENT_HGC_BACKUP_FORMAT_VERSION,
    schemaVersion,
    exportedAt: new Date().toISOString(),
    stores
  }

  const filename = buildBackupFilename(suffix)

  downloadJsonAsFile(backup, filename)

  return filename
}

// endregion EXPORT


// region IMPORT

/**
 * Liest und validiert eine Backup-Datei – OHNE etwas zu verändern.
 *
 * @param {File} file Vom Nutzer ausgewählte Datei
 * @returns {Promise<Object>} Geparstes Backup-Objekt
 * @throws Klare Fehlermeldung bei ungültiger Datei, unbekanntem
 *   Format oder Versionen, die diese App nicht verarbeiten kann
 */
async function readFullBackupFile(file) {
  let text

  try {
    text = await file.text()
  } catch {
    throw new Error('Die Datei konnte nicht gelesen werden.')
  }

  let backup

  try {
    backup = JSON.parse(text)
  } catch {
    throw new Error('Die Datei enthält kein gültiges JSON.')
  }

  if (
    backup === null ||
    typeof backup !== 'object' ||
    Array.isArray(backup)
  ) {
    throw new Error('Das ist keine gültige HGC-Backup-Datei.')
  }

  if (backup.format !== HGC_BACKUP_FORMAT) {
    throw new Error(
      'Das ist keine HGC-Vollbackup-Datei. ' +
      '(Hinweis: RLG-Backups werden unter "Nur der RLG-Bereich" eingespielt.)'
    )
  }

  if (
    !Number.isInteger(backup.formatVersion) ||
    backup.formatVersion < 1
  ) {
    throw new Error('Die Backup-Datei hat keine bekannte Formatversion.')
  }

  if (backup.formatVersion > CURRENT_HGC_BACKUP_FORMAT_VERSION) {
    throw new Error(
      `Die Datei wurde von einer neueren HGC-Version erstellt ` +
      `(Format ${backup.formatVersion}, bekannt bis ` +
      `${CURRENT_HGC_BACKUP_FORMAT_VERSION}). Aktualisiere zuerst die App.`
    )
  }

  if (!Number.isInteger(backup.schemaVersion) || backup.schemaVersion < 0) {
    throw new Error('Die Backup-Datei hat keine gültige Schema-Version.')
  }

  if (backup.schemaVersion > CURRENT_SCHEMA_VERSION) {
    throw new Error(
      `Die Datei enthält Daten in Schema-Version ${backup.schemaVersion}, ` +
      `diese App kennt nur ${CURRENT_SCHEMA_VERSION}. ` +
      'Die Daten dürfen nicht zurückgeschrieben werden. ' +
      'Aktualisiere zuerst die App.'
    )
  }

  if (
    backup.stores === null ||
    typeof backup.stores !== 'object' ||
    Array.isArray(backup.stores)
  ) {
    throw new Error('Die Backup-Datei enthält keinen Store-Bereich.')
  }

  const knownKeys = Object.values(STORAGE_KEYS)

  for (const key of Object.keys(backup.stores)) {
    if (!knownKeys.includes(key)) {
      throw new Error(
        `Die Backup-Datei enthält den unbekannten Bereich "${key}". ` +
        'Sie scheint aus einer anderen App oder einem defekten Export ' +
        'zu stammen.'
      )
    }
  }

  return backup
}

/**
 * Spielt ein Vollbackup ein (1:1-Spiegel) und gibt eine
 * Zusammenfassung zurück. Wirft bei allen Fehlern, bevor
 * oder nachdem geschrieben wird – die UI zeigt die Meldung.
 *
 * @param {File} file Vom Nutzer ausgewählte Backup-Datei
 * @returns {Promise<{importedKeys: string[], removedKeys: string[]}>}
 */
async function importFullBackup(file) {
  // Validiert und wirft BEVOR irgendetwas verändert wird.
  const backup = await readFullBackupFile(file)

  // Migration im Speicher (all-or-nothing):
  // Schlägt eine Migration fehl, wurde noch nichts geschrieben.
  const context = {
    deviceId: storageService.getDeviceId(),
    now: Date.now()
  }

  const migratedStores = {}

  for (const [key, data] of Object.entries(backup.stores)) {
    // Die Datei speichert nackte Store-Daten. Für die Migration
    // wird daraus wieder die Envelope in der Schema-Version der
    // Datei rekonstruiert – so läuft dieselbe Kette wie beim
    // normalen Laden im storageService.
    const envelope = backup.schemaVersion < 1
      ? data // nackte Altdaten (v0)
      : {
        schemaVersion: backup.schemaVersion,
        data,
        sync: null
      }

    let migrated

    try {
      migrated = migrate(envelope, {...context, key})
    } catch (error) {
      throw new Error(
        `Der Bereich "${key}" konnte nicht migriert werden: ` +
        `${error instanceof Error ? error.message : 'Unbekannter Fehler'}`,
        {cause: error}
      )
    }

    migratedStores[key] = migrated.data
  }

  // Jetzt schreiben. Schlägt hier etwas fehl (z.B. Speicher voll),
  // können Teile bereits überschrieben sein – das von der UI vorher
  // heruntergeladene "-preimport.json" ist der Rettungsanker.
  // Gerätespezifischer YouTube-Key bleibt lokal: Backups enthalten ihn nicht,
  // ein Import darf ihn deshalb auch nicht löschen.
  if (migratedStores[STORAGE_KEYS.config]) {
    const currentConfig = await storageService.load(STORAGE_KEYS.config)
    const currentKey = typeof currentConfig?.youtubeApiKey === 'string'
      ? currentConfig.youtubeApiKey
      : ''

    if (currentKey) {
      migratedStores[STORAGE_KEYS.config].youtubeApiKey = currentKey
    }
  }

  for (const [key, data] of Object.entries(migratedStores)) {
    try {
      // Import ist ein bewusster Daten-Neustart: Die alte Sync-Basis,
      // Revision und Konto-Zuordnung gehören zu den ERSETZTEN Daten
      // und würden sonst einen falschen Dreier-Merge erzeugen.
      // Deshalb werden die Sync-Metadaten hier ausdrücklich geleert.
      await storageService.save(key, data, {
        lastSyncedAt: null,
        lastSyncedRevision: null,
        lastSyncedAccountId: null,
        lastSyncedData: null,
        lastSyncSummary: null
      })
    } catch (error) {
      throw new Error(
        `Der Bereich "${key}" konnte nicht gespeichert werden: ` +
        `${error instanceof Error ? error.message : 'Unbekannter Fehler'}. ` +
        'Einige Daten wurden möglicherweise bereits überschrieben – ' +
        'nutze die zuvor gesicherte preimport-Backup-Datei zum Zurücksetzen.',
        {cause: error}
      )
    }
  }

  // 1:1-Spiegel: Registry-Keys ohne Eintrag in der Datei entfernen.
  const removedKeys = []

  for (const key of Object.values(STORAGE_KEYS)) {
    if (!(key in migratedStores)) {
      await storageService.remove(key)
      removedKeys.push(key)
    }
  }

  // Ein Fullbackup-Import ist ein bewusster Neustart der lokalen Daten:
  // ein evtl. alter "Merge unterbrochen"-Marker ist damit ungültig.
  pendingMergeStore.clearAll()

  return {
    importedKeys: Object.keys(migratedStores),
    removedKeys
  }
}

// endregion IMPORT

export {
  downloadFullBackup,
  readFullBackupFile,
  importFullBackup,
  downloadStoresAsBackup
}
