/**
 * File-Link-Store (Phase A)
 *
 * Gruppiert Assets aus den bestehenden Stores (Video, Audio, Sources).
 * Keine Dateien, keine Handles, keine Duplikate: nur `{store, id}`.
 * Die Suche läuft weiter über die Asset-Stores; Links werden nachgeschlagen.
 *
 * Persistenz: `ready` verhindert, dass eine frühe Mutation vor dem ersten
 * Laden den bestehenden Stand überschreibt; Schreibvorgänge laufen seriell.
 */

import {computed, ref} from 'vue'
import {defineStore} from 'pinia'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {
  assetRefKey,
  createFileLinkId,
  normalizeAssetRef,
  normalizeFileLink,
  normalizeFileLinks
} from '@/utils/files/fileLinks'

export const useStoreFileLinks = defineStore(
  'storeFileLinks',
  () => {
    const links = ref([])
    const loaded = ref(false)

    let loadPromise = null
    let writeQueue = Promise.resolve()

    const linkById = computed(
      () => new Map(links.value.map(link => [link.id, link]))
    )

    function getLink(linkId) {
      return linkById.value.get(String(linkId || '')) ?? null
    }

    function linksForAsset(store, id, assetKey = '') {
      const legacyKey = store && id ? `${store}:${id}` : ''
      const stableKey = String(assetKey || '').trim()

      return links.value.filter(link =>
        link.assets.some(ref =>
          (ref.store === store && ref.id === id) ||
          (stableKey && ref.assetKey === stableKey) ||
          (legacyKey && assetRefKey(ref) === legacyKey)
        )
      )
    }

    function assetsForLink(linkId) {
      return [...(getLink(linkId)?.assets ?? [])]
    }

    async function loadStore({force = false} = {}) {
      if (loaded.value && !force) {
        return
      }

      if (loadPromise) {
        return loadPromise
      }

      loadPromise = (async () => {
        if (force) {
          // Laufende Schreibvorgänge abschließen, erst dann neu lesen.
          await writeQueue
        }

        try {
          const stored = await storageService.load(STORAGE_KEYS.fileLinks)

          links.value = normalizeFileLinks(stored)
        } catch (error) {
          console.error('[FileLinks] Laden fehlgeschlagen:', error)
        } finally {
          loaded.value = true
        }
      })().finally(() => {
        loadPromise = null
      })

      return loadPromise
    }

    async function reloadStore() {
      await loadStore({force: true})
    }

    function saveStore() {
      const task = writeQueue
      .catch(() => {})
      .then(async () => {
        await ready
        await storageService.save(STORAGE_KEYS.fileLinks, {
          schemaVersion: 1,
          links: links.value
        })
      })

      writeQueue = task.catch(() => {})
      return task
    }

    async function persist() {
      try {
        await saveStore()
      } catch (error) {
        console.error('[FileLinks] Speichern fehlgeschlagen:', error)
      }
    }

    async function resetStore() {
      await ready
      links.value = []
      loaded.value = true
      await persist()
    }

    async function createLink(payload = {}) {
      await ready
      const now = Date.now()
      const link = normalizeFileLink({
        id: createFileLinkId(),
        title: payload.title || 'Neuer File Link',
        tags: payload.tags,
        coverAssetId: payload.coverAssetId,
        assets: payload.assets,
        createdAt: now,
        updatedAt: now
      })

      links.value = [...links.value, link]
      await persist()

      return link
    }

    async function updateLink(linkId, patch = {}) {
      await ready
      const id = String(linkId || '')
      let updated = null

      links.value = links.value.map(link => {
        if (link.id !== id) {
          return link
        }

        updated = normalizeFileLink({
          ...link,
          ...patch,
          id: link.id,
          updatedAt: Date.now()
        })

        return updated
      })

      if (updated) {
        await persist()
      }

      return updated
    }

    async function removeLink(linkId) {
      await ready
      const id = String(linkId || '')
      const next = links.value.filter(link => link.id !== id)

      if (next.length === links.value.length) {
        return false
      }

      links.value = next
      await persist()

      return true
    }

    async function addAsset(linkId, refValue) {
      await ready
      const ref = normalizeAssetRef(refValue)

      if (!ref) {
        return null
      }

      const link = getLink(linkId)

      if (!link) {
        return null
      }

      if (link.assets.some(item =>
        assetRefKey(item) === assetRefKey(ref) ||
        (item.store === ref.store && item.id === ref.id)
      )) {
        return link
      }

      return updateLink(linkId, {assets: [...link.assets, ref]})
    }

    async function removeAsset(linkId, refValue) {
      await ready
      const link = getLink(linkId)
      const ref = normalizeAssetRef(refValue)
      const key = assetRefKey(ref)

      if (!link || !key) {
        return null
      }

      return updateLink(linkId, {
        assets: link.assets.filter(item =>
          assetRefKey(item) !== key &&
          !(item.store === ref.store && item.id === ref.id)
        )
      })
    }

    // Erster Ladevorgang startet automatisch; Mutationen warten auf `ready`.
    const ready = loadStore()

    return {
      links,
      loaded,
      ready,
      linkById,
      getLink,
      linksForAsset,
      assetsForLink,
      loadStore,
      reloadStore,
      saveStore,
      resetStore,
      createLink,
      updateLink,
      removeLink,
      addAsset,
      removeAsset
    }
  }
)
