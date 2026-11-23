/**
 * -------------------------------------------------------------------------
 * Narrator-Oberfläche (Memory)
 *
 * Der Einklapp-Zustand des globalen Narrators. Antworten, die ein Tool
 * öffnen (Seite, Modul, Menü, Musikbibliothek), klappen ihn automatisch zur
 * Kompaktleiste ein; eine neue Questline startet wieder aufgeklappt.
 * Kein Storage, kein Sync.
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'
import {defineStore} from 'pinia'

export const useStoreNarratorUi = defineStore('storeNarratorUi', () => {
  const collapsed = ref(false)

  function collapse() {
    collapsed.value = true
  }

  function expand() {
    collapsed.value = false
  }

  function reset() {
    collapsed.value = false
  }

  return {collapsed, collapse, expand, reset}
})
