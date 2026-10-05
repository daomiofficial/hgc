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

const STORAGE_KEY = 'hgc-skilltrees'

export const useSkillTreeStore = defineStore('skilltree', () => {

  // region VARIABLES

  const savedTrees = ref({
    trees: {}
  })

  // endregion

  // region FUNCTIONS

  function loadStore() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)

      if (!stored) {
        return
      }

      const parsed = JSON.parse(stored)

      console.log(
        'LOCALSTORAGE VOR MIGRATION:',
        parsed?.trees?.martialarts?.version
      )

      savedTrees.value = migrateState(parsed)

      saveStore()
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

  function saveStore() {
    console.log(
      'LOCALSTORAGE WIRD GESPEICHERT:',
      savedTrees.value.trees?.martialarts?.version
    )

    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(savedTrees.value)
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

        trees[skillTreeId] = {
          version: 1,
          nodes: treeState.nodes,
          edges: treeState.edges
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

    return {
      trees
    }
  }

  function createMartialArtsState() {
    return {
      version: martialArtsVersion,

      nodes: martialArtsSkills.map(skill => ({
        id: skill.id,
        type: 'skill',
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
