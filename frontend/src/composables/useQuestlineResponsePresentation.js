/**
 * -------------------------------------------------------------------------
 * Questline-Antwortdarstellung
 *
 * Liefert pro Antwort Icon + zwei Meta-Zeilen:
 * - Referenz: Modul, Seite bzw. Questline, die geöffnet wird
 * - Detail: optionale Unterreferenz (z. B. Skilltree/Workout-Template)
 * - Modus: Dialog, Jump, Tab, Auswahl bzw. Weiter/Schließen
 *
 * Die Referenz wird bewusst anders dargestellt als der Modus – beides sind
 * unterschiedliche Informationen.
 * -------------------------------------------------------------------------
 */

import {computed} from 'vue'

import {resolveAppRouteLabel} from '@/data/appRoutes'
import {resolvePageIcon} from '@/data/appIcons'
import {resolveRlgModuleType} from '@/data/rlg/rlgModuleTypes'
import {
  resolveQuestlineResponseTrigger
} from '@/data/questlines/questlineResponseTriggers'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {useAppIcons} from '@/composables/useAppIcons'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useStoreQuestlines} from '@/stores/questlines/storeQuestlines'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'

export function useQuestlineResponsePresentation() {
  const {responseIcon} = useAppIcons()
  const skillTreeSettings = useSkillTreeSettingsStore()
  const workoutStore = useStoreWorkouts()
  const questlineStore = useStoreQuestlines()

  const skillTreeCatalog = computed(() => buildSkillTreeCatalog({
    customSkillTrees: skillTreeSettings.customSkillTrees,
    skillTreeTitles: skillTreeSettings.skillTreeTitles,
    skillTreeOrder: skillTreeSettings.skillTreeOrder
  }))

  function findWorkoutTemplate(reference) {
    const value = String(reference || '').trim()

    if (!value) {
      return null
    }

    return workoutStore.getWorkout(value)
      ?? workoutStore.workouts.find(
        workout => String(workout.name || '').trim().toLowerCase()
          === value.toLowerCase()
      )
      ?? null
  }

  function pageReference(path) {
    return resolveAppRouteLabel(path) || String(path || '')
  }

  function responseMeta(response, {surface = 'dialog'} = {}) {
    const trigger = response?.trigger
    const target = String(response?.target || '').trim()
    const icon = responseIcon(response)

    let reference
    let detail = ''
    let mode = ''

    if (trigger === 'open-route') {
      reference = pageReference(target)
      mode = 'Jump'

      if (target === '/skill-tree' && response.subsection) {
        detail = skillTreeCatalog.value[response.subsection]?.title ?? ''
      } else if (target === '/builder' && response.subsection) {
        detail = findWorkoutTemplate(response.subsection)?.name ?? ''
      }
    } else if (trigger === 'open-skilltree') {
      reference = pageReference('/skill-tree')
      detail = skillTreeCatalog.value[target]?.title ?? ''
      mode = 'Jump'
    } else if (trigger === 'suggest-skills') {
      reference = pageReference('/skill-tree')
      detail = response.subsection
        ? skillTreeCatalog.value[response.subsection]?.title ?? ''
        : ''
      mode = 'Auswahl'
    } else if (trigger === 'suggest-workouts') {
      reference = pageReference('/builder')
      mode = 'Auswahl'
    } else if (trigger === 'open-rlg-module') {
      reference = resolveRlgModuleType(target).label
      mode = 'Dialog'
    } else if (trigger === 'track-sleep') {
      reference = resolveRlgModuleType('sleep').label
      mode = response.openModule === true ? 'Dialog' : 'Tracking'
    } else if (trigger === 'open-questline') {
      reference = questlineStore.getQuestline(target)?.title ?? 'Questline'
      mode = surface === 'inline' ? 'Inline' : 'Dialog'
    } else if (trigger === 'open-url') {
      try {
        reference = new URL(target).host || target
      } catch {
        reference = target
      }

      mode = 'Tab'
    } else if (trigger === 'next') {
      reference = 'Questline'
      mode = 'Weiter'
    } else if (trigger === 'close') {
      reference = 'Questline'
      mode = 'Schließen'
    } else {
      reference = resolveQuestlineResponseTrigger(trigger)?.label ?? ''
    }

    return {
      icon,
      reference,
      detail,
      mode
    }
  }

  function suggestionMeta(suggestion) {
    if (suggestion?.type === 'skill') {
      return {
        icon: resolvePageIcon('/skill-tree') || 'mdi-sitemap-outline',
        reference: pageReference('/skill-tree'),
        detail: String(suggestion.treeTitle || '').trim(),
        mode: 'Jump'
      }
    }

    return {
      icon: resolvePageIcon('/builder') || 'mdi-dumbbell',
      reference: pageReference('/builder'),
      detail: '',
      mode: 'Jump'
    }
  }

  return {
    responseMeta,
    suggestionMeta
  }
}
