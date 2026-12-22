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
import {isStatisticsTab} from '@/data/statisticsTabs'
import {resolveRlgModuleType} from '@/data/RLG/rlgModuleTypes'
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
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useSuggestionEngine} from '@/composables/useSuggestionEngine'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreQuestlineRunner} from '@/stores/questlines/storeQuestlineRunner'
import {useStoreQuestlines} from '@/stores/questlines/storeQuestlines'
import {useStoreUiSurfaces} from '@/stores/storeUiSurfaces'
import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'
import {useStoreWorkoutBuilder} from '@/stores/workout/storeWorkoutBuilder'
import {useStoreWorkouts} from '@/stores/workout/storeWorkouts'
import {useRLGPagesStore} from '@/stores/RLG/page-store'
import {useRLGModuleDialogStore} from '@/stores/RLG/module-dialog-store'
import {useQuestlineLabels} from '@/composables/useQuestlineLabels'
import {useToolSurfaceHistory} from '@/composables/useToolSurfaceHistory'
import {useStoreNarratorUi} from '@/stores/storeNarratorUi'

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
  const toolSurfaces = useToolSurfaceHistory()
  const narratorUi = useStoreNarratorUi()
  const {responseTitle: resolveResponseTitle} = useQuestlineLabels()
  const {trackSleep} = useSleepTracking()

  const skillTreeCatalog = computed(() => buildSkillTreeCatalog({
    customSkillTrees: skillTreeSettings.customSkillTrees,
    skillTreeTitles: skillTreeSettings.skillTreeTitles,
    skillTreeOrder: skillTreeSettings.skillTreeOrder,
    removedSeedTrees: skillTreeSettings.removedSeedTrees ?? [],
  }))

  // Seeds/Altbestand dürfen den Tree-Namen statt der ID speichern;
  // `activeSkillTreeId` erwartet aber die ID.
  function resolveSkillTreeId(reference) {
    const value = String(reference || '').trim()

    if (!value) {
      return ''
    }

    if (skillTreeCatalog.value[value]) {
      return value
    }

    const match = Object.entries(skillTreeCatalog.value).find(
      ([, tree]) => String(tree?.title || '').trim().toLowerCase()
        === value.toLowerCase()
    )

    return match?.[0] ?? ''
  }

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

  /**
   * Ziel einer ausgeführten Aktion für die klickbare Ereigniszeile.
   *
   * @param {Object} response
   * @returns {{route?: string, moduleType?: string, moduleId?: string,
   *   questlineId?: string}|null}
   */
  function resolveActionTarget(response) {
    const trigger = response?.trigger
    const target = String(response?.target || '')

    if (trigger === 'open-route' && target) {
      return {route: target}
    }

    if (trigger === 'open-skilltree') {
      return {route: '/skill-tree'}
    }

    if (trigger === 'open-rlg-module') {
      return {
        moduleType: target,
        moduleId: String(response?.moduleId || '')
      }
    }

    if (trigger === 'track-sleep') {
      return {moduleType: 'sleep'}
    }

    if (trigger === 'open-music') {
      return {route: '/music-library'}
    }

    if (trigger === 'open-questline' && target) {
      return {questlineId: target}
    }

    if (trigger === 'open-ui' && target) {
      return {ui: target}
    }

    return null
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

  /**
   * Öffnet eine bestehende Oberfläche (`settings`, `layout`, `offline`,
   * `profile-tracking`). Genutzt von `runResponse` (open-ui) und den
   * klickbaren Aktions-Zeilen der Storyline.
   *
   * @param {string} target Ziel-Fläche
   */
  function openUiTarget(target) {
    const ui = useStoreUiSurfaces()

    // Header-Menüs hängen an den Header-Buttons; ein ausgeblendeter
    // Header würde sie ohne Bezugspunkt öffnen.
    if (target === 'settings' || target === 'layout') {
      const layoutHeader = useLayoutHeaderStore()

      if (!layoutHeader.headerVisible) {
        layoutHeader.revealHeader()
      }
    }

    if (target === 'settings') {
      ui.openSettingsMenu()
    } else if (target === 'layout') {
      ui.openLayoutMenu()
    } else if (target === 'offline') {
      ui.openOfflineDialog()
    } else if (target === 'profile-tracking') {
      ui.openProfileTracking()

      if (router.currentRoute.value.path !== '/profile') {
        router.push('/profile')
      }
    }
  }

  async function runResponse(response, {questlineTitle = ''} = {}) {
    if (!isResponseActionable(response)) {
      return {action: 'none'}
    }

    // Jede ausgeführte Antwort/Aktion ist eine echte Nutzeraktion –
    // der Tagesanfang markiert erst hier (und beim Schließen) `lastRunAt`.
    runner.markRunResponded()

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
        responseTitle: resolveResponseTitle(response),
        actionLabel: result.message,
        actionTarget: resolveActionTarget(response)
      })

      if (response.openModule) {
        const module = resolveRlgModuleType('sleep')

        runner.pauseQueue()
        moduleDialog.openModule({
          moduleType: module.value,
          title: module.label
        })
        toolSurfaces.push('rlg-module')
        narratorUi.collapse()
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
      responseTitle: resolveResponseTitle(response),
      actionLabel: responseActionLabel(response),
      actionTarget: resolveActionTarget(response)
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
      if (response.target === '/skill-tree' && response.subsection) {
        const treeId = resolveSkillTreeId(response.subsection)

        if (treeId) {
          skillTreeSettings.activeSkillTreeId = treeId
        }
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

      // `/statistics` springt mit `?tab=` direkt auf den gewählten Tab.
      if (
        response.target === '/statistics' &&
        isStatisticsTab(response.subsection)
      ) {
        router.push({
          path: '/statistics',
          query: {tab: response.subsection}
        })
      } else {
        router.push(response.target)
      }

      // Werkzeug geöffnet: Narrator zur Kompaktleiste einklappen.
      if (!response.closeNarrator) {
        narratorUi.collapse()
        followBranch(response)
      }

      return {action: 'handled'}
    }

    if (response.trigger === 'open-ui') {
      openUiTarget(response.target)

      // Zurück-Pfeil: Verlauf der geöffneten Flächen.
      toolSurfaces.push(response.target)
      narratorUi.collapse()

      followBranch(response)

      return {action: 'handled'}
    }

    if (response.trigger === 'open-music') {
      const music = useMusicPlayer()

      music.openPlayer()

      // `resume` startet die Warteschlange der Sitzung (zuletzt gespielte
      // Playlist); ohne Queue öffnet die Bibliothek. `player` zeigt nur die
      // Leiste.
      if (response.target === 'resume' && music.queue.value.length) {
        if (!music.isPlaying.value) {
          await music.togglePlay()
        }
      } else if (response.target !== 'player') {
        music.openLibrary()
        toolSurfaces.push('music-library')
      }

      narratorUi.collapse()
      followBranch(response)

      return {action: 'handled'}
    }

    if (response.trigger === 'open-skilltree') {
      const treeId = resolveSkillTreeId(response.target)

      if (treeId) {
        skillTreeSettings.activeSkillTreeId = treeId
      }

      if (response.closeNarrator) {
        runner.close()
      }

      router.push('/skill-tree')

      if (!response.closeNarrator) {
        narratorUi.collapse()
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
      toolSurfaces.push('rlg-module')
      narratorUi.collapse()
      followBranch(response)

      return {action: 'handled'}
    }

    if (response.trigger === 'open-questline') {
      const questline = questlineStore.getQuestline(response.target)

      if (questline?.active) {
        toolSurfaces.clear()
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
      narratorUi.collapse()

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
      narratorUi.collapse()
    }
  }

  return {
    responseTargetLabel,
    responseTooltip,
    responseActionLabel,
    isResponseActionable,
    openUiTarget,
    runResponse,
    handleSuggestion
  }
}
