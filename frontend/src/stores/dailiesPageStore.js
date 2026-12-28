/**
 * -------------------------------------------------------------------------
 * Dailies Page Store (`hgc-dailies-page`)
 *
 * Layout der Heute-Seite (`/dailies`): geordnete Liste von Modulen in der
 * gleichen Form wie die RLG-Seiten (`{id, type, data: [{...}]}`).
 * `rlg.page`/`rlg.pages` bleiben unberührt; Module auf dieser Seite lösen
 * ihren Eintrag über den Modul-Kontext (`useModuleInstance`) hier auf.
 *
 * - Seed nur, wenn der Key noch nie gespeichert wurde (nie überschreiben).
 * - Beschädigte/unlesbare Bestände werden schreibgeschützt (Originale
 *   bleiben erhalten) statt still überschrieben.
 * - Speichern wartet auf den initialen Load und läuft seriell.
 * -------------------------------------------------------------------------
 */

import {computed, reactive, ref} from 'vue'
import {defineStore} from 'pinia'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {
  TODAY_GOALS_SEED_ID,
  createDailiesSeedModules,
  createModuleEntry,
  extractDailiesLayoutList,
  isLegacyDailiesSeedLayout,
  isPreGoalsDailiesSeedLayout,
  normalizeDailiesModule
} from '@/data/dailies/dailiesPageLayout'

const STORE_KEY = 'dailiesPage'

function normalizeId(id) {
  if (typeof id === 'string' && id.trim().length > 0) {
    return id
  }

  if (typeof id === 'number' && Number.isFinite(id)) {
    return String(id)
  }

  return ''
}

function createLegacyId(index, type, usedIds) {
  const base = `legacy-dailies-${index}-${type || 'module'}`
  let id = base
  let suffix = 1

  while (usedIds.has(id)) {
    id = `${base}-${suffix}`
    suffix += 1
  }

  usedIds.add(id)
  return id
}

export const useDailiesPageStore = defineStore(STORE_KEY, () => {

  // region STATE

  const modules = ref([])
  const dataProtection = reactive({
    locked: false
  })

  // endregion STATE


  // region DERIVED

  const allModules = computed(() => modules.value)

  // endregion DERIVED


  // region FUNCTIONS

  let snapshot = null
  let saveQueue = Promise.resolve()
  let warnedLocked = false

  async function loadStore() {
    const exists = await storageService.hasStoredValue(STORAGE_KEYS.dailiesPage)

    if (!exists) {
      modules.value = createDailiesSeedModules()
      dataProtection.locked = false
      snapshot = JSON.stringify(modules.value)
      return
    }

    const saved = await storageService.load(STORAGE_KEYS.dailiesPage)
    const extracted = saved === null || saved === undefined
      ? {list: [], recognized: false}
      : extractDailiesLayoutList(saved)

    if (!extracted.recognized) {
      dataProtection.locked = true
      modules.value = []
      snapshot = null
      console.error(
        `[DailiesPage] Layout unter "${STORAGE_KEYS.dailiesPage}" konnte ` +
        'nicht sicher gelesen werden. Die Originaldaten bleiben unverändert; ' +
        'Speichern ist gesperrt.'
      )
      return
    }

    const usedIds = new Set()
    const normalized = []

    extracted.list.forEach((entry, index) => {
      const module = normalizeDailiesModule(entry)

      if (!module) {
        return
      }

      const id = normalizeId(module.id)

      if (!id) {
        module.id = createLegacyId(index, module.type, usedIds)
      } else if (usedIds.has(id)) {
        // Doppelte IDs würden Vue-Keys/Modul-Kontext verwechseln.
        module.id = createLegacyId(index, module.type, usedIds)
      } else {
        usedIds.add(id)
      }

      normalized.push(module)
    })

    dataProtection.locked = false

    // Einmalige Seed-Migrationen: Nur exakt unveränderte Seed-Stände
    // bekommen neue Module. Jede Nutzer-Anpassung bleibt unangetastet;
    // vorhandene Module (oder ein erneuter Load nach erfolgreicher Migration)
    // verhindern Doppelung.
    // 1) Ganz alter Seed (ohne Sleep-Opener) → kompletter neuer Seed.
    // 2) Bisheriger Seed (mit Opener, ohne today-goals) → goals nach bars.
    let migrated = null

    if (isLegacyDailiesSeedLayout(normalized)) {
      migrated = createDailiesSeedModules()
    } else if (isPreGoalsDailiesSeedLayout(normalized)) {
      const next = []

      for (const module of normalized) {
        next.push(module)

        if (module?.id === 'seed-today-bars' || module?.type === 'today-bars') {
          next.push(createModuleEntry('today-goals', {
            id: TODAY_GOALS_SEED_ID
          }))
        }
      }

      migrated = next
    }

    if (migrated) {
      const previousJson = JSON.stringify(normalized)

      modules.value = migrated
      snapshot = previousJson

      try {
        await storageService.save(STORAGE_KEYS.dailiesPage, migrated)
        snapshot = JSON.stringify(migrated)
      } catch (error) {
        console.error(
          '[DailiesPage] Seed-Migration konnte nicht gespeichert werden:',
          error
        )
      }

      return
    }

    modules.value = normalized
    snapshot = JSON.stringify(modules.value)
  }

  async function persistStore() {
    await ready

    if (dataProtection.locked) {
      if (!warnedLocked) {
        warnedLocked = true
        console.error(
          `[DailiesPage] Speichern von "${STORAGE_KEYS.dailiesPage}" ` +
          'übersprungen: gespeicherte Daten waren nicht sicher lesbar.'
        )
      }
      return
    }

    const json = JSON.stringify(modules.value)

    if (json === snapshot) {
      return
    }

    await storageService.save(STORAGE_KEYS.dailiesPage, modules.value)
    snapshot = json
  }

  /** Serialisiert Speichervorgänge und wartet auf den initialen Load. */
  function saveStore() {
    saveQueue = saveQueue
      .then(persistStore)
      .catch(error => {
        console.error('[DailiesPage] Speichern fehlgeschlagen:', error)
      })

    return saveQueue
  }

  function findModule(id) {
    const key = normalizeId(id)

    return modules.value.find(entry => (
      entry.id === id ||
      (key !== '' && normalizeId(entry.id) === key)
    )) ?? null
  }

  function setModules(list) {
    modules.value = Array.isArray(list) ? list : []
  }

  function addModule(entry) {
    const module = normalizeDailiesModule(
      entry,
      normalizeId(entry?.id) || crypto.randomUUID()
    )

    if (!module) {
      return null
    }

    modules.value = [...modules.value, module]
    return module
  }

  function removeModule(id) {
    const key = normalizeId(id)

    modules.value = modules.value.filter(entry =>
      entry.id !== id &&
      (key === '' || normalizeId(entry.id) !== key)
    )
  }

  function reorderModules(ids) {
    const byId = new Map(modules.value.map(entry => [normalizeId(entry.id), entry]))
    const ordered = []

    for (const id of ids ?? []) {
      const entry = byId.get(normalizeId(id))

      if (entry) {
        ordered.push(entry)
        byId.delete(normalizeId(id))
      }
    }

    // Unbekannte/neuere Einträge nicht verlieren.
    for (const entry of modules.value) {
      if (byId.has(normalizeId(entry.id))) {
        ordered.push(entry)
      }
    }

    modules.value = ordered
  }

  function resetStore() {
    modules.value = []
    dataProtection.locked = false
    warnedLocked = false
    snapshot = null
    return saveStore()
  }

  // endregion FUNCTIONS


  // region INITIALIZATION

  const ready = loadStore()

  // endregion INITIALIZATION


  // region PUBLIC API

  return {
    modules,
    allModules,
    dataProtection,
    ready,

    loadStore,
    saveStore,
    findModule,
    setModules,
    addModule,
    removeModule,
    reorderModules,
    resetStore
  }

  // endregion PUBLIC API
})
