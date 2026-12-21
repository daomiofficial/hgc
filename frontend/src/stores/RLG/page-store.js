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
import {computed, reactive, ref} from 'vue'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {useStoreConfig} from '@/stores/storeConfig'
import {dummyData} from '@/data/RLG/dataService'
import {copyObject} from '@/data/RLG/dataUtils'

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/*
 * RLG-Seiten-Schema & Datenrettung (Bestandsdaten ab 2026):
 * - `rlg.page` = Array von Modulen der Hauptseite (Altformen: Objekt mit
 *   `modules`/`layout`/`page`/`page1`/`items` oder Seiten-Buckets).
 * - `rlg.pages` = `{left: [...], right: [...]}` (Altform: `[left, right]`).
 * - Modul = `{type, id, data: [{...}, ...]}` (Altform: `data` als Objekt
 *   oder Felder direkt am Eintrag).
 * - Nur fehlende Felder ergänzen, nichts löschen; unlesbare Rohdaten sperren
 *   den jeweiligen Key gegen Schreiben (siehe `dataProtection`).
 */

/** Modul-IDs: aktuell UUID-Strings, Altbestände teils numerisch (0, 1, …). */
function normalizeModuleId(id) {
  if (typeof id === 'string' && id.trim().length > 0) {
    return id
  }

  if (typeof id === 'number' && Number.isFinite(id)) {
    return String(id)
  }

  return ''
}

function hasModuleId(id) {
  return normalizeModuleId(id) !== ''
}

/**
 * Repariert eine Quest rekursiv (Bestandsdaten ohne Klassifikation/Sub-Quests).
 * Nur fehlende Felder werden ergänzt; Nutzerdaten bleiben unangetastet.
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
  if (!Array.isArray(quest.children)) quest.children = []
  for (const child of quest.children) {
    normalizeQuest(child)
  }
}

/**
 * Normalisiert ein Modul, ohne Daten wegzuwerfen:
 * - `data` lag früher/teilweise als Objekt oder direkt am Eintrag vor →
 *   wird in das erwartete Array `data: [ {...} ]` überführt.
 * - fehlende IDs bekommen eine stabile Legacy-ID (sonst wären alte Module in
 *   PageBuilder/Questlog-Auswahl unsichtbar).
 * - unbekannte Modultypen/Felder bleiben erhalten.
 */
function normalizeModule(entry, fallbackId = '') {
  if (entry === null || entry === undefined) {
    return null
  }

  if (!isPlainObject(entry)) {
    // Defensive Rettung eines primitiven Rests, statt ihn zu verlieren.
    return {
      type: '',
      id: fallbackId,
      data: [{title: '', value: entry}]
    }
  }

  const existingId = normalizeModuleId(entry.id)

  if (!existingId) {
    entry.id = fallbackId
  } else if (typeof entry.id !== 'string') {
    // Legacy-IDs (z. B. 0) als String führen – Questlines/Selects erwarten
    // Strings; `findModule` vergleicht zusätzlich tolerant.
    entry.id = existingId
  }

  if (!Array.isArray(entry.data)) {
    if (isPlainObject(entry.data)) {
      entry.data = [entry.data]
    } else if (entry.data === undefined || entry.data === null) {
      // Ganz alte Variante: Modulfelder direkt am Eintrag.
      const legacyData = {}
      for (const key of Object.keys(entry)) {
        if (!['type', 'id', 'data'].includes(key)) {
          legacyData[key] = entry[key]
        }
      }
      entry.data = Object.keys(legacyData).length ? [legacyData] : []
    } else {
      entry.data = []
    }
  }

  if (entry.data.length === 0) {
    entry.data[0] = {}
  }

  if (!isPlainObject(entry.data[0])) {
    entry.data[0] = {title: '', value: entry.data[0]}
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

function createLegacyModuleId(pageIndex, index, type, usedIds) {
  const base = `legacy-${pageIndex}-${index}-${typeof type === 'string' && type ? type : 'module'}`
  let id = base
  let suffix = 1

  while (usedIds.has(id)) {
    id = `${base}-${suffix}`
    suffix += 1
  }

  usedIds.add(id)

  return id
}

/**
 * Normalisiert ein Seiten-Layout (Array) und vergibt Legacy-IDs nur für
 * Einträge ohne ID. Bestehende Module werden nie verworfen.
 */
function normalizeLayout(saved, pageIndex, usedIds) {
  const extracted = extractLayoutList(saved)
  const list = extracted.recognized ? extracted.list : []

  return list
    .map((entry, index) => {
      const fallbackId = isPlainObject(entry) && !hasModuleId(entry.id)
        ? createLegacyModuleId(pageIndex, index, entry.type, usedIds)
        : (isPlainObject(entry) ? '' : createLegacyModuleId(pageIndex, index, 'module', usedIds))
      const module = normalizeModule(entry, fallbackId)

      if (module && hasModuleId(module.id)) {
        usedIds.add(String(module.id))
      }

      return module
    })
    .filter(entry => entry !== null)
}

/**
 * Erkennt die gespeicherte Layout-Form:
 * - Standard: Modul-Array
 * - Legacy: Objekt mit `modules`/`layout`/`page`/`page1`/`items` oder
 *   Einzelmodul `{type, …}`.
 */
function extractLayoutList(saved) {
  if (Array.isArray(saved)) {
    return {list: saved, recognized: true, migrated: false}
  }

  if (isPlainObject(saved)) {
    for (const key of ['modules', 'layout', 'page', 'page1', 'items']) {
      if (Array.isArray(saved[key])) {
        return {list: saved[key], recognized: true, migrated: true}
      }
    }

    if (typeof saved.type === 'string') {
      return {list: [saved], recognized: true, migrated: true}
    }
  }

  return {list: [], recognized: false, migrated: false}
}

function pickBucket(source, keys) {
  for (const key of keys) {
    if (!(key in source)) {
      continue
    }

    const raw = source[key]

    if (raw === undefined || raw === null) {
      return {value: []}
    }

    const extracted = extractLayoutList(raw)

    if (!extracted.recognized) {
      return {invalid: true}
    }

    return {value: extracted.list, migrated: extracted.migrated}
  }

  return null
}

/**
 * `rlg.pages`: aktuell `{left, right}`; toleriert zusätzlich `[left, right]`,
 * verschachtelte `pages` und alternative Schlüsselnamen.
 */
function parseAuxPages(savedAux) {
  if (Array.isArray(savedAux)) {
    if (savedAux.length > 2) {
      return null
    }

    const left = savedAux[0]
    const right = savedAux[1]

    if (left != null && !Array.isArray(left)) return null
    if (right != null && !Array.isArray(right)) return null

    return {left: left ?? [], right: right ?? [], migrated: true}
  }

  if (!isPlainObject(savedAux)) {
    return null
  }

  const sources = []

  if (Array.isArray(savedAux.pages)) {
    const pages = savedAux.pages
    const left = pages[0]
    const right = pages[2] ?? pages[1]
    if (left != null && !Array.isArray(left)) return null
    if (right != null && !Array.isArray(right)) return null
    return {left: left ?? [], right: right ?? [], migrated: true}
  }

  if (isPlainObject(savedAux.pages)) {
    sources.push(savedAux.pages)
  }

  sources.push(savedAux)

  const left = pickBucketFromSources(sources, ['left', 'page0', 'leftPage'])
  const right = pickBucketFromSources(sources, ['right', 'page2', 'rightPage'])

  if (left?.invalid || right?.invalid) {
    return null
  }

  if (!left && !right) {
    // Leeres Objekt `{}` ist ein gültiger leerer Bestand (kein Schrott).
    return Object.keys(savedAux).length === 0
      ? {left: [], right: [], migrated: false}
      : null
  }

  return {
    left: left ? left.value : undefined,
    right: right ? right.value : undefined,
    migrated: Boolean(left?.migrated || right?.migrated)
  }
}

function pickBucketFromSources(sources, keys) {
  for (const source of sources) {
    const picked = pickBucket(source, keys)
    if (picked) {
      return picked
    }
  }

  return null
}

/**
 * Liest `rlg.page` (Hauptseite) und `rlg.pages` (links/rechts) inklusive
 * Altformen. Meldet je Key, ob der Inhalt sicher erkannt wurde; bei
 * unlesbaren/andersartigen Beständen wird der Key schreibgeschützt, damit
 * originale Nutzerdaten nie überschrieben werden.
 */
function parseStoredPages(savedMain, savedAux, mainExists, auxExists) {
  let left = []
  let main = []
  let right = []
  let mainRecognized = true
  let auxRecognized = true
  let migrated = false

  if (!mainExists) {
    main = []
  } else if (savedMain === null || savedMain === undefined) {
    mainRecognized = false
  } else {
    const direct = extractLayoutList(savedMain)

    if (direct.recognized) {
      main = direct.list
      migrated ||= direct.migrated
    } else if (isPlainObject(savedMain) && hasPageBuckets(savedMain)) {
      if (Array.isArray(savedMain.pages)) {
        const pages = savedMain.pages
        left = Array.isArray(pages[0]) ? pages[0] : []
        main = Array.isArray(pages[1]) ? pages[1] : []
        right = Array.isArray(pages[2]) ? pages[2] : []
        migrated = true
      } else {
        const sources = [savedMain]
        if (isPlainObject(savedMain.pages)) {
          sources.unshift(savedMain.pages)
        }
        const leftBucket = pickBucketFromSources(sources, ['left', 'page0', 'leftPage'])
        const mainBucket = pickBucketFromSources(sources, ['main', 'center', 'page1', 'page'])
        const rightBucket = pickBucketFromSources(sources, ['right', 'page2', 'rightPage'])
        if (leftBucket?.invalid || mainBucket?.invalid || rightBucket?.invalid) {
          mainRecognized = false
        } else {
          left = leftBucket?.value ?? []
          main = mainBucket?.value ?? []
          right = rightBucket?.value ?? []
          migrated = true
        }
      }
    } else {
      mainRecognized = false
    }
  }

  if (auxExists) {
    if (savedAux === null || savedAux === undefined) {
      auxRecognized = false
    } else {
      const parsedAux = parseAuxPages(savedAux)

      if (!parsedAux) {
        auxRecognized = false
      } else {
        if (parsedAux.left !== undefined) left = parsedAux.left
        if (parsedAux.right !== undefined) right = parsedAux.right
        migrated ||= parsedAux.migrated
      }
    }
  }

  return {left, main, right, mainRecognized, auxRecognized, migrated}
}

function hasPageBuckets(saved) {
  if (Array.isArray(saved.pages) || isPlainObject(saved.pages)) {
    return true
  }

  return ['left', 'main', 'center', 'right', 'page0', 'page1', 'page2']
    .some(key => Array.isArray(saved[key]))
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
    // Schutzstatus der RLG-Seiten-Keys: gesperrt = gespeicherte Rohdaten
    // konnten nicht sicher gelesen werden und werden nie überschrieben.
    const dataProtection = reactive({
      mainLocked: false,
      auxLocked: false,
      migrated: false
    })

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

    const warnedLocks = new Set()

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

      const mainExists = await storageService.hasStoredValue(STORAGE_KEYS.rlgPage)
      const auxExists = await storageService.hasStoredValue(STORAGE_KEYS.rlgPages)

      const parsed = parseStoredPages(savedMain, savedAux, mainExists, auxExists)
      const usedIds = new Set()

      // Altformen nicht verwerfen: nicht erkannte Bestände bleiben gesperrt.
      dataProtection.mainLocked = mainExists && !parsed.mainRecognized
      dataProtection.auxLocked = auxExists && !parsed.auxRecognized
      dataProtection.migrated = Boolean(parsed.migrated)

      if (dataProtection.mainLocked) {
        console.error(
          `RLG-Seiten unter "${STORAGE_KEYS.rlgPage}" konnten nicht sicher ` +
          'gelesen werden. Die Originaldaten bleiben unverändert; Speichern ' +
          'für diesen Key ist gesperrt.'
        )
      }

      if (dataProtection.auxLocked) {
        console.error(
          `RLG-Zusatzseiten unter "${STORAGE_KEYS.rlgPages}" konnten nicht ` +
          'sicher gelesen werden. Die Originaldaten bleiben unverändert; ' +
          'Speichern für diesen Key ist gesperrt.'
        )
      }

      moduleLayoutLeft.value = normalizeLayout(parsed.left, 0, usedIds)
      moduleLayout.value = normalizeLayout(parsed.main, PAGE_MAIN, usedIds)
      moduleLayoutRight.value = normalizeLayout(parsed.right, 2, usedIds)

      // Zuletzt aktive Seite aus der Geräte-Config übernehmen
      const storeConfig = useStoreConfig()
      await storeConfig.ready

      const savedPage = Number(storeConfig.settings.rlgActivePage)

      activePage.value = [0, 1, 2].includes(savedPage)
        ? savedPage
        : PAGE_MAIN

      // Anzeige-Seed der Hauptseite – NUR wenn der Key noch nie existierte,
      // nie automatisch gespeichert (Snapshots gelten danach als „aktuell").
      // Vorhandene (auch leere/gesperrte) Bestände werden nie überschrieben.
      if (!mainExists && parsed.mainRecognized && moduleLayout.value.length === 0) {
        moduleLayout.value = [
          copyObject(dummyData.quests),
          copyObject(dummyData.dailies),
          copyObject(dummyData.bar),
          copyObject(dummyData.sleep)
          // copyObject(dummyData.inventory)
        ]
      }

      // Rechte Seite: Status-Bars nur als Erstbefüllung eines fehlenden Keys;
      // vorhandene Bestände werden nie überschrieben/neu befüllt.
      if (!auxExists && parsed.auxRecognized && moduleLayoutRight.value.length === 0) {
        moduleLayoutRight.value = [copyObject(dummyData.vitals)]
      }

      mainSnapshot = JSON.stringify(moduleLayout.value)
      auxSnapshot = JSON.stringify(auxPayload())
    }

    let saveQueue = Promise.resolve()

    function warnLocked(key) {
      if (warnedLocks.has(key)) {
        return
      }

      warnedLocks.add(key)
      console.error(
        `Speichern von "${key}" übersprungen: gespeicherte RLG-Daten waren ` +
        'nicht sicher lesbar und dürfen nicht überschrieben werden.'
      )
    }

    async function persistStore() {
      await ready

      if (dataProtection.mainLocked) {
        warnLocked(STORAGE_KEYS.rlgPage)
      } else {
        const mainJson = JSON.stringify(moduleLayout.value)

        if (mainJson !== mainSnapshot) {
          await storageService.save(STORAGE_KEYS.rlgPage, moduleLayout.value)
          mainSnapshot = mainJson
        }
      }

      if (dataProtection.auxLocked) {
        warnLocked(STORAGE_KEYS.rlgPages)
      } else {
        const aux = auxPayload()
        const auxJson = JSON.stringify(aux)

        if (auxJson !== auxSnapshot) {
          await storageService.save(STORAGE_KEYS.rlgPages, aux)
          auxSnapshot = auxJson
        }
      }
    }

    /** Serialisiert Speichervorgänge und wartet auf den initialen Load. */
    function saveStore() {
      saveQueue = saveQueue
        .then(persistStore)
        .catch(error => {
          console.error('[RLG] Speichern der Seiten fehlgeschlagen:', error)
        })

      return saveQueue
    }

    function resetStore() {
      moduleLayout.value = []
      moduleLayoutLeft.value = []
      moduleLayoutRight.value = []
      activePage.value = PAGE_MAIN
      dataProtection.migrated = false

      mainSnapshot = null
      auxSnapshot = null

      return saveStore()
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
      const key = normalizeModuleId(id)

      return allModules.value.find(entry => (
        entry.id === id ||
        (key !== '' && normalizeModuleId(entry.id) === key)
      )) ?? null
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
      dataProtection,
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
