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
import {MASTERY_MAX} from '@/utils/skilltree/skillProgress'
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

      console.log(
        'LOCALSTORAGE VOR MIGRATION:',
        stored?.trees?.martialarts?.version
      )

      savedTrees.value = migrateState(stored)
      loadedOnce = true

      loadGeneration.value += 1

      await saveStore()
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

  async function saveStore() {
    console.log(
      'LOCALSTORAGE WIRD GESPEICHERT:',
      savedTrees.value.trees?.martialarts?.version
    )

    try {
      await storageService.save(STORAGE_KEYS.skilltrees, savedTrees.value)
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

  function saveSkillTree(skillTreeId, nodes, edges, version, edgeOverrides = {}, collapsedNodes, collapsedSnapshots) {
    const existing = savedTrees.value.trees[skillTreeId] ?? {}

    savedTrees.value.trees[skillTreeId] = {
      ...existing,
      version,
      nodes: JSON.parse(JSON.stringify(nodes)),
      edges: JSON.parse(JSON.stringify(edges)),
      // Nutzer-Overrides für Kanten (gelöscht / Typ geändert). Werden bei
      // Seed-Migrationen erneut angewendet, damit gelöschte Seed-Kanten
      // nicht zurückkehren.
      edgeOverrides: JSON.parse(JSON.stringify(edgeOverrides)),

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

      // Multi-Skilltree-Grundlage: Territory wächst nur, wird nie
      // verkleinert. Die Composition bleibt beim normalen Speichern
      // unangetastet und wird separat über die Subtree-Helfer gepflegt.
      territory: expandTerritory(existing.territory, nodes),
      composition: existing.composition ?? {subtrees: []}
    }

    saveStore()
  }

  function resetSkillTree(skillTreeId) {
    delete savedTrees.value.trees[skillTreeId]

    saveStore()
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

    if (!node || node.type === 'header' || node.type === 'externalLink') {
      return null
    }

    if (!node.data || typeof node.data !== 'object') {
      return null
    }

    return node
  }

  /**
   * Bucht Mastery direkt auf einen Skill (0–1000) und liefert die
   * tatsächlich angewendete Menge (Clamping kann sie verkleinern).
   * Wird vom Workout-Tracking genutzt; XP bleibt unberührt.
   */
  function addSkillMastery(skillRef, delta) {
    const node = getSkillNode(skillRef)
    const amount = Math.trunc(Number(delta) || 0)

    if (!node || amount === 0) {
      return 0
    }

    const current = Math.max(
      0,
      Math.min(MASTERY_MAX, Number(node.data.mastery) || 0)
    )
    const next = Math.max(0, Math.min(MASTERY_MAX, current + amount))
    const applied = next - current

    if (applied === 0) {
      return 0
    }

    node.data.mastery = next

    // Meistert-Status an der Mastery spiegeln (die Tree-Seite
    // berechnet beim Öffnen zusätzlich die Verfügbarkeit).
    if (next >= MASTERY_MAX && node.data.state === 'active') {
      node.data.state = 'mastered'
    } else if (next < MASTERY_MAX && node.data.state === 'mastered') {
      node.data.state = 'active'
    }

    saveStore()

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

    const current = clampSkillXp(node.data.xp)
    const next = clampSkillXp(current + amount)
    const applied = next - current

    if (applied === 0) {
      return 0
    }

    node.data.xp = next

    saveStore()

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

    // v1: nur eine Ebene. Ein Tree, der selbst Sub-Trees hat, darf nicht
    // als Sub-Tree verwendet werden.
    if ((subTree.composition?.subtrees?.length ?? 0) > 0) {
      return {ok: false, reason: 'container'}
    }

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

    saveStore()

    return {ok: true}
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

    saveStore()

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

    saveStore()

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

    saveStore()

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

    saveStore()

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

    saveStore()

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

      normalizedTrees[id] = {
        ...tree,
        territory
      }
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
        'migriert.'
      )

      trees.martialarts = {
        ...createMartialArtsState(),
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
            ...createStrengthState(),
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
   */
  function prepareStoredTrees(trees) {
    const {trees: sanitizedTrees} = sanitizeTreeCompositions(trees)
    const preparedTrees = {}

    for (const [id, tree] of Object.entries(sanitizedTrees)) {
      preparedTrees[id] = {
        ...tree,
        territory: expandTerritory(tree.territory, tree.nodes)
      }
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

  function createMartialArtsState() {
    return {
      version: martialArtsVersion,

      nodes: martialArtsSkills.map(skill => ({
        id: skill.id,
        type: skill.type === 'header' ? 'header' : 'skill',
        position: {
          ...skill.position
        },
        data: {
          ...skill
        }
      })),

      edges: martialArtsConnections.map(
        connection => ({
          id: connection.id,
          type: 'skill',
          source: connection.source,
          target: connection.target,
          data: {
            type: connection.type
          }
        })
      )
    }
  }

  function createStrengthState() {
    return {
      version: strengthVersion,

      nodes: strengthSkills.map(skill => ({
        id: skill.id,
        type: skill.type === 'header' ? 'header' : 'skill',
        position: {
          ...skill.position
        },
        data: {
          ...skill
        }
      })),

      edges: strengthConnections.map(connection => ({
        id: connection.id,
        type: 'skill',
        source: connection.source,
        target: connection.target,
        data: {
          type: connection.type
        }
      }))
    }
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
        type: skill.type === 'header' ? 'header' : 'skill',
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

    const seedEdgeIds = new Set(seedEdges.map(edge => edge.id))
    const seedEdgePairs = new Set(
      seedEdges.map(edge => `${edge.source}->${edge.target}`)
    )

    const allNodeIds = new Set([
      ...nodes.map(node => node.id),
      ...missingSeedNodes.map(node => node.id)
    ])

    // Eigene Edges behalten – aber nur, wenn beide Enden noch existieren
    // und nicht dieselbe Verbindung wie ein Seed-Edge doppelt abbilden.
    // Alte Seeds können Kanten auf inzwischen entfernte Nodes enthalten.
    const customEdges = (state.edges || []).filter(
      edge =>
        !seedEdgeIds.has(edge.id) &&
        !seedEdgePairs.has(`${edge.source}->${edge.target}`) &&
        allNodeIds.has(edge.source) &&
        allNodeIds.has(edge.target)
    )

    return {
      // UI-Zustand (z. B. collapsedNodes) und Composition überleben die
      // Seed-Migration; nodes/edges/version werden unten ersetzt.
      ...state,
      version,
      nodes: [
        ...nodes,
        ...missingSeedNodes
      ],
      edges: [
        ...seedEdges,
        ...customEdges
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
        type: skill.type === 'header' ? 'header' : 'skill',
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

    const seedEdgeIds = new Set(seedEdges.map(edge => edge.id))

    const customEdges = (state.edges || []).filter(
      edge => !seedEdgeIds.has(edge.id)
    )

    return {
      ...state,
      version: strengthVersion,
      nodes: [
        ...nodes,
        ...missingSeedNodes
      ],
      edges: [
        ...seedEdges,
        ...customEdges
      ]
    }
  }

  // endregion MIGRATION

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
    getSkillNode,
    addSkillMastery,
    addSkillXp,

    // Multi-Skilltree-Grundlage (Schritt 1)
    getTreeUsage,
    addSubtree,
    removeSubtree,
    moveSubtree,
    reorderSubtrees,
    setSubtreeMode,
    setTreeTerritory,
    sanitizeCompositions
  }

  // endregion
})
