/**
 * File-Link-Store (Phase A, Schema v2)
 *
 * Gruppiert Assets aus den bestehenden Stores (Video, Audio, Sources).
 * Keine Dateien, keine Handles, keine Duplikate: nur `{store, id}`.
 * Die Suche läuft weiter über die Asset-Stores; Links werden nachgeschlagen.
 *
 * Persistenz:
 * - `ready` verhindert, dass eine frühe Mutation vor dem ersten Laden den
 *   bestehenden Stand überschreibt; Schreibvorgänge laufen seriell.
 * - Schema v2 führt Grabsteine (`tombstones`) für gelöschte Links mit
 *   `{deletedAt, deviceId}`; sie verhindern Wiederbelebung durch alte
 *   Geräte-/Server-Stände und werden nach 30 Tagen aufgeräumt.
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
  normalizeFileLinksPayload
} from '@/utils/files/fileLinks'

export const useStoreFileLinks = defineStore(
  'storeFileLinks',
  () => {
    const links = ref([])
    const tombstones = ref({})
    const loaded = ref(false)

    let loadPromise = null
    let writeQueue = Promise.resolve()

    const linkById = computed(
      () => new Map(links.value.map(link => [link.id, link]))
    )

    function currentPayload(now = Date.now()) {
      return normalizeFileLinksPayload({
        links: links.value,
        tombstones: tombstones.value
      }, {now})
    }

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
          const payload = normalizeFileLinksPayload(stored)

          links.value = payload.links
          tombstones.value = payload.tombstones

          // v1/Altbestand einmalig still auf Schema v2 heben.
          if (stored !== null && stored !== undefined) {
            const storedSchema = Number(stored?.schemaVersion) || 1

            if (
              storedSchema !== payload.schemaVersion ||
              JSON.stringify(stored) !== JSON.stringify(payload)
            ) {
              await storageService.save(
                STORAGE_KEYS.fileLinks,
                payload,
                null,
                {silent: true}
              )
            }
          }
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
        const payload = currentPayload()

        links.value = payload.links
        tombstones.value = payload.tombstones

        await storageService.save(STORAGE_KEYS.fileLinks, payload)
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
      const deletedAt = Date.now()
      const deviceId = storageService.getDeviceId()
      const nextTombstones = {...tombstones.value}

      for (const link of links.value) {
        nextTombstones[link.id] = {deletedAt, deviceId}
      }

      links.value = []
      tombstones.value = nextTombstones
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

      if (tombstones.value[link.id]) {
        const nextTombstones = {...tombstones.value}
        delete nextTombstones[link.id]
        tombstones.value = nextTombstones
      }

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
        if (tombstones.value[id]) {
          const nextTombstones = {...tombstones.value}
          delete nextTombstones[id]
          tombstones.value = nextTombstones
        }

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
      tombstones.value = {
        ...tombstones.value,
        [id]: {
          deletedAt: Date.now(),
          deviceId: storageService.getDeviceId()
        }
      }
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
      tombstones,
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
