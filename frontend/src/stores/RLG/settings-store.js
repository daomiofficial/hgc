/**
 * -------------------------------------------------------------------------
 * RLG Settings Store
 *
 * Beschreibung:
 * Verwaltet die Einstellungen des RLG-Moduls.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - layout & display settings
 * - fullscreen handling
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {reactive} from 'vue'
import {AppFullscreen} from 'quasar'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {DIFFICULTIES} from '@/data/RLG/questClassification'
import {DIFFICULTY_ICON_SET_VALUES} from '@/data/RLG/questDifficultyIcons'

export const useRLGSettingsStore = defineStore(
  'RLGSettings',
  () => {

    // region STATE
    const defaults = {
      // objects & titles
      mainHeaderActive: true,
      // titleActive: true,
      // subtitleActive: true,

      // layout
      dense: true,
      moduleTitleSize: 22,
      modulesDense: true,
      tickerModuleDense: false,
      fullscreen: false,

      // quests
      defaultQuestDifficulty: 'trivial',
      questDifficultyIconSet: 'default',
      showQuestDifficultyIcons: false,
      showQuestPriorityIcons: false,
      showQuestDifficultyColors: false,
      askDifficultyOnCheck: false,
      questFontFamily: '',
      // Haupt-Questlog für `/quests` (Module-ID über die drei RLG-Seiten).
      // Im Sync (`rlg.settings`), damit die Wahl geräteübergreifend gilt.
      mainQuestLogId: '',
      // Einkaufs-Questlog für `/groceries` (gleiches Modell, eigenes Feld).
      mainGroceriesLogId: '',
    }

    const settings = reactive({...defaults})

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.rlgSettings)

      if (!saved) {
        return
      }

      const hasDefaultDifficulty = DIFFICULTIES.includes(saved.defaultQuestDifficulty)
      const legacyNeutral = saved.questsStartWithNeutralDifficulty === true

      Object.assign(
        settings,
        defaults,
        saved
      )

      // Alte Checkbox "neue Quests normal" auf das neue Default-Feld migrieren.
      if (!hasDefaultDifficulty) {
        settings.defaultQuestDifficulty = legacyNeutral ? 'normal' : defaults.defaultQuestDifficulty
      }

      if (typeof settings.askDifficultyOnCheck !== 'boolean') {
        settings.askDifficultyOnCheck = defaults.askDifficultyOnCheck
      }

      if (!DIFFICULTY_ICON_SET_VALUES.includes(settings.questDifficultyIconSet)) {
        settings.questDifficultyIconSet = defaults.questDifficultyIconSet
      }

      if (typeof settings.showQuestDifficultyIcons !== 'boolean') {
        settings.showQuestDifficultyIcons = defaults.showQuestDifficultyIcons
      }

      if (typeof settings.showQuestPriorityIcons !== 'boolean') {
        settings.showQuestPriorityIcons = defaults.showQuestPriorityIcons
      }

      if (typeof settings.showQuestDifficultyColors !== 'boolean') {
        settings.showQuestDifficultyColors = defaults.showQuestDifficultyColors
      }

      // Legacy-IDs können numerisch sein; Settings-Felder bleiben Strings.
      if (typeof settings.mainQuestLogId === 'number' && Number.isFinite(settings.mainQuestLogId)) {
        settings.mainQuestLogId = String(settings.mainQuestLogId)
      } else if (typeof settings.mainQuestLogId !== 'string') {
        settings.mainQuestLogId = defaults.mainQuestLogId
      }

      if (typeof settings.mainGroceriesLogId === 'number' && Number.isFinite(settings.mainGroceriesLogId)) {
        settings.mainGroceriesLogId = String(settings.mainGroceriesLogId)
      } else if (typeof settings.mainGroceriesLogId !== 'string') {
        settings.mainGroceriesLogId = defaults.mainGroceriesLogId
      }

      delete settings.questsStartWithNeutralDifficulty
    }

    // SAVES ALL RLG SETTINGS
    async function saveStore() {
      await storageService.save(STORAGE_KEYS.rlgSettings, settings)
    }

    function resetStore() {
      Object.assign(settings, defaults)
      saveStore()
    }

    // endregion FUNCTIONS


    // region FULLSCREEN

    // ACTIVATES OR DEACTIVATES FULLSCREEN
    function setFullscreen() {
      if (settings.fullscreen) {
        AppFullscreen.request()
        .catch(error => {
          setTimeout(() => setFullscreen(), 1000)
          console.error(error)
        })

        return
      }

      AppFullscreen.exit()
      .catch(error => {
        console.error(error)
      })
    }

    // endregion FULLSCREEN


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      settings,

      loadStore,
      saveStore,
      resetStore,
      setFullscreen
    }

    // endregion PUBLIC API
  }
)
