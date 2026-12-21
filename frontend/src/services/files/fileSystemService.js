/**
 * -------------------------------------------------------------------------
 * File System Service (Phase 1)
 *
 * Ein Tor zu den lokalen Dateien: Verbinden (FSA-Picker + Berechtigungen),
 * Lesen, Schreiben und Datei-Operationen. Stores/Komponenten beschreiben nur
 * noch, WAS passieren soll; WIE es passiert, liegt hier.
 *
 * Phase 1: bündelt die bestehenden Aufrufe (`utils/localFileSystem`,
 * `musicRatingWriter`, `musicTagWriter`, Rename-Fallback). Formatwissen
 * (POPM/TXXX/ID3) bleibt in den Music-Services und nutzt nur writeInPlace /
 * writeWhole. Noch keine Löschung alter Helfer – erst Verbindung + Übernahme.
 *
 * Grenzen: File System Access API (Chromium). Rechte nur nach Nutzer-Geste.
 * -------------------------------------------------------------------------
 */

import {withTimeout} from '@/utils/localFileSystem'

const READ_TIMEOUT = 10000
const WRITE_TIMEOUT = 30000
const REWRITE_TIMEOUT = 120000
const PERMISSION_TIMEOUT = 30000

export const FILE_ERROR = {
  unsupported: 'unsupported',
  permission: 'permission',
  missing: 'missing',
  exists: 'exists',
  timeout: 'timeout',
  write: 'write'
}

function fileError(code, message) {
  const error = new Error(message)
  error.code = code

  return error
}

/** Prüft, ob der Browser Ordner-/Datei-Zugriff anbietet. */
export function isFileSystemAccessSupported() {
  return typeof window !== 'undefined' && 'showDirectoryPicker' in window
}

/** Prüft, ob einzelne Dateien (Schreibrecht) geöffnet werden dürfen. */
export function isFileWriteSupported() {
  return typeof window !== 'undefined' && 'showOpenFilePicker' in window
}

/**
 * Fragt Schreibrecht an. `request: false` prüft nur den aktuellen Stand
 * (z. B. beim Sync), ohne einen Prompt auszulösen.
 */
async function ensurePermission(handle, {mode = 'readwrite', request = true} = {}) {
  if (!handle) {
    throw fileError(FILE_ERROR.missing, 'Keine Datei-Referenz vorhanden.')
  }

  if (typeof handle.queryPermission !== 'function') {
    return false
  }

  const state = await withTimeout(
    handle.queryPermission({mode}),
    PERMISSION_TIMEOUT,
    'denied'
  )

  if (state === 'granted') {
    return true
  }

  if (!request) {
    return false
  }

  const granted = await withTimeout(
    handle.requestPermission({mode}),
    PERMISSION_TIMEOUT,
    'denied'
  )

  return granted === 'granted'
}

export function createFileSystemService() {
  /** Ordner-Picker (User-Gesture). Liefert das Handle oder `null`. */
  async function pickDirectory({id, mode = 'read', startIn = null} = {}) {
    if (!isFileSystemAccessSupported()) {
      throw fileError(
        FILE_ERROR.unsupported,
        'Dieser Browser unterstützt keinen Ordner-Zugriff.'
      )
    }

    if (startIn) {
      try {
        return await window.showDirectoryPicker({id, mode, startIn})
      } catch (error) {
        // Abbruch des Users nie als Fehler-Fallback neu öffnen.
        if (error?.name === 'AbortError') {
          throw error
        }

        console.warn(
          '[fileSystem] startIn-Ordner fehlgeschlagen – Standard-Picker:',
          error
        )
      }
    }

    return window.showDirectoryPicker({id, mode})
  }

  /** Datei-Picker (User-Gesture). Liefert das Handle oder `null`. */
  async function pickFile({id, multiple = false, startIn, types} = {}) {
    if (!isFileWriteSupported()) {
      throw fileError(
        FILE_ERROR.unsupported,
        'Dieser Browser unterstützt keinen Datei-Zugriff.'
      )
    }

    const openPicker = options => window.showOpenFilePicker(options)

    if (startIn) {
      try {
        const handles = await openPicker({id, multiple, startIn, types})
        return multiple ? (handles || []) : (handles?.[0] || null)
      } catch (error) {
        if (error?.name === 'AbortError') {
          throw error
        }

        console.warn(
          '[fileSystem] startIn-Ordner fehlgeschlagen – Standard-Dateipicker:',
          error
        )
      }
    }

    const handles = await openPicker({id, multiple, types})

    return multiple ? (handles || []) : (handles?.[0] || null)
  }

  /** Ordner über einen relativen Pfad auflösen (optional anlegen). */
  async function resolveDirectory(root, path = '', {request = false} = {}) {
    if (!root) {
      throw fileError(FILE_ERROR.missing, 'Kein Ordner verbunden.')
    }

    if (request) {
      await ensurePermission(root, {mode: 'readwrite'})
    }

    const parts = String(path || '').split('/').filter(Boolean)
    let current = root

    for (const part of parts) {
      const next = await withTimeout(
        current.getDirectoryHandle(part),
        READ_TIMEOUT,
        null
      )

      if (!next) {
        throw fileError(FILE_ERROR.timeout, 'Ordner antwortet nicht.')
      }

      current = next
    }

    return current
  }

  /**
   * Berechtigungs-Status ohne Prompt (wie `getDirectoryPermissionState`):
   * 'granted' | 'prompt' | 'denied' | 'timeout' | 'unknown' | 'unavailable'.
   */
  async function queryPermissionState(handle, {mode = 'read'} = {}) {
    if (!handle) {
      return 'unavailable'
    }

    if (typeof handle.queryPermission !== 'function') {
      return 'unknown'
    }

    try {
      const state = await withTimeout(
        handle.queryPermission({mode}),
        PERMISSION_TIMEOUT,
        'timeout'
      )

      return state
    } catch {
      return 'unknown'
    }
  }

  /** Berechtigung aktiv anfragen; liefert denselben Status wie oben. */
  async function requestPermissionState(handle, {mode = 'read'} = {}) {
    if (!handle) {
      return 'unavailable'
    }

    if (typeof handle.requestPermission !== 'function') {
      return 'unknown'
    }

    try {
      return await withTimeout(
        handle.requestPermission({mode}),
        PERMISSION_TIMEOUT,
        'timeout'
      )
    } catch {
      // Kein User-Gesture / nicht erlaubter Kontext: retry-fähig bleiben.
      return 'prompt'
    }
  }

  /** Datei auflösen, aber ohne Fehler – `null`, wenn sie fehlt. */
  async function findFile(root, path) {
    try {
      return await resolveFile(root, path)
    } catch {
      return null
    }
  }

  /** Ordner auflösen, aber ohne Fehler – `null`, wenn er fehlt. */
  async function findDirectory(root, path = '') {
    try {
      return await resolveDirectory(root, path)
    } catch {
      return null
    }
  }

  /** Datei über einen relativen Pfad auflösen. */
  async function resolveFile(root, path) {
    const parts = String(path || '').split('/').filter(Boolean)
    const fileName = parts.pop()

    if (!fileName) {
      throw fileError(FILE_ERROR.missing, 'Kein Dateiname im Pfad.')
    }

    const directory = await resolveDirectory(root, parts.join('/'))

    try {
      const handle = await withTimeout(
        directory.getFileHandle(fileName),
        READ_TIMEOUT,
        null
      )

      if (!handle) {
        throw fileError(FILE_ERROR.timeout, 'Datei antwortet nicht.')
      }

      return handle
    } catch (error) {
      if (error?.name === 'NotFoundError') {
        throw fileError(FILE_ERROR.missing, 'Die Datei wurde nicht gefunden.')
      }

      throw error
    }
  }

  /** Liest eine Datei als `File` (mit Timeout gegen hängende Handles). */
  async function readFile(handle) {
    const file = await withTimeout(handle.getFile(), READ_TIMEOUT, null)

    if (!file) {
      throw fileError(FILE_ERROR.timeout, 'Datei konnte nicht gelesen werden.')
    }

    return file
  }

  /** Liest die ersten/gesamten Bytes einer Datei. */
  async function readBytes(handle, {start = 0, end} = {}) {
    const file = await readFile(handle)

    return new Uint8Array(await file.slice(start, end).arrayBuffer())
  }

  /**
   * Schreibt an feste Positionen, ohne den Rest der Datei neu zu schreiben
   * (POPM: ein Byte). `changes` = `{position, data}` oder Array davon.
   * Der Browser committet beim `close()` atomar über eine Temp-Datei.
   */
  async function writeInPlace(handle, changes, {keepExistingData = true} = {}) {
    const list = Array.isArray(changes) ? changes : [changes]

    if (!handle || !list.length) {
      throw fileError(FILE_ERROR.missing, 'Nichts zu schreiben.')
    }

    const writable = await handle.createWritable({keepExistingData})

    try {
      for (const change of list) {
        await writable.write({
          type: 'write',
          position: change.position,
          data: change.data
        })
      }

      await withTimeout(writable.close(), WRITE_TIMEOUT, null)
    } catch (error) {
      try {
        await writable.abort()
      } catch {
        // Aufräumen; der ursprüngliche Fehler zählt.
      }

      throw fileError(FILE_ERROR.write, error?.message || 'Schreiben fehlgeschlagen.')
    }

    return true
  }

  /**
   * Schreibt eine Datei aus Segmenten neu (atomarer Temp-Datei-Commit).
   * Segmente: `{data}` (Bytes) oder `{sourceStart, sourceEnd}` (Kopie aus
   * der Ursprungsdatei, blockweise – speichert große Medien nicht komplett).
   * Für Container-Rewrites mit Größenänderung (ID3/FLAC/MP4).
   */
  async function rewriteFile(handle, segments, {chunkSize = 1024 * 1024} = {}) {
    if (!handle) {
      throw fileError(FILE_ERROR.missing, 'Keine Datei-Referenz vorhanden.')
    }

    const file = await readFile(handle)
    const writable = await handle.createWritable({keepExistingData: false})
    let outputPosition = 0

    async function writeChunk(data) {
      await writable.write({
        type: 'write',
        position: outputPosition,
        data
      })
      outputPosition += data.length
    }

    try {
      for (const segment of Array.isArray(segments) ? segments : []) {
        if (segment?.data) {
          await writeChunk(segment.data)
          continue
        }

        const start = Math.max(0, Number(segment?.sourceStart) || 0)
        const end = Math.min(file.size, Number(segment?.sourceEnd ?? file.size))

        for (let position = start; position < end; position += chunkSize) {
          const slice = file.slice(position, Math.min(end, position + chunkSize))
          const buffer = await slice.arrayBuffer()
          await writeChunk(new Uint8Array(buffer))
        }
      }

      const closed = await withTimeout(writable.close(), REWRITE_TIMEOUT, null)
      if (closed === null) {
        throw fileError(FILE_ERROR.timeout, 'Schreiben der Datei antwortet nicht.')
      }
    } catch (error) {
      try {
        await writable.abort()
      } catch {
        // Aufräumen; der ursprüngliche Fehler zählt.
      }

      if (error?.code) {
        throw error
      }

      throw fileError(FILE_ERROR.write, error?.message || 'Schreiben fehlgeschlagen.')
    }

    return true
  }

  /** Schreibt komplette Bytes (Tag-Rebuild) – Rest der Datei bleibt erhalten. */
  async function writeWhole(handle, data, {keepExistingData = true} = {}) {
    return writeInPlace(handle, {position: 0, data}, {keepExistingData})
  }

  /** Existiert eine Datei im Ordner? */
  async function exists(directory, fileName) {
    try {
      await directory.getFileHandle(fileName)

      return true
    } catch (error) {
      if (error?.name === 'NotFoundError') {
        return false
      }

      throw error
    }
  }

  /** Kopiert eine Datei unter neuem Namen in denselben Ordner. */
  async function copyFile(sourceHandle, directory, fileName) {
    const sourceFile = await readFile(sourceHandle)
    const target = await directory.getFileHandle(fileName, {create: true})
    const writable = await target.createWritable()

    try {
      await writable.write(sourceFile)
      await writable.close()
    } catch (error) {
      try {
        await writable.abort()
      } catch {
        // Aufräumen; der ursprüngliche Fehler zählt.
      }

      throw fileError(FILE_ERROR.write, error?.message || 'Kopieren fehlgeschlagen.')
    }

    return target
  }

  /**
   * Schreibt eine Textdatei in einen Ordner (create/overwrite, ohne Prompt).
   * Der Schreibrecht-Check läuft ohne `requestPermission`, damit automatische
   * Läufe nie einen Browser-Prompt auslösen.
   */
  async function writeTextFile(directory, fileName, text) {
    if (!directory) {
      throw fileError(FILE_ERROR.missing, 'Kein Ordner verbunden.')
    }

    const allowed = await ensurePermission(directory, {
      mode: 'readwrite',
      request: false
    })

    if (!allowed) {
      throw fileError(
        FILE_ERROR.permission,
        'Der Ordner braucht Schreibrechte. Bitte erneut verbinden.'
      )
    }

    const handle = await directory.getFileHandle(fileName, {create: true})
    const writable = await handle.createWritable()

    try {
      await writable.write(text)
      await writable.close()
    } catch (error) {
      try {
        await writable.abort()
      } catch {
        // Abort ist best effort.
      }

      throw error
    }

    return handle
  }

  /** Listet Dateinamen direkt im Ordner (optional mit Prefix), sortiert. */
  async function listFileNames(directory, {prefix = ''} = {}) {
    const names = []

    if (!directory || typeof directory.entries !== 'function') {
      return names
    }

    for await (const [name, entry] of directory.entries()) {
      if (entry?.kind === 'file' && (!prefix || name.startsWith(prefix))) {
        names.push(name)
      }
    }

    return names.sort()
  }

  /** Liest eine Textdatei aus dem Ordner über ihren Dateinamen. */
  async function readTextFileByName(directory, fileName) {
    const handle = await resolveFile(directory, fileName)
    const file = await readFile(handle)

    return file.text()
  }

  /** Entfernt eine Datei aus einem Ordner (nur mit Ordner-Schreibrecht). */
  async function removeFile(directory, fileName) {
    await ensurePermission(directory)

    return directory.removeEntry(fileName)
  }

  /**
   * Benennt eine Datei um. Bevorzugt `FileSystemFileHandle.move()`
   * (experimentell, meist nur OPFS). Sonst Kopie + `removeEntry` – das ist
   * der Weg, den Google Drive als „Datei im Papierkorb“ meldet.
   *
   * @returns {Promise<{strategy: 'move'|'copy'}>}
   */
  async function renameFile(handle, newName, {directory} = {}) {
    const targetDirectory = directory

    if (!targetDirectory) {
      throw fileError(FILE_ERROR.missing, 'Zielordner fehlt.')
    }

    await ensurePermission(targetDirectory)

    if (await exists(targetDirectory, newName)) {
      throw fileError(FILE_ERROR.exists, 'Eine Datei mit diesem Namen existiert bereits.')
    }

    if (typeof handle.move === 'function') {
      try {
        await handle.move(newName)

        return {strategy: 'move'}
      } catch (error) {
        const unsupported = [
          'NotSupportedError',
          'SecurityError',
          'InvalidStateError'
        ]

        if (!unsupported.includes(error?.name)) {
          throw error
        }
      }
    }

    await copyFile(handle, targetDirectory, newName)

    try {
      await targetDirectory.removeEntry(handle.name)
    } catch (error) {
      // Halb fertig: neue Datei existiert, alte bleibt.
      console.warn('[fileSystem] Kopie angelegt, Original blieb:', error)

      throw fileError(FILE_ERROR.write, 'Umbenennen nur teilweise abgeschlossen.')
    }

    return {strategy: 'copy'}
  }

  /** Objekt-URL für ein Video/eine Audiodatei; `revoke()` räumt auf. */
  async function createObjectUrl(handle) {
    const file = await withTimeout(handle.getFile(), READ_TIMEOUT, null)

    if (!file) {
      throw fileError(FILE_ERROR.timeout, 'Lokale Datei antwortet nicht.')
    }

    const url = URL.createObjectURL(file)

    return {
      url,
      revoke: () => URL.revokeObjectURL(url)
    }
  }

  return {
    ensurePermission,
    queryPermissionState,
    requestPermissionState,
    pickDirectory,
    pickFile,
    resolveDirectory,
    resolveFile,
    findFile,
    findDirectory,
    readFile,
    readBytes,
    writeInPlace,
    writeWhole,
    rewriteFile,
    writeTextFile,
    listFileNames,
    readTextFileByName,
    exists,
    copyFile,
    removeFile,
    renameFile,
    createObjectUrl,
    isSupported: isFileSystemAccessSupported,
    canWrite: isFileWriteSupported
  }
}

export const fileSystemService = createFileSystemService()
