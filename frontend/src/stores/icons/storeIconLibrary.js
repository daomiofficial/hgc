/**
 * -------------------------------------------------------------------------
 * Icon-Bibliothek
 *
 * Wiederverwendbare User-Präferenzen für Icon-Namen (aktuell MDI):
 * Favoriten und zuletzt genutzte Icons. Der Store ist bewusst generisch
 * gehalten, damit weitere Icon-Felder dieselbe Bibliothek nutzen können.
 *
 * Sync + Fullbackup; pro Eintrag `id`/`updatedAt`, damit der Dreier-Merge
 * Favoriten und Nutzung pro Icon paaren kann.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {computed, ref} from 'vue'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {normalizeMdiIconName} from '@/utils/iconUtils'

const STORE_SCHEMA = 1
const MAX_RECENT = 12
export const MAX_ICON_FAVORITES = 50

function normalizeEntry(entry) {
  const id = normalizeMdiIconName(entry?.id ?? entry?.icon)

  if (!id) {
    return null
  }

  return {
    id,
    favorite: entry?.favorite === true,
    lastUsedAt: Number(entry?.lastUsedAt) || 0,
    updatedAt: Number(entry?.updatedAt) || 0
  }
}

function normalizeEntries(entries) {
  const byId = new Map()

  for (const entry of Array.isArray(entries) ? entries : []) {
    const normalized = normalizeEntry(entry)

    if (normalized) {
      byId.set(normalized.id, normalized)
    }
  }

  return [...byId.values()]
}

/**
 * Mehr als `MAX_ICON_FAVORITES` Favoriten: die neuesten behalten, ältere
 * zu „zuletzt genutzt“ herabstufen (oder entfernen, wenn nie genutzt).
 */
function applyFavoriteLimit(entries) {
  const favorites = entries
    .filter(entry => entry.favorite)
    .sort((left, right) => right.updatedAt - left.updatedAt)

  if (favorites.length <= MAX_ICON_FAVORITES) {
    return entries
  }

  const keep = new Set(
    favorites.slice(0, MAX_ICON_FAVORITES).map(entry => entry.id)
  )

  return entries
    .filter(entry => !entry.favorite || keep.has(entry.id) || entry.lastUsedAt > 0)
    .map(entry => (
      entry.favorite && !keep.has(entry.id)
        ? {...entry, favorite: false}
        : entry
    ))
}

export const useStoreIconLibrary = defineStore(
  'storeIconLibrary',
  () => {
    // region STATE

    const icons = ref([])

    // endregion STATE

    // region COMPUTED

    const favoriteIcons = computed(() => (
      icons.value
        .filter(entry => entry.favorite)
        .sort((left, right) => right.updatedAt - left.updatedAt)
        .map(entry => entry.id)
    ))

    const recentIcons = computed(() => (
      icons.value
        .filter(entry => !entry.favorite && entry.lastUsedAt > 0)
        .sort((left, right) => right.lastUsedAt - left.lastUsedAt)
        .slice(0, MAX_RECENT)
        .map(entry => entry.id)
    ))

    const favoriteLimitReached = computed(
      () => favoriteIcons.value.length >= MAX_ICON_FAVORITES
    )

    // endregion COMPUTED

    // region FUNCTIONS

    async function loadStore() {
      const stored = await storageService.load(STORAGE_KEYS.iconLibrary)

      if (stored) {
        const normalized = normalizeEntries(stored.icons)
        const hadTooManyFavorites =
          normalized.filter(entry => entry.favorite).length > MAX_ICON_FAVORITES

        icons.value = applyFavoriteLimit(normalized)

        if (hadTooManyFavorites) {
          await saveStore()
        }

        return
      }

      // Einmalige Migration der kurzen Config-Lösung (`hgc-config`).
      const legacy = await storageService.load(STORAGE_KEYS.config)
      const favorites = Array.isArray(legacy?.quickButtonIconFavorites)
        ? legacy.quickButtonIconFavorites
        : []
      const recent = Array.isArray(legacy?.quickButtonIconRecent)
        ? legacy.quickButtonIconRecent
        : []
      const byId = new Map()
      const now = Date.now()

      favorites.forEach((value, index) => {
        const id = normalizeMdiIconName(value)

        if (id && !byId.has(id)) {
          byId.set(id, {
            id,
            favorite: true,
            lastUsedAt: 0,
            updatedAt: now - index
          })
        }
      })

      recent.forEach((value, index) => {
        const id = normalizeMdiIconName(value)

        if (id && !byId.has(id)) {
          byId.set(id, {
            id,
            favorite: false,
            lastUsedAt: now - index,
            updatedAt: now - index
          })
        }
      })

      icons.value = applyFavoriteLimit([...byId.values()])

      if (icons.value.length > 0) {
        await saveStore()
      }
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.iconLibrary, {
        schema: STORE_SCHEMA,
        icons: icons.value
      })
    }

    function resetStore() {
      icons.value = []
      saveStore()
    }

    function findEntry(id) {
      return icons.value.find(entry => entry.id === id) ?? null
    }

    function isFavorite(value) {
      const id = normalizeMdiIconName(value)
      const entry = id ? findEntry(id) : null

      return entry?.favorite === true
    }

    /**
     * @returns {'added'|'removed'|'limit'} Ergebnis für den UI-Hinweis.
     */
    function toggleFavorite(value) {
      const id = normalizeMdiIconName(value)

      if (!id) {
        return null
      }

      const now = Date.now()
      const entry = findEntry(id)

      if (entry?.favorite) {
        entry.favorite = false
        entry.updatedAt = now
        saveStore()

        return 'removed'
      }

      if (favoriteLimitReached.value) {
        return 'limit'
      }

      if (entry) {
        entry.favorite = true
        entry.updatedAt = now
      } else {
        icons.value = [
          ...icons.value,
          {
            id,
            favorite: true,
            lastUsedAt: 0,
            updatedAt: now
          }
        ]
      }

      saveStore()

      return 'added'
    }

    function markUsed(value) {
      const id = normalizeMdiIconName(value)

      if (!id) {
        return
      }

      const now = Date.now()
      const entry = findEntry(id)

      if (entry) {
        entry.lastUsedAt = now
        entry.updatedAt = now
      } else {
        icons.value = [
          ...icons.value,
          {
            id,
            favorite: false,
            lastUsedAt: now,
            updatedAt: now
          }
        ]
      }

      pruneRecent()
      saveStore()
    }

    /**
     * Nicht-Favoriten auf die letzten `MAX_RECENT` Nutzungen begrenzen;
     * Favoriten bleiben unabhängig davon erhalten.
     */
    function pruneRecent() {
      const nonFavorites = icons.value
        .filter(entry => !entry.favorite)
        .sort((left, right) => right.lastUsedAt - left.lastUsedAt)

      if (nonFavorites.length <= MAX_RECENT) {
        return
      }

      const keep = new Set(nonFavorites.slice(0, MAX_RECENT).map(entry => entry.id))

      icons.value = icons.value.filter(
        entry => entry.favorite || keep.has(entry.id)
      )
    }

    // endregion FUNCTIONS

    // region INITIALIZATION

    const ready = loadStore()

    // endregion INITIALIZATION

    // region PUBLIC API

    return {
      icons,
      favoriteIcons,
      recentIcons,
      favoriteLimitReached,
      maxFavorites: MAX_ICON_FAVORITES,
      ready,

      loadStore,
      saveStore,
      resetStore,

      isFavorite,
      toggleFavorite,
      markUsed
    }

    // endregion PUBLIC API
  }
)
