/**
 * -------------------------------------------------------------------------
 * Antwort-Aktionen für Questline-Buttons
 *
 * Gemeinsame Ausführung für Narrator-Dialog und Inline-Storyline. Die
 * Komponenten behalten ihre eigene Darstellung; hier liegt nur die
 * Semantik der Trigger (Navigation, URL, Skilltree, RLG-Modul, Vorschläge).
 * -------------------------------------------------------------------------
 */

import {computed} from 'vue'
import {useRouter} from 'vue-router'

import {APP_ROUTES} from '@/data/appRoutes'
import {resolveRlgModuleType} from '@/data/rlg/rlgModuleTypes'
import {
  resolveQuestlineResponseTrigger
} from '@/data/questlines/questlineResponseTriggers'
import {
  resolveResponseTargetInfo,
  resolveResponseTargetLabel,
  validateResponse
} from '@/data/questlines/questlineResponseSchema'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {emitStorylineEvent} from '@/data/storyline/storylineEvents'
import {useSleepTracking} from '@/composables/useSleepTracking'
import {useSuggestionEngine} from '@/composables/useSuggestionEngine'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreQuestlineRunner} from '@/stores/questlines/storeQuestlineRunner'
import {useStoreQuestlines} from '@/stores/questlines/storeQuestlines'
import {useStoreWorkoutBuilder} from '@/stores/workout/storeWorkoutBuilder'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'
import {useRLGPagesStore} from '@/stores/RLG/page-store'
import {useRLGModuleDialogStore} from '@/stores/RLG/module-dialog-store'

export function useQuestlineResponseActions() {
  const router = useRouter()
  const storeConfig = useStoreConfig()
  const skillTreeSettings = useSkillTreeSettingsStore()
  const workoutBuilder = useStoreWorkoutBuilder()
  const workoutStore = useStoreWorkouts()
  const moduleDialog = useRLGModuleDialogStore()
  const rlgPagesStore = useRLGPagesStore()
  const suggestionEngine = useSuggestionEngine()
  const runner = useStoreQuestlineRunner()
  const questlineStore = useStoreQuestlines()
  const {trackSleep} = useSleepTracking()

  const skillTreeCatalog = computed(() => buildSkillTreeCatalog({
    customSkillTrees: skillTreeSettings.customSkillTrees,
    skillTreeTitles: skillTreeSettings.skillTreeTitles,
    skillTreeOrder: skillTreeSettings.skillTreeOrder
  }))

  const responseContext = computed(() => ({
    appRoutes: APP_ROUTES,
    skillTrees: Object.entries(skillTreeCatalog.value).map(([id, tree]) => ({
      id,
      label: tree.title
    })),
    workouts: workoutStore.workouts,
    questlines: questlineStore.questlines,
    currentQuestlineId: runner.currentId || '',
    findModule: id => rlgPagesStore.findModule(id)
  }))

  const suggestionCount = computed(() => {
    const count = Number(storeConfig.settings.questlineSuggestionCount)

    return Number.isFinite(count)
      ? Math.min(5, Math.max(1, Math.trunc(count)))
      : 3
  })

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

  function responseTargetLabel(response) {
    return resolveResponseTargetLabel(response, responseContext.value)
  }

  function responseTooltip(response) {
    const trigger = resolveTriggerLabel(response?.trigger)
    const target = responseTargetLabel(response)

    return target ? `${trigger} · ${target}` : trigger
  }

  function resolveTriggerLabel(value) {
    return resolveQuestlineResponseTrigger(value)?.label ?? ''
  }

  function responseActionLabel(response) {
    const {reference, detail} = resolveResponseTargetInfo(
      response,
      responseContext.value
    )

    if (response?.trigger === 'open-rlg-module') {
      return `RLG-Modul „${detail || reference}“ geöffnet`
    }

    if (response?.trigger === 'open-questline') {
      return `Questline „${reference}“ gestartet`
    }

    if (response?.trigger === 'track-sleep') {
      return `Schlaf-Tracking: ${[reference, detail].filter(Boolean).join(' · ')}`
    }

    if (response?.trigger === 'stay') {
      return 'Im Dialog geblieben'
    }

    if (response?.trigger === 'open-route') {
      return `Seite „${reference}“ geöffnet${
        detail ? ` · ${detail}` : ''
      }`
    }

    if (response?.trigger === 'open-skilltree') {
      return `Skilltree „${detail || reference}“ geöffnet`
    }

    if (response?.trigger === 'open-url') {
      return `Externer Link geöffnet: ${reference}`
    }

    return ''
  }

  function isResponseActionable(response) {
    return validateResponse(response, responseContext.value, {strict: false})
  }

  async function loadSuggestions(response) {
    const count = suggestionCount.value

    try {
      const items = response.trigger === 'suggest-skills'
        ? await suggestionEngine.getSkillSuggestions({
          mode: response.target,
          treeId: response.subsection,
          count
        })
        : await suggestionEngine.getWorkoutSuggestions({
          mode: response.target,
          count
        })

      return {
        suggestions: items,
        notice: items.length ? '' : 'Keine passenden Vorschläge gefunden.'
      }
    } catch (error) {
      console.error('Questline-Vorschläge konnten nicht geladen werden', error)

      return {
        suggestions: [],
        notice: 'Vorschläge konnten nicht geladen werden.'
      }
    }
  }

  /**
   * Führt eine Antwort aus, ohne UI-zustand zu ändern.
   *
   * @param {Object} response
   * @param {{questlineTitle?: string}} context
   * @returns {Promise<{action: 'none'|'next'|'close'|'suggestions'|'handled', suggestions?: Array, notice?: string}>}
   */
  function followBranch(response) {
    runner.followResponseBranch(response)
  }

  async function runResponse(response, {questlineTitle = ''} = {}) {
    if (!isResponseActionable(response)) {
      return {action: 'none'}
    }

    // „Weiter“/„Schließen“ und bloße Vorschlags-Auswahl gelten nicht als
    // Modul-/Seiten-Interaktion; alles andere hält den Lauf im Verlauf.
    if (
      ![
        'next',
        'close',
        'track-sleep',
        'suggest-skills',
        'suggest-workouts'
      ].includes(response.trigger)
    ) {
      runner.markRunUsed()
    }

    // Direktes Sleep-Tracking: Zustand prüfen, ggf. Eintrag anlegen und
    // im Storyline-Verlauf die tatsächliche Rückmeldung zeigen.
    if (response.trigger === 'track-sleep') {
      const result = trackSleep(response.target)

      if (result.tracked || response.openModule) {
        runner.markRunUsed()
      }

      emitStorylineEvent({
        type: 'response',
        questlineTitle,
        runId: runner.runId || '',
        sourceQuestlineId: runner.currentId || '',
        responseTitle: String(response.title || ''),
        actionLabel: result.message
      })

      if (response.openModule) {
        const module = resolveRlgModuleType('sleep')

        runner.pauseQueue()
        moduleDialog.openModule({
          moduleType: module.value,
          title: module.label
        })
      }

      // Ohne gültigen Eintrag bleibt die Questline offen, außer das Modul
      // wurde ohnehin geöffnet – dann ist der Dialog das Ziel.
      if (!result.tracked && !response.openModule) {
        return {
          action: 'none',
          tracked: false,
          notice: result.message
        }
      }

      if (response.closeNarrator) {
        runner.close()
      } else {
        followBranch(response)
      }

      return {
        action: 'handled',
        tracked: result.tracked,
        notice: result.message
      }
    }

    emitStorylineEvent({
      type: 'response',
      questlineTitle,
      runId: runner.runId || '',
      sourceQuestlineId: runner.currentId || '',
      responseTitle: String(response.title || ''),
      actionLabel: responseActionLabel(response)
    })

    if (
      response.trigger === 'suggest-skills' ||
      response.trigger === 'suggest-workouts'
    ) {
      return {
        action: 'suggestions',
        ...(await loadSuggestions(response))
      }
    }

    if (response.trigger === 'stay') {
      return {action: 'none'}
    }

    if (response.trigger === 'next') {
      // Ein eigener Unterdialog ist der nächste Schritt; sonst blättert
      // die Storyline wie bisher weiter.
      if (runner.followResponseBranch(response)) {
        return {action: 'handled'}
      }

      return {action: 'next'}
    }

    if (response.trigger === 'close') {
      return {action: 'close'}
    }

    if (response.trigger === 'open-route') {
      if (
        response.target === '/skill-tree' &&
        response.subsection &&
        skillTreeCatalog.value[response.subsection]
      ) {
        skillTreeSettings.activeSkillTreeId = response.subsection
      }

      if (
        response.target === '/builder' &&
        response.subsection
      ) {
        await workoutStore.initializeSeedWorkouts()

        const template = findWorkoutTemplate(response.subsection)

        if (template) {
          workoutBuilder.requestTemplate(template.id)
        }
      }

      if (response.closeNarrator) {
        runner.close()
      }

      router.push(response.target)

      if (!response.closeNarrator) {
        followBranch(response)
      }

      return {action: 'handled'}
    }

    if (response.trigger === 'open-skilltree') {
      if (skillTreeCatalog.value[response.target]) {
        skillTreeSettings.activeSkillTreeId = response.target
      }

      if (response.closeNarrator) {
        runner.close()
      }

      router.push('/skill-tree')

      if (!response.closeNarrator) {
        followBranch(response)
      }

      return {action: 'handled'}
    }

    if (response.trigger === 'open-url') {
      window.open(response.target, '_blank', 'noopener,noreferrer')
      followBranch(response)

      return {action: 'handled'}
    }

    if (response.trigger === 'open-rlg-module') {
      const module = resolveRlgModuleType(response.target)

      runner.pauseQueue()
      moduleDialog.openModule({
        moduleType: module.value,
        moduleId: String(response.moduleId || ''),
        title: module.label
      })
      followBranch(response)

      return {action: 'handled'}
    }

    if (response.trigger === 'open-questline') {
      const questline = questlineStore.getQuestline(response.target)

      if (questline?.active) {
        runner.close()
        runner.openQuestlineNow(questline.id)
      }

      return {action: 'handled'}
    }

    return {action: 'handled'}
  }

  function handleSuggestion(suggestion, {
    questlineTitle = '',
    runId = '',
    sourceQuestlineId = ''
  } = {}) {
    if (suggestion.type === 'skill') {
      emitStorylineEvent({
        type: 'response',
        questlineTitle,
        runId,
        sourceQuestlineId,
        responseTitle: suggestion.title,
        actionLabel: `Skill „${suggestion.title}“ geöffnet`
      })

      skillTreeSettings.activeSkillTreeId = suggestion.treeId
      router.push({
        path: '/skills',
        query: {
          tree: suggestion.treeId,
          skill: suggestion.skillId
        }
      })

      return
    }

    if (suggestion.type === 'workout') {
      emitStorylineEvent({
        type: 'response',
        questlineTitle,
        runId,
        sourceQuestlineId,
        responseTitle: suggestion.title,
        actionLabel: `Workout „${suggestion.title}“ geöffnet`
      })

      const template = findWorkoutTemplate(suggestion.templateId)

      if (template) {
        workoutBuilder.requestTemplate(template.id)
      }

      router.push('/builder')
    }
  }

  return {
    responseTargetLabel,
    responseTooltip,
    responseActionLabel,
    isResponseActionable,
    runResponse,
    handleSuggestion
  }
}
