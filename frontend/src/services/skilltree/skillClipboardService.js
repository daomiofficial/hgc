/**
 * -------------------------------------------------------------------------
 * Skill-Clipboard-Service
 *
 * App-interne Zwischenablage für Skilltree-Nodes (kein System-Clipboard).
 * Ein fester localStorage-Key, damit Kopien auch über Tree-Wechsel und
 * Reloads hinweg verfügbar bleiben – aber bewusst NICHT in der
 * Storage-Registry (flüchtiger UI-Zustand: kein Backup, kein Sync).
 *
 * Format v2 speichert mehrere Nodes (`nodes`) für Multi-Select-Kopien.
 * v1-Payloads (`node`) werden weiter gelesen, damit alte Kopien nicht
 * verloren gehen.
 *
 * Grenzen: nur Daten, keine Kanten. Verbindungen werden beim Einfügen
 * bewusst nicht mitgenommen.
 * -------------------------------------------------------------------------
 */

const STORAGE_KEY = 'hgc-skilltree-clipboard'
const FORMAT = 'hgc-skill-clipboard'
const FORMAT_VERSION = 2

function deepClone(value) {
  return JSON.parse(JSON.stringify(value))
}

/** Nodes aus v1-/v2-Payload lesen (immer ein Array). */
function payloadNodes(payload) {
  if (Array.isArray(payload?.nodes)) {
    return payload.nodes.filter(node => Boolean(node?.id))
  }

  if (payload?.node?.id) {
    return [payload.node]
  }

  return []
}

export const skillClipboardService = {
  storageKey: STORAGE_KEY,

  /**
   * Liest die Zwischenablage defensiv: Ein kaputter oder veralteter Eintrag
   * darf den Skilltree nicht blockieren.
   *
   * @returns {{nodes: object[], sourceTreeId: string|null, copiedAt: number,
   *   formatVersion: number}|null}
   */
  read() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)

      if (!raw) {
        return null
      }

      const payload = JSON.parse(raw)

      if (payload?.format !== FORMAT) {
        return null
      }

      const nodes = payloadNodes(payload)

      if (!nodes.length) {
        return null
      }

      return {
        nodes,
        sourceTreeId: payload.sourceTreeId ?? null,
        copiedAt: Number(payload.copiedAt) || 0,
        formatVersion: Number(payload.formatVersion) || 1
      }
    } catch {
      return null
    }
  },

  /**
   * Legt die Nodes als tiefe Kopie ab (eine Kopie, immer überschreiben).
   * @returns {boolean} false bei Speicherfehler (z. B. Quota).
   */
  write(nodes, {sourceTreeId = null} = {}) {
    const list = (Array.isArray(nodes) ? nodes : [nodes])
      .filter(node => Boolean(node?.id))

    if (!list.length) {
      return false
    }

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        format: FORMAT,
        formatVersion: FORMAT_VERSION,
        copiedAt: Date.now(),
        sourceTreeId,
        nodes: deepClone(list)
      }))

      return true
    } catch (error) {
      console.error('[Skilltree] Kopieren fehlgeschlagen:', error)

      return false
    }
  },

  clear() {
    try {
      localStorage.removeItem(STORAGE_KEY)
    } catch {
      // Speicher nicht verfügbar – dann ist auch nichts zu löschen.
    }
  }
}
