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
import {extractYouTubeId} from '@/utils/youtube'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'

export const useSkillTreeStore = defineStore('skilltree', () => {

  // region VARIABLES

  const savedTrees = ref({
    trees: {}
  })

  // endregion

  // region FUNCTIONS

  async function loadStore() {
    try {
      const stored = await storageService.load(STORAGE_KEYS.skilltrees)

      if (!stored) {
        return
      }

      console.log(
        'LOCALSTORAGE VOR MIGRATION:',
        stored?.trees?.martialarts?.version
      )

      savedTrees.value = migrateState(stored)

      await saveStore()
    } catch (error) {
      console.error(
        'Skilltree state konnte nicht geladen werden:',
        error
      )

      savedTrees.value = {
        trees: {}
      }
    }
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
      trees: {}
    }

    saveStore()
  }

  function getSkillTree(skillTreeId) {
    return savedTrees.value.trees[skillTreeId] || null
  }

  function saveSkillTree(skillTreeId, nodes, edges, version) {
    savedTrees.value.trees[skillTreeId] = {
      version,
      nodes: JSON.parse(JSON.stringify(nodes)),
      edges: JSON.parse(JSON.stringify(edges))
    }

    saveStore()
  }

  function resetSkillTree(skillTreeId) {
    delete savedTrees.value.trees[skillTreeId]

    saveStore()
  }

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

      trees.martialarts = createMartialArtsState()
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
          ? createStrengthState()
          : migrateStrengthState(trees.strength, currentStrengthVersion)
      }
    }

    return {
      trees
    }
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

    return extractYouTubeId(block.videoId || block.youtubeId)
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
    loadStore,
    saveStore,
    resetStore,
    getSkillTree,
    saveSkillTree,
    resetSkillTree
  }

  // endregion
})
