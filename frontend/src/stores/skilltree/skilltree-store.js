/**
 * -------------------------------------------------------------------------
 * SkillTree Store
 *
 * Beschreibung:
 *
 * Dieser Store enthält:
 * load, save & reset store
 * get, save & reset skilltree
 * migration logic for seed migration
 *
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {
  martialArtsConnections,
  martialArtsSkills,
  martialArtsVersion
} from '@/data/skilltree/martialarts'
import {
  strengthConnections,
  strengthSkills,
  strengthVersion
} from '@/data/skilltree/strength'
import {
  breathworkConnections,
  breathworkSkills,
  breathworkVersion
} from '@/data/skilltree/breathwork'
import {
  supplementsConnections,
  supplementsSkills,
  supplementsVersion
} from '@/data/skilltree/supplements'
import {extractYouTubeId} from '@/utils/youtube'
import {clampSkillXp} from '@/utils/skilltree/trackingRewards'
import {
  MASTERY_MAX,
  normalizeMasteryMax,
  normalizeXpMax,
  XP_MAX
} from '@/utils/skilltree/skillProgress'
import {seedSkillTrees} from '@/data/skilltree/catalog'
import {
  SKILLTREE_SCHEMA_VERSION,
  expandTerritory,
  getTreeUsage as getTreeUsageFromTrees,
  normalizeFrameOrigin,
  normalizeTerritory,
  sanitizeComposition,
  sanitizeTreeCompositions,
  wouldCreateCompositionCycle
} from '@/utils/skilltree/treeComposition'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {mergeStoreData} from '@/services/sync/mergeService'

// Mastery-Skala kommt zentral aus `skillProgress` (MASTERY_MAX).

/**
 * Snapshots der eingeklappten Zweige: `{ parentId: [childId, ...] }`.
 * Gespeichert wird der Stand beim Einklappen, damit später neu verbundene
 * Nodes nicht nachträglich im Zweig verschwinden. Defekte Werte (kein
 * Objekt, Nicht-Arrays, leere Einträge) werden verworfen.
 */
function normalizeCollapsedSnapshots(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    return {}
  }

  const result = {}

  for (const [parentId, ids] of Object.entries(value)) {
    if (typeof parentId !== 'string' || !Array.isArray(ids)) {
      continue
    }

    // Leere Arrays bleiben erhalten: „eingeklappt, aber nichts
    // eingefroren“ ist ein gültiger Zustand (z. B. nach Löschen der
    // alten Kinder) und darf beim Laden nicht neu befüllt werden.
    result[parentId] = [...new Set(ids.filter(id => typeof id === 'string'))]
  }

  return result
}

/**
 * Liste eindeutiger Node-IDs (z. B. willentlich zugeklappte Skills).
 * Defekte Werte ergeben eine leere Liste.
 */
function normalizeNodeIdList(value) {
  if (!Array.isArray(value)) {
    return []
  }

  return [...new Set(value.filter(id => typeof id === 'string'))]
}

/**
 * Felder, die nur der Transport-/Merge-Schicht dienen und nicht zum
 * fachlichen Tree-Inhalt gehören. Sie werden beim Hashen ausgeklammert,
 * damit ein reiner Metadaten-Stempel keinen neuen Inhalt vortäuscht.
 */
const TREE_META_FIELDS = ['updatedAt', 'contentHash']

function cloneJson(value) {
  return value === undefined ? undefined : JSON.parse(JSON.stringify(value))
}

/**
 * Kleiner, deterministischer FNV-1a-Hash. Reicht für den Vergleich
 * „hat sich dieser Tree geändert?“ und ist synchron verfügbar (kein
 * `crypto.subtle`, das in älteren WebViews/HTTP fehlen kann).
 *
 * @param {string} value
 * @returns {string} 8-stelliger Hex-Hash
 */
function hashString(value) {
  let hash = 0x811c9dc5

  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193)
  }

  return (hash >>> 0).toString(16).padStart(8, '0')
}

/**
 * Fachlicher Inhalt eines Trees ohne Sync-Metadaten.
 *
 * @param {Object|null|undefined} tree
 * @returns {Object}
 */
function getTreeContent(tree) {
  if (!tree || typeof tree !== 'object' || Array.isArray(tree)) {
    return {}
  }

  const content = {...tree}

  for (const field of TREE_META_FIELDS) {
    delete content[field]
  }

  return content
}

/**
 * Ergänzt einen Tree um `updatedAt` und `contentHash`.
 *
 * @param {Object} tree
 * @param {number} [updatedAt] Vorhandener Stempel; 0 = unbekannt
 *   (migrierter Altbestand) und wird nicht auf „jetzt“ gesetzt, damit
 *   die Migration nicht alle Trees als frisch geändert markiert.
 * @returns {Object}
 */
function withTreeMeta(tree, updatedAt) {
  const content = getTreeContent(tree)
  const stamp = Number(updatedAt)

  return {
    ...content,
    updatedAt: Number.isFinite(stamp) ? stamp : 0,
    contentHash: hashString(JSON.stringify(content))
  }
}

/**
 * Seed-Einträge behalten ihren Node-Typ (header, class, text, …).
 *
 * @param {Object} skill
 * @returns {string}
 */
const SEED_NODE_TYPES = ['skill', 'class', 'header', 'externalLink', 'text', 'content']

function seedNodeType(skill) {
  return SEED_NODE_TYPES.includes(skill?.type) ? skill.type : 'skill'
}

export const useSkillTreeStore = defineStore('skilltree', () => {

  // region VARIABLES

  const savedTrees = ref({
    schemaVersion: SKILLTREE_SCHEMA_VERSION,
    trees: {}
  })

  // Zählt externe Store-Ladevorgänge (z.B. nach Auto-Sync). Die
  // Skilltree-Seite hängt daran und übernimmt den neuen Stand, ohne
  // ihn mit dem alten In-Memory-Stand zu überschreiben.
  const loadGeneration = ref(0)

  // endregion

  // region FUNCTIONS

  // Wurde der Store in dieser Session schon geladen? Der Builder nutzt
  // ihn nur lesend (Skill-Links/Mastery) und soll keinen doppelten
  // Storage-Load auslösen, wenn die SkillTree-Seite ihn schon geladen hat.
  let loadedOnce = false

  async function loadStore() {
    try {
      const stored = await storageService.load(STORAGE_KEYS.skilltrees)

      if (!stored) {
        loadedOnce = true
        return
      }

      const migrated = migrateState(stored)

      console.log(
        'LOCALSTORAGE VOR MIGRATION:',
        stored?.trees?.martialarts?.version
      )

      savedTrees.value = migrated
      loadedOnce = true

      loadGeneration.value += 1

      // Nur schreiben, wenn die Migration wirklich etwas verändert hat.
      // Früher wurde bei JEDEM Laden gespeichert – das löste unnötige
      // Auto-Sync-Läufe aus, obwohl der Stand identisch war.
      if (JSON.stringify(stored) !== JSON.stringify(migrated)) {
        await saveStore({silent: true})
      }
    } catch (error) {
      console.error(
        'Skilltree state konnte nicht geladen werden:',
        error
      )

      savedTrees.value = {
        schemaVersion: SKILLTREE_SCHEMA_VERSION,
        trees: {}
      }
    }
  }

  async function ensureLoaded() {
    if (loadedOnce) {
      return
    }

    await loadStore()
  }

  /**
   * Schreibt den gesamten Store (localStorage kennt keine Teil-Writes).
   *
   * @param {{silent?: boolean}} [options] `silent` unterdrückt die
   *   Auto-Sync-Benachrichtigung (nur Migration/Reparatur).
   */
  async function saveStore({silent = false} = {}) {
    console.log(
      'LOCALSTORAGE WIRD GESPEICHERT:',
      savedTrees.value.trees?.martialarts?.version
    )

    try {
      await storageService.save(
        STORAGE_KEYS.skilltrees,
        savedTrees.value,
        null,
        {silent}
      )
    } catch (error) {
      console.error(
        'Skilltree state konnte nicht gespeichert werden:',
        error
      )
    }
  }

  function resetStore() {
    savedTrees.value = {
      schemaVersion: SKILLTREE_SCHEMA_VERSION,
      trees: {}
    }

    saveStore()
  }

  function getSkillTree(skillTreeId) {
    return savedTrees.value.trees[skillTreeId] || null
  }

  /**
   * Lädt genau einen Tree (nach `ensureLoaded()`). Der lokale
   * Speicher bleibt ein Objekt; die Granularität liegt in der API und
   * in den Metadaten, damit Sync/Chunking später nur diesen Tree
   * anfassen muss.
   *
   * @param {string} skillTreeId
   * @returns {Promise<Object|null>}
   */
  async function loadTree(skillTreeId) {
    await ensureLoaded()
    return getSkillTree(skillTreeId)
  }

  function listTreeIds() {
    return Object.keys(savedTrees.value.trees ?? {})
  }

  /**
   * Metadaten eines Trees für Sync/Merge/Anzeige – ohne Nodes/Edges
   * zu kopieren.
   *
   * @param {string} skillTreeId
   * @returns {{treeId: string, version: number, updatedAt: number,
   *   contentHash: string|null, nodeCount: number, edgeCount: number}|null}
   */
  function getTreeMeta(skillTreeId) {
    const tree = savedTrees.value.trees[skillTreeId]

    if (!tree) {
      return null
    }

    return {
      treeId: skillTreeId,
      version: Number(tree.version) || 1,
      updatedAt: Number(tree.updatedAt) || 0,
      contentHash: tree.contentHash ?? null,
      nodeCount: Array.isArray(tree.nodes) ? tree.nodes.length : 0,
      edgeCount: Array.isArray(tree.edges) ? tree.edges.length : 0
    }
  }

  /**
   * Manifest-fähige Liste aller Tree-Metadaten (ohne Nodes/Edges).
   * Grundlage für den späteren Per-Tree-Vergleich im Sync.
   *
   * @returns {Array<Object>}
   */
  function listTreeMeta() {
    return listTreeIds()
      .map(treeId => getTreeMeta(treeId))
      .filter(Boolean)
  }

  /**
   * Schreibt EINEN Tree in den Store und aktualisiert nur dann
   * `updatedAt`, wenn sich der fachliche Inhalt geändert hat.
   *
   * @param {string} skillTreeId
   * @param {Object} tree
   * @param {{touch?: boolean}} [options] `touch: false` behält den
   *   bisherigen Stempel (z. B. beim Übernehmen eines Serverstands).
   * @returns {{changed: boolean, record: Object|null}}
   */
  function writeTreeRecord(skillTreeId, tree, {touch = true} = {}) {
    if (!skillTreeId || !tree || typeof tree !== 'object') {
      return {changed: false, record: null}
    }

    const existing = savedTrees.value.trees[skillTreeId] ?? null
    const content = getTreeContent(tree)
    const contentHash = hashString(JSON.stringify(content))
    const changed = !existing || existing.contentHash !== contentHash
    const previousUpdatedAt = Number(existing?.updatedAt) || 0
    const providedUpdatedAt = Number(tree.updatedAt)
    let updatedAt = previousUpdatedAt

    if (changed && touch) {
      updatedAt = Date.now()
    } else if (Number.isFinite(providedUpdatedAt)) {
      // `touch: false`: einen bewusst mitgegebenen Stempel (z. B. aus
      // einem per-Tree-Merge) übernehmen, statt ihn zu verwerfen.
      updatedAt = providedUpdatedAt
    }

    const record = {...content, updatedAt, contentHash}

    savedTrees.value.trees[skillTreeId] = record

    if (changed) {
      saveStore()
    }

    return {changed, record}
  }

  /**
   * Speichert genau einen Tree. Für Import, Sync und spätere
   * Chunk-Operationen; die übrigen Trees bleiben unberührt.
   *
   * @param {string} skillTreeId
   * @param {Object} tree
   * @param {{touch?: boolean}} [options]
   * @returns {boolean} true, wenn sich der Inhalt geändert hat
   */
  function saveTree(skillTreeId, tree, options = {}) {
    return writeTreeRecord(skillTreeId, tree, options).changed
  }

  /**
   * Entfernt genau einen Tree.
   *
   * @param {string} skillTreeId
   * @returns {boolean}
   */
  function removeTree(skillTreeId) {
    if (!Object.prototype.hasOwnProperty.call(
      savedTrees.value.trees,
      skillTreeId
    )) {
      return false
    }

    delete savedTrees.value.trees[skillTreeId]
    saveStore()

    return true
  }

  /**
   * Aktualisiert den Änderungsstempel eines bereits im Speicher
   * veränderten Trees (z. B. nach Mastery/XP-Buchungen).
   *
   * @param {string} skillTreeId
   * @returns {boolean}
   */
  function touchTree(skillTreeId) {
    const tree = savedTrees.value.trees[skillTreeId]

    if (!tree) {
      return false
    }

    return writeTreeRecord(skillTreeId, tree).changed
  }

  function saveSkillTree(skillTreeId, nodes, edges, version, edgeOverrides = {}, collapsedNodes, collapsedSnapshots, selfCollapsedNodes, masteryMax, xpMax, layoutLayers) {
    const existing = savedTrees.value.trees[skillTreeId] ?? {}

    const next = {
      ...existing,
      version,
      // Per-Tree-Mastery-Cap mitführen: explizit übergeben (Edit-Panel) →
      // gespeicherter Wert → Seed → Default.
      masteryMax: normalizeMasteryMax(
        masteryMax
          ?? existing.masteryMax
          ?? seedSkillTrees[skillTreeId]?.masteryMax
          ?? MASTERY_MAX
      ),
      // XP-Cap analog (Default 3.000, Seeds dürfen abweichen).
      xpMax: normalizeXpMax(
        xpMax
          ?? existing.xpMax
          ?? seedSkillTrees[skillTreeId]?.xpMax
          ?? XP_MAX
      ),
      nodes: cloneJson(nodes),
      edges: cloneJson(edges),
      // Nutzer-Overrides für Kanten (gelöscht / Typ geändert). Werden bei
      // Seed-Migrationen erneut angewendet, damit gelöschte Seed-Kanten
      // nicht zurückkehren.
      edgeOverrides: cloneJson(edgeOverrides),

      // UI-Zustand: eingeklappte Zweige. Ohne Argument bleibt der
      // bisherige Stand erhalten (zahlreiche Aufrufer kennen das Feld
      // nicht). Wichtig: `undefined` bleibt `undefined`, damit „noch nie
      // initialisiert“ von „vom Nutzer alles aufgeklappt“ (leeres Array)
      // unterscheidbar ist.
      collapsedNodes: collapsedNodes === undefined
        ? existing.collapsedNodes
        : [...new Set(collapsedNodes)],

      // Stand der beim Einklappen bereits verbundenen Nachfahren. Ohne
      // Argument bleibt der bisherige Stand erhalten (Import/Seed-Aufrufer,
      // die das Feld nicht kennen).
      collapsedSnapshots: collapsedSnapshots === undefined
        ? (existing.collapsedSnapshots ?? {})
        : normalizeCollapsedSnapshots(collapsedSnapshots),

      // „Willentlich zugeklappt“: Skills, die der Nutzer per Chevron selbst
      // in ihren Parent eingeklappt hat. Nur der Button setzt diese IDs.
      selfCollapsedNodes: selfCollapsedNodes === undefined
        ? (existing.selfCollapsedNodes ?? [])
        : normalizeNodeIdList(selfCollapsedNodes),

      // Multi-Skilltree-Grundlage: Territory wächst nur, wird nie
      // verkleinert. Die Composition bleibt beim normalen Speichern
      // unangetastet und wird separat über die Subtree-Helfer gepflegt.
      territory: expandTerritory(existing.territory, nodes),
      composition: existing.composition ?? {subtrees: []},

      // Positions-Ebenen (Default/Manuell). Ohne Argument bleibt der Stand
      // erhalten (Import/Seed/Aufrufer, die das Feld nicht kennen).
      layoutLayers: layoutLayers === undefined
        ? existing.layoutLayers
        : cloneJson(layoutLayers)
    }

    writeTreeRecord(skillTreeId, next)
  }

  function resetSkillTree(skillTreeId) {
    removeTree(skillTreeId)
  }

  /**
   * Mastery-Cap eines Trees. Quelle: gespeicherter Tree → Seed-Metadaten →
   * globaler Default (0–10000). Seeds dürfen `masteryMax` setzen (Dance:
   * 1000, fünf 200er-Stufen).
   *
   * @param {string} skillTreeId
   * @returns {number}
   */
  function getMasteryMax(skillTreeId) {
    if (!skillTreeId) {
      return MASTERY_MAX
    }

    const saved = savedTrees.value.trees?.[skillTreeId]?.masteryMax
    const seed = seedSkillTrees[skillTreeId]?.masteryMax

    return normalizeMasteryMax(saved ?? seed ?? MASTERY_MAX)
  }

  /**
   * XP-Cap eines Trees. Quelle: gespeicherter Tree → Seed-Metadaten →
   * globaler Default (3.000).
   *
   * @param {string} skillTreeId
   * @returns {number}
   */
  function getXpMax(skillTreeId) {
    if (!skillTreeId) {
      return XP_MAX
    }

    const saved = savedTrees.value.trees?.[skillTreeId]?.xpMax
    const seed = seedSkillTrees[skillTreeId]?.xpMax

    return normalizeXpMax(saved ?? seed ?? XP_MAX)
  }

  // region SKILL REFERENCE / MASTERY

  /**
   * Holt den Skill-Node zu einer Referenz ({treeId, nodeId}).
   * Header und External-Links sind keine Skills und liefern null.
   */
  function getSkillNode(skillRef) {
    const treeId = skillRef?.treeId
    const nodeId = skillRef?.nodeId

    if (!treeId || !nodeId) {
      return null
    }

    const tree = savedTrees.value.trees[treeId]

    if (!Array.isArray(tree?.nodes)) {
      return null
    }

    const node = tree.nodes.find(entry => entry.id === nodeId)

    // Nur echte Skill-Nodes sind Fortschrittsziele. Info-/Struktur-Nodes
    // (Header, Text, Inhalt, Klasse, Teleport, externe Links) dürfen
    // niemals XP/Mastery erhalten – auch wenn sie alte Skill-Felder tragen.
    if (!node || (node.type && node.type !== 'skill')) {
      return null
    }

    if (!node.data || typeof node.data !== 'object') {
      return null
    }

    return node
  }

  /**
   * Bucht Mastery direkt auf einen Skill (0 bis Tree-Cap) und liefert die
   * tatsächlich angewendete Menge (Clamping kann sie verkleinern).
   * Wird vom Workout-Tracking genutzt; XP bleibt unberührt.
   */
  function addSkillMastery(skillRef, delta) {
    const node = getSkillNode(skillRef)
    const amount = Math.trunc(Number(delta) || 0)

    if (!node || amount === 0) {
      return 0
    }

    const masteryMax = getMasteryMax(skillRef.treeId)
    const current = Math.max(
      0,
      Math.min(masteryMax, Number(node.data.mastery) || 0)
    )
    const next = Math.max(0, Math.min(masteryMax, current + amount))
    const applied = next - current

    if (applied === 0) {
      return 0
    }

    node.data.mastery = next

    // Meistert-Status an der Mastery spiegeln (die Tree-Seite
    // berechnet beim Öffnen zusätzlich die Verfügbarkeit).
    if (next >= masteryMax && node.data.state === 'active') {
      node.data.state = 'mastered'
    } else if (next < masteryMax && node.data.state === 'mastered') {
      node.data.state = 'active'
    }

    touchTree(skillRef.treeId)

    return applied
  }

  /**
   * Bucht Skill-XP (0–XP_MAX) und liefert die tatsächlich angewendete
   * Menge (Clamping kann sie verkleinern).
   * Wird vom Tracking genutzt; Mastery bleibt unberührt.
   */
  function addSkillXp(skillRef, delta) {
    const node = getSkillNode(skillRef)
    const amount = Math.trunc(Number(delta) || 0)

    if (!node || amount === 0) {
      return 0
    }

    const xpMax = getXpMax(skillRef.treeId)
    const current = clampSkillXp(node.data.xp, xpMax)
    const next = clampSkillXp(current + amount, xpMax)
    const applied = next - current

    if (applied === 0) {
      return 0
    }

    node.data.xp = next

    touchTree(skillRef.treeId)

    return applied
  }

  // endregion SKILL REFERENCE / MASTERY

  // region MULTI-SKILLTREE

  function getTreeUsage(skillTreeId) {
    return getTreeUsageFromTrees(
      savedTrees.value.trees,
      skillTreeId
    )
  }

  /**
   * Hängt einen bestehenden Tree als Sub-Tree an einen Main-Tree.
   * Es wird nur referenziert – Nodes/Edges bleiben im Sub-Tree.
   *
   * @returns {{ok: boolean, reason?: string}}
   */
  function addSubtree(mainTreeId, subTreeId, frameOrigin = {x: 0, y: 0}, mode = 'reference') {
    const trees = savedTrees.value.trees
    const mainTree = trees[mainTreeId]
    const subTree = trees[subTreeId]

    if (!mainTree || !subTree) {
      return {ok: false, reason: 'missing'}
    }

    if (mainTreeId === subTreeId) {
      return {ok: false, reason: 'self'}
    }

    // v1: nur eine Ebene. Ein Tree, der selbst als Sub-Tree verwendet
    // wird, darf keine eigenen Sub-Trees bekommen.
    if (getTreeUsageFromTrees(trees, mainTreeId).isSubtree) {
      return {ok: false, reason: 'nested'}
    }

    // v1: nur eine Ebene. Trees mit eigenen Sub-Trees dürfen trotzdem als
    // Referenz/Karte eingebunden werden – die Verweise sind read-only und
    // beeinflussen die Hierarchie nicht.
    if (wouldCreateCompositionCycle(trees, mainTreeId, subTreeId)) {
      return {ok: false, reason: 'cycle'}
    }

    const composition = sanitizeComposition(
      mainTreeId,
      mainTree.composition,
      Object.keys(trees)
    )

    if (composition.subtrees.some(item => item.treeId === subTreeId)) {
      return {ok: false, reason: 'duplicate'}
    }

    trees[mainTreeId] = {
      ...mainTree,
      composition: {
        subtrees: [
          ...composition.subtrees,
          {
            treeId: subTreeId,
            order: composition.subtrees.length,
            mode: mode === 'embedded' ? 'embedded' : 'reference',
            frameOrigin: normalizeFrameOrigin(frameOrigin)
          }
        ]
      }
    }

    writeTreeRecord(mainTreeId, trees[mainTreeId])

    return {ok: true}
  }

  /**
   * Import: Composition aus einer Datei übernehmen – auch Referenzen auf
   * Trees, die lokal (noch) fehlen. `sanitizeComposition` behält solche
   * „dangling“-Einträge, solange sie einen Titel tragen.
   */
  function setImportedComposition(mainTreeId, subtrees) {
    const mainTree = savedTrees.value.trees[mainTreeId]

    if (!mainTree) {
      return false
    }

    const composition = sanitizeComposition(
      mainTreeId,
      {subtrees: Array.isArray(subtrees) ? subtrees : []},
      new Set(Object.keys(savedTrees.value.trees).concat(
        (Array.isArray(subtrees) ? subtrees : [])
          .map(item => (typeof item?.treeId === 'string' ? item.treeId : ''))
          .filter(Boolean)
      ))
    )

    writeTreeRecord(mainTreeId, {
      ...mainTree,
      composition
    })

    return true
  }

  function removeSubtree(mainTreeId, subTreeId) {
    const mainTree = savedTrees.value.trees[mainTreeId]

    if (!mainTree) {
      return false
    }

    const composition = sanitizeComposition(
      mainTreeId,
      mainTree.composition,
      Object.keys(savedTrees.value.trees)
    )
    const nextSubtrees = composition.subtrees.filter(
      item => item.treeId !== subTreeId
    )

    if (nextSubtrees.length === composition.subtrees.length) {
      return false
    }

    // Verknüpfungen zur entfernten Karte/zum entfernten Frame mit löschen.
    const removedNodeIds = [
      `subtree-card-${subTreeId}`,
      `subtree-frame-${subTreeId}`
    ]

    savedTrees.value.trees[mainTreeId] = {
      ...mainTree,
      edges: (mainTree.edges ?? []).filter(
        edge =>
          !removedNodeIds.includes(edge.source) &&
          !removedNodeIds.includes(edge.target)
      ),
      composition: {
        subtrees: nextSubtrees.map((item, index) => ({
          ...item,
          order: index
        }))
      }
    }

    writeTreeRecord(mainTreeId, savedTrees.value.trees[mainTreeId])

    return true
  }

  function moveSubtree(mainTreeId, subTreeId, frameOrigin) {
    const mainTree = savedTrees.value.trees[mainTreeId]

    if (!mainTree) {
      return false
    }

    const composition = sanitizeComposition(
      mainTreeId,
      mainTree.composition,
      Object.keys(savedTrees.value.trees)
    )
    const nextSubtrees = composition.subtrees.map(item =>
      item.treeId === subTreeId
        ? {...item, frameOrigin: normalizeFrameOrigin(frameOrigin)}
        : item
    )

    const moved = nextSubtrees.find(item => item.treeId === subTreeId)

    if (!moved) {
      return false
    }

    savedTrees.value.trees[mainTreeId] = {
      ...mainTree,
      composition: {
        subtrees: nextSubtrees
      }
    }

    writeTreeRecord(mainTreeId, savedTrees.value.trees[mainTreeId])

    return true
  }

  function reorderSubtrees(mainTreeId, orderedTreeIds) {
    const mainTree = savedTrees.value.trees[mainTreeId]

    if (!mainTree) {
      return false
    }

    const composition = sanitizeComposition(
      mainTreeId,
      mainTree.composition,
      Object.keys(savedTrees.value.trees)
    )
    const byId = new Map(
      composition.subtrees.map(item => [item.treeId, item])
    )
    const ordered = []

    for (const id of orderedTreeIds ?? []) {
      const item = byId.get(id)

      if (item) {
        ordered.push(item)
        byId.delete(id)
      }
    }

    // Nicht übergebene Einträge hinten anhängen – nichts geht verloren.
    ordered.push(...byId.values())

    savedTrees.value.trees[mainTreeId] = {
      ...mainTree,
      composition: {
        subtrees: ordered.map((item, index) => ({
          ...item,
          order: index
        }))
      }
    }

    writeTreeRecord(mainTreeId, savedTrees.value.trees[mainTreeId])

    return true
  }

  function setSubtreeMode(mainTreeId, subTreeId, mode) {
    const mainTree = savedTrees.value.trees[mainTreeId]

    if (!mainTree) {
      return false
    }

    const composition = sanitizeComposition(
      mainTreeId,
      mainTree.composition,
      Object.keys(savedTrees.value.trees)
    )
    const nextSubtrees = composition.subtrees.map(item =>
      item.treeId === subTreeId
        ? {
          ...item,
          mode: mode === 'embedded' ? 'embedded' : 'reference'
        }
        : item
    )

    if (!nextSubtrees.some(item => item.treeId === subTreeId)) {
      return false
    }

    savedTrees.value.trees[mainTreeId] = {
      ...mainTree,
      composition: {
        subtrees: nextSubtrees
      }
    }

    writeTreeRecord(mainTreeId, savedTrees.value.trees[mainTreeId])

    return true
  }

  function setTreeTerritory(skillTreeId, territory) {
    const tree = savedTrees.value.trees[skillTreeId]

    if (!tree) {
      return false
    }

    savedTrees.value.trees[skillTreeId] = {
      ...tree,
      territory: expandTerritory(
        normalizeTerritory(territory, tree.nodes),
        tree.nodes
      )
    }

    writeTreeRecord(skillTreeId, savedTrees.value.trees[skillTreeId])

    return true
  }

  /**
   * Bereinigt alle Compositionen (fehlende Referenzen, Duplikate,
   * Selbstreferenzen, Zyklen) und ergänzt fehlende Territorien.
   * Wird nach Migrationen und später auch nach Sync-Pulls genutzt.
   */
  function sanitizeCompositions() {
    const {trees, changed} = sanitizeTreeCompositions(
      savedTrees.value.trees
    )

    let territoryChanged = false
    const normalizedTrees = {}

    for (const [id, tree] of Object.entries(trees)) {
      const territory = expandTerritory(tree.territory, tree.nodes)

      if (JSON.stringify(territory) !== JSON.stringify(tree.territory)) {
        territoryChanged = true
      }

      // Metadaten erhalten: eine Composition-Bereinigung ist kein
      // inhaltlicher Neu-Schreibvorgang für jeden Tree.
      normalizedTrees[id] = withTreeMeta(
        {
          ...tree,
          territory
        },
        tree.updatedAt ?? 0
      )
    }

    if (changed || territoryChanged) {
      savedTrees.value.trees = normalizedTrees
      saveStore()
    }

    return changed || territoryChanged
  }

  // endregion MULTI-SKILLTREE

  // endregion FUNCTIONS

  // region MIGRATION

  function migrateState(state) {
    // NEW FORMAT
    if (state?.trees) {
      return migrateTrees(state)
    }

    // OLD FORMAT
    // The old LocalStorage contained the trees directly.
    return migrateLegacyState(state)
  }

  function migrateLegacyState(state) {
    const trees = {}

    if (!state || typeof state !== 'object') {
      return {
        trees
      }
    }

    Object.entries(state).forEach(
      ([skillTreeId, treeState]) => {
        if (
          !treeState ||
          !Array.isArray(treeState.nodes) ||
          !Array.isArray(treeState.edges)
        ) {
          return
        }

        const nodes = (treeState.nodes || []).map(node => ({
          ...node,
          type: node.type === 'header' ? 'header' : node.type || 'skill'
        }))

        trees[skillTreeId] = {
          version: 1,
          nodes,
          edges: treeState.edges || []
        }
      }
    )

    return migrateTrees({
      trees
    })
  }

  function migrateTrees(state) {
    const trees = {
      ...state.trees
    }

    const martialArts = trees.martialarts

    const currentVersion =
      Number(martialArts?.version ?? 1)

    console.log(
      'Martial Arts Migration:',
      currentVersion,
      '→',
      martialArtsVersion
    )

    if (
      martialArts &&
      currentVersion < martialArtsVersion
    ) {
      console.log(
        'Martial Arts wird auf Seed-Version',
        martialArtsVersion,
        'migriert (additiv).'
      )

      trees.martialarts = {
        ...migrateSeedState(
          martialArts,
          martialArtsSkills,
          martialArtsConnections,
          martialArtsVersion
        ),
        edgeOverrides: martialArts.edgeOverrides ?? {}
      }
    }

    // STRENGTH MIGRATION
    //
    // WICHTIG: Der Content-Merge läuft bei JEDEM Laden, unabhängig von der
    // Version. Grund: `saveSkillTree()` stempelt den gespeicherten Baum mit
    // der Code-Version (strengthVersion), nicht mit der Version der
    // tatsächlich gespeicherten Daten. Nach dem ersten Speichern steht im
    // Storage also bereits die aktuelle Versionsnummer – ein reiner
    // Versionsvergleich würde neue Seed-Inhalte nie nachziehen.
    //
    // Der Merge ist additiv und idempotent (Abgleich über YouTube-ID), kann
    // also beliebig oft laufen: Nutzerinhalte werden nie überschrieben.
    const strength = trees.strength
    const currentStrengthVersion = Number(strength?.version ?? 1)

    if (strength) {
      trees.strength = {
        ...strength,
        nodes: mergeSeedContentIntoNodes(
          strength.nodes || [],
          strengthSkills
        )
      }

      // Strukturelle Änderungen (neue Nodes, Positionen, Edges) bleiben an
      // die Version gebunden.
      if (currentStrengthVersion < strengthVersion) {
        console.log(
          'Strength wird auf Seed-Version',
          strengthVersion,
          'migriert.'
        )

        trees.strength = currentStrengthVersion < 2
          ? {
            ...migrateSeedState(
              strength,
              strengthSkills,
              strengthConnections,
              strengthVersion
            ),
            edgeOverrides: strength.edgeOverrides ?? {}
          }
          : {
            ...migrateStrengthState(trees.strength, currentStrengthVersion),
            edgeOverrides: strength.edgeOverrides ?? {}
          }
      }
    }

    // BREATHWORK MIGRATION
    //
    // Gleiches Muster wie Strength: Videos werden bei jedem Laden additiv
    // ergänzt, strukturelle Änderungen (neue Übungen, Edges) hängen an der
    // Version.
    const breathwork = trees.breathwork

    if (breathwork) {
      trees.breathwork = {
        ...breathwork,
        nodes: mergeSeedContentIntoNodes(
          breathwork.nodes || [],
          breathworkSkills
        )
      }

      if (Number(breathwork.version ?? 1) < breathworkVersion) {
        console.log(
          'Breathwork wird auf Seed-Version',
          breathworkVersion,
          'migriert.'
        )

        trees.breathwork = migrateSeedState(
          trees.breathwork,
          breathworkSkills,
          breathworkConnections,
          breathworkVersion
        )
      }
    }

    // SUPPLEMENTS MIGRATION
    const supplements = trees.supplements

    if (supplements) {
      trees.supplements = {
        ...supplements,
        nodes: mergeSeedContentIntoNodes(
          supplements.nodes || [],
          supplementsSkills
        )
      }

      if (Number(supplements.version ?? 1) < supplementsVersion) {
        console.log(
          'Supplements wird auf Seed-Version',
          supplementsVersion,
          'migriert.'
        )

        trees.supplements = migrateSupplementsState(trees.supplements)
      }
    }

    return {
      schemaVersion: SKILLTREE_SCHEMA_VERSION,
      trees: prepareStoredTrees(finalizeTrees(trees))
    }
  }

  /**
   * Ergänzt die Multi-Skilltree-Grundlage für alle gespeicherten Trees:
   * - Composition bereinigen (fehlende Referenzen, Duplikate, Zyklen)
   * - Territory berechnen bzw. so erweitern, dass alle Nodes hineinpassen
   * - Per-Tree-Metadaten (`updatedAt`, `contentHash`) setzen; vorhandene
   *   Stempel bleiben erhalten, migrierte Altbestände starten bei 0.
   */
  function prepareStoredTrees(trees) {
    const {trees: sanitizedTrees} = sanitizeTreeCompositions(trees)
    const preparedTrees = {}

    for (const [id, tree] of Object.entries(sanitizedTrees)) {
      preparedTrees[id] = withTreeMeta(
        {
          ...tree,
          territory: expandTerritory(tree.territory, tree.nodes)
        },
        tree.updatedAt ?? 0
      )
    }

    return preparedTrees
  }

  /**
   * Wendet Nutzer-Overrides auf alle Kanten an und stellt sicher, dass jeder
   * Tree ein `edgeOverrides`-Objekt besitzt.
   *
   * Overrides:
   *   { [edgeId]: { hidden: true } }         → Kante ausgeblendet/gelöscht
   *   { [edgeId]: { type: 'recommended' } }  → Kantentyp geändert
   */
  function applyEdgeOverrides(edges, overrides) {
    const map =
      overrides && typeof overrides === 'object' ? overrides : {}

    return (edges || [])
      .filter(edge => !map[edge.id]?.hidden)
      .map(edge => {
        const override = map[edge.id]

        if (!override?.type) {
          return edge
        }

        return {
          ...edge,
          data: {
            ...edge.data,
            type: override.type
          }
        }
      })
  }

  function finalizeTrees(trees) {
    for (const id of Object.keys(trees)) {
      const tree = trees[id]

      if (!tree || typeof tree !== 'object') {
        continue
      }

      const edgeOverrides = tree.edgeOverrides ?? {}

      trees[id] = {
        ...tree,
        edgeOverrides,
        edges: applyEdgeOverrides(tree.edges, edgeOverrides)
      }
    }

    return trees
  }

  /**
   * Nominale Node-Größen zum Umrechnen alter (ecken-basierter) Positionen
   * in Mittelpunkt-Koordinaten.
   *
   * Bewusst identische Breite für alle Nodes: Dadurch bleiben Nodes
   * derselben Spalte auch nach der Umrechnung exakt ausgerichtet.
   * Die echten Größen werden erst im SkillTree gemessen.
   */
  const LEGACY_POSITION_CONVERSION = {
    width: 200,
    headerHeight: 42,
    skillHeight: 150
  }

  function convertNodeToCenterPosition(node) {
    if (!node.position) {
      return node
    }

    const halfHeight = node.type === 'header'
      ? LEGACY_POSITION_CONVERSION.headerHeight / 2
      : LEGACY_POSITION_CONVERSION.skillHeight / 2

    return {
      ...node,
      position: {
        x: node.position.x + LEGACY_POSITION_CONVERSION.width / 2,
        y: node.position.y + halfHeight
      }
    }
  }

  /**
   * Liefert die YouTube-ID eines Content-Blocks, sofern er ein Video ist.
   * Dient als Vergleichsschlüssel beim Merge, damit derselbe Clip nicht
   * doppelt im Node landet – auch wenn er eine andere Block-ID hat.
   *
   * @param {Object|null} block Content-Block
   * @returns {string|null}
   */
  function getContentVideoKey(block) {
    if (!block) {
      return null
    }

    if (block.type !== 'youtube' && block.type !== 'video') {
      return null
    }

    const youtubeId = extractYouTubeId(block.videoId || block.youtubeId)

    if (youtubeId) {
      return `youtube:${youtubeId}`
    }

    // Blöcke dürfen auch auf einen Library-Eintrag verweisen (videoId =
    // UUID). extractYouTubeId() kann daraus keine ID lesen, der Vergleich
    // muss dann über die Library-ID laufen.
    if (block.videoId) {
      return `video:${block.videoId}`
    }

    return null
  }

  /**
   * Ergänzt Seed-Videos in einem Node – rein additiv.
   *
   * Vorhandene Blöcke werden weder verändert noch entfernt; eigene Blöcke
   * des Nutzers (Texte, Bilder, selbst gewählte Videos) bleiben unberührt.
   * Bereits vorhandene YouTube-IDs werden übersprungen, der Aufruf ist
   * damit idempotent und kann bei jedem Laden laufen.
   *
   * @param {Object} node Gespeicherter Node
   * @param {Object|null} seedNode Passender Seed-Node
   * @returns {Object} Node mit ergänztem Content (oder unverändert)
   */
  function mergeSeedContent(node, seedNode) {
    const seedContent = Array.isArray(seedNode?.content)
      ? seedNode.content
      : []

    if (seedContent.length === 0) {
      return node
    }

    const existingData = node.data || {}
    const existingContent = Array.isArray(existingData.content)
      ? existingData.content
      : []

    const knownVideoKeys = new Set(
      existingContent
        .map(getContentVideoKey)
        .filter(Boolean)
    )

    const newBlocks = seedContent.filter(block => {
      const key = getContentVideoKey(block)

      if (!key || knownVideoKeys.has(key)) {
        return false
      }

      knownVideoKeys.add(key)
      return true
    })

    if (newBlocks.length === 0) {
      return node
    }

    return {
      ...node,
      data: {
        ...existingData,
        content: [...existingContent, ...newBlocks]
      }
    }
  }

  /**
   * Wendet mergeSeedContent() auf eine Node-Liste an.
   *
   * @param {Array} nodes Gespeicherte Nodes
   * @param {Array} seedSkills Seed-Nodes des Trees
   * @returns {Array}
   */
  function mergeSeedContentIntoNodes(nodes, seedSkills) {
    const seedNodeMap = new Map(
      seedSkills.map(skill => [skill.id, skill])
    )

    return nodes.map(node => {
      const seedNode = seedNodeMap.get(node.id)

      return seedNode
        ? mergeSeedContent(node, seedNode)
        : node
    })
  }

  /**
   * Strukturelle Seed-Migration ohne Positions-Umrechnung.
   *
   * - fehlende Seed-Nodes werden ergänzt (bestehende bleiben unverändert)
   * - Seed-Edges werden durch die aktuelle Definition ersetzt
   * - selbst erstellte Edges bleiben erhalten
   *
   * Inhalte werden vorher separat gemerged (mergeSeedContentIntoNodes).
   *
   * @param {Object} state Gespeicherter Tree-Stand
   * @param {Array} seedSkills Seed-Nodes
   * @param {Array} seedConnections Seed-Edges
   * @param {number} version Ziel-Version
   * @returns {Object} Migrierter Stand
   */
  function migrateSeedState(state, seedSkills, seedConnections, version) {
    const nodes = state.nodes || []
    const existingIds = new Set(nodes.map(node => node.id))

    const missingSeedNodes = seedSkills
      .filter(skill => !existingIds.has(skill.id))
      .map(skill => ({
        id: skill.id,
        type: seedNodeType(skill),
        position: {
          ...skill.position
        },
        data: {
          ...skill
        }
      }))

    const seedEdges = seedConnections.map(connection => ({
      id: connection.id,
      type: 'skill',
      source: connection.source,
      target: connection.target,
      data: {
        type: connection.type
      }
    }))

    const allNodeIds = new Set([
      ...nodes.map(node => node.id),
      ...missingSeedNodes.map(node => node.id)
    ])

    // Nutzer-Edges (inkl. geänderter Seed-Kanten) bleiben unangetastet.
    // Seeds ergänzen nur Kanten, die noch gar nicht existieren.
    const existingEdges = (state.edges || []).filter(
      edge => allNodeIds.has(edge.source) && allNodeIds.has(edge.target)
    )
    const existingEdgeIds = new Set(existingEdges.map(edge => edge.id))
    const existingEdgePairs = new Set(
      existingEdges.map(edge => `${edge.source}->${edge.target}`)
    )
    const missingSeedEdges = seedEdges.filter(
      edge =>
        !existingEdgeIds.has(edge.id) &&
        !existingEdgePairs.has(`${edge.source}->${edge.target}`)
    )

    return {
      // UI-Zustand (z. B. collapsedNodes) und Composition überleben die
      // Seed-Migration; Nodes/Edges werden ausschließlich ergänzt.
      ...state,
      version,
      nodes: [
        ...nodes,
        ...missingSeedNodes
      ],
      edges: [
        ...existingEdges,
        ...missingSeedEdges
      ],
      edgeOverrides: state.edgeOverrides ?? {}
    }
  }

  /**
   * SUPPLEMENTS v1 -> v2
   *
   * Der Tree wird nach Gruppen (Makros, Vitamine, Mineralstoffe, Weitere)
   * sortiert. Bestehende Seed-Nodes behalten ihre Daten (Titel, Beschreibung,
   * Mastery, State, Inhalt), bekommen aber die neuen Positionen und Typen.
   *
   * Nodes mit leerer/ungültiger ID werden verworfen: Ein leerer id-Wert
   * macht den Vue-Flow-Graphen unbrauchbar.
   */
  function migrateSupplementsState(state) {
    // Kanten aus v1, die durch die neue Gruppierung ersetzt wurden.
    const legacyEdgeIds = new Set([
      'supplements-to-basics',
      'basics-to-protein',
      'basics-to-creatine',
      'basics-to-omega3',
      'basics-to-vitamin-d',
      'basics-to-magnesium'
    ])

    const edges = (state.edges || []).filter(
      edge => !legacyEdgeIds.has(edge.id)
    )

    const seedMap = new Map(
      supplementsSkills.map(skill => [skill.id, skill])
    )

    const nodes = (state.nodes || [])
      .filter(node => node && typeof node.id === 'string' && node.id.trim())
      .map(node => {
        const seedNode = seedMap.get(node.id)

        if (!seedNode) {
          return node
        }

        return {
          ...node,
          type: seedNode.type === 'header' ? 'header' : 'skill',
          position: {
            ...seedNode.position
          }
        }
      })

    return migrateSeedState(
      {
        ...state,
        nodes,
        edges
      },
      supplementsSkills,
      supplementsConnections,
      supplementsVersion
    )
  }

  /**
   * STRENGTH SEED-MIGRATION
   *
   * Gespeicherte Nodes bleiben grundsätzlich erhalten (Skills behalten State,
   * Mastery und Position). Nachträglich ergänzte Seed-Nodes – z. B. die
   * Section-Header – werden ergänzt, falls sie fehlen.
   *
   * Zusätzlich werden neue YouTube/Video-Blöcke aus dem Seed zu bestehenden
   * Nodes hinzugefügt, ohne vom Nutzer gepflegte Content-Blöcke zu
   * überschreiben.
   *
   * Die Seed-Edges werden durch die aktuelle Definition ersetzt, damit
   * geänderte Kantentypen (related/prerequisite) greifen.
   * Selbst gezeichnete Verbindungen (nicht aus dem Seed) bleiben erhalten.
   *
   * Ab v4 sind Positionen Mittelpunkte. Ältere (ecken-basierte) Stände werden
   * einmalig umgerechnet, damit sich das Layout nicht verschiebt.
   */
  function migrateStrengthState(state, fromVersion) {
    const nodes = (state.nodes || []).map(node =>
      fromVersion < 4
        ? convertNodeToCenterPosition(node)
        : node
    )

    // Inhalte wurden bereits in migrateTrees() gemerged. Hier nur noch die
    // strukturelle Migration (Positionen, fehlende Nodes, Edges).

    const existingIds = new Set(nodes.map(node => node.id))

    const missingSeedNodes = strengthSkills
      .filter(skill => !existingIds.has(skill.id))
      .map(skill => ({
        id: skill.id,
        type: seedNodeType(skill),
        position: {
          ...skill.position
        },
        data: {
          ...skill
        }
      }))

    const seedEdges = strengthConnections.map(connection => ({
      id: connection.id,
      type: 'skill',
      source: connection.source,
      target: connection.target,
      data: {
        type: connection.type
      }
    }))

    const allNodeIds = new Set([
      ...nodes.map(node => node.id),
      ...missingSeedNodes.map(node => node.id)
    ])

    // Nutzer-Edges und geänderte Kantentypen bleiben erhalten; Seeds
    // ergänzen ausschließlich fehlende Kanten.
    const existingEdges = (state.edges || []).filter(
      edge => allNodeIds.has(edge.source) && allNodeIds.has(edge.target)
    )
    const existingEdgeIds = new Set(existingEdges.map(edge => edge.id))
    const existingEdgePairs = new Set(
      existingEdges.map(edge => `${edge.source}->${edge.target}`)
    )
    const missingSeedEdges = seedEdges.filter(
      edge =>
        !existingEdgeIds.has(edge.id) &&
        !existingEdgePairs.has(`${edge.source}->${edge.target}`)
    )

    return {
      ...state,
      version: strengthVersion,
      nodes: [
        ...nodes,
        ...missingSeedNodes
      ],
      edges: [
        ...existingEdges,
        ...missingSeedEdges
      ]
    }
  }

  // endregion MIGRATION

  // region PER-TREE MERGE

  /**
   * Dreier-Merge für EINEN Tree. Nutzt denselben Merge-Kern wie der
   * Whole-Store-Sync, aber mit den per-Tree-Stempeln als Konflikt-
   * entscheidung. Persistiert bewusst nicht – der Aufrufer entscheidet,
   * ob das Ergebnis übernommen wird.
   *
   * @param {string} skillTreeId
   * @param {Object|null} base Basisstand des Trees (letzter Sync)
   * @param {Object|null} local lokaler Tree
   * @param {Object|null} server Server-Tree
   * @returns {{tree: Object, report: Object}}
   */
  function mergeTree(skillTreeId, base, local, server) {
    const localUpdatedAt = Number(local?.updatedAt) || 0
    const serverUpdatedAt = Number(server?.updatedAt) || 0

    const {data, report} = mergeStoreData(
      base ?? null,
      local ?? null,
      server ?? null,
      {
        local: localUpdatedAt,
        server: serverUpdatedAt
      }
    )

    return {
      tree: withTreeMeta(
        data,
        Math.max(localUpdatedAt, serverUpdatedAt)
      ),
      report
    }
  }

  // endregion PER-TREE MERGE

  // region INITIALIZATION

  // Kein automatisches Laden hier: Der SkillTree ruft loadStore()
  // in onMounted explizit awaitend auf. Sonst würden asynchrone
  // Storage-Daten und der erste Render gegeneinander laufen.

  // endregion

// region PUBLIC API

  return {
    savedTrees,
    loadGeneration,
    loadStore,
    ensureLoaded,
    saveStore,
    resetStore,
    getSkillTree,
    saveSkillTree,
    resetSkillTree,
    getMasteryMax,
    getXpMax,
    getSkillNode,
    addSkillMastery,
    addSkillXp,

    // Per-Tree-API (Phase 1: lokale Granularität + Merge-Basis)
    loadTree,
    saveTree,
    removeTree,
    listTreeIds,
    listTreeMeta,
    getTreeMeta,
    touchTree,
    mergeTree,

    // Multi-Skilltree-Grundlage (Schritt 1)
    getTreeUsage,
    addSubtree,
    removeSubtree,
    setImportedComposition,
    moveSubtree,
    reorderSubtrees,
    setSubtreeMode,
    setTreeTerritory,
    sanitizeCompositions
  }

  // endregion
})
