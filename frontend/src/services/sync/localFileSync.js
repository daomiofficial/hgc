/**
 * -------------------------------------------------------------------------
 * Auto-Sync to Local (Stufe 2: bidirektionaler Datei-Sync per FSA)
 *
 * Nutzt dieselbe Zähler-/Merge-Logik wie der Cloud-Sync:
 * - Pro Store gibt es einen fortlaufenden Zählerstand (Revision) in der
 *   Datei `hgc-local-sync.json` (Full-Backup-Format + `localSync`-Metadaten).
 * - Jeder Store merkt sich lokal (IndexedDB) letzte Revision + Merge-Basis
 *   (`base`, Stand beim letzten Abgleich).
 * - Nur eine Seite geändert → Push oder Pull; beide geändert → Dreier-Merge
 *   über `mergeStoreData` (inkl. Zählerfeld-Delta-Arithmetik) und Push.
 * - Gerätespezifische Keys (`hgc-config`, `hgc-sync-settings`) bleiben lokal.
 *
 * Browser-Grenzen: läuft nur bei offener App + erteilter FSA-Schreibrechte;
 * automatische Läufe lösen nie einen Permission-Prompt aus.
 * -------------------------------------------------------------------------
 */

import {reactive} from 'vue'

import {useStoreConfig} from '@/stores/storeConfig'
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {createFullBackup, validateFullBackup} from '@/services/backup/fullBackupService'
import {LOCAL_BACKUP_INTERVALS} from '@/services/backup/localBackupService'
import {fileSystemService} from '@/services/files/fileSystemService'
import {storageService} from '@/services/storage/storageService'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {mergeStoreData, deepEqual} from '@/services/sync/mergeService'
import {reloadStoresForKeys} from '@/services/sync/reloadStores'
import {
  loadLocalSyncState,
  saveLocalSyncState
} from '@/utils/localFileSystem'

export const LOCAL_SYNC_FILENAME = 'hgc-local-sync.json'
export const LOCAL_SYNC_CHANGE_DEBOUNCE_MS = 5000

const DEVICE_LOCAL_KEYS = new Set([
  STORAGE_KEYS.config,
  STORAGE_KEYS.syncSettings,
  STORAGE_KEYS.buffRuntime
])

const SYNC_KEYS = Object.values(STORAGE_KEYS).filter(
  key => !DEVICE_LOCAL_KEYS.has(key)
)

export const localFileSyncState = reactive({
  running: false,
  lastRunAt: 0,
  line: '',
  lastError: '',
  lastAction: ''
})

let initialized = false
let enabled = false
let running = false
let queued = false
let applyingRemote = false
let intervalTimer = null
let debounceTimer = null
let startTimer = null
let unsubscribeChange = null
let wired = false
let lastRunAt = 0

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

function isEmptyValue(value) {
  if (value === null || value === undefined) {
    return true
  }

  if (Array.isArray(value)) {
    return value.length === 0
  }

  if (typeof value === 'object') {
    return Object.keys(value).length === 0
  }

  return false
}

function setStatus(line, error = '', action = '') {
  localFileSyncState.line = line
  localFileSyncState.lastError = error
  localFileSyncState.lastAction = action
}

function scheduleSync(delay) {
  if (!enabled) {
    return
  }

  if (debounceTimer !== null) {
    clearTimeout(debounceTimer)
  }

  debounceTimer = setTimeout(() => {
    debounceTimer = null
    void runSync()
  }, Math.max(0, delay))
}

function handleStoreChanged(key) {
  if (!enabled || applyingRemote) {
    return
  }

  if (DEVICE_LOCAL_KEYS.has(key)) {
    return
  }

  scheduleSync(LOCAL_SYNC_CHANGE_DEBOUNCE_MS)
}

function handleVisibilityChange() {
  if (!enabled || document.visibilityState !== 'visible') {
    return
  }

  const intervalMs = intervalMsFor(configStore().settings.localAutoSyncInterval)

  if (!lastRunAt || Date.now() - lastRunAt >= intervalMs) {
    scheduleSync(0)
  }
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

function startInterval() {
  if (intervalTimer !== null) {
    clearInterval(intervalTimer)
    intervalTimer = null
  }

  if (!enabled) {
    return
  }

  const intervalMs = intervalMsFor(
    configStore().settings.localAutoSyncInterval
  )

  intervalTimer = setInterval(() => {
    void runSync()
  }, intervalMs)
}

function start() {
  if (enabled) {
    return
  }

  enabled = true
  wire()
  startInterval()

  if (startTimer !== null) {
    clearTimeout(startTimer)
  }

  startTimer = setTimeout(() => {
    startTimer = null
    void runSync()
  }, 1800)
}

function stop() {
  enabled = false

  if (intervalTimer !== null) {
    clearInterval(intervalTimer)
    intervalTimer = null
  }

  if (debounceTimer !== null) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }

  if (startTimer !== null) {
    clearTimeout(startTimer)
    startTimer = null
  }

  unwire()
}

async function readLocalDataMap() {
  const stores = {}

  for (const key of SYNC_KEYS) {
    const data = await storageService.load(key)

    stores[key] = data === null ? null : data
  }

  return stores
}

async function applyStoreData(key, data) {
  if (DEVICE_LOCAL_KEYS.has(key)) {
    return
  }

  if (data === null || data === undefined) {
    if (await storageService.hasStoredValue(key)) {
      await storageService.remove(key)
    }

    return
  }

  await storageService.save(key, data)
}

async function readRemoteBackup(directory) {
  let text

  try {
    text = await fileSystemService.readTextFileByName(
      directory,
      LOCAL_SYNC_FILENAME
    )
  } catch (error) {
    if (error?.code === 'missing') {
      return null
    }

    throw error
  }

  let parsed

  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('Lokale Sync-Datei enthält kein gültiges JSON.')
  }

  return validateFullBackup(parsed)
}

/**
 * Ein lokaler Abgleich-Lauf (Zähler-basierter Drei-Wege-Merge).
 *
 * @param {{manual?: boolean}} [options]
 * @returns {Promise<boolean>}
 */
async function runSync({manual = false} = {}) {
  if (!manual && !enabled) {
    return false
  }

  if (running) {
    queued = true
    return false
  }

  running = true
  localFileSyncState.running = true

  try {
    const filesStore = localFilesStore()

    await filesStore.init().catch(() => {})

    const directory = filesStore.handleFor('backup')

    if (!directory) {
      setStatus('Kein Sync-Ordner verbunden.')
      return false
    }

    await filesStore.queryPermission('backup').catch(() => 'unknown')

    if (filesStore.permissionFor('backup') !== 'granted') {
      setStatus(
        'Sync-Ordner braucht Schreibrechte – bitte im Backup-Bereich erneut verbinden.'
      )
      return false
    }

    const storedMeta = await loadLocalSyncState().catch(() => null)
    const meta = storedMeta && typeof storedMeta === 'object'
      ? storedMeta
      : {stores: {}, rootRevision: 0}
    const previousStores = meta.stores && typeof meta.stores === 'object'
      ? meta.stores
      : {}

    const localData = await readLocalDataMap()
    const remoteBackup = await readRemoteBackup(directory)
    const remoteStores = remoteBackup?.stores ?? {}
    const remoteMeta = remoteBackup?.localSync ?? null
    const remoteRevisions = remoteMeta?.storeRevisions ?? {}
    const remoteRootRevision =
      Number(remoteMeta?.revision) || (remoteBackup ? 1 : 0)
    const remoteUpdatedAt = Date.parse(remoteBackup?.exportedAt ?? '') || 0

    const nextStores = {...previousStores}
    const appliedKeys = []
    const storeRevisions = {}
    let fileDirty = !remoteBackup
    let pushedCount = 0
    let pulledCount = 0
    let mergedCount = 0

    applyingRemote = true

    for (const key of SYNC_KEYS) {
      const local = localData[key]
      const record = previousStores[key]
      const hasBase = Boolean(record?.hasBase)
      const base = hasBase ? record.base : null
      const lastRevision = Number(record?.revision) || 0
      const remotePresent = Object.prototype.hasOwnProperty.call(
        remoteStores,
        key
      ) && remoteStores[key] !== undefined
      const remote = remotePresent ? remoteStores[key] : null
      const remoteRevision = Number(
        remoteRevisions[key] ??
        (remotePresent ? remoteRootRevision : 0)
      ) || 0

      const localChanged = hasBase
        ? !deepEqual(local ?? null, base ?? null)
        : !isEmptyValue(local)
      const remoteChanged = Boolean(remoteBackup) && (
        remoteRevision > lastRevision ||
        (!hasBase && remotePresent && !isEmptyValue(remote))
      )

      if (!localChanged && !remoteChanged) {
        nextStores[key] = hasBase
          ? record
          : {revision: remoteRevision, base: remote ?? null, hasBase: true}
        storeRevisions[key] = Number(record?.revision) || remoteRevision
        continue
      }

      if (localChanged && !remoteChanged) {
        // Lokale Änderung → hochzählen und in die Datei schreiben.
        storeRevisions[key] = Math.max(remoteRevision, lastRevision) + 1
        nextStores[key] = {
          revision: storeRevisions[key],
          base: local ?? null,
          hasBase: true
        }
        pushedCount++
        fileDirty = true
        continue
      }

      if (!localChanged && remoteChanged) {
        // Remote-Änderung → lokal übernehmen.
        await applyStoreData(key, remote)
        appliedKeys.push(key)
        nextStores[key] = {
          revision: remoteRevision,
          base: remote ?? null,
          hasBase: true
        }
        storeRevisions[key] = remoteRevision
        pulledCount++
        continue
      }

      // Beide geändert → Zähler-/Dreier-Merge wie im Cloud-Sync.
      const info = await storageService.getSyncInfo(key).catch(() => null)
      const rootStamps = {
        local: Number(info?.updatedAt) || 0,
        server: remoteUpdatedAt
      }
      const {data: mergedData} = mergeStoreData(
        base ?? null,
        local ?? {},
        remote ?? {},
        rootStamps
      )

      await applyStoreData(key, mergedData)
      appliedKeys.push(key)

      const nextRevision = Math.max(remoteRevision, lastRevision) + 1

      storeRevisions[key] = nextRevision
      nextStores[key] = {
        revision: nextRevision,
        base: mergedData,
        hasBase: true
      }
      mergedCount++
      fileDirty = true
    }

    applyingRemote = false

    // Merge/Push in die lokale Sync-Datei schreiben (Zählerstand + Basis).
    if (fileDirty) {
      const full = await createFullBackup()
      const rootRevision = Math.max(
        Number(meta.rootRevision) || 0,
        remoteRootRevision
      ) + 1

      const fileObject = {
        ...full,
        localSync: {
          revision: rootRevision,
          updatedAt: new Date().toISOString(),
          storeRevisions
        }
      }

      await fileSystemService.writeTextFile(
        directory,
        LOCAL_SYNC_FILENAME,
        JSON.stringify(fileObject, null, 2)
      )

      meta.rootRevision = rootRevision
    } else {
      meta.rootRevision = remoteRootRevision
    }

    await saveLocalSyncState({
      rootRevision: meta.rootRevision ?? 0,
      stores: nextStores
    })

    if (appliedKeys.length) {
      await reloadStoresForKeys(appliedKeys)
    }

    lastRunAt = Date.now()
    localFileSyncState.lastRunAt = lastRunAt

    const parts = []

    if (pushedCount) parts.push(`${pushedCount} hochgeladen`)
    if (pulledCount) parts.push(`${pulledCount} übernommen`)
    if (mergedCount) parts.push(`${mergedCount} gemergt`)

    setStatus(
      parts.length
        ? `Lokal-Sync: ${parts.join(', ')}`
        : 'Lokal-Sync: aktuell',
      '',
      parts.length ? 'changed' : 'uptodate'
    )

    return true
  } catch (error) {
    applyingRemote = false
    console.warn('[LocalFileSync] Abgleich fehlgeschlagen:', error)
    setStatus(
      error instanceof Error ? error.message : 'Lokaler Abgleich fehlgeschlagen.',
      'error'
    )
    return false
  } finally {
    running = false
    localFileSyncState.running = false

    if (queued) {
      queued = false
      void runSync()
    }
  }
}

async function setEnabled(value) {
  const next = Boolean(value)
  const config = configStore()

  config.settings.localAutoSyncEnabled = next
  await config.saveStore?.()

  if (next) {
    start()
  } else {
    stop()
    setStatus('Auto-Sync to Local aus.')
  }
}

async function setIntervalId(value) {
  const ids = LOCAL_BACKUP_INTERVALS.map(item => item.id)
  const next = ids.includes(value) ? value : '15m'
  const config = configStore()

  config.settings.localAutoSyncInterval = next
  await config.saveStore?.()

  if (enabled) {
    startInterval()
  }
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

  if (config.settings.localAutoSyncEnabled === true) {
    start()
  }
}

export const localFileSync = {
  LOCAL_SYNC_FILENAME,
  state: localFileSyncState,
  init,
  setEnabled,
  setInterval: setIntervalId,
  runSync,
  isEnabled: () => enabled
}
