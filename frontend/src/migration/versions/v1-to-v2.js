/**
 * -------------------------------------------------------------------------
 * Migration v1 → v2
 *
 * Beschreibung:
 * Hebt die STORE-Daten einzelner Bereiche auf das neue Modell an. Die
 * Envelope selbst bleibt unverändert (schemaVersion wird auf 2 gesetzt).
 *
 * Warum global und nicht pro Store?
 * Siehe migration/README: bewusst EINE globale Datenschema-Version statt
 * separater Migrationen je Datenmodell (weniger Pflegeaufwand). Diese
 * Datei sammelt daher ALLE Store-Änderungen, die zusammen mit v2 kommen.
 *
 * Änderung in v2 – Ernährungstagebuch:
 * Der Tagebuch-Eintrag hatte bisher die Form
 *
 *   { id: '<foodId>', grams: 50 }        (Store-Schema 2)
 *
 * `id` war also die Lebensmittel-Kennung. Ab Store-Schema 3 braucht der
 * Eintrag eine EIGENE Identität, damit der Sync-Merge Einträge zuverlässig
 * paaren kann (zwei Einträge desselben Lebensmittels am selben Tag hätten
 * sonst dieselbe id):
 *
 *   { id: '<uuid>', foodId: '<foodId>', grams: 50 }
 *
 * Felder:
 * - `id`      eigene UUID des Eintrags (Merge-Schlüssel)
 * - `foodId`  Verweis auf das Katalog-Lebensmittel
 * - `grams`   Menge (essbar)
 *
 * Optionale Felder (`weighedGrams`, `edibleShare`, `updatedAt`,
 * `updatedBy`) bleiben erhalten, falls ein Zwischenstand sie schon trägt.
 *
 * `pins` (foodId -> Zeitstempel) kam ohne Schema-Sprung dazu und wird
 * hier unverändert durchgereicht. Würde die Migration es nicht in ihr
 * Ergebnis aufnehmen, gingen Pins beim Anheben verloren. Dasselbe gilt
 * für die optionale `recipes`-Map (recipeId -> Rezept).
 *
 * Der context liefert `now` und `deviceId` – beides wird hier NICHT
 * gestempelt: das Schema-Anheben ist keine Nutzeränderung, also bleiben
 * updatedAt/updatedBy der Einträge leer (lazy, wie in den Stores).
 *
 * Regeln (siehe migration/README):
 * - rein und deterministisch (kein Zugriff auf Stores/UI/Storage)
 * - Kontext (deviceId, now) kommt von außen
 * - toleranter Umgang mit fehlenden/ungültigen Teilen
 * -------------------------------------------------------------------------
 */

import {STORAGE_KEYS} from '../../services/storage/storageKeys.js'
import {
  createDeterministicIdFactory,
  migrateDiary
} from '../../stores/nutrition/nutritionDiaryMigration.js'

/**
 * Wendet die v2-Änderungen auf die Envelope an.
 *
 * @param {Object} envelope Envelope in Schema-Version 1
 * @param {{deviceId: string, now: number, key?: string}} context
 * @returns {Object} Envelope in Schema-Version 2
 */
export function migrateV1toV2(envelope, context) {
  if (
    envelope === null ||
    typeof envelope !== 'object' ||
    Array.isArray(envelope)
  ) {
    return envelope
  }

  // Eine Fabrik für den ganzen Lauf: data und Merge-Basis bekommen
  // dadurch für denselben Eintrag dieselbe ID (wichtig für den Vergleich).
  const idFactory = createDeterministicIdFactory()

  // Datensätze, die keine Objekte sind (z. B. Arrays), gibt es in v2
  // nicht zu ändern – sie gehen unverändert durch, die Version steigt
  // trotzdem (sonst bricht die Migrationskette ab).
  const data = isPlainObject(envelope.data)
    ? migrateStoreData(context?.key, envelope.data, idFactory)
    : envelope.data

  return {
    ...envelope,
    schemaVersion: 2,
    data,
    sync: migrateSyncBlock(context?.key, envelope.sync, idFactory)
  }
}

/**
 * Hebt die Sync-Metadaten mit an.
 *
 * WICHTIG: `sync.lastSyncedData` ist die Basis des Dreier-Merges und
 * trägt denselben Store-Stand wie `data`. Würde nur `data` angehoben,
 * stünde die Basis noch im alten Schema – der nächste Sync hielte lokale
 * und Server-Daten fälschlich für „geändert" und würde über
 * Schema-Grenzen hinweg mergen. Deshalb zieht die Basis mit.
 *
 * @param {string|undefined} key Storage-Key des Bereichs
 * @param {Object|null|undefined} sync Sync-Block der Envelope
 * @param {(entry: Object, dateKey: string, index: number) => string} idFactory
 * @returns {Object|null|undefined} Sync-Block in v2
 */
function migrateSyncBlock(key, sync, idFactory) {
  if (
    !isPlainObject(sync) ||
    !isPlainObject(sync.lastSyncedData)
  ) {
    return sync
  }

  return {
    ...sync,
    lastSyncedData: migrateStoreData(key, sync.lastSyncedData, idFactory)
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

/**
 * Verteilt die Store-spezifischen Änderungen. Ein Store, der in v2
 * nicht angefasst wird, geht unverändert durch.
 *
 * @param {string|undefined} key Storage-Key des Bereichs
 * @param {Object} data Store-Daten
 * @param {(entry: Object, dateKey: string, index: number) => string} idFactory
 * @returns {Object} Store-Daten in v2
 */
function migrateStoreData(key, data, idFactory) {
  // Ernährungstagebuch (hgc-nutrition): Eintrags-Form id → id + foodId.
  // Die Umformung selbst liegt in nutritionDiaryMigration.migrateDiary,
  // damit Store und Migration dieselbe Quelle nutzen.
  if (key === STORAGE_KEYS.nutrition) {
    const migrated = migrateDiary(data, idFactory)

    return {
      schema: migrated.schema,
      target: migrated.target,
      pins: migrated.pins,
      recipes: migrated.recipes,
      customFoods: migrated.customFoods,
      days: migrated.days
    }
  }

  return data
}
