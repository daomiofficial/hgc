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
    const strength = trees.strength
    const currentStrengthVersion = Number(strength?.version ?? 1)
    if (strength && currentStrengthVersion < strengthVersion) {
      console.log(
        'Strength wird auf Seed-Version',
        strengthVersion,
        'migriert.'
      )

      trees.strength = currentStrengthVersion < 2
        ? createStrengthState()
        : migrateStrengthState(strength, currentStrengthVersion)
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
   * STRENGTH SEED-MIGRATION
   *
   * Gespeicherte Nodes bleiben grundsätzlich erhalten (Skills behalten State,
   * Mastery und Position). Nachträglich ergänzte Seed-Nodes – z. B. die
   * Section-Header – werden ergänzt, falls sie fehlen.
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

  loadStore()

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
