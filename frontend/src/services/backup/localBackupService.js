/**
 * -------------------------------------------------------------------------
 * Lokales Auto-Backup (Stufe 1: Auto Backup → FSA-Ordner)
 *
 * Schreibt automatisch vollständige HGC-Backups (gleiches Format wie das
 * manuelle Vollbackup, alle Stores) in einen per File System Access
 * verbundenen lokalen Ordner.
 *
 * - Dateiname: hgc-auto-backup-YYYY-MM-DD_HH-mm-ss-SSS.json
 * - Mehrere Stände: die letzten N Dateien bleiben erhalten (Default 5),
 *   ältere werden nach erfolgreichem Schreiben aufgeräumt.
 * - Intervallsteuerung: Der jüngste vorhandene Auto-Backup-Zeitstempel im
 *   Ordner (Dateiname) bestimmt den nächsten Fälligkeitszeitpunkt. Reloads,
 *   Tab-Rückkehr, Änderungen und Timer lösen nur aus, wenn das Intervall
 *   tatsächlich abgelaufen ist (kein Backup bei jedem Seiten-Reload).
 * - Browser-Grenzen: läuft nur bei geöffneter App und erteilter
 *   Schreibberechtigung; automatische Läufe fragen NIE nach Permission.
 *
 * Stufe 2 (Auto-Sync to Local, bidirektional) liegt in
 * `services/sync/localFileSync.js` und nutzt denselben Backup-Ordner.
 * -------------------------------------------------------------------------
 */

import {reactive} from 'vue'

import {useStoreConfig} from '@/stores/storeConfig'
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {createFullBackup} from '@/services/backup/fullBackupService'
import {fileSystemService} from '@/services/files/fileSystemService'
import {storageService} from '@/services/storage/storageService'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'

export const LOCAL_BACKUP_PREFIX = 'hgc-auto-backup-'
export const LOCAL_BACKUP_START_DELAY_MS = 1500

export const LOCAL_BACKUP_INTERVALS = [
  {id: '5m', ms: 5 * 60 * 1000},
  {id: '15m', ms: 15 * 60 * 1000},
  {id: 'hourly', ms: 60 * 60 * 1000},
  {id: 'daily', ms: 24 * 60 * 60 * 1000},
  {id: 'weekly', ms: 7 * 24 * 60 * 60 * 1000}
]

export const LOCAL_BACKUP_INTERVAL_IDS = LOCAL_BACKUP_INTERVALS.map(
  item => item.id
)

export const LOCAL_BACKUP_KEEP_OPTIONS = [3, 5, 10]

export const localBackupState = reactive({
  running: false,
  lastRunAt: 0,
  lastFilename: '',
  lastError: '',
  line: ''
})

let initialized = false
let enabled = false
let running = false
let queued = false
let queuedManual = false
let intervalTimer = null
let unsubscribeChange = null
let wired = false
let lastAutoBackupAt = 0
let lastAutoCheckAt = 0
let lifecycle = 0
let lastCounterSignature = ''

function configStore() {
  return useStoreConfig()
}

function localFilesStore() {
  return useLocalFileAccessStore()
}

function intervalMsFor(id) {
  return (
    LOCAL_BACKUP_INTERVALS.find(item => item.id === id)?.ms ??
    LOCAL_BACKUP_INTERVALS[1].ms
  )
}

function normalizeKeep(value) {
  const numeric = Number(value)

  return LOCAL_BACKUP_KEEP_OPTIONS.includes(numeric) ? numeric : 5
}

function pad(value, length = 2) {
  return String(value).padStart(length, '0')
}

function buildBackupTimestamp(date = new Date()) {
  return [
    date.getFullYear(),
    pad(date.getMonth() + 1),
    pad(date.getDate())
  ].join('-') + '_' + [
    pad(date.getHours()),
    pad(date.getMinutes()),
    pad(date.getSeconds()),
    pad(date.getMilliseconds(), 3)
  ].join('-')
}

function setStatus(line, error = '') {
  localBackupState.line = line
  localBackupState.lastError = error
}

/**
 * Liest den Zeitstempel aus einem Auto-Backup-Dateinamen
 * (`hgc-auto-backup-YYYY-MM-DD_HH-mm-ss-SSS.json`, lokale Zeit).
 * Unbekannte/ungültige Namen liefern 0.
 */
export function parseAutoBackupTimestamp(name) {
  if (
    typeof name !== 'string' ||
    !name.startsWith(LOCAL_BACKUP_PREFIX) ||
    !name.endsWith('.json')
  ) {
    return 0
  }

  const raw = name.slice(LOCAL_BACKUP_PREFIX.length, -'.json'.length)
  const match =
    /^(\d{4})-(\d{2})-(\d{2})_(\d{2})-(\d{2})-(\d{2})(?:-(\d{3}))?$/
      .exec(raw)

  if (!match) {
    return 0
  }

  const [year, month, day, hour, minute, second, ms] = match
    .slice(1)
    .map(value => Number(value) || 0)
  const date = new Date(year, month - 1, day, hour, minute, second, ms)

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hour ||
    date.getMinutes() !== minute ||
    date.getSeconds() !== second ||
    date.getMilliseconds() !== ms
  ) {
    return 0
  }

  return date.getTime()
}

async function latestAutoBackupTimestamp(directory) {
  if (!directory) {
    return 0
  }

  const names = await fileSystemService.listFileNames(directory, {
    prefix: LOCAL_BACKUP_PREFIX
  }).catch(() => [])

  return names.reduce(
    (latest, name) => Math.max(latest, parseAutoBackupTimestamp(name)),
    0
  )
}

async function refreshAutoBackupAnchor() {
  const filesStore = localFilesStore()

  await filesStore.init().catch(() => {})

  const directory = filesStore.handleFor('backup')

  if (!directory) {
    lastAutoBackupAt = 0
    return 0
  }

  if (filesStore.permissionFor('backup') !== 'granted') {
    await filesStore.queryPermission('backup').catch(() => 'unknown')
  }

  if (filesStore.permissionFor('backup') !== 'granted') {
    return lastAutoBackupAt
  }

  lastAutoBackupAt = await latestAutoBackupTimestamp(directory)
  localBackupState.lastRunAt = lastAutoBackupAt

  return lastAutoBackupAt
}

function isAutoBackupDue(now = Date.now()) {
  if (!lastAutoBackupAt) {
    return true
  }

  const intervalMs = intervalMsFor(
    configStore().settings.localAutoBackupInterval
  )

  return now - lastAutoBackupAt >= intervalMs
}

/**
 * Plant genau den nächsten fälligen Auto-Backup-Lauf. Anker sind der
 * jüngste Backup-Dateizeitstempel und (falls ein Lauf ohne Schreiben
 * übersprungen wurde) der letzte Prüfzeitpunkt.
 */
function scheduleNextCheck(minDelay = 0) {
  if (intervalTimer !== null) {
    clearTimeout(intervalTimer)
    intervalTimer = null
  }

  if (!enabled) {
    return
  }

  const now = Date.now()
  const intervalMs = intervalMsFor(
    configStore().settings.localAutoBackupInterval
  )
  const anchor = Math.max(lastAutoBackupAt || 0, lastAutoCheckAt || 0)
  const dueAt = anchor > 0 ? anchor + intervalMs : now
  const delay = Math.max(0, dueAt - now, minDelay)

  intervalTimer = setTimeout(() => {
    intervalTimer = null
    void runBackup()
  }, delay)
}

function handleStoreChanged(key) {
  if (!enabled) {
    return
  }

  // Gerätespezifische Sync-Einstellungen nicht als Datenänderung zählen.
  if (key === STORAGE_KEYS.syncSettings) {
    return
  }

  // Änderungen sind nur ein Anstoß: Gebackuped wird ausschließlich, wenn
  // seit dem letzten Auto-Backup das Intervall abgelaufen ist.
  if (isAutoBackupDue()) {
    scheduleNextCheck()
  }
}

function handleVisibilityChange() {
  if (!enabled || document.visibilityState !== 'visible') {
    return
  }

  // Nach Tab-Rückkehr aus dem Schlaf den Timer neu am Intervall ausrichten.
  scheduleNextCheck()
}

function wire() {
  if (wired || typeof window === 'undefined') {
    return
  }

  unsubscribeChange = storageService.onStoreChanged(handleStoreChanged)
  document.addEventListener('visibilitychange', handleVisibilityChange)
  wired = true
}

function unwire() {
  if (!wired) {
    return
  }

  if (unsubscribeChange) {
    unsubscribeChange()
    unsubscribeChange = null
  }

  if (typeof document !== 'undefined') {
    document.removeEventListener('visibilitychange', handleVisibilityChange)
  }

  wired = false
}

async function start() {
  if (enabled) {
    return
  }

  enabled = true

  const currentLifecycle = ++lifecycle

  lastAutoCheckAt = 0
  await refreshAutoBackupAnchor()

  if (!enabled || currentLifecycle !== lifecycle) {
    return
  }

  wire()

  // Etwas warten, damit die Stores beim App-Start geladen sind. Ist ein
  // vorhandenes Backup jünger als das Intervall, bleibt der Timer bis
  // zu dessen Fälligkeit stehen.
  scheduleNextCheck(LOCAL_BACKUP_START_DELAY_MS)
}

function stop() {
  enabled = false
  lifecycle += 1

  if (intervalTimer !== null) {
    clearTimeout(intervalTimer)
    intervalTimer = null
  }

  unwire()
}

/**
 * Führt ein vollständiges lokales Backup aus.
 *
 * @param {{manual?: boolean}} [options] manual = auch bei ausgeschaltetem
 *   Auto-Backup (Button „Jetzt sichern“)
 * @returns {Promise<boolean>}
 */
async function runBackup({manual = false} = {}) {
  if (!manual && !enabled) {
    return false
  }

  if (running) {
    queued = true
    queuedManual = queuedManual || manual
    return false
  }

  running = true
  localBackupState.running = true
  let skippedNotDue = false

  try {
    const filesStore = localFilesStore()

    await filesStore.init().catch(() => {})

    const directory = filesStore.handleFor('backup')

    if (!directory) {
      setStatus('Kein Backup-Ordner verbunden.')
      return false
    }

    await filesStore.queryPermission('backup').catch(() => 'unknown')

    if (filesStore.permissionFor('backup') !== 'granted') {
      setStatus(
        'Backup-Ordner braucht Schreibrechte – bitte im Backup-Bereich erneut verbinden.'
      )
      return false
    }

    const config = configStore()
    const keep = normalizeKeep(config.settings.localAutoBackupKeep)

    // Automatische Läufe prüfen die echte letzte Backup-Datei im Ordner,
    // nicht einen In-Memory-Zeitstempel aus dieser Sitzung.
    if (!manual) {
      lastAutoBackupAt = await latestAutoBackupTimestamp(directory)

      if (!isAutoBackupDue()) {
        skippedNotDue = true
        localBackupState.lastRunAt = lastAutoBackupAt
        return true
      }
    }

    const backup = await createFullBackup()
    const counterSignature = JSON.stringify(backup.counters ?? {}) + '|' + keep

    // Zählerstände unverändert: im Intervall kein doppeltes Backup schreiben.
    if (
      !manual &&
      lastCounterSignature &&
      lastCounterSignature === counterSignature
    ) {
      const existing = await fileSystemService.listFileNames(directory, {
        prefix: LOCAL_BACKUP_PREFIX
      }).catch(() => [])
      const hasSnapshot = existing.some(name => name.endsWith('.json'))

      if (hasSnapshot) {
        lastAutoCheckAt = Date.now()
        localBackupState.lastRunAt = lastAutoCheckAt
        setStatus('Keine Änderungen seit dem letzten Backup.')
        return true
      }
    }

    const now = Date.now()
    const filename = `${LOCAL_BACKUP_PREFIX}${buildBackupTimestamp(new Date(now))}.json`

    await fileSystemService.writeTextFile(
      directory,
      filename,
      JSON.stringify(backup, null, 2)
    )

    // Rotation: nur die letzten N Auto-Backups behalten. Das gerade
    // geschriebene Backup wird NIE gelöscht – auch nicht bei Uhrzeit-
    // Sprüngen (Sommer-/Winterzeit), die die Sortierung verschieben.
    try {
      const names = await fileSystemService.listFileNames(directory, {
        prefix: LOCAL_BACKUP_PREFIX
      })
      const snapshots = names
        .filter(name => name.endsWith('.json') && name !== filename)
        .sort()
      const maxOlder = Math.max(0, keep - 1)

      while (snapshots.length > maxOlder) {
        const oldest = snapshots.shift()

        try {
          await fileSystemService.removeFile(directory, oldest)
        } catch (error) {
          console.warn('[LocalBackup] Altes Backup konnte nicht entfernt werden:', error)
        }
      }
    } catch (error) {
      console.warn('[LocalBackup] Rotation fehlgeschlagen:', error)
    }

    lastCounterSignature = counterSignature
    lastAutoBackupAt = now
    lastAutoCheckAt = now
    localBackupState.lastRunAt = now
    localBackupState.lastFilename = filename
    setStatus(`Backup gespeichert: ${filename}`)

    return true
  } catch (error) {
    console.warn('[LocalBackup] Backup fehlgeschlagen:', error)
    setStatus(
      error instanceof Error ? error.message : 'Backup fehlgeschlagen.',
      'error'
    )
    return false
  } finally {
    running = false
    localBackupState.running = false

    if (!manual && !skippedNotDue) {
      lastAutoCheckAt = Date.now()
    }

    if (queued) {
      const nextManual = queuedManual
      queued = false
      queuedManual = false
      void runBackup({manual: nextManual})
    } else if (enabled) {
      scheduleNextCheck()
    }
  }
}

async function setEnabled(value) {
  const next = Boolean(value)
  const config = configStore()

  config.settings.localAutoBackupEnabled = next
  await config.saveStore?.()

  if (next) {
    await start()
  } else {
    stop()
    setStatus('Auto-Backup aus.')
  }
}

async function setIntervalId(value) {
  const next = LOCAL_BACKUP_INTERVAL_IDS.includes(value) ? value : '15m'
  const config = configStore()

  config.settings.localAutoBackupInterval = next
  await config.saveStore?.()

  if (enabled) {
    lastAutoCheckAt = 0
    scheduleNextCheck()
  }
}

async function setKeep(value) {
  const next = normalizeKeep(value)
  const config = configStore()

  config.settings.localAutoBackupKeep = next
  await config.saveStore?.()
}

async function init() {
  if (initialized) {
    return
  }

  initialized = true

  const config = configStore()

  if (config.ready?.then) {
    await config.ready.catch(() => {})
  }

  await localFilesStore().init().catch(() => {})

  if (config.settings.localAutoBackupEnabled === true) {
    await start()
  }
}

export const localBackup = {
  LOCAL_BACKUP_PREFIX,
  LOCAL_BACKUP_INTERVALS,
  LOCAL_BACKUP_KEEP_OPTIONS,
  state: localBackupState,
  init,
  setEnabled,
  setInterval: setIntervalId,
  setKeep,
  runBackup,
  isEnabled: () => enabled
}
