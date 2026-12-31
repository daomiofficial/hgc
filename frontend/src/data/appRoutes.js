/**
 * -------------------------------------------------------------------------
 * App-Routen für Auswahlfelder
 *
 * Wird u. a. im Questline-Editor für „Öffne Seite X“ genutzt. Die Liste
 * wird aus `router/routes.js` abgeleitet, damit neue Seiten nicht manuell
 * nachgetragen werden müssen. Nur Routen ohne Pfad-Parameter erscheinen.
 *
 * Labels für bekannte Seiten stehen in `ROUTE_LABELS`; unbekannte Routen
 * fallen auf ihren Pfad zurück.
 * -------------------------------------------------------------------------
 */

import routes from '@/router/routes'

const ROUTE_LABELS = {
  '/home': 'Home',
  '/rlg': 'The Real Life Game',
  '/quests': 'Quests',
  '/groceries': 'Groceries',
  '/dailies': 'Dailies',
  '/builder': 'Workout Builder',
  '/video-library': 'Video Library',
  '/music': 'Music',
  '/music-library': 'Musikbibliothek',
  '/maps': 'Maps',
  '/file-links': 'File Links',
  '/statistics': 'Statistics',
  '/skill-tree': 'Skill Tree',
  '/skills': 'Skills',
  '/buffs': 'Buffs',
  '/skill-tree/manage': 'Skill Trees verwalten',
  '/skill-tree/focus': 'Skill Tree Fokus',
  '/nutrition': 'Nutrition',
  '/questlines': 'Questlines',
  '/storyline': 'Storyline',
  '/breath': 'Breathing',
  '/profile': 'Charakter-Profil',
  '/achievements': 'Erfolge',
  '/world-peace-map': 'World Peace Map',
  '/focus': 'Focus',
  '/open-awareness': 'Open! Awareness',
  '/release': 'Release',
  '/shares': 'Share-Links',
  '/introduction': 'About',
  '/credits': 'Credits',
  '/system-map': 'System Map',
  '/algorithms': 'Algorithmen',
  '/tools-test': 'Tools-Test',
  '/changelog': 'Changelog',
  '/impressum': 'Impressum',
  '/datenschutz': 'Datenschutz',
  '/knowledge': 'Knowledge',
  '/knowledge/breathwork': 'Breathwork',
  '/knowledge/nsdr': 'NSDR',
  '/knowledge/yoga': 'Yoga',
  '/knowledge/meditation': 'Meditation',
  '/knowledge/brand-connections': 'Brand Connections',
  '/knowledge/recommended-sources': 'Recommended Sources',
  '/knowledge/sources': 'Sources',
  '/knowledge/anatomy': 'Anatomy',
  '/challenges': 'Challenges',
  '/questboard': 'Questboard',
  '/sleep-tracker': 'Sleep Tracker',
  '/design-test': 'Design Test'
}

/**
 * Liefert das Anzeige-Label einer App-Route; unbekannte Pfade fallen auf
 * den Pfad zurück.
 */
export function resolveAppRouteLabel(path) {
  const cleanPath = String(path || '').split('?')[0]

  return ROUTE_LABELS[cleanPath] ?? String(path || '')
}

function joinPath(parentPath, childPath) {
  if (childPath.startsWith('/')) {
    return childPath
  }

  const base = parentPath === '/' ? '' : parentPath

  return `${base}/${childPath}`.replace(/\/+/g, '/') || '/'
}

function collectRoutes(routeList, parentPath, result) {
  for (const route of routeList) {
    const path = joinPath(parentPath, route.path)

    if (!path.includes(':') && !path.includes('*') && path !== '/') {
      result.push({
        path,
        label: ROUTE_LABELS[path] ?? path
      })
    }

    if (Array.isArray(route.children)) {
      collectRoutes(route.children, path, result)
    }
  }
}

const collectedRoutes = []
collectRoutes(routes, '', collectedRoutes)

const seenPaths = new Set()

export const APP_ROUTES = collectedRoutes.filter(route => {
  if (seenPaths.has(route.path)) {
    return false
  }

  seenPaths.add(route.path)

  return true
})
