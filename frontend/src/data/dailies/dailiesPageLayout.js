/**
 * Dailies-Seite (`hgc-dailies-page`): Modul-Konfigurationen, Normalisierung
 * und Seed-Layout.
 *
 * Die Seite nutzt dieselbe Modulform wie die RLG-Seiten
 * (`{id, type, data: [{...}]}`), damit bestehende Module unverändert über
 * `ModuleSelector` gerendert werden können. Die `today-*`-Module speichern
 * hier nur ihre Konfiguration; Inhalte lesen sie read-only aus den
 * bestehenden Stores.
 */

import {
  DEFAULT_RLG_MODULE_TYPE,
  RLG_MODULE_TYPE_OPTIONS
} from '@/data/RLG/rlgModuleTypes'
import {
  normalizeContentItems,
  resolveContentDisplay
} from '@/data/dailies/contentItems'
import {
  DEFAULT_TODAY_OPENER_TARGET,
  TODAY_OPENER_TARGET_KINDS,
  resolveTodayOpenerTarget
} from '@/data/dailies/todayTargets'

export const TODAY_BARS_KEYS = Object.freeze([
  'dailies',
  'quests',
  'training',
  'nutrition',
  'sleep'
])

export const TODAY_DATA_TILES_KEYS = Object.freeze([
  'sleep',
  'activeDays',
  'reps',
  'xp',
  'journal'
])

export const TODAY_RANDOM_CATEGORIES = Object.freeze([
  'audio',
  'video',
  'journal',
  'sources'
])

export const TODAY_MODULE_ICONS = Object.freeze({
  'today-opener': 'mdi-rocket-launch-outline',
  'today-quote': 'mdi-format-quote-open',
  'today-random': 'mdi-shuffle-variant',
  'today-quick': 'mdi-lightning-bolt-outline',
  'today-data': 'mdi-chart-timeline-variant',
  'today-bars': 'mdi-target',
  'today-goals': 'mdi-format-list-checks',
  'today-focus': 'mdi-sitemap-outline',
  'today-achievements': 'mdi-trophy-outline'
})

export const TODAY_MODULE_TYPES = Object.freeze([
  'today-opener',
  'today-quote',
  'today-random',
  'today-quick',
  'today-data',
  'today-bars',
  'today-goals',
  'today-focus',
  'today-achievements'
])

export const TODAY_OPENER_SEED_ID = 'seed-today-opener-sleep'
export const TODAY_GOALS_SEED_ID = 'seed-today-goals'

export const DAILIES_MODULE_ICONS = Object.freeze({
  ...Object.fromEntries(
    RLG_MODULE_TYPE_OPTIONS.map(option => [option.value, option.icon])
  ),
  ...TODAY_MODULE_ICONS
})

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

// region TODAY CONFIG

/**
 * Liest die Bar-Schalter ohne Mutation (für Computeds/Template).
 * Fehlende oder kaputte Werte fallen auf den sinnvollen Default `true`.
 */
export function resolveTodayBarsConfig(data) {
  const bars = isPlainObject(data?.bars) ? data.bars : {}
  const resolved = {}

  for (const key of TODAY_BARS_KEYS) {
    resolved[key] = typeof bars[key] === 'boolean' ? bars[key] : true
  }

  return {bars: resolved}
}

/** Normalisiert `today-bars` in-place (Store-Load und Schreibpfade). */
export function normalizeTodayBarsData(data) {
  const target = isPlainObject(data) ? data : {}
  target.bars = resolveTodayBarsConfig(target).bars
  return target
}

/**
 * Liest die `today-goals`-Konfiguration ohne Mutation.
 * `sources` schaltet Dailies/Quests, `openKey` merkt die offene Zeile,
 * `multiOpen` erlaubt mehrere offene Zeilen, `feedback` steuert ruhige
 * Abschlussmeldungen, `celebratedDate` verhindert doppelte Feiern pro Tag.
 */
export function resolveTodayGoalsConfig(data) {
  const sources = isPlainObject(data?.sources) ? data.sources : {}
  const rawLimit = Number(data?.showAllLimit)
  const limit = Number.isFinite(rawLimit) && rawLimit >= 1
    ? Math.min(50, Math.floor(rawLimit))
    : 6

  return {
    sources: {
      dailies: typeof sources.dailies === 'boolean' ? sources.dailies : true,
      quests: typeof sources.quests === 'boolean' ? sources.quests : true
    },
    openKey: data?.openKey === 'dailies' || data?.openKey === 'quests'
      ? data.openKey
      : '',
    multiOpen: data?.multiOpen === true,
    showAllLimit: limit,
    feedback: data?.feedback !== false,
    celebratedDate: typeof data?.celebratedDate === 'string'
      ? data.celebratedDate.trim()
      : ''
  }
}

/** Normalisiert `today-goals` in-place (Store-Load und Schreibpfade). */
export function normalizeTodayGoalsData(data) {
  const target = isPlainObject(data) ? data : {}
  const resolved = resolveTodayGoalsConfig(target)
  target.sources = resolved.sources
  target.openKey = resolved.openKey
  target.multiOpen = resolved.multiOpen
  target.showAllLimit = resolved.showAllLimit
  target.feedback = resolved.feedback
  target.celebratedDate = resolved.celebratedDate
  return target
}

/** Liest die Tile-Schalter für `today-data` (Default: alle an). */
export function resolveTodayDataConfig(data) {
  const tiles = isPlainObject(data?.tiles) ? data.tiles : {}
  const resolved = {}

  for (const key of TODAY_DATA_TILES_KEYS) {
    resolved[key] = typeof tiles[key] === 'boolean' ? tiles[key] : true
  }

  return {tiles: resolved}
}

/** Normalisiert `today-data` in-place (Store-Load und Schreibpfade). */
export function normalizeTodayDataData(data) {
  const target = isPlainObject(data) ? data : {}
  target.tiles = resolveTodayDataConfig(target).tiles
  return target
}

function legacyTodayQuoteItems(data) {
  const quotes = Array.isArray(data?.quotes)
    ? data.quotes
      .filter(quote => typeof quote === 'string' && quote.trim())
      .map(quote => quote.trim())
    : []
  const videoId = typeof data?.videoId === 'string' ? data.videoId.trim() : ''

  if (data?.mode === 'video' && videoId) {
    return normalizeContentItems([{kind: 'video', mediaRef: videoId}])
  }

  return normalizeContentItems(quotes.map(text => ({kind: 'quote', title: text})))
}

/**
 * Liest die Impuls-Konfiguration. Bestand ohne `items` wird verlustfrei aus
 * der alten Form (`mode`, `quotes`, `videoId`) abgeleitet; die Altfelder
 * bleiben erhalten, falls ältere Stände sie noch erwarten.
 */
export function resolveTodayQuoteConfig(data) {
  const quotes = Array.isArray(data?.quotes)
    ? data.quotes
      .filter(quote => typeof quote === 'string' && quote.trim())
      .map(quote => quote.trim())
    : []
  const mode = data?.mode === 'video' ? 'video' : 'quotes'
  const videoId = typeof data?.videoId === 'string' ? data.videoId : ''
  const items = Array.isArray(data?.items)
    ? normalizeContentItems(data.items)
    : legacyTodayQuoteItems({mode, quotes, videoId})

  return {
    mode,
    quotes,
    videoId,
    items,
    display: resolveContentDisplay(data?.display)
  }
}

/** Normalisiert `today-quote` in-place (Store-Load und Schreibpfade). */
export function normalizeTodayQuoteData(data) {
  const target = isPlainObject(data) ? data : {}
  const resolved = resolveTodayQuoteConfig(target)

  target.mode = resolved.mode
  target.quotes = resolved.quotes
  target.videoId = resolved.videoId
  target.items = resolved.items
  target.display = resolved.display

  return target
}

/** Liest die Kategorie-Schalter für `today-random` (Default: alle an). */
export function resolveTodayRandomConfig(data) {
  const raw = data?.categories
  const resolved = {}

  for (const key of TODAY_RANDOM_CATEGORIES) {
    if (Array.isArray(raw)) {
      resolved[key] = raw.includes(key)
    } else if (isPlainObject(raw) && typeof raw[key] === 'boolean') {
      resolved[key] = raw[key]
    } else {
      resolved[key] = true
    }
  }

  return {categories: resolved}
}

/**
 * Normalisiert `today-random` in-place. Alt-/Importformen mit `categories`
 * als Array (Liste aktiver Keys) werden verlustfrei auf das Bool-Objekt
 * abgebildet; unbekannte Felder bleiben erhalten.
 */
export function normalizeTodayRandomData(data) {
  const target = isPlainObject(data) ? data : {}
  target.categories = resolveTodayRandomConfig(target).categories
  return target
}

/**
 * Liest die `today-opener`-Konfiguration ohne Mutation.
 * `title`/`label` sind optional (leer = i18n-Default), `target` fällt bei
 * unbekannter Art auf den Sleep-Dialog zurück; ungültige/leere Ziele einer
 * bekannten Art bleiben leer und werden in der UI inert dargestellt.
 */
export function resolveTodayOpenerConfig(data) {
  const title = typeof data?.title === 'string' ? data.title.trim() : ''
  const label = typeof data?.label === 'string' ? data.label.trim() : ''
  const target = normalizeTodayOpenerTarget(data?.target)

  return {title, label, target}
}

/** Sanitisiert ein `today-opener`-Ziel (Whitelist, sichere IDs). */
export function normalizeTodayOpenerTarget(rawTarget) {
  const raw = isPlainObject(rawTarget) ? rawTarget : {}
  const kind = typeof raw.kind === 'string' ? raw.kind.trim() : ''

  if (!TODAY_OPENER_TARGET_KINDS.includes(kind)) {
    return {
      kind: DEFAULT_TODAY_OPENER_TARGET.kind,
      value: DEFAULT_TODAY_OPENER_TARGET.value
    }
  }

  const value = typeof raw.value === 'string' ? raw.value.trim() : ''
  const resolved = resolveTodayOpenerTarget({kind, value})

  if (kind === 'rlg-module') {
    // Unbekannter Modultyp fällt sicher auf den Sleep-Dialog zurück.
    return {
      kind,
      value: resolved ? resolved.value : DEFAULT_RLG_MODULE_TYPE
    }
  }

  return {
    kind,
    value: resolved ? resolved.value : ''
  }
}

/** Normalisiert `today-opener` in-place (Store-Load und Schreibpfade). */
export function normalizeTodayOpenerData(data) {
  const target = isPlainObject(data) ? data : {}
  const resolved = resolveTodayOpenerConfig(target)

  target.title = resolved.title
  target.label = resolved.label
  target.target = resolved.target

  return target
}

export function createTodayModuleData(type, title = '') {
  if (type === 'today-opener') {
    return normalizeTodayOpenerData({
      title,
      label: '',
      target: {
        kind: DEFAULT_TODAY_OPENER_TARGET.kind,
        value: DEFAULT_TODAY_OPENER_TARGET.value
      }
    })
  }

  if (type === 'today-bars') {
    return normalizeTodayBarsData({title})
  }

  if (type === 'today-goals') {
    return normalizeTodayGoalsData({title})
  }

  if (type === 'today-data') {
    return normalizeTodayDataData({title})
  }

  if (type === 'today-quote') {
    return normalizeTodayQuoteData({
      title,
      items: [],
      display: 'cards'
    })
  }

  if (type === 'today-random') {
    return normalizeTodayRandomData({title})
  }

  return {title}
}

// endregion TODAY CONFIG

// region MODULE NORMALIZATION

/**
 * Normalisiert ein Modul, ohne Nutzerdaten wegzuwerfen (gleiche Regeln wie
 * der RLG-Page-Store, hier schlank gehalten). Defekte Bestände werden im
 * Speicher repariert; gespeichert wird erst bei einer echten Änderung.
 */
export function normalizeDailiesModule(entry, fallbackId = '') {
  if (entry === null || entry === undefined) {
    return null
  }

  if (!isPlainObject(entry)) {
    return {
      type: '',
      id: fallbackId,
      data: [{title: '', value: entry}]
    }
  }

  const rawId = typeof entry.id === 'string' || typeof entry.id === 'number'
    ? String(entry.id).trim()
    : ''

  entry.id = rawId || fallbackId
  entry.type = typeof entry.type === 'string' ? entry.type : ''

  if (!Array.isArray(entry.data)) {
    if (isPlainObject(entry.data)) {
      entry.data = [entry.data]
    } else if (entry.data === undefined || entry.data === null) {
      const legacyData = {}

      for (const key of Object.keys(entry)) {
        if (!['type', 'id', 'data'].includes(key)) {
          legacyData[key] = entry[key]
        }
      }

      entry.data = Object.keys(legacyData).length ? [legacyData] : []
    } else {
      entry.data = []
    }
  }

  if (entry.data.length === 0) {
    entry.data[0] = {}
  }

  if (!isPlainObject(entry.data[0])) {
    entry.data[0] = {title: '', value: entry.data[0]}
  }

  const data = entry.data[0]

  if (typeof data.title !== 'string') {
    data.title = data.title ?? ''
  }

  switch (entry.type) {
    case 'dailies':
      if (!Array.isArray(data.dailyQuests)) {
        data.dailyQuests = []
      }

      for (const daily of data.dailyQuests) {
        if (!daily || typeof daily !== 'object') continue
        if (!Array.isArray(daily.completedDates)) daily.completedDates = []
        if (!daily.values || typeof daily.values !== 'object') daily.values = {}
      }
      break

    case 'quests':
      if (!Array.isArray(data.quests)) {
        data.quests = []
      }
      break

    case 'sleep':
      if (![3, 7, 14, 30].includes(Number(data.rangeDays))) {
        data.rangeDays = 3
      }
      break

    case 'note':
      if (data.note === undefined) data.note = null
      break

    case 'bar':
      if (typeof data.barValue !== 'number') {
        data.barValue = Number(data.barValue) || 0
      }
      break

    case 'ticker':
      if (typeof data.tickerValue !== 'number') {
        data.tickerValue = Number(data.tickerValue) || 0
      }
      break

    case 'today-bars':
      normalizeTodayBarsData(data)
      break

    case 'today-goals':
      normalizeTodayGoalsData(data)
      break

    case 'today-data':
      normalizeTodayDataData(data)
      break

    case 'today-quote':
      normalizeTodayQuoteData(data)
      break

    case 'today-random':
      normalizeTodayRandomData(data)
      break

    case 'today-opener':
      normalizeTodayOpenerData(data)
      break

    default:
      break
  }

  return entry
}

/**
 * Erkennt die gespeicherte Layout-Form: Standard ist ein Modul-Array;
 * zusätzlich werden bekannte Wrapper-Objekte toleriert.
 */
export function extractDailiesLayoutList(saved) {
  if (Array.isArray(saved)) {
    return {list: saved, recognized: true}
  }

  if (isPlainObject(saved)) {
    for (const key of ['modules', 'layout', 'items', 'page']) {
      if (Array.isArray(saved[key])) {
        return {list: saved[key], recognized: true}
      }
    }

    if (typeof saved.type === 'string') {
      return {list: [saved], recognized: true}
    }
  }

  return {list: [], recognized: false}
}

// endregion MODULE NORMALIZATION

// region DEFAULTS

export function createModuleData(type, {title = '', barColor = ''} = {}) {
  switch (type) {
    case 'bar':
      return {title, barValue: 0, barColor}
    case 'vitals':
      return {title, hp: 68, hpMax: 100}
    case 'ticker':
      return {title, tickerValue: 0}
    case 'timer':
      return {
        title,
        message: '',
        durationHours: 0,
        durationMinutes: 5,
        durationSeconds: 0,
        repeatEnabled: false,
        repeatIntervalMinutes: 30,
        timerEndTime: null,
        timerPaused: false,
        timerRemaining: 0,
        timerRepeating: false,
        timerRepeatNextAt: null
      }
    case 'quests':
      return {title, quests: []}
    case 'dailies':
      return {title, dailyQuests: []}
    case 'sleep':
      return {title, rangeDays: 3}
    case 'note':
      return {title, note: ''}
    case 'inventory':
      return {title, items: []}
    case 'today-opener':
    case 'today-bars':
    case 'today-goals':
    case 'today-data':
    case 'today-quote':
    case 'today-random':
    case 'today-quick':
    case 'today-focus':
    case 'today-achievements':
      return createTodayModuleData(type, title)
    default:
      return {title}
  }
}

export function createModuleEntry(type, {id, title = '', barColor = ''} = {}) {
  const moduleId = id || crypto.randomUUID()

  return normalizeDailiesModule({
    type,
    id: moduleId,
    data: [createModuleData(type, {title, barColor})]
  }, moduleId)
}

/**
 * Bisherige Seed-Reihenfolge (vor `today-opener`). Dient der einmaligen
 * Migration unveränderter Alt-Layouts; nicht für neue Seeds verwenden.
 */
export function createLegacyDailiesSeedModules() {
  return [
    createModuleEntry('today-quote', {id: 'seed-today-quote'}),
    createModuleEntry('today-random', {id: 'seed-today-random'}),
    createModuleEntry('today-quick', {id: 'seed-today-quick'}),
    createModuleEntry('today-data', {id: 'seed-today-data'}),
    createModuleEntry('today-bars', {id: 'seed-today-bars'}),
    createModuleEntry('dailies', {id: 'seed-dailies', title: 'Dailies'}),
    createModuleEntry('today-achievements', {id: 'seed-today-achievements'})
  ]
}

/**
 * Seed-Stand nach dem Sleep-Opener (vor `today-goals`). Dient der einmaligen
 * Migration exakt unveränderter Seiten; nicht für neue Seeds verwenden.
 */
export function createPreGoalsDailiesSeedModules() {
  return [
    createModuleEntry('today-opener', {id: TODAY_OPENER_SEED_ID}),
    ...createLegacyDailiesSeedModules()
  ]
}

/**
 * Seed-Reihenfolge (nur frische Keys): Schnellstart (Sleep-Opener) →
 * Impuls → Überrasch mich → Schnellzugriff → Tagesdaten → Tagesfortschritt →
 * Tagesziele → Dailies → Erfolge. Feste IDs halten den Seed über Reloads
 * deterministisch.
 */
export function createDailiesSeedModules() {
  const modules = createLegacyDailiesSeedModules()
  const barsIndex = modules.findIndex(entry => entry.id === 'seed-today-bars')
  const insertAt = barsIndex >= 0 ? barsIndex + 1 : modules.length

  modules.splice(insertAt, 0, createModuleEntry('today-goals', {
    id: TODAY_GOALS_SEED_ID
  }))

  return [
    createModuleEntry('today-opener', {id: TODAY_OPENER_SEED_ID}),
    ...modules
  ]
}

function stableStringify(value) {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`
  }

  if (isPlainObject(value)) {
    const keys = Object.keys(value).sort()

    return `{${keys.map(key => (
      `${JSON.stringify(key)}:${stableStringify(value[key])}`
    )).join(',')}}`
  }

  return JSON.stringify(value) ?? 'null'
}

function moduleComparable(entry) {
  return {
    id: String(entry?.id ?? ''),
    type: String(entry?.type ?? ''),
    data: entry?.data ?? []
  }
}

/**
 * Erkennt ein exakt unverändertes altes Seed-Layout (7 Module in fester
 * Reihenfolge, ohne `today-opener`). Jede Abweichung (Reihenfolge, Titel,
 * Einstellungen, zusätzliche/fehlende Module) gilt als Nutzer-Anpassung.
 */
export function isLegacyDailiesSeedLayout(modules) {
  if (!Array.isArray(modules)) {
    return false
  }

  if (modules.some(entry => (
    entry?.type === 'today-opener' ||
    entry?.id === TODAY_OPENER_SEED_ID
  ))) {
    return false
  }

  const legacy = createLegacyDailiesSeedModules()

  if (modules.length !== legacy.length) {
    return false
  }

  return stableStringify(modules.map(moduleComparable)) ===
    stableStringify(legacy.map(moduleComparable))
}

/**
 * Erkennt den exakten Seed-Stand mit Sleep-Opener, aber ohne `today-goals`.
 * Nur dieser unveränderte Stand bekommt das neue Modul einmalig dazu.
 */
export function isPreGoalsDailiesSeedLayout(modules) {
  if (!Array.isArray(modules)) {
    return false
  }

  if (modules.some(entry => (
    entry?.type === 'today-goals' ||
    entry?.id === TODAY_GOALS_SEED_ID
  ))) {
    return false
  }

  const previous = createPreGoalsDailiesSeedModules()

  if (modules.length !== previous.length) {
    return false
  }

  return stableStringify(modules.map(moduleComparable)) ===
    stableStringify(previous.map(moduleComparable))
}

// endregion DEFAULTS
