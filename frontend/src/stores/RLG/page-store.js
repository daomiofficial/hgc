/**
 * -------------------------------------------------------------------------
 * RLG Pages Store
 *
 * Beschreibung:
 * Verwaltet das Layout und die Datenobjekte der RLG-Seite.
 *
 * Dieser Store enthält:
 * - load, save & reset store
 * - module layout
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

/**
 * Repariert einen gespeicherten/gesyncten Modulstand so, dass JEDES
 * Modul die Form hat, die seine Anzeige erwartet.
 *
 * Hintergrund: Bis zum Sync schrieb immer nur EIN Gerät – jedes Modul
 * hatte darum stets alle Felder. Über den Server kann nun ein älterer
 * oder anders erzeugter Stand ankommen, dem ein Feld fehlt (z.B. einem
 * Daily `completedDates`). Ein fehlendes Feld darf NIE die Anzeige
 * crashen: ein Fehler mitten im Render bricht den ganzen Update-Zyklus
 * ab und die Oberfläche "hackt". Deshalb wird beim Laden zentral
 * aufgefüllt, statt in jedem Modul einzeln zu prüfen.
 *
 * Es werden nur FEHLENDE Felder ergänzt – vorhandene Werte bleiben
 * unangetastet (kein Datenverlust).
 *
 * @param {*} entry Ein Modul-Eintrag {type, id, data}
 * @returns {Object|null} reparierter Eintrag (oder null, wenn unbrauchbar)
 */
/**
 * Repariert eine Quest rekursiv (Bestandsdaten ohne Klassifikation/Sub-Quests)
 * @param quest Quest-Datensatz
 */
function normalizeQuest(quest) {
  if (!quest || typeof quest !== 'object') {
    return
  }

  if (typeof quest.difficulty !== 'string') quest.difficulty = ''
  if (!Array.isArray(quest.types)) quest.types = []
  if (typeof quest.priority !== 'number') quest.priority = 0
  if (!Array.isArray(quest.children)) quest.children = []

  for (const child of quest.children) {
    normalizeQuest(child)
  }
}

function normalizeModule(entry) {
  if (!entry || typeof entry !== 'object') {
    return null
  }

  if (!Array.isArray(entry.data)) {
    entry.data = []
  }

  if (!entry.data[0] || typeof entry.data[0] !== 'object') {
    entry.data[0] = {}
  }

  const data = entry.data[0]

  if (typeof data.title !== 'string') {
    data.title = data.title ?? ''
  }

  switch (entry.type) {
    case 'quests':
      if (!Array.isArray(data.quests)) {
        data.quests = []
      }
      // Jede Quest braucht die Felder der Klassifikation (Bestandsdaten).
      for (const quest of data.quests) {
        normalizeQuest(quest)
      }
      break

    case 'dailies':
      if (!Array.isArray(data.dailyQuests)) {
        data.dailyQuests = []
      }
      // Jeder Daily braucht die Felder, die die Anzeige liest.
      for (const daily of data.dailyQuests) {
        if (!daily || typeof daily !== 'object') continue
        if (!Array.isArray(daily.completedDates)) daily.completedDates = []
        if (!daily.values || typeof daily.values !== 'object') daily.values = {}
      }
      break

    case 'inventory':
      if (!Array.isArray(data.items)) {
        data.items = []
      }
      break

    case 'note':
      if (data.note === undefined) {
        data.note = null
      }
      break

    case 'bar':
      if (typeof data.barValue !== 'number') data.barValue = Number(data.barValue) || 0
      break

    case 'ticker':
      if (typeof data.tickerValue !== 'number') data.tickerValue = Number(data.tickerValue) || 0
      break

    default:
      // Unbekannter Modultyp: unverändert lassen (nur Basisfelder oben).
      break
  }

  return entry
}

/**
 * Repariert ein ganzes Modul-Layout. Ist der Wert kein Array, wird ein
 * leeres geliefert (defensive: ein kaputter Stand darf nichts crashen).
 *
 * @param {*} saved Roher gespeicherter Stand
 * @returns {Array} repariertes Modul-Layout
 */
function normalizeLayout(saved) {
  if (!Array.isArray(saved)) {
    return []
  }

  return saved.map(normalizeModule).filter(entry => entry !== null)
}

export const useRLGPagesStore = defineStore(
  'RLGPages',
  () => {

    // region STATE

    const moduleLayout = ref([])

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const saved = await storageService.load(STORAGE_KEYS.rlgPage)

      if (!saved) {
        return
      }

      moduleLayout.value = normalizeLayout(saved)
    }

    async function saveStore() {
      await storageService.save(STORAGE_KEYS.rlgPage, moduleLayout.value)
    }

    function resetStore() {
      moduleLayout.value = []
      saveStore()
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      moduleLayout,
      loadStore,
      saveStore,
      resetStore
    }

    // endregion PUBLIC API
  }
)
