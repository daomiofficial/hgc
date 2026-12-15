/**
 * -------------------------------------------------------------------------
 * Quest-Logs (RLG)
 *
 * Ein „Questlog" ist ein RLG-Modul vom Typ `quests`. Module liegen auf einer
 * von drei RLG-Seiten; dieser Composable sammelt sie alle und löst den
 * gewählten Log auf (Haupt-Questlog für `/quests`, Einkaufs-Log für
 * `/groceries`).
 *
 * Persistenz: `rlgSettingsStore.settings[settingKey]` → `rlg.settings`
 * (im Sync, also geräteübergreifend). Fällt die gewählte ID weg (Modul
 * gelöscht), greift ohne Schreibvorgang der erste vorhandene Log.
 * -------------------------------------------------------------------------
 */

import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import {useRLGPagesStore} from '@/stores/RLG/page-store'
import {useRLGSettingsStore} from '@/stores/RLG/settings-store'

const QUEST_MODULE_TYPE = 'quests'
export const MAIN_QUEST_LOG_SETTING = 'mainQuestLogId'
export const GROCERIES_QUEST_LOG_SETTING = 'mainGroceriesLogId'

function hasLogId(id) {
  return (typeof id === 'string' && id.length > 0) ||
    (typeof id === 'number' && Number.isFinite(id))
}

function toLogKey(id) {
  return id === undefined || id === null ? '' : String(id)
}

/**
 * @param {string} settingKey Settings-Feld in `rlg.settings`
 *   (Default `mainQuestLogId`, z. B. `mainGroceriesLogId`).
 */
export function useQuestLogs(settingKey = MAIN_QUEST_LOG_SETTING) {
  const pagesStore = useRLGPagesStore()
  const settingsStore = useRLGSettingsStore()
  const {t} = useI18n()

  /**
   * Alle Questlogs über die drei Seiten: Hauptseite zuerst, dann links/rechts.
   * Einträge tragen `value`/`id` (Modul-ID), `title` und `page` (0–2).
   */
  const questLogs = computed(() => {
    const layouts = [
      pagesStore.pageLayouts?.[1], // Mitte = Hauptseite
      pagesStore.pageLayouts?.[0],
      pagesStore.pageLayouts?.[2]
    ]

    return layouts.flatMap((layout, position) =>
      (layout ?? [])
        .filter(module => module?.type === QUEST_MODULE_TYPE && hasLogId(module?.id))
        .map(module => ({
          // Select-Wert immer String (Settings sind String-Felder); `id`
          // bleibt der Originalwert (Legacy-Module hatten z. B. ID 0).
          value: toLogKey(module.id),
          id: module.id,
          title: module.data?.[0]?.title || t('RLGPage.quests.title'),
          data: module.data ?? [],
          page: [1, 0, 2][position]
        }))
    )
  })

  // Gewählte ID; leer = noch nichts gesetzt (Fallback greift).
  const mainQuestLogId = computed({
    get: () => toLogKey(settingsStore.settings[settingKey]),
    set: value => {
      settingsStore.settings[settingKey] = toLogKey(value)
      settingsStore.saveStore()
    }
  })

  /** Aufgelöster Log: gewählte ID, sonst der erste vorhandene. */
  const mainQuestLog = computed(() =>
    questLogs.value.find(log => log.value === mainQuestLogId.value) ??
    questLogs.value[0] ??
    null
  )

  // Für das Select: zeigt auch den Fallback als Auswahl, ohne ihn zu speichern.
  const selectedQuestLogId = computed({
    get: () => mainQuestLog.value?.value ?? '',
    set: value => {
      mainQuestLogId.value = value
    }
  })

  return {
    questLogs,
    mainQuestLog,
    mainQuestLogId,
    selectedQuestLogId
  }
}
