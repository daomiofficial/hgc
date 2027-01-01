/**
 * -------------------------------------------------------------------------
 * Sources Store
 *
 * Beschreibung:
 * Verwaltet die persönlichen Quellen des Nutzers (Quellen-Tool).
 * Bewusst getrennt von den kuratierten "empfohlenen Quellen"
 * (data/knowledge/recommendedSources.js), die statisch bleiben.
 *
 * Online-Inhalte der Musik-/Video-Bibliothek leben vollständig hier
 * (kind music/video) und werden von den Bibliotheken über Adapter gelesen.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - source CRUD
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {ensureOnlineLibraryMigration} from '@/services/sources/onlineLibraryMigration'
import {LIBRARY_SEED_SOURCES} from '@/data/sources/seedLibrarySources'
import {
  SOURCE_KIND_VALUES,
  SOURCE_PROVIDER_VALUES,
  SOURCE_STORAGE_VALUES,
  detectSourceLink,
  isLocalSource,
  normalizeSource,
  normalizeSourceUrl,
  sourceExternalKey,
  sourceUrlKey,
  suggestSourceKindForLocalPath
} from '@/utils/sources/sourceModel'

export {
  SOURCE_KIND_VALUES,
  SOURCE_PROVIDER_VALUES,
  SOURCE_STORAGE_VALUES,
  detectSourceLink,
  isLocalSource,
  normalizeSource,
  normalizeSourceUrl,
  sourceUrlKey,
  suggestSourceKindForLocalPath
}

export const useStoreSources = defineStore(
  'storeSources',
  () => {

    // region STATE

    const sources = ref([])

    // endregion STATE


    // region FUNCTIONS

    let loadPromise = null

    function loadStore() {
      if (!loadPromise) {
        loadPromise = (async () => {
          await ensureOnlineLibraryMigration().catch(error => {
            console.error(
              'Online-Migration der Quellen fehlgeschlagen:',
              error
            )
          })

          const stored = await storageService.load(STORAGE_KEYS.sources)

          // Defekte, nicht-arrayförmige Bestände nicht überschreiben.
          if (stored != null && !Array.isArray(stored)) {
            return
          }

          const storedList = Array.isArray(stored) ? stored : []
          const normalized = storedList.map(normalizeSource)

          sources.value = normalized

          // Auslieferungs-Seeds (u. a. Testvideo) immer ergänzen, wenn sie
          // fehlen; bestehende Titel und Bearbeitungen bleiben unverändert.
          const seedsChanged = appendMissingLibrarySources(LIBRARY_SEED_SOURCES)

          // Altbestände/Importe einmal im neuen Schema persistieren, damit
          // ein späterer Sync-Push keine unnormalisierten Daten hochlädt.
          if (
            seedsChanged ||
            JSON.stringify(normalized) !== JSON.stringify(storedList)
          ) {
            try {
              await storageService.save(
                STORAGE_KEYS.sources,
                sources.value,
                null,
                {silent: true}
              )
            } catch (error) {
              console.error(
                'Normalisierte Quellen konnten nicht gespeichert werden:',
                error
              )
            }
          }
        })().finally(() => {
          loadPromise = null
        })
      }

      return loadPromise
    }

    async function saveStore({silent = false} = {}) {
      await storageService.save(
        STORAGE_KEYS.sources,
        sources.value,
        null,
        {silent}
      )
    }

    function resetStore() {
      sources.value = []

      saveStore()
    }

    // endregion FUNCTIONS


    // region SOURCES

    function addSource(source) {
      const newSource = normalizeSource({
        ...source,
        id: crypto.randomUUID()
      })

      sources.value.push(newSource)

      saveStore()

      return newSource
    }

    function updateSource(updatedSource) {
      const index = sources.value.findIndex(
        source => source.id === updatedSource.id
      )

      if (index === -1) {
        return
      }

      sources.value[index] = normalizeSource({
        ...sources.value[index],
        ...updatedSource,
        updatedAt: Date.now()
      })

      saveStore()
    }

    function getSource(id) {
      return sources.value.find(
        source => source.id === id
      )
    }

    /**
     * Schreibt mehrere Quellen-Änderungen in einem Rutsch (ein Save):
     * `updates` sind Patches per ID, `additions` neue Quellen. Wird für den
     * YouTube-Playlist-Import genutzt, damit eine Playlist nicht pro Eintrag
     * einzeln persistiert wird. Unbekannte Update-IDs werden ignoriert.
     */
    async function applySourceBatch({additions = [], updates = []} = {}) {
      let changed = false

      for (const patch of Array.isArray(updates) ? updates : []) {
        const id = String(patch?.id || '')
        const index = sources.value.findIndex(source => source.id === id)

        if (index === -1) {
          continue
        }

        sources.value[index] = normalizeSource({
          ...sources.value[index],
          ...patch,
          id,
          updatedAt: Date.now()
        })
        changed = true
      }

      for (const raw of Array.isArray(additions) ? additions : []) {
        if (!raw || typeof raw !== 'object') {
          continue
        }

        const next = normalizeSource({
          ...raw,
          id: raw.id || crypto.randomUUID()
        })

        if (sources.value.some(source => source.id === next.id)) {
          continue
        }

        sources.value.push(next)
        changed = true
      }

      if (changed) {
        await saveStore()
      }

      return changed
    }

    /**
     * Findet eine Quelle über den kanonisierten URL-Schlüssel
     * (ohne Protokoll, www., Tracking und Fragment).
     */
    function findSourceByUrl(url) {
      const key = sourceUrlKey(url)

      if (!key) {
        return null
      }

      return sources.value.find(
        source => sourceUrlKey(source.url) === key
      ) ?? null
    }

    /**
     * Findet eine YouTube-/Web-Quelle über Art + Anbieter + externe ID
     * (z. B. YouTube-Video-ID). Für die Online-Bibliotheken.
     */
    function findSourceByExternalId(kind, provider, externalId) {
      const key = sourceExternalKey({kind, provider, externalId})

      if (!key) {
        return null
      }

      return sources.value.find(
        source => sourceExternalKey(source) === key
      ) ?? null
    }

    /**
     * Ergänzt Quellen aus den Bibliotheks-Seeds (nur fehlende Identitäten).
     * Bestehende Quellen bleiben unverändert; eine ID aus den Seeds bleibt
     * erhalten, damit Workouts/Statistik-Referenzen stabil bleiben.
     */
    function appendMissingLibrarySources(entries) {
      let changed = false

      for (const raw of Array.isArray(entries) ? entries : []) {
        const probe = normalizeSource(raw)

        if (!probe.name && !probe.url && !probe.localPath) {
          continue
        }

        const externalKey = sourceExternalKey(probe)
        const urlKey = sourceUrlKey(probe.url)
        const existing = sources.value.find(source =>
          source.id === probe.id ||
          (externalKey && sourceExternalKey(source) === externalKey) ||
          (
            urlKey &&
            source.kind === probe.kind &&
            sourceUrlKey(source.url) === urlKey
          )
        )

        if (existing) {
          continue
        }

        sources.value.push(probe)
        changed = true
      }

      return changed
    }

    function addLibrarySources(entries) {
      const changed = appendMissingLibrarySources(entries)

      if (changed) {
        saveStore()
      }

      return changed
    }

    function deleteSource(id) {
      sources.value = sources.value.filter(
        source => source.id !== id
      )

      saveStore()
    }

    /**
     * Merkt "zuletzt benutzt" beim Öffnen einer Quelle.
     * Gedrosselt, damit nicht jeder Klick einen Sync-Lauf auslöst:
     * innerhalb von 5 Minuten bleibt der vorhandene Stempel stehen.
     */
    function markSourceUsed(id) {
      const source = getSource(id)

      if (!source) {
        return
      }

      const now = Date.now()

      if (source.lastUsedAt && now - source.lastUsedAt < 5 * 60 * 1000) {
        return
      }

      source.lastUsedAt = now

      saveStore()
    }

    // endregion SOURCES


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      sources,

      loadStore,
      saveStore,
      resetStore,

      addSource,
      updateSource,
      getSource,
      applySourceBatch,
      findSourceByUrl,
      findSourceByExternalId,
      addLibrarySources,
      deleteSource,
      markSourceUsed
    }

    // endregion PUBLIC API
  }
)
