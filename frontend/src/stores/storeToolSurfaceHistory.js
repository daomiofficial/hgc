/**
 * -------------------------------------------------------------------------
 * Verlauf der geöffneten Tool-Flächen (Memory)
 *
 * Questline-Antworten öffnen Menüs, Dialoge oder die Musikbibliothek. Damit
 * man über den Zurück-Pfeil wieder herauskann, merkt sich dieser Store die
 * Reihenfolge (Stack). Kein Storage, kein Sync – reiner Sitzungszustand.
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'
import {defineStore} from 'pinia'

export const useStoreToolSurfaceHistory = defineStore(
  'storeToolSurfaceHistory',
  () => {
    const entries = ref([])

    function push(kind) {
      const value = String(kind || '').trim()

      if (!value) {
        return
      }

      if (entries.value.at(-1)?.kind === value) {
        return
      }

      entries.value = [
        ...entries.value,
        {id: crypto.randomUUID(), kind: value}
      ]
    }

    function remove(id) {
      entries.value = entries.value.filter(entry => entry.id !== id)
    }

    function clear() {
      entries.value = []
    }

    return {entries, push, remove, clear}
  }
)
