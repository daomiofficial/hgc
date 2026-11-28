/**
 * -------------------------------------------------------------------------
 * Storyline Keeper (Memory-Store)
 *
 * Beschreibung:
 * Merkt sich, dass die Storyline eine interne Seite geöffnet hat (Befehl
 * oder klickbare Aktions-Zeile). Der globale Watcher in `MainLayout`
 * startet nach dem Seitenwechsel den Fallback „Storyline Keeper", sofern
 * keine programmierte Questline offen ist. Nur Memory – ein Reload soll
 * keinen Keeper nachträglich auslösen.
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'
import {defineStore} from 'pinia'

export const useStoreStorylineKeeper = defineStore(
  'storeStorylineKeeper',
  () => {
    // Ziel-Pfad, der den Keeper auslösen würde ('' = nicht scharf).
    const armedPath = ref('')

    /**
     * @param {string} path interner Ziel-Pfad (z. B. '/journal')
     */
    function arm(path) {
      armedPath.value = String(path || '')
    }

    function disarm() {
      armedPath.value = ''
    }

    return {
      armedPath,
      arm,
      disarm
    }
  }
)
