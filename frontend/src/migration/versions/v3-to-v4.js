/**
 * -------------------------------------------------------------------------
 * Migration v3 → v4
 *
 * Beschreibung:
 * Hebt die STORE-Daten der Musikbibliothek auf Schema 2 an. Die Envelope
 * selbst bleibt unverändert (schemaVersion wird auf 4 gesetzt).
 *
 * Änderungen in v4 – Musikbibliothek:
 * - `folderPath` aus `path` ableiten (Grundlage für den Ordnerbaum)
 * - Metadaten-Felder ergänzen: title, artist, album, genre, year, duration
 * - `tags[]` für User-Tags
 * - `metaVersion` (0 = Tags noch nicht gelesen, 1 = gelesen)
 * - `playlists[]` anlegen
 *
 * Alle Änderungen sind additiv; bestehende Werte bleiben erhalten.
 * Regeln (siehe migration/README):
 * - rein und deterministisch (kein Zugriff auf Stores/UI/Storage)
 * - toleranter Umgang mit fehlenden/ungültigen Teilen
 * -------------------------------------------------------------------------
 */

import {STORAGE_KEYS} from '@/services/storage/storageKeys'

/**
 * Wendet die v4-Änderungen auf die Envelope an.
 *
 * @param {Object} envelope Envelope in Schema-Version 3
 * @param {{deviceId: string, now: number, key?: string}} context
 * @returns {Object} Envelope in Schema-Version 4
 */
export function migrateV3toV4(envelope, context) {
  if (!isPlainObject(envelope)) {
    return envelope
  }

  const isMusic = context?.key === STORAGE_KEYS.music

  return {
    ...envelope,
    schemaVersion: 4,
    data: isMusic ? migrateMusic(envelope.data) : envelope.data
  }
}

/**
 * Ergänzt die neuen Musikbibliothek-Felder.
 *
 * @param {*} data Store-Daten der Musikbibliothek
 * @returns {*} Store-Daten in Musik-Schema 2
 */
function migrateMusic(data) {
  if (!isPlainObject(data)) {
    return data
  }

  return {
    ...data,
    schema: 2,
    playlists: Array.isArray(data.playlists) ? data.playlists : [],
    tracks: Array.isArray(data.tracks)
      ? data.tracks.map(withTrackDefaults)
      : []
  }
}

/**
 * Ergänzt fehlende Track-Felder, ohne vorhandene Werte zu überschreiben.
 *
 * @param {*} track Track-Eintrag
 * @returns {*} Track mit v4-Feldern
 */
function withTrackDefaults(track) {
  if (!isPlainObject(track)) {
    return track
  }

  const path = String(track.path || '').trim()
  const fileName = String(
    track.fileName || track.name || path.split('/').pop() || ''
  ).trim()

  return {
    ...track,
    path,
    folderPath: String(track.folderPath || deriveFolderPath(path)),
    fileName,
    title: String(track.title || '').trim() || deriveTitle(fileName),
    artist: String(track.artist || '').trim(),
    album: String(track.album || '').trim(),
    genre: String(track.genre || '').trim(),
    year: Number.isFinite(track.year) ? track.year : null,
    duration: Number.isFinite(track.duration) ? track.duration : null,
    tags: Array.isArray(track.tags) ? track.tags : [],
    metaVersion: Number.isFinite(track.metaVersion) ? track.metaVersion : 0
  }
}

function deriveFolderPath(path) {
  return path
    .split('/')
    .slice(0, -1)
    .join('/')
}

function deriveTitle(fileName) {
  return String(fileName || '')
    .replace(/\.[^/.]+$/, '')
    .trim()
}

/**
 * Prüft auf ein einfaches Objekt (kein Array, kein null).
 *
 * @param {*} value
 * @returns {boolean}
 */
function isPlainObject(value) {
  return value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value)
}
