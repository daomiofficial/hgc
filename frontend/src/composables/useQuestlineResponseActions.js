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

import {APP_ROUTES, resolveAppRouteLabel} from '@/data/appRoutes'
import {resolveRlgModuleType} from '@/data/rlg/rlgModuleTypes'
import {SLEEP_TRACK_TARGETS} from '@/data/questlines/questlineResponseTriggers'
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
import {useRLGModuleDialogStore} from '@/stores/RLG/module-dialog-store'

export function useQuestlineResponseActions() {
  const router = useRouter()
  const storeConfig = useStoreConfig()
  const skillTreeSettings = useSkillTreeSettingsStore()
  const workoutBuilder = useStoreWorkoutBuilder()
  const workoutStore = useStoreWorkouts()
  const moduleDialog = useRLGModuleDialogStore()
  const suggestionEngine = useSuggestionEngine()
  const runner = useStoreQuestlineRunner()
  const questlineStore = useStoreQuestlines()
  const {trackSleep} = useSleepTracking()

  const skillTreeCatalog = computed(() => buildSkillTreeCatalog({
    customSkillTrees: skillTreeSettings.customSkillTrees,
    skillTreeTitles: skillTreeSettings.skillTreeTitles,
    skillTreeOrder: skillTreeSettings.skillTreeOrder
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
    const target = String(response?.target || '').trim()
    const routeLabel = resolveAppRouteLabel(target)

    if (response?.trigger === 'suggest-skills') {
      const modeLabel = target === 'recent' ? 'Zuletzt genutzt' : 'Fokus'
      const tree = response.subsection
        ? skillTreeCatalog.value[response.subsection]?.title
        : ''

      return tree ? `${modeLabel} · ${tree}` : modeLabel
    }

    if (response?.trigger === 'suggest-workouts') {
      return target === 'recent' ? 'Zuletzt genutzt' : 'Periode'
    }

    if (response?.trigger === 'open-skilltree') {
      return skillTreeCatalog.value[target]?.title ?? target
    }

    if (
      response?.trigger === 'open-route' &&
      target === '/skill-tree' &&
      response.subsection
    ) {
      const tree = skillTreeCatalog.value[response.subsection]?.title

      return tree ? `${routeLabel} · ${tree}` : routeLabel
    }

    if (
      response?.trigger === 'open-route' &&
      target === '/builder' &&
      response.subsection
    ) {
      const template = findWorkoutTemplate(response.subsection)?.name

      return template ? `${routeLabel} · ${template}` : routeLabel
    }

    if (response?.trigger === 'open-route') {
      return routeLabel
    }

    if (response?.trigger === 'open-rlg-module') {
      return resolveRlgModuleType(target).label
    }

    if (response?.trigger === 'open-questline') {
      return questlineStore.getQuestline(target)?.title ?? target
    }

    if (response?.trigger === 'track-sleep') {
      return SLEEP_TRACK_TARGETS.find(
        option => option.value === target
      )?.label ?? target
    }

    return target
  }

  function responseTooltip(response) {
    const trigger = resolveTriggerLabel(response?.trigger)
    const target = responseTargetLabel(response)

    return target ? `${trigger} · ${target}` : trigger
  }

  function resolveTriggerLabel(value) {
    // Bewusst lokal ohne UI-Import: nur für Tooltips/Verlauf.
    const labels = {
      next: 'Nächster Schritt',
      close: 'Schließen',
      'open-route': 'Seite öffnen',
      'open-url': 'URL',
      'open-skilltree': 'Skilltree',
      'suggest-skills': 'Skill-Vorschläge',
      'suggest-workouts': 'Workout-Vorschläge',
      'open-rlg-module': 'RLG-Modul',
      'open-questline': 'Questline',
      'track-sleep': 'Schlaf-Tracking'
    }

    return labels[value] ?? ''
  }

  function responseActionLabel(response) {
    if (response?.trigger === 'open-rlg-module') {
      return `RLG-Modul „${resolveRlgModuleType(response.target).label}“ geöffnet`
    }

    if (response?.trigger === 'open-questline') {
      return `Questline „${responseTargetLabel(response)}“ gestartet`
    }

    if (response?.trigger === 'track-sleep') {
      return `Schlaf-Tracking: ${responseTargetLabel(response)}`
    }

    if (response?.trigger === 'open-route') {
      const route = APP_ROUTES.find(item => item.path === response.target)
      const tree = response.target === '/skill-tree' && response.subsection
        ? skillTreeCatalog.value[response.subsection]?.title
        : ''
      const template = response.target === '/builder' && response.subsection
        ? findWorkoutTemplate(response.subsection)?.name
        : ''
      const detail = tree || template

      return `Seite „${route?.label ?? response.target}“ geöffnet${
        detail ? ` · ${detail}` : ''
      }`
    }

    if (response?.trigger === 'open-skilltree') {
      return `Skilltree „${responseTargetLabel(response)}“ geöffnet`
    }

    if (response?.trigger === 'open-url') {
      let host = response.target

      try {
        host = new URL(response.target).host || host
      } catch {
        // Ungültige URL fällt auf den Rohwert zurück.
      }

      return `Externer Link geöffnet: ${host}`
    }

    return ''
  }

  function isResponseActionable(response) {
    if (response?.trigger === 'open-route') {
      return Boolean(response.target)
    }

    if (response?.trigger === 'open-url') {
      return /^https?:\/\//i.test(response.target || '')
    }

    if (response?.trigger === 'open-skilltree') {
      return Boolean(response.target)
    }

    if (response?.trigger === 'open-questline') {
      const questline = questlineStore.getQuestline(response.target)

      return Boolean(
        questline?.active &&
        questline.id !== runner.currentId
      )
    }

    if (response?.trigger === 'track-sleep') {
      return SLEEP_TRACK_TARGETS.some(
        option => option.value === response.target
      )
    }

    return true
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
        responseTitle: String(response.title || ''),
        actionLabel: result.message
      })

      if (response.openModule) {
        const module = resolveRlgModuleType('sleep')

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

      if (response.closeNarrator !== false) {
        runner.close()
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

    if (response.trigger === 'next') {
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
        const template = findWorkoutTemplate(response.subsection)

        if (template) {
          workoutBuilder.requestTemplate(template.id)
        }
      }

      if (response.closeNarrator !== false) {
        runner.close()
      }

      router.push(response.target)

      return {action: 'handled'}
    }

    if (response.trigger === 'open-skilltree') {
      if (skillTreeCatalog.value[response.target]) {
        skillTreeSettings.activeSkillTreeId = response.target
      }

      if (response.closeNarrator !== false) {
        runner.close()
      }

      router.push('/skill-tree')

      return {action: 'handled'}
    }

    if (response.trigger === 'open-url') {
      window.open(response.target, '_blank', 'noopener,noreferrer')

      return {action: 'handled'}
    }

    if (response.trigger === 'open-rlg-module') {
      const module = resolveRlgModuleType(response.target)

      runner.close()
      moduleDialog.openModule({
        moduleType: module.value,
        title: module.label
      })

      return {action: 'handled'}
    }

    if (response.trigger === 'open-questline') {
      const questline = questlineStore.getQuestline(response.target)

      if (questline?.active) {
        runner.close()
        runner.startQuestline(questline.id)
      }

      return {action: 'handled'}
    }

    return {action: 'handled'}
  }

  function handleSuggestion(suggestion, {questlineTitle = '', runId = ''} = {}) {
    if (suggestion.type === 'skill') {
      emitStorylineEvent({
        type: 'response',
        questlineTitle,
        runId,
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
