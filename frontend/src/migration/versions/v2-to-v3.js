/**
 * -------------------------------------------------------------------------
 * Migration v2 → v3
 *
 * Beschreibung:
 * Hebt die STORE-Daten der Video Library auf das neue Modell an. Die
 * Envelope selbst bleibt unverändert (schemaVersion wird auf 3 gesetzt).
 *
 * Änderung in v3 – Video Library:
 * Jeder Videolibrary-Eintrag erhält ein `tags`-Array, damit Tags später
 * als Filterkriterium dienen können. Bestandsdaten bekommen ein leeres
 * Array:
 *
 *   { id: '...', name: '...', category: 'Yoga' }
 *   →
 *   { id: '...', name: '...', category: 'Yoga', tags: [] }
 *
 * Bereits vorhandene `tags` werden nicht angefasst. Das Feld ist additiv:
 * Altdaten bleiben sonst unverändert, damit Nutzeränderungen an der
 * Library erhalten bleiben.
 *
 * Die Library lag in älteren Ständen teilweise noch als nacktes Array
 * statt als `{videos: [...]}`-Objekt vor. Beide Formen werden unterstützt.
 *
 * Zugleich wird die Merge-Basis (`sync.lastSyncedData`) mit angehoben,
 * damit der nächste Sync nicht über Schema-Grenzen hinweg vergleicht.
 *
 * Regeln (siehe migration/README):
 * - rein und deterministisch (kein Zugriff auf Stores/UI/Storage)
 * - toleranter Umgang mit fehlenden/ungültigen Teilen
 * -------------------------------------------------------------------------
 */

import {STORAGE_KEYS} from '@/services/storage/storageKeys'

/**
 * Wendet die v3-Änderungen auf die Envelope an.
 *
 * @param {Object} envelope Envelope in Schema-Version 2
 * @param {{deviceId: string, now: number, key?: string}} context
 * @returns {Object} Envelope in Schema-Version 3
 */
export function migrateV2toV3(envelope, context) {
  if (!isPlainObject(envelope)) {
    return envelope
  }

  const isVideoLibrary = context?.key === STORAGE_KEYS.videoLibrary

  return {
    ...envelope,
    schemaVersion: 3,
    data: isVideoLibrary
      ? migrateVideoLibrary(envelope.data)
      : envelope.data,
    sync: isVideoLibrary
      ? migrateSyncBlock(envelope.sync)
      : envelope.sync
  }
}

/**
 * Ergänzt `tags` bei allen Videos der Library.
 *
 * Unterstützt sowohl den aktuellen Objekt-Zustand (`{videos: [...]}`)
 * als auch den früheren Array-Zustand.
 *
 * @param {*} data Store-Daten der Video Library
 * @returns {*} Store-Daten mit `tags`-Array je Video
 */
function migrateVideoLibrary(data) {
  if (Array.isArray(data)) {
    return data.map(withTags)
  }

  if (!isPlainObject(data) || !Array.isArray(data.videos)) {
    return data
  }

  return {
    ...data,
    videos: data.videos.map(withTags)
  }
}

/**
 * Hebt die Sync-Merge-Basis mit an.
 *
 * @param {Object|null|undefined} sync Sync-Block der Envelope
 * @returns {Object|null|undefined} Sync-Block in v3
 */
function migrateSyncBlock(sync) {
  if (
    !isPlainObject(sync) ||
    !('lastSyncedData' in sync) ||
    sync.lastSyncedData == null
  ) {
    return sync
  }

  return {
    ...sync,
    lastSyncedData: migrateVideoLibrary(sync.lastSyncedData)
  }
}

/**
 * Ergänzt ein leeres `tags`-Array, falls noch keines vorhanden ist.
 * Vorhandene Arrays bleiben unverändert.
 *
 * @param {*} video Videoeintrag
 * @returns {*} Videoeintrag mit `tags`-Array
 */
function withTags(video) {
  if (!isPlainObject(video) || Array.isArray(video.tags)) {
    return video
  }

  return {
    ...video,
    tags: []
  }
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
