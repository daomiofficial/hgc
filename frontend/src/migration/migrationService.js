/**
 * -------------------------------------------------------------------------
 * Migration Service
 *
 * Beschreibung:
 * Orchestriert die Schema-Migrationen der persistenten Daten
 * (siehe "README - Migration.md").
 *
 * Verantwortlichkeiten:
 * - aktuelle Schema-Version kennen (CURRENT_SCHEMA_VERSION)
 * - erforderliche Migrationen chronologisch und lückenlos ausführen
 *   (v0 → v1 → v2 → ...)
 * - das aktuelle Datenmodell zurückgeben
 *
 * Der StorageService erkennt den Migrationsbedarf, ruft diesen Service
 * auf und speichert erst NACH erfolgreicher Migration. Enthält selbst
 * keine historische Transformationslogik – die steckt in versions/.
 *
 * Versionsdateien:
 * - v0-to-v1.js  Altdaten (nacktes JSON) → Envelope
 * - v1-to-v2.js  Ernährungstagebuch: id → id + foodId
 * - v2-to-v3.js  Video Library: tags-Array ergänzen
 * - v3-to-v4.js  Musikbibliothek: folderPath, Metadaten, Tags, Playlists
 * - v4-to-v5.js  Skilltrees: Mastery 10000 / XP 3000 (Skalen-Migration)
 * -------------------------------------------------------------------------
 */

import {migrateV0toV1} from './versions/v0-to-v1'
import {migrateV1toV2} from './versions/v1-to-v2'
import {migrateV2toV3} from './versions/v2-to-v3'
import {migrateV3toV4} from './versions/v3-to-v4'
import {migrateV4toV5} from './versions/v4-to-v5'

// Zielversion dieser App-Version. Erhöhen, wenn eine neue
// Migrationsdatei hinzukommt.
export const CURRENT_SCHEMA_VERSION = 5

// Migrationskette: Jeder Eintrag führt von "from" nach "from + 1".
// Neue Migrationen hier ANHÄNGEN (niemals alte ändern/entfernen).
const MIGRATIONS = [
  {from: 0, migrate: migrateV0toV1},
  {from: 1, migrate: migrateV1toV2},
  {from: 2, migrate: migrateV2toV3},
  {from: 3, migrate: migrateV3toV4},
  {from: 4, migrate: migrateV4toV5}
]

/**
 * Erkennt die Schema-Version eines geladenen Werts.
 *
 * - Envelope (ab v1): Objekt mit ganzzahliger "schemaVersion" UND "data"
 * - Altdaten (vor v1): alles andere → 0
 *
 * @param {*} value Roher, geparster Speicherinhalt
 * @returns {number} Gespeicherte Schema-Version
 */
export function detectSchemaVersion(value) {
  if (
    value !== null &&
    typeof value === 'object' &&
    !Array.isArray(value) &&
    Number.isInteger(value.schemaVersion) &&
    'data' in value
  ) {
    return value.schemaVersion
  }

  return 0
}

/**
 * Führt alle fehlenden Migrationen chronologisch aus.
 *
 * Sicherheitsregeln (siehe README):
 * - Arbeitet am übergebenen Wert, der ein frisches JSON.parse-Ergebnis
 *   ist – die Originalstring im Storage bleibt unangetastet, bis der
 *   StorageService das Ergebnis explizit speichert.
 * - Bei Fehlern wird geworfen; der StorageService behält dann die
 *   Originaldaten und verhindert Schreibvorgänge.
 *
 * @param {*} value Geladener Wert (Altdaten oder Envelope)
 * @param {{deviceId: string, now: number, key?: string}} context
 *   Kontext für Migrationen. `key` ist der Storage-Key des Bereichs –
 *   nötig, damit eine globale Migration die Store-spezifischen
 *   Änderungen zuordnen kann (siehe v1 → v2).
 * @returns {*} Envelope in CURRENT_SCHEMA_VERSION
 * @throws Bei fehlender/lückenloser Kette oder nicht erhöhter Version
 */
export function migrate(value, context) {
  let current = value
  let version = detectSchemaVersion(current)

  if (version > CURRENT_SCHEMA_VERSION) {
    // Neuere gespeicherte Version: darf nie überschrieben werden.
    // (Der StorageService fängt diesen Fall vorab ab; diese
    // Zusatzabsicherung verhindert ein versehentliches Migrieren.)
    throw new Error(
      `Gespeicherte Schema-Version ${version} ist neuer als ` +
      `die bekannte Version ${CURRENT_SCHEMA_VERSION}.`
    )
  }

  while (version < CURRENT_SCHEMA_VERSION) {
    const step = MIGRATIONS.find(
      migration => migration.from === version
    )

    if (!step) {
      throw new Error(
        `Migration ${version} → ${version + 1} fehlt. ` +
        'Die Migrationskette ist unvollständig.'
      )
    }

    current = step.migrate(current, context)

    const nextVersion = detectSchemaVersion(current)

    if (nextVersion <= version) {
      throw new Error(
        `Migration ${version} → ${version + 1} hat die ` +
        'Schema-Version nicht erhöht.'
      )
    }

    version = nextVersion
  }

  return current
}
