/**
 * -------------------------------------------------------------------------
 * Metadaten einer lokalen Musikdatei anwenden
 *
 * Ein zentraler Einstieg für alle Änderungen an der Datei selbst:
 * POPM-Bewertung, HGC-Tags (TXXX) und Dateiname. Jeder Schritt ist
 * eigenständig – ein Fehlschlag stoppt die folgenden nicht.
 *
 * Reihenfolge: Inhalt (POPM → Tags) zuerst, Umbenennen zuletzt, damit der
 * Dateiname erst nach den Schreibvorgängen wechselt.
 * -------------------------------------------------------------------------
 */

import {fileSystemService} from '@/services/files/fileSystemService'
import {writeFileRating} from '@/services/rating/fileRatingService'
import {writeTrackMetadata} from '@/services/music/musicTagWriter'

/**
 * @param {object} options
 * @param {FileSystemFileHandle} options.handle
 * @param {FileSystemDirectoryHandle|null} [options.directory]
 * @param {string} [options.fileName] Neuer Dateiname (nur wenn geändert)
 * @param {string} [options.queueKey] Stabile Pfad-Kennung für die Schreib-Queue
 * @param {number} [options.rating] Bewertung 0–5
 * @param {string[]} [options.tags]
 * @param {string[]|null} [options.genres] Chips → TCON (null = unverändert)
 * @param {boolean} [options.writeRating] POPM schreiben
 * @param {boolean} [options.writeTags] HGC-TAGS schreiben
 * @param {boolean} [options.rename] Datei umbenennen
 * @returns {Promise<{permission: boolean, steps: object}>}
 */
export async function applyTrackFileMetadata({
  handle,
  directory = null,
  fileName = '',
  queueKey = '',
  rating = 0,
  tags = [],
  genres = null,
  title = null,
  artist = null,
  writeRating = false,
  writeTags = false,
  rename = false
} = {}) {
  const steps = {
    rating: {skipped: true},
    tags: {skipped: true},
    rename: {skipped: true}
  }

  if (!handle) {
    return {permission: false, steps}
  }

  // Ohne Datei-Aktion weder Berechtigung anfragen noch schreiben.
  if (!writeRating && !writeTags && !rename) {
    return {permission: true, steps}
  }

  const permission = await fileSystemService.ensurePermission(handle)

  if (!permission) {
    return {permission: false, steps}
  }

  // 1) Bewertung nativ (MP3/WAV POPM, FLAC Vorbis, M4A/M4B MP4). 0 entfernt den Tag.
  if (writeRating) {
    try {
      const result = await writeFileRating(handle, rating, {
        fileName: handle.name || fileName,
        kind: 'audio',
        queueKey
      })

      steps.rating = result.ok
        ? {
          ok: true,
          rating: result.rating,
          status: result.status,
          removed: Boolean(result.removed)
        }
        : {ok: false, reason: result.reason || 'write-failed'}
    } catch (error) {
      steps.rating = {ok: false, reason: 'write-failed', error: error?.message}
    }
  }

  // 2) Tags + Titel/Interpret (TXXX/TIT2/TPE1, Patch oder Rebuild).
  if (writeTags) {
    try {
      const result = await writeTrackMetadata(handle, {tags, genres, title, artist})

      steps.tags = result.ok
        ? {ok: true, mode: result.mode}
        : {ok: false, reason: result.reason}
    } catch (error) {
      steps.tags = {ok: false, reason: 'write-failed', error: error?.message}
    }
  }

  // 3) Umbenennen zuletzt (ändert den Pfad, Handle bleibt gültig).
  if (rename && fileName) {
    try {
      await fileSystemService.renameFile(handle, fileName, {directory})
      steps.rename = {ok: true}
    } catch (error) {
      steps.rename = error?.name === 'AbortError'
        ? {ok: false, reason: 'aborted'}
        : {ok: false, reason: 'write-failed', error: error?.message}
    }
  }

  return {permission: true, steps}
}
