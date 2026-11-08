/**
 * -------------------------------------------------------------------------
 * Sync Lock (V0.6+)
 *
 * Beschreibung:
 * Verhindert, dass zwei Tabs/PWA-Fenster gleichzeitig einen Sync-Lauf
 * starten. Der Revisions-Guard der Server-Funktion schützt zusätzlich,
 * aber zwei gleichzeitige Merges mit unterschiedlichen Basen können
 * sonst trotzdem Unsinn erzeugen.
 *
 * Nutzt die Web Locks API (Chrome/Edge/Safari). Ist sie nicht verfügbar,
 * läuft der Task ohne tabübergreifende Sperre weiter – der Revisions-
 * Guard und das Pending-Merge-Journal bleiben als Schutz.
 * -------------------------------------------------------------------------
 */

const LOCK_NAME = 'hgc-sync-run'

/**
 * Führt `task` unter der tabübergreifenden Sync-Sperre aus.
 *
 * @param {() => Promise<*>} task Sync-Arbeit
 * @returns {Promise<*>} Ergebnis von task
 */
export function withSyncLock(task) {
  if (
    typeof navigator !== 'undefined' &&
    navigator.locks &&
    typeof navigator.locks.request === 'function'
  ) {
    return navigator.locks.request(LOCK_NAME, {mode: 'exclusive'}, task)
  }

  return task()
}
