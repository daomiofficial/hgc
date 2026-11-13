/**
 * -------------------------------------------------------------------------
 * Migration v0 → v1
 *
 * Beschreibung:
 * Altdaten (vor dem Storage-Service) lagen als nacktes JSON direkt unter
 * dem Storage-Key. Ab v1 liegt jeder Speicherinhalt im Envelope-Format:
 *
 *   {
 *     schemaVersion: 1,
 *     data: <bisheriger Speicherinhalt, unverändert>,
 *     sync: {
 *       deviceId,
 *       updatedAt,
 *       lastSyncedAt,
 *       lastSyncedRevision
 *     }
 *   }
 *
 * Inhaltlich ändert sich NICHTS – data ist exakt der bisherige Zustand.
 *
 * Regeln (siehe migration/README):
 * - rein und deterministisch (kein Zugriff auf Stores/UI/Storage)
 * - Kontext (deviceId, now) wird von außen injiziert, damit die
 *   Migration testbar ist
 * -------------------------------------------------------------------------
 */

/**
 * @param {*} legacyValue Bisheriger, nackter Speicherinhalt
 * @param {{deviceId: string, now: number}} context
 * @returns Envelope in Schema-Version 1
 */
export function migrateV0toV1(legacyValue, context) {
  return {
    schemaVersion: 1,
    data: legacyValue,
    sync: {
      deviceId: context.deviceId,
      updatedAt: context.now,
      lastSyncedAt: null,
      lastSyncedRevision: null,
      lastSyncedAccountId: null,
      lastSyncedData: null,
      lastSyncSummary: null
    }
  }
}
