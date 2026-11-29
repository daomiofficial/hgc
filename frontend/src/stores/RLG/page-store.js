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
import {computed, ref} from 'vue'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {useStoreConfig} from '@/stores/storeConfig'
import {dummyData} from '@/data/RLG/dataService'
import {copyObject} from '@/data/RLG/dataUtils'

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
  if (typeof quest.difficultyConfirmed !== 'boolean') {
    // Bestand: gesetzte Stufe galt bisher als bewusst gewählt; leer/unclear
    // bleibt unbestätigt.
    quest.difficultyConfirmed = Boolean(quest.difficulty && quest.difficulty !== 'unclear')
  }
  if (!Array.isArray(quest.types)) quest.types = []
  if (typeof quest.priority !== 'number') quest.priority = 0
  if (typeof quest.valueXpMode !== 'string' || !['single', 'perCheck'].includes(quest.valueXpMode)) {
    quest.valueXpMode = 'single'
  }
  if (quest.valueXpMode === 'perCheck') quest.checked = false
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

    case 'sleep':
      // Anzeige-Zeitraum der Statistik: nur 3/7/14/30 sind gültig.
      if (![3, 7, 14, 30].includes(Number(data.rangeDays))) {
        data.rangeDays = 3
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

// Seiten-Reihenfolge: 0 = links, 1 = Mitte (Bestandsseite), 2 = rechts
const PAGE_MAIN = 1
const PAGE_COUNT = 3

export const useRLGPagesStore = defineStore(
  'RLGPages',
  () => {

    // region STATE

    // Hauptseite: Form bleibt das bestehende Array aus `rlg.page`.
    const moduleLayout = ref([])
    // Zusatzseiten: `rlg.pages` = {left: [], right: []}
    const moduleLayoutLeft = ref([])
    const moduleLayoutRight = ref([])
    // Aktive Seite (0/1/2). Gerätespezifisch in `hgc-config.rlgActivePage`
    // gespeichert; beim Laden von dort übernommen.
    const activePage = ref(PAGE_MAIN)

    // endregion STATE


    // region DERIVED

    const pageLayouts = computed(() => [
      moduleLayoutLeft.value,
      moduleLayout.value,
      moduleLayoutRight.value
    ])

    const activeLayout = computed(() =>
      pageLayouts.value[activePage.value] ?? moduleLayout.value
    )

    // Suche über alle Seiten – Module wissen nicht, auf welcher Seite sie liegen.
    const allModules = computed(() => [
      ...moduleLayoutLeft.value,
      ...moduleLayout.value,
      ...moduleLayoutRight.value
    ])

    // endregion DERIVED


    // region FUNCTIONS

    // Speicherstände für den Dirty-Check: verhindert, dass jede Änderung
    // BEIDE Keys neu schreibt (sonst Phantom-Syncs auf der anderen Seite).
    let mainSnapshot = null
    let auxSnapshot = null

    function auxPayload() {
      return {
        left: moduleLayoutLeft.value,
        right: moduleLayoutRight.value
      }
    }

    async function loadStore() {
      const [savedMain, savedAux] = await Promise.all([
        storageService.load(STORAGE_KEYS.rlgPage),
        storageService.load(STORAGE_KEYS.rlgPages)
      ])

      const aux = savedAux && typeof savedAux === 'object' && !Array.isArray(savedAux)
        ? savedAux
        : {}

      moduleLayout.value = normalizeLayout(savedMain)
      moduleLayoutLeft.value = normalizeLayout(aux.left)
      moduleLayoutRight.value = normalizeLayout(aux.right)

      // Zuletzt aktive Seite aus der Geräte-Config übernehmen
      const storeConfig = useStoreConfig()
      await storeConfig.ready

      const savedPage = Number(storeConfig.settings.rlgActivePage)

      activePage.value = [0, 1, 2].includes(savedPage)
        ? savedPage
        : PAGE_MAIN

      // Anzeige-Seed der Hauptseite – NUR im Speicher, nie automatisch
      // gespeichert (die Snapshots unten gelten danach als „aktuell").
      // So findet auch `RLGModuleDialog` die Beispiel-Module, ohne dass
      // die RLG-Seite vorher geöffnet wurde; der erste Sync-Pull bleibt
      // unberührt, weil auf der Platte weiterhin „leer" steht.
      if (moduleLayout.value.length === 0) {
        moduleLayout.value = [
          copyObject(dummyData.quests),
          copyObject(dummyData.dailies),
          copyObject(dummyData.bar),
          copyObject(dummyData.sleep)
          // copyObject(dummyData.inventory)
        ]
      }

      // Rechte Seite: Status-Bars als Erstbefüllung – nur wenn dort noch
      // nichts liegt (echte Nutzerdaten werden nie überschrieben).
      if (moduleLayoutRight.value.length === 0) {
        moduleLayoutRight.value = [copyObject(dummyData.vitals)]
      }

      mainSnapshot = JSON.stringify(moduleLayout.value)
      auxSnapshot = JSON.stringify(auxPayload())
    }

    async function saveStore() {
      const mainJson = JSON.stringify(moduleLayout.value)

      if (mainJson !== mainSnapshot) {
        await storageService.save(STORAGE_KEYS.rlgPage, moduleLayout.value)
        mainSnapshot = mainJson
      }

      const aux = auxPayload()
      const auxJson = JSON.stringify(aux)

      if (auxJson !== auxSnapshot) {
        await storageService.save(STORAGE_KEYS.rlgPages, aux)
        auxSnapshot = auxJson
      }
    }

    function resetStore() {
      moduleLayout.value = []
      moduleLayoutLeft.value = []
      moduleLayoutRight.value = []
      activePage.value = PAGE_MAIN

      mainSnapshot = null
      auxSnapshot = null

      saveStore()
    }

    /**
     * Layout einer Seite (0 = links, 1 = Mitte, 2 = rechts)
     * @param {number} index
     * @returns {Array}
     */
    function getPageLayout(index) {
      return pageLayouts.value[index] ?? []
    }

    /**
     * Ersetzt das Layout einer Seite (ohne Speichern – der Aufrufer
     * entscheidet, wann `saveStore()` läuft).
     * @param {number} index
     * @param {Array} layout
     */
    function setPageLayout(index, layout) {
      if (index === 0) {
        moduleLayoutLeft.value = layout
        return
      }

      if (index === 2) {
        moduleLayoutRight.value = layout
        return
      }

      moduleLayout.value = layout
    }

    /**
     * Findet ein Modul auf irgendeiner der drei Seiten.
     * @param {string} id Modul-ID
     * @returns {Object|null}
     */
    function findModule(id) {
      return allModules.value.find(entry => entry.id === id) ?? null
    }

    /**
     * Wechselt die sichtbare Seite (geklemmt auf 0..2).
     * @param {number} index
     */
    function goToPage(index) {
      const safeIndex = Number(index)

      activePage.value = Math.min(
        PAGE_COUNT - 1,
        Math.max(0, Number.isFinite(safeIndex) ? safeIndex : PAGE_MAIN)
      )
    }

    function previousPage() {
      goToPage(activePage.value - 1)
    }

    function nextPage() {
      goToPage(activePage.value + 1)
    }

    // endregion FUNCTIONS


    // region INITIALIZATION

    // Einmaliges Laden; PageBuilder wartet auf dieses Promise, statt
    // parallel ein zweites loadStore() zu starten (Race beim Seed).
    const ready = loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      moduleLayout,
      moduleLayoutLeft,
      moduleLayoutRight,
      activePage,
      activeLayout,
      pageLayouts,
      allModules,
      ready,

      loadStore,
      saveStore,
      resetStore,
      getPageLayout,
      setPageLayout,
      findModule,
      goToPage,
      previousPage,
      nextPage
    }

    // endregion PUBLIC API
  }
)
