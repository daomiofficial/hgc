/**
 * -------------------------------------------------------------------------
 * Globaler Icon-Service für Antwort-Buttons
 *
 * Antworten sollen das Icon ihres Ziels zeigen (Seite, Dialog, Modul) – nicht
 * das Icon des Triggers. Quellen in dieser Reihenfolge:
 * 1. Navigation (Drawer-/Footer-Links, Header-Tools) – hat Vorrang.
 * 2. Schnellstart-Buttons aus der Storyline (falls dort ein Icon gepflegt ist).
 * 3. Lokaler Fallback je Route/Trigger.
 *
 * Die Navigation bleibt damit die eine Quelle: Ändert sich dort ein Icon,
 * ändern sich die Antwort-Buttons automatisch mit.
 * -------------------------------------------------------------------------
 */

import {navigationFooterLinks, navigationPageLinks, navigationToolLinks} from '@/data/navigationLinks'
import {lifestyleTools} from '@/data/lifestyleTools'
import {resolveQuestlineResponseTrigger} from '@/data/questlines/questlineResponseTriggers'
import {resolveRlgModuleType} from '@/data/RLG/rlgModuleTypes'

// Zusätzliche, nicht in der Navigation gepflegte Seiten.
const ROUTE_ICON_FALLBACKS = {
  '/home': 'mdi-home',
  '/profile': 'mdi-account-circle-outline',
  '/world-peace-map': 'mdi-earth',
  '/shares': 'mdi-share-variant-outline',
  '/introduction': 'mdi-information-outline',
  '/about': 'mdi-information-outline',
  '/knowledge': 'mdi-book-open-variant',
  '/knowledge/anatomy': 'mdi-human',
  '/algorithms': 'mdi-graph-outline',
  '/tools-test': 'mdi-tools',
  '/changelog': 'mdi-history',
  '/sleep-tracker': 'mdi-weather-night'
}

// Route → Schnellstart-Intent. Nur für Seiten ohne Navigations-Icon gedacht.
const ROUTE_QUICK_INTENTS = {
  '/rlg': 'task',
  '/builder': 'workout',
  '/nutrition': 'food',
  '/skill-tree': 'skills',
  '/skills': 'skills'
}

function routeFromLink(link) {
  return String(link?.link ?? link?.to ?? '').trim()
}

function buildNavigationIcons() {
  const icons = new Map()
  const sources = [
    ...navigationToolLinks,
    ...navigationPageLinks,
    ...navigationFooterLinks,
    ...lifestyleTools
  ]

  for (const entry of sources) {
    const path = routeFromLink(entry)
    const icon = String(entry?.icon || '').trim()

    if (path && icon && !icons.has(path)) {
      icons.set(path, icon)
    }
  }

  return icons
}

const NAVIGATION_ICONS = buildNavigationIcons()

export function resolvePageIcon(path) {
  const value = String(path || '').trim()

  if (!value) {
    return ''
  }

  const exact = NAVIGATION_ICONS.get(value) ?? ROUTE_ICON_FALLBACKS[value]

  if (exact) {
    return exact
  }

  if (value.startsWith('/knowledge/')) {
    return 'mdi-book-open-variant'
  }

  return ''
}

export function resolveModuleIcon(type) {
  return resolveRlgModuleType(type).icon ?? 'mdi-view-dashboard-outline'
}

function quickButtonForPath(path, quickButtons) {
  const intent = ROUTE_QUICK_INTENTS[path]

  if (!intent) {
    return null
  }

  return quickButtons.find(button => button.id === `quick-${intent}`) ?? null
}

function quickButtonForQuestline(questlineId, quickButtons) {
  const value = String(questlineId || '').trim()

  if (!value) {
    return null
  }

  return quickButtons.find(button => button.questlineId === value) ?? null
}

/**
 * Liefert das Ziel-Icon einer Questline-Antwort.
 *
 * @param {Object} response
 * @param {{quickButtons?: Array}} [options]
 * @returns {string} Material-Icon-Name
 */
export function resolveResponseIcon(response, {quickButtons = []} = {}) {
  const trigger = response?.trigger

  if (trigger === 'track-sleep') {
    return resolveModuleIcon('sleep')
  }

  if (trigger === 'open-rlg-module') {
    return resolveModuleIcon(response?.target)
  }

  if (trigger === 'open-questline') {
    return quickButtonForQuestline(response?.target, quickButtons)?.icon
      ?? 'mdi-book-play-outline'
  }

  if (trigger === 'open-url') {
    return 'mdi-open-in-new'
  }

  let path = ''

  if (trigger === 'open-route') {
    path = String(response?.target || '').trim()
  } else if (trigger === 'open-skilltree' || trigger === 'suggest-skills') {
    path = '/skill-tree'
  } else if (trigger === 'suggest-workouts') {
    path = '/builder'
  }

  if (path) {
    return resolvePageIcon(path)
      || quickButtonForPath(path, quickButtons)?.icon
      || 'mdi-open-in-app'
  }

  return resolveQuestlineResponseTrigger(trigger)?.icon ?? 'mdi-arrow-right'
}
