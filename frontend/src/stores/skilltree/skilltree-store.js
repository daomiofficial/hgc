import {defineStore} from 'pinia'
import {ref} from 'vue'

import {
  martialArtsConnections,
  martialArtsSkills,
  martialArtsVersion
} from '@/data/skilltree/martialarts'

const STORAGE_KEY = 'hgc-skilltree-state'

export const useSkillTreeStore = defineStore('skilltree', () => {
  const savedTrees = ref({
    trees: {}
  })

  // region FUNCTIONS

  function loadState() {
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

      saveState()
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

  function saveState() {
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

  function getTreeState(skillTreeId) {
    return savedTrees.value.trees[skillTreeId] || null
  }

  function saveTreeState(
    skillTreeId,
    nodes,
    edges,
    version
  ) {
    savedTrees.value.trees[skillTreeId] = {
      version,
      nodes: JSON.parse(JSON.stringify(nodes)),
      edges: JSON.parse(JSON.stringify(edges))
    }

    saveState()
  }

  function resetTreeState(skillTreeId) {
    delete savedTrees.value.trees[skillTreeId]

    saveState()
  }

  function resetAll() {
    savedTrees.value = {
      trees: {}
    }

    saveState()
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

  loadState()

  return {
    savedTrees,
    loadState,
    saveState,
    getTreeState,
    saveTreeState,
    resetTreeState,
    resetAll
  }
})
