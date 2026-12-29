/**
 * -------------------------------------------------------------------------
 * Full Backup Service (V0.2, gehärtet 15.12.2026)
 *
 * Vollständiges HGC-Backup über die komplette Storage-Registry:
 * exportiert ALLE Stores als eine JSON-Datei und spielt sie 1:1 wieder ein.
 *
 * Prinzip:
 * - Export: Preflight prüft alle gespeicherten Keys (kein beschädigtes JSON,
 *   keine neuere Schema-Version, Migration muss durchlaufen), danach werden
 *   die Store-Daten ohne Envelope/Hülle gesammelt. Zusätzlich landen die
 *   Sync-Zählerstände (updatedAt/lastSyncedAt/lastSyncedRevision) in
 *   `counters`; Geräte-Secrets (youtubeApiKey) nie im Backup.
 * - Exportziele: Browser-Download oder direkter FSA-Backup-Ordner.
 * - Import: Datei validieren, alle Stores im Speicher all-or-nothing auf die
 *   aktuelle Schema-Version migrieren, dann schreiben. Schlägt ein Schreib-
 *   vorgang fehl, wird der exakte Rohzustand aller Registry-Keys per
 *   Snapshot wiederhergestellt. Lokaler youtubeApiKey bleibt immer erhalten.
 * - 1:1-Spiegel: Registry-Keys ohne Eintrag in der Datei werden entfernt,
 *   damit der Zustand exakt der Backup-Datei entspricht.
 *
 * Sicherheitsnetz (UI-Vertrag):
 * - LayoutSettings sichert den aktuellen Stand VOR dem Import zusätzlich als
 *   "-preimport"-Datei (bevorzugt im Backup-Ordner, sonst Download).
 *
 * Regeln:
 * - schreibt NICHT direkt auf localStorage (nur über storageService)
 * - die Device-ID wandert NIE in eine Backup-Datei
 *
 * Wird verwendet von:
 * - LayoutSettings.vue (Datenverwaltung)
 * - localBackupService.js (Auto-Backup)
 * -------------------------------------------------------------------------
 */

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {
  CURRENT_SCHEMA_VERSION,
  migrate
} from '@/migration/migrationService'
import {pendingMergeStore} from '@/services/sync/pendingMerge'
import {fileSystemService} from '@/services/files/fileSystemService'

// Erkennungsmerkmale unserer Backup-Dateien.
// "format" identifiziert die Datei generell als HGC-Vollbackup,
// "formatVersion" versioniert diesen Dateiaufbau selbst (unabhängig
// von der Schema-Version der Stores darin).
const HGC_BACKUP_FORMAT = 'hgc-backup'
const CURRENT_HGC_BACKUP_FORMAT_VERSION = 1


// region EXPORT

/**
 * Gerätespezifische Geheimnisse gehören nicht in die Klartext-Backup-Datei.
 * Der YouTube-API-Key bleibt lokal und wird beim Import bewahrt.
 */
function stripDeviceSecrets(data) {
  if (!data || typeof data !== 'object' || !('youtubeApiKey' in data)) {
    return data
  }

  const copy = {...data}
  delete copy.youtubeApiKey

  return copy
}

/**
 * Liest alle registrierten Stores über den storageService aus.
 * Keys ohne gespeicherten Stand werden ausgelassen – fehlend im Backup
 * heißt "noch nie gespeichert", nicht "gelöscht".
 */
const DEVICE_ONLY_STORAGE_KEYS = new Set([STORAGE_KEYS.buffRuntime])

function backupStorageKeys() {
  return Object.values(STORAGE_KEYS).filter(key => !DEVICE_ONLY_STORAGE_KEYS.has(key))
}

async function collectAllStores() {
  const stores = {}

  for (const key of backupStorageKeys()) {
    const data = await storageService.load(key)

    if (data !== null) {
      stores[key] = key === STORAGE_KEYS.config
        ? stripDeviceSecrets(data)
        : data
    }
  }

  return stores
}

/** Sammelt die Sync-Zählerstände je Store (ohne Account-ID). */
async function collectStoreCounters(storeKeys) {
  const counters = {}

  for (const key of storeKeys) {
    const info = await storageService.getSyncInfo(key)

    if (!info) {
      continue
    }

    counters[key] = {
      updatedAt: info.updatedAt ?? null,
      lastSyncedAt: info.lastSyncedAt ?? null,
      lastSyncedRevision: info.lastSyncedRevision ?? null
    }
  }

  return counters
}

/** Preflight: bricht ab, statt korrupte/neuere/alte Daten falsch zu sichern. */
async function assertBackupableStores() {
  for (const key of backupStorageKeys()) {
    if (!(await storageService.hasStoredValue(key))) {
      continue
    }

    const meta = await storageService.getStoreMeta(key)

    if (!meta) {
      throw new Error(
        `Der Bereich "${key}" ist gespeichert, aber nicht lesbar (beschädigtes JSON). ` +
        'Backup abgebrochen, damit keine unvollständige Sicherung entsteht.'
      )
    }

    if (meta.schemaVersion > CURRENT_SCHEMA_VERSION) {
      throw new Error(
        `Der Bereich "${key}" hat Schema-Version ${meta.schemaVersion}, ` +
        `diese App kennt nur ${CURRENT_SCHEMA_VERSION}. ` +
        'Backup abgebrochen, damit neuere Daten nicht als älter gesichert werden.'
      )
    }

    // Migration vorab prüfen: storageService.load() fällt bei Fehlern still
    // auf Altdaten zurück – die dürfen nicht als aktuelle Schema-Version
    // ins Backup wandern.
    if (meta.schemaVersion < CURRENT_SCHEMA_VERSION) {
      const raw = await storageService.getRawSnapshot(key)

      try {
        const parsed = JSON.parse(raw)
        migrate(parsed, {
          deviceId: storageService.getDeviceId(),
          now: Date.now(),
          key
        })
      } catch (error) {
        throw new Error(
          `Der Bereich "${key}" konnte nicht auf Schema-Version ` +
          `${CURRENT_SCHEMA_VERSION} migriert werden; Backup abgebrochen.`,
          {cause: error}
        )
      }
    }
  }
}

/** Baut die vollständige Backup-Datei im Speicher (ohne Schreiben). */
async function createFullBackup() {
  await assertBackupableStores()
  const stores = await collectAllStores()

  return {
    format: HGC_BACKUP_FORMAT,
    formatVersion: CURRENT_HGC_BACKUP_FORMAT_VERSION,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    // Zählerstände/Sync-Metadaten je Store (gleiche Revisionen wie der
    // Cloud-Sync) – Grundlage für den Zähler-Merge lokaler Jobs.
    counters: await collectStoreCounters(Object.keys(stores)),
    stores
  }
}

/**
 * @returns {string} Dateiname wie "hgc-backup-2026-10-19_14-30-00.json"
 */
function buildBackupFilename(suffix = '') {
  const now = new Date()
  const pad = value => String(value).padStart(2, '0')
  const date = [
    now.getFullYear(),
    pad(now.getMonth() + 1),
    pad(now.getDate())
  ].join('-')
  const time = [
    pad(now.getHours()),
    pad(now.getMinutes()),
    pad(now.getSeconds())
  ].join('-')

  return `hgc-backup-${date}_${time}${suffix}.json`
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
 * Schreibt ein vollständiges Backup direkt in einen per FSA verbundenen
 * Backup-Ordner (kein Browser-Download). Nutzt dasselbe Format wie der
 * manuelle Download und ist damit voll importierbar.
 */
async function saveFullBackupToDirectory(directory, {suffix = ''} = {}) {
  if (!directory) {
    throw new Error('Kein Backup-Ordner verbunden.')
  }

  const backup = await createFullBackup()
  const filename = buildBackupFilename(suffix)

  await fileSystemService.writeTextFile(
    directory,
    filename,
    JSON.stringify(backup, null, 2)
  )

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
function validateFullBackup(backup) {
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
 * Liest und validiert eine Backup-Datei vom Datenträger.
 * @param {File} file Vom Nutzer ausgewählte Backup-Datei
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

  return validateFullBackup(backup)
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

  // Gerätespezifischer YouTube-Key bleibt lokal: Backups enthalten ihn nicht,
  // ein Import darf ihn weder übernehmen noch löschen.
  const configKey = STORAGE_KEYS.config
  const currentConfig = await storageService.load(configKey).catch(() => null)
  const currentKey = typeof currentConfig?.youtubeApiKey === 'string'
    ? currentConfig.youtubeApiKey
    : ''

  if (migratedStores[configKey] !== undefined) {
    if (
      migratedStores[configKey] === null ||
      typeof migratedStores[configKey] !== 'object' ||
      Array.isArray(migratedStores[configKey])
    ) {
      migratedStores[configKey] = {}
    }

    delete migratedStores[configKey].youtubeApiKey
  }

  if (currentKey) {
    const configBase = migratedStores[configKey] &&
      typeof migratedStores[configKey] === 'object' &&
      !Array.isArray(migratedStores[configKey])
      ? migratedStores[configKey]
      : {}

    migratedStores[configKey] = {...configBase, youtubeApiKey: currentKey}
  }

  // Rollback-Snapshot: exakter Vorzustand aller Registry-Keys, falls ein
  // Schreibvorgang mittendrin fehlschlägt (z. B. Quota voll).
  const rawSnapshot = new Map()

  for (const key of Object.values(STORAGE_KEYS)) {
    rawSnapshot.set(key, await storageService.getRawSnapshot(key))
  }

  const rollback = async () => {
    for (const [key, raw] of rawSnapshot) {
      try {
        await storageService.restoreRawSnapshot(key, raw)
      } catch {
        // Best effort; die UI hat zusätzlich die preimport-Datei.
      }
    }
  }

  const removedKeys = []

  try {
    for (const [key, data] of Object.entries(migratedStores)) {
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
    }

    // 1:1-Spiegel: Registry-Keys ohne Eintrag in der Datei entfernen
    // (gerätelokale Keys wie die Buff-Runtime bleiben unangetastet).
    for (const key of backupStorageKeys()) {
      if (!(key in migratedStores)) {
        await storageService.remove(key)
        removedKeys.push(key)
      }
    }
  } catch (error) {
    await rollback()
    throw new Error(
      'Der Backup-Import ist fehlgeschlagen und wurde zurückgerollt: ' +
      `${error instanceof Error ? error.message : 'Unbekannter Fehler'}. ` +
      'Dein vorheriger Stand bleibt erhalten.',
      {cause: error}
    )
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
  createFullBackup,
  validateFullBackup,
  downloadFullBackup,
  saveFullBackupToDirectory,
  readFullBackupFile,
  importFullBackup,
  downloadStoresAsBackup
}
