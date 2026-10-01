import {defineStore} from 'pinia'
import {ref} from 'vue'

const STORAGE_KEY = 'skilltree-state'

export const useSkillTreeStore = defineStore('skilltree', () => {
  const savedTrees = ref({})

  // region FUNCTIONS

  function loadState() {
    try {
      const stored = localStorage.getItem(STORAGE_KEY)

      if (!stored) {
        return
      }

      savedTrees.value = JSON.parse(stored)
    } catch (error) {
      console.error(
        'Skilltree state konnte nicht geladen werden:',
        error
      )

      savedTrees.value = {}
    }
  }

  function saveState() {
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
    return savedTrees.value[skillTreeId] || null
  }

  function saveTreeState(skillTreeId, nodes, edges) {
    savedTrees.value[skillTreeId] = {
      nodes: JSON.parse(JSON.stringify(nodes)),
      edges: JSON.parse(JSON.stringify(edges))
    }

    saveState()
  }

  function resetTreeState(skillTreeId) {
    delete savedTrees.value[skillTreeId]

    saveState()
  }

  function resetAll() {
    savedTrees.value = {}

    saveState()
  }

  // endregion FUNCTIONS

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
