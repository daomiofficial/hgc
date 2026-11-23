/**
 * -------------------------------------------------------------------------
 * Sources Store
 *
 * Beschreibung:
 * Verwaltet die persönlichen Quellen des Nutzers (Quellen-Tool).
 * Bewusst getrennt von den kuratierten "empfohlenen Quellen"
 * (data/knowledge/recommendedSources.js), die statisch bleiben.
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

/**
 * Ergänzt fehlendes Schema, ergänzt "https://" und trimmt Textfelder.
 * So bleiben alte/importierte Einträge auch ohne Migration nutzbar.
 */
export function normalizeSourceUrl(url) {
  const trimmed = String(url || '').trim()

  if (!trimmed) {
    return ''
  }

  return /^https?:\/\//i.test(trimmed)
    ? trimmed
    : `https://${trimmed}`
}

/**
 * Vergleichs-Schlüssel einer URL für Dedupe: ohne Protokoll, `www.`,
 * Default-Port, Tracking-Parameter und Fragment. Die gespeicherte und
 * angezeigte URL bleibt unverändert – nur der Abgleich nutzt den Schlüssel.
 */
export function sourceUrlKey(url) {
  const normalized = normalizeSourceUrl(url)

  if (!normalized) {
    return ''
  }

  try {
    const parsed = new URL(normalized)
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '')
    const path = parsed.pathname.replace(/\/+$/, '')
    const query = [...parsed.searchParams.entries()]
      .filter(([key]) => !/^(utm_|fbclid$|gclid$)/i.test(key))
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([key, value]) => `${key}=${value}`)
      .join('&')

    return `${host}${path}${query ? `?${query}` : ''}`
  } catch {
    return normalized.toLowerCase()
  }
}

function normalizeTimestamp(value, fallback) {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }

  const parsed = Date.parse(value)

  return Number.isFinite(parsed) ? parsed : fallback
}

function normalizeCategory(value) {
  return String(value || '').trim()
}

function normalizeSubLink(subLink) {
  return {
    name: String(subLink.name || subLink.title || '').trim(),
    url: normalizeSourceUrl(subLink.url),
    description: String(subLink.description || '').trim()
  }
}

function normalizeSource(source) {
  const now = Date.now()

  return {
    id: source.id || crypto.randomUUID(),
    name: String(source.name || '').trim(),
    url: normalizeSourceUrl(source.url),
    description: String(source.description || '').trim(),
    category: normalizeCategory(source.category),
    // Tags sind für V2 vorgemerkt (einheitliches Vokabular + Autocomplete).
    tags: Array.isArray(source.tags)
      ? source.tags.map(tag => String(tag).trim()).filter(Boolean)
      : [],
    // 'skill' = aus einem Skill-Inhalt entstanden und darf mit ihm gehen.
    // 'manual' = im Quellen-Tool angelegt und bleibt immer bestehen.
    // Bestehende Einträge ohne Feld gelten bewusst als manuell.
    origin: source.origin === 'skill' ? 'skill' : 'manual',
    subLinks: Array.isArray(source.subLinks)
      ? source.subLinks
        .map(normalizeSubLink)
        .filter(subLink => subLink.name && subLink.url)
      : [],
    createdAt: normalizeTimestamp(source.createdAt, now),
    updatedAt: normalizeTimestamp(source.updatedAt, now),
    lastUsedAt: Number.isFinite(source.lastUsedAt)
      ? source.lastUsedAt
      : null
  }
}

export const useStoreSources = defineStore(
  'storeSources',
  () => {

    // region STATE

    const sources = ref([])

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const stored = await storageService.load(STORAGE_KEYS.sources)

      if (!Array.isArray(stored)) {
        return
      }

      sources.value = stored.map(normalizeSource)
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.sources, sources.value)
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
      findSourceByUrl,
      deleteSource,
      markSourceUsed
    }

    // endregion PUBLIC API
  }
)
