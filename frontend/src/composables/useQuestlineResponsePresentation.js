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

import {APP_ROUTES, resolveAppRouteLabel} from '@/data/appRoutes'
import {resolvePageIcon} from '@/data/appIcons'
import {
  resolveQuestlineResponseTrigger
} from '@/data/questlines/questlineResponseTriggers'
import {
  resolveResponseTargetInfo
} from '@/data/questlines/questlineResponseSchema'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {useAppIcons} from '@/composables/useAppIcons'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useStoreQuestlines} from '@/stores/questlines/storeQuestlines'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'
import {useRLGPagesStore} from '@/stores/RLG/page-store'

export function useQuestlineResponsePresentation() {
  const {responseIcon} = useAppIcons()
  const skillTreeSettings = useSkillTreeSettingsStore()
  const workoutStore = useStoreWorkouts()
  const questlineStore = useStoreQuestlines()
  const rlgPagesStore = useRLGPagesStore()

  // Templates für Deep-Links/Anzeige sicherstellen (frisches Gerät).
  workoutStore.initializeSeedWorkouts()

  const skillTreeCatalog = computed(() => buildSkillTreeCatalog({
    customSkillTrees: skillTreeSettings.customSkillTrees,
    skillTreeTitles: skillTreeSettings.skillTreeTitles,
    skillTreeOrder: skillTreeSettings.skillTreeOrder,
    removedSeedTrees: skillTreeSettings.removedSeedTrees ?? [],
  }))

  const responseContext = computed(() => ({
    appRoutes: APP_ROUTES,
    skillTrees: Object.entries(skillTreeCatalog.value).map(([id, tree]) => ({
      id,
      label: tree.title
    })),
    workouts: workoutStore.workouts,
    questlines: questlineStore.questlines,
    findModule: id => rlgPagesStore.findModule(id)
  }))

  function pageReference(path) {
    return resolveAppRouteLabel(path) || String(path || '')
  }

  function responseMeta(response, {surface = 'dialog'} = {}) {
    const trigger = response?.trigger
    const icon = responseIcon(response)
    const info = resolveResponseTargetInfo(response, responseContext.value)

    let reference = info.reference
    let detail = info.detail
    let mode = ''

    if (trigger === 'open-route' || trigger === 'open-skilltree') {
      mode = 'Jump'
    } else if (
      trigger === 'suggest-skills' ||
      trigger === 'suggest-workouts'
    ) {
      mode = 'Auswahl'
    } else if (trigger === 'open-rlg-module') {
      mode = 'Dialog'
    } else if (trigger === 'track-sleep') {
      mode = response.openModule === true ? 'Dialog' : 'Tracking'
    } else if (trigger === 'open-questline') {
      mode = surface === 'inline' ? 'Inline' : 'Dialog'
    } else if (trigger === 'open-url') {
      mode = 'Tab'
    } else if (trigger === 'next') {
      reference = 'Questline'
      detail = ''
      mode = 'Weiter'
    } else if (trigger === 'close') {
      reference = 'Questline'
      detail = ''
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
