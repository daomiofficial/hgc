/**
 * -------------------------------------------------------------------------
 * User-Sprachtexte
 *
 * Speichert individuelle Überschreibungen für Texte, die nicht (oder nicht
 * passend) in vue-i18n liegen. Priorität bei der Auflösung:
 * User-Eintrag → i18n → Kontext-Fallback. Der Eintrag ist an
 * `context/entityId/field/locale` gebunden, nicht an einen i18n-Key; er
 * gewinnt deshalb auch gegen später ergänzte oder geänderte i18n-Texte.
 *
 * Jeder Eintrag hat eine stabile ID und `updatedAt`, damit der Dreier-Merge
 * pro Eintrag entscheiden kann. Leere Werte werden nicht gespeichert.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {normalizeAppLocale} from '@/i18n/locale'
import {
  LANGUAGE_TEXT_REWRITES,
  LANGUAGE_TEXT_SEEDS,
  LANGUAGE_TEXT_SEED_VERSION
} from '@/data/i18n/seedLanguageTexts'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

const STORE_SCHEMA = 1

export function languageTextId(context, entityId, field, locale) {
  return [
    String(context || '').trim(),
    String(entityId || '').trim(),
    String(field || '').trim(),
    normalizeAppLocale(locale)
  ].join(':')
}

function normalizeText(entry) {
  const context = String(entry?.context || '').trim()
  const entityId = String(entry?.entityId || '').trim()
  const field = String(entry?.field || '').trim()
  const locale = normalizeAppLocale(entry?.locale)
  const value = String(entry?.value || '').trim()

  if (!context || !entityId || !field || !value) {
    return null
  }

  return {
    id: languageTextId(context, entityId, field, locale),
    context,
    entityId,
    field,
    locale,
    value,
    updatedAt: Number.isFinite(Number(entry?.updatedAt))
      ? Number(entry.updatedAt)
      : Date.now()
  }
}

export const useStoreLanguageTexts = defineStore(
  'storeLanguageTexts',
  () => {

    // region STATE

    const texts = ref([])

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const stored = await storageService.load(STORAGE_KEYS.languageTexts)

      const normalized = (Array.isArray(stored?.texts) ? stored.texts : [])
        .map(normalizeText)
        .filter(Boolean)
      const seedVersion = Number(stored?.seedVersion) || 0
      let changed = false

      if (seedVersion < LANGUAGE_TEXT_SEED_VERSION) {
        const existing = new Set(normalized.map(entry => entry.id))

        for (const seed of LANGUAGE_TEXT_SEEDS) {
          // Seeds starten mit Stempel 0: Eine echte Nutzer-Übersetzung
          // (auch vom Server) gewinnt im Merge.
          const entry = normalizeText({...seed, updatedAt: 0})

          if (entry && !existing.has(entry.id)) {
            normalized.push(entry)
            existing.add(entry.id)
          }
        }

        // Benannte Seed-Texte, die sich nachträglich geändert haben, nur
        // dann aktualisieren, wenn der Nutzer sie nicht angepasst hat.
        for (const rewrite of LANGUAGE_TEXT_REWRITES) {
          const id = languageTextId(
            rewrite.context,
            rewrite.entityId,
            rewrite.field,
            rewrite.locale
          )
          const entry = normalized.find(item => item.id === id)

          if (entry && entry.value === rewrite.from) {
            entry.value = rewrite.to
            entry.updatedAt = Date.now()
          }
        }

        changed = true
      }

      texts.value = normalized

      if (changed) {
        await saveStore()
      }
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.languageTexts, {
        schema: STORE_SCHEMA,
        seedVersion: LANGUAGE_TEXT_SEED_VERSION,
        texts: texts.value
      })
    }

    function resetStore() {
      texts.value = []
      saveStore()
    }

    function getText({context, entityId, field, locale}) {
      const id = languageTextId(context, entityId, field, locale)
      const entry = texts.value.find(item => item.id === id)

      return entry?.value ?? null
    }

    function getTextsFor(context, entityId, field) {
      const prefix = languageTextId(context, entityId, field, '')
        .replace(/:(?:de|en)$/, '')

      return texts.value.filter(item => item.id.startsWith(`${prefix}:`))
    }

    function setText({context, entityId, field, locale, value}) {
      const id = languageTextId(context, entityId, field, locale)
      const normalizedValue = String(value || '').trim()
      const index = texts.value.findIndex(item => item.id === id)

      if (!normalizedValue) {
        if (index !== -1) {
          texts.value = texts.value.filter(item => item.id !== id)
          saveStore()
        }

        return null
      }

      const entry = normalizeText({
        context,
        entityId,
        field,
        locale,
        value: normalizedValue,
        updatedAt: Date.now()
      })

      if (!entry) {
        return null
      }

      if (index === -1) {
        texts.value = [...texts.value, entry]
      } else {
        texts.value = texts.value.map(item => (
          item.id === id ? entry : item
        ))
      }

      saveStore()

      return entry
    }

    function removeText({context, entityId, field, locale}) {
      const id = languageTextId(context, entityId, field, locale)
      const next = texts.value.filter(item => item.id !== id)

      if (next.length !== texts.value.length) {
        texts.value = next
        saveStore()
      }
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      texts,

      loadStore,
      saveStore,
      resetStore,

      getText,
      getTextsFor,
      setText,
      removeText
    }

    // endregion PUBLIC API
  }
)
