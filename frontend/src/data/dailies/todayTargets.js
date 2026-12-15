/**
 * Gemeinsame Ziel-Whitelist für die Heute-Module (`today-*`).
 *
 * Interne Sprünge sind nur auf echte App-Routen aus `APP_ROUTES` erlaubt;
 * unbekannte Pfade, Protokoll-/Pfad-Tricks und leere Ziele werden ignoriert.
 * Externe Ziele sind ausschließlich absolute http(s)-URLs und werden mit
 * `noopener,noreferrer` geöffnet. Es wird nichts gespeichert.
 */

import {APP_ROUTES} from '@/data/appRoutes'

const KNOWN_ROUTE_PATHS = new Set(
  (APP_ROUTES ?? []).map(route => route?.path).filter(Boolean)
)

const QUERY_KEY_PATTERN = /^[A-Za-z0-9_-]+$/
const QUERY_VALUE_MAX_LENGTH = 200
const ID_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._:-]*$/
const ID_MAX_LENGTH = 120

function cleanString(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function hasControlChars(value) {
  const text = String(value ?? '')

  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index)

    if (code <= 31 || code === 127) {
      return true
    }
  }

  return false
}

function cleanId(value) {
  const id = cleanString(String(value ?? ''))

  if (
    !id ||
    id.length > ID_MAX_LENGTH ||
    !ID_PATTERN.test(id) ||
    hasControlChars(id)
  ) {
    return ''
  }

  return id
}

function sanitizeQuery(query) {
  if (!isPlainObject(query)) {
    return {}
  }

  const result = {}

  for (const [key, rawValue] of Object.entries(query)) {
    if (!QUERY_KEY_PATTERN.test(key)) {
      continue
    }

    if (
      typeof rawValue !== 'string' &&
      typeof rawValue !== 'number' &&
      typeof rawValue !== 'boolean'
    ) {
      continue
    }

    const value = String(rawValue).trim()

    if (!value || value.length > QUERY_VALUE_MAX_LENGTH) {
      continue
    }

    result[key] = value
  }

  return result
}

function buildRouteTarget(path, query) {
  const cleanPath = cleanString(path)

  if (
    !cleanPath ||
    !cleanPath.startsWith('/') ||
    cleanPath.startsWith('//') ||
    cleanPath.includes('\\') ||
    cleanPath.includes('?') ||
    cleanPath.includes('#') ||
    hasControlChars(cleanPath)
  ) {
    return null
  }

  // Nur echte App-Routen (keine Parameter-/Wildcard-Routen aus APP_ROUTES).
  if (!KNOWN_ROUTE_PATHS.has(cleanPath)) {
    return null
  }

  const sanitizedQuery = sanitizeQuery(query)
  const hasQuery = Object.keys(sanitizedQuery).length > 0
  const to = hasQuery
    ? {path: cleanPath, query: sanitizedQuery}
    : {path: cleanPath}

  return {
    kind: 'route',
    path: cleanPath,
    query: sanitizedQuery,
    to
  }
}

function buildExternalTarget(url) {
  const input = cleanString(url)

  if (!input || hasControlChars(input)) {
    return null
  }

  try {
    const parsed = new URL(input)

    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null
    }

    if (!parsed.hostname) {
      return null
    }

    return {
      kind: 'external',
      url: parsed.href,
      target: '_blank',
      rel: 'noopener noreferrer'
    }
  } catch {
    return null
  }
}

/**
 * Normalisiert ein internes/externes Ziel. Akzeptiert bereits aufgelöste
 * Ziele sowie `{path, query}`, `{external: url}` oder URL-/Pfad-Strings.
 * Liefert `null`, wenn das Ziel nicht erlaubt/ungültig ist.
 */
export function resolveTodayTarget(target) {
  if (!target) {
    return null
  }

  if (typeof target === 'string') {
    const raw = target.trim()

    if (!raw) {
      return null
    }

    return raw.startsWith('/')
      ? buildRouteTarget(raw, null)
      : buildExternalTarget(raw)
  }

  if (!isPlainObject(target)) {
    return null
  }

  if (target.kind === 'external' || typeof target.external === 'string') {
    return buildExternalTarget(target.external ?? target.url)
  }

  if (target.kind === 'route') {
    return buildRouteTarget(
      target.path ?? target.to?.path,
      target.query ?? target.to?.query
    )
  }

  if (typeof target.path === 'string') {
    return buildRouteTarget(target.path, target.query)
  }

  if (typeof target.to === 'string') {
    return buildRouteTarget(target.to, target.query)
  }

  if (typeof target.url === 'string') {
    return buildExternalTarget(target.url)
  }

  return null
}

/** Bar-Ziele (`today-bars`): Dailies springt zum Dailies-Modul auf `/dailies`. */
export function resolveTodayBarTarget(key, {dailiesModuleId = ''} = {}) {
  switch (key) {
    case 'dailies': {
      const moduleId = cleanId(dailiesModuleId)
      return buildRouteTarget(
        '/dailies',
        moduleId ? {module: moduleId} : null
      )
    }
    case 'quests':
      return buildRouteTarget('/quests')
    case 'training':
      return buildRouteTarget('/builder')
    case 'nutrition':
      return buildRouteTarget('/nutrition')
    case 'sleep':
      return buildRouteTarget('/sleep-tracker')
    default:
      return null
  }
}

/** Tile-Ziele (`today-data`): passende Statistik-Tabs, sonst `/statistics`. */
export function resolveTodayDataTileTarget(key) {
  switch (key) {
    case 'sleep':
      return buildRouteTarget('/sleep-tracker')
    case 'activeDays':
      return buildRouteTarget('/statistics', {tab: 'character'})
    case 'reps':
      return buildRouteTarget('/statistics', {tab: 'workout'})
    case 'xp':
      return buildRouteTarget('/statistics', {tab: 'character'})
    case 'journal':
      return buildRouteTarget('/journal')
    default:
      return null
  }
}

/** Fokus-Tree-Zeile (`today-focus`): Skilltree mit Tree-Query öffnen. */
export function resolveTodayFocusTreeTarget(treeId) {
  const id = cleanId(treeId)

  return id
    ? buildRouteTarget('/skill-tree', {tree: id})
    : buildRouteTarget('/skill-tree')
}

/** Fokus-Ansicht (`today-focus`-Kopfbutton). */
export function resolveTodayFocusViewTarget() {
  return buildRouteTarget('/skill-tree/focus')
}

/** Erfolge (`today-achievements`). */
export function resolveTodayAchievementsTarget() {
  return buildRouteTarget('/achievements')
}
