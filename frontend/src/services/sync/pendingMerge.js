/**
 * -------------------------------------------------------------------------
 * Pending Merge Journal (V0.6+)
 *
 * Beschreibung:
 * Merkt sich pro Store, dass ein Merge gestartet wurde, aber lokal noch
 * nicht abgeschlossen ist. Wird der Tab/Reload mitten im Merge
 * unterbrochen, liegt dieser Marker noch vor – der nächste Sync darf
 * dann NICHT einfach mit der alten Basis erneut mergen (sonst doppelte
 * Zähler/inkonsistente Stände).
 *
 * WICHTIG:
 * - Liegt bewusst AUSSERHALB der Storage-Registry: kein Nutzerdaten-
 *   Dokument, wird nicht gesynct und nicht exportiert.
 * - Nur Metadaten (Zeitpunkt, Server-Zählstand, Phase), keine Inhalte.
 * - Wird beim Auflösen (Pull/Push/Merge/Import) geleert.
 * -------------------------------------------------------------------------
 */

const PENDING_MERGE_KEY = 'hgc-sync-pending-merge'

// region HELPERS

function readAll() {
  try {
    const raw = localStorage.getItem(PENDING_MERGE_KEY)

    if (!raw) {
      return {}
    }

    const parsed = JSON.parse(raw)

    if (
      parsed === null ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed)
    ) {
      return {}
    }

    return parsed
  } catch (error) {
    console.warn('Pending-Merge-Journal konnte nicht gelesen werden:', error)
    return {}
  }
}

function writeAll(all) {
  try {
    localStorage.setItem(PENDING_MERGE_KEY, JSON.stringify(all))
  } catch (error) {
    console.warn('Pending-Merge-Journal konnte nicht gespeichert werden:', error)
  }
}

// endregion HELPERS


// region PUBLIC API

export const pendingMergeStore = {
  /**
   * Marker eines Stores oder null.
   *
   * @param {string} storeKey Eintrag aus STORAGE_KEYS
   * @returns {Object|null} {startedAt, serverRevisionBefore, phase, newRevision?}
   */
  get(storeKey) {
    return readAll()[storeKey] ?? null
  },

  /**
   * Legt/überschreibt den Marker eines Stores.
   *
   * @param {string} storeKey Eintrag aus STORAGE_KEYS
   * @param {Object} marker Marker-Daten
   */
  set(storeKey, marker) {
    const all = readAll()

    all[storeKey] = marker
    writeAll(all)
  },

  /**
   * Entfernt den Marker eines Stores.
   *
   * @param {string} storeKey Eintrag aus STORAGE_KEYS
   */
  clear(storeKey) {
    const all = readAll()

    if (!(storeKey in all)) {
      return
    }

    delete all[storeKey]
    writeAll(all)
  },

  /**
   * Entfernt alle Marker (z.B. nach einem Fullbackup-Import).
   */
  clearAll() {
    writeAll({})
  },

  /**
   * Alle Marker (für Diagnose/Status).
   *
   * @returns {Object<string, Object>}
   */
  getAll() {
    return {...readAll()}
  }
}

// endregion PUBLIC API
