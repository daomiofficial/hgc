/**
 * Modul-Kontext (provide/inject): Module lösen ihren Eintrag über die
 * umgebende Seite auf, statt fest am RLG-Page-Store zu hängen.
 *
 * - RLG `PageBuilder` liefert den RLG-Page-Store.
 * - `/dailies` liefert den Dailies-Page-Store.
 * - Ohne Provider (z. B. `RLGModuleDialog`, `QuestLogPage`) gilt der
 *   RLG-Page-Store als Fallback, damit Bestehendes unverändert bleibt.
 */

import {computed, inject, provide} from 'vue'

import {useRLGPagesStore} from '@/stores/RLG/page-store'

const MODULE_PAGE_STORE_KEY = Symbol('hgc-module-page-store')

export function provideModulePageStore(store) {
  provide(MODULE_PAGE_STORE_KEY, store)
  return store
}

export function useModulePageStore() {
  const injected = inject(MODULE_PAGE_STORE_KEY, null)
  return injected ?? useRLGPagesStore()
}

/**
 * Liefert den Eintrag (`entry`), dessen `data[0]` (`data`) und eine
 * Save-Funktion für den Kontext der aktuellen Seite.
 */
export function useModuleInstance(id) {
  const pageStore = useModulePageStore()

  const entry = computed(() => pageStore.findModule(id))

  const data = computed(() => {
    const current = entry.value

    if (!current) {
      return null
    }

    if (!Array.isArray(current.data)) {
      current.data = []
    }

    if (!current.data[0] || typeof current.data[0] !== 'object') {
      current.data[0] = {}
    }

    return current.data[0]
  })

  function save() {
    return pageStore.saveStore()
  }

  return {entry, data, save, pageStore}
}
