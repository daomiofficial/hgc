/**
 * -------------------------------------------------------------------------
 * Questline-Antworten: gemeinsames Ziel-Schema
 *
 * Eine Quelle für:
 * - Default-Ziel je Trigger
 * - Normalisierung beim Laden/Speichern
 * - Validierung im Editor (strict) und zur Laufzeit
 * - Anzeige-Referenz/Detail für Editor und Antwort-Buttons
 *
 * Kontext (optional, wird von Editor/Runtime geliefert):
 * {appRoutes, skillTrees, workouts, questlines, currentQuestlineId, findModule}
 * -------------------------------------------------------------------------
 */

import {resolveAppRouteLabel} from '@/data/appRoutes'
import {
  MUSIC_OPEN_TARGETS,
  SLEEP_TRACK_TARGETS,
  UI_SURFACE_TARGETS,
  normalizeMusicOpenTarget,
  normalizeSleepTrackTarget,
  normalizeUiSurfaceTarget
} from '@/data/questlines/questlineResponseTriggers'
import {
  RLG_MODULE_TYPE_OPTIONS,
  resolveRlgModuleType
} from '@/data/RLG/rlgModuleTypes'
import {
  isStatisticsTab,
  resolveStatisticsTabLabel
} from '@/data/statisticsTabs'
import {isRichTextEmpty} from '@/utils/richText'

const ROUTE_SUBSECTION_TARGETS = new Set([
  '/skill-tree',
  '/builder',
  '/statistics'
])

export function defaultResponseTarget(trigger) {
  if (trigger === 'suggest-skills') {
    return 'focus'
  }

  if (trigger === 'suggest-workouts') {
    return 'period'
  }

  if (trigger === 'open-rlg-module' || trigger === 'track-sleep') {
    return 'sleep'
  }

  if (trigger === 'open-music') {
    return 'library'
  }

  if (trigger === 'open-ui') {
    return 'settings'
  }

  return ''
}

export function normalizeResponseTarget(trigger, rawTarget) {
  const target = String(rawTarget ?? '').trim()

  if (trigger === 'open-route') {
    return target.startsWith('/') ? target : ''
  }

  if (trigger === 'open-url') {
    return /^https?:\/\//i.test(target) ? target : ''
  }

  if (trigger === 'open-skilltree' || trigger === 'open-questline') {
    return target
  }

  if (trigger === 'suggest-skills') {
    return ['focus', 'recent'].includes(target) ? target : 'focus'
  }

  if (trigger === 'suggest-workouts') {
    return ['period', 'recent'].includes(target) ? target : 'period'
  }

  if (trigger === 'open-rlg-module') {
    return resolveRlgModuleType(target).value
  }

  if (trigger === 'track-sleep') {
    return normalizeSleepTrackTarget(target)
  }

  if (trigger === 'open-music') {
    return normalizeMusicOpenTarget(target)
  }

  if (trigger === 'open-ui') {
    return normalizeUiSurfaceTarget(target)
  }

  return ''
}

export function normalizeResponseSubsection(trigger, target, rawSubsection) {
  const subsection = String(rawSubsection ?? '').trim()

  if (trigger === 'suggest-skills') {
    return subsection
  }

  if (trigger === 'open-route' && ROUTE_SUBSECTION_TARGETS.has(target)) {
    return subsection
  }

  return ''
}

function findSkillTree(context, reference) {
  const value = String(reference || '').trim()

  if (!value) {
    return null
  }

  const trees = context.skillTrees ?? []

  // Erst die stabile ID, dann der Anzeigename: Seeds/Altbestand dürfen den
  // Tree-Namen speichern (wie beim Workout-Template).
  return trees.find(tree => tree.id === value)
    ?? trees.find(tree => (
      String(tree.label || '').trim().toLowerCase() === value.toLowerCase()
    ))
    ?? null
}

function findWorkout(context, reference) {
  const value = String(reference || '').trim().toLowerCase()

  if (!value) {
    return null
  }

  return (context.workouts ?? []).find(workout => (
    workout.id === reference ||
    String(workout.name || '').trim().toLowerCase() === value
  )) ?? null
}

function findQuestline(context, id) {
  return (context.questlines ?? []).find(questline => questline.id === id)
    ?? null
}

function findModule(context, id) {
  return context.findModule ? context.findModule(id) : null
}

function hasContent(questline) {
  return (questline?.blocks ?? []).some(
    block => !isRichTextEmpty(block.text)
  )
}

/**
 * Prüft ein Antwortziel. `strict` gilt für den Editor (bekannte Ziele);
 * zur Laufzeit genügen die gespeicherten, normalisierten Werte.
 */
export function validateResponse(response, context = {}, {strict = true} = {}) {
  const trigger = response?.trigger
  const target = String(response?.target || '').trim()
  const targetPath = target.split('?')[0]
  const subsection = String(response?.subsection || '').trim()

  if (trigger === 'open-route') {
    if (!target) {
      return false
    }

    if (
      strict &&
      context.appRoutes?.length &&
      !context.appRoutes.some(route => route.path === targetPath)
    ) {
      return false
    }

    if (
      strict &&
      targetPath === '/skill-tree' &&
      subsection &&
      !findSkillTree(context, subsection)
    ) {
      return false
    }

    if (
      strict &&
      targetPath === '/builder' &&
      subsection &&
      !findWorkout(context, subsection)
    ) {
      return false
    }

    if (
      strict &&
      targetPath === '/statistics' &&
      subsection &&
      !isStatisticsTab(subsection)
    ) {
      return false
    }

    return true
  }

  if (trigger === 'open-url') {
    return /^https?:\/\//i.test(target)
  }

  if (trigger === 'open-skilltree') {
    return Boolean(target) &&
      (!strict || Boolean(findSkillTree(context, target)))
  }

  if (trigger === 'suggest-skills') {
    return ['focus', 'recent'].includes(target) &&
      (!strict || !subsection || Boolean(findSkillTree(context, subsection)))
  }

  if (trigger === 'suggest-workouts') {
    return ['period', 'recent'].includes(target)
  }

  if (trigger === 'open-rlg-module') {
    return RLG_MODULE_TYPE_OPTIONS.some(
      option => option.value === target
    )
  }

  if (trigger === 'open-questline') {
    const questline = findQuestline(context, target)

    if (!questline || questline.active !== true) {
      return false
    }

    if (
      context.currentQuestlineId &&
      questline.id === context.currentQuestlineId
    ) {
      return false
    }

    return !strict || hasContent(questline)
  }

  if (trigger === 'track-sleep') {
    return SLEEP_TRACK_TARGETS.some(option => option.value === target)
  }

  if (trigger === 'open-music') {
    return MUSIC_OPEN_TARGETS.some(option => option.value === target)
  }

  if (trigger === 'open-ui') {
    return UI_SURFACE_TARGETS.some(option => option.value === target)
  }

  if (trigger === 'next' || trigger === 'stay' || trigger === 'close') {
    return true
  }

  return false
}

/**
 * Entfernt zielabhängige Zusatzfelder, die nicht mehr zum Ziel passen
 * (z. B. eine alte Modul-ID nach einem Typwechsel).
 */
export function sanitizeResponse(response, context = {}) {
  const next = {...response}

  next.nextBlockId = String(next.nextBlockId || '').trim()

  if (next.trigger !== 'open-rlg-module') {
    next.moduleId = ''
  } else if (next.moduleId) {
    const module = findModule(context, next.moduleId)

    if (!module || module.type !== next.target) {
      next.moduleId = ''
    }
  }

  return next
}

/**
 * Liefert Referenz + optionales Detail für Tooltips/Editor/Buttons.
 */
export function resolveResponseTargetInfo(response, context = {}) {
  const trigger = response?.trigger
  const target = String(response?.target || '').trim()
  const subsection = String(response?.subsection || '').trim()

  let reference
  let detail = ''

  if (trigger === 'open-route') {
    reference = resolveAppRouteLabel(target)

    if (target === '/skill-tree' && subsection) {
      detail = findSkillTree(context, subsection)?.label ?? ''
    } else if (target === '/builder' && subsection) {
      detail = findWorkout(context, subsection)?.name ?? ''
    } else if (target === '/statistics' && subsection) {
      detail = resolveStatisticsTabLabel(subsection)
    }
  } else if (trigger === 'open-skilltree') {
    reference = resolveAppRouteLabel('/skill-tree')
    detail = findSkillTree(context, target)?.label ?? ''
  } else if (trigger === 'suggest-skills') {
    reference = resolveAppRouteLabel('/skill-tree')
    detail = findSkillTree(context, subsection)?.label ?? ''
  } else if (trigger === 'suggest-workouts') {
    reference = resolveAppRouteLabel('/builder')
  } else if (trigger === 'open-rlg-module') {
    reference = resolveRlgModuleType(target).label
    detail = String(
      findModule(context, response.moduleId)?.data?.[0]?.title || ''
    ).trim()
  } else if (trigger === 'track-sleep') {
    reference = resolveRlgModuleType('sleep').label
    detail = SLEEP_TRACK_TARGETS.find(
      option => option.value === target
    )?.label ?? ''
  } else if (trigger === 'open-music') {
    reference = 'Musik'
    detail = MUSIC_OPEN_TARGETS.find(
      option => option.value === target
    )?.label ?? ''
  } else if (trigger === 'open-ui') {
    reference = 'Einstellungen'
    detail = UI_SURFACE_TARGETS.find(
      option => option.value === target
    )?.label ?? ''
  } else if (trigger === 'open-questline') {
    reference = findQuestline(context, target)?.title ?? target
  } else if (trigger === 'open-url') {
    try {
      reference = new URL(target).host || target
    } catch {
      reference = target
    }
  } else if (trigger === 'next' || trigger === 'stay' || trigger === 'close') {
    reference = ''
  } else {
    reference = target
  }

  return {
    reference,
    detail
  }
}

export function resolveResponseTargetLabel(response, context = {}) {
  const {reference, detail} = resolveResponseTargetInfo(response, context)

  return [reference, detail].filter(Boolean).join(' · ')
}
