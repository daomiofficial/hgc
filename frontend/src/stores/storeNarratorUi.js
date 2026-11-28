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
  // Dritte Stufe: flache Leiste am unteren Rand (nur ein Chevron-Up).
  const peek = ref(false)

  function collapse() {
    /*
     * Mini-Stufe ist vorübergehend deaktiviert: Einklappen führt direkt in
     * die Peek-Leiste (wie `minimize`). Mini-Markup/-CSS bleiben erhalten,
     * damit die Stufe später wieder aktiviert werden kann.
     */
    collapsed.value = true
    peek.value = true
  }

  function expand() {
    collapsed.value = false
    peek.value = false
  }

  function minimize() {
    collapsed.value = true
    peek.value = true
  }

  function reset() {
    collapsed.value = false
    peek.value = false
  }

  return {collapsed, peek, collapse, expand, minimize, reset}
})
