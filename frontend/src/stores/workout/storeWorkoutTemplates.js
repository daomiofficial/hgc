import { defineStore } from 'pinia'
  import {dataWorkoutTemplates} from '@/data/workout/dataWorkoutTemplates'

const STORAGE_KEY = 'hgc-workout-templates'

export const useStoreWorkoutTemplates = defineStore(
  'storeWorkoutTemplates',
  {
    state: () => ({
      templates: JSON.parse(
        localStorage.getItem(STORAGE_KEY) || '[]'
      )
    }),

    actions: {
      saveToStorage() {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify(this.templates)
        )
      },

      initializeSeedTemplates() {
        if (localStorage.getItem(STORAGE_KEY) !== null) {
          return
        }

        this.templates = dataWorkoutTemplates.map(template => ({
          ...template,
          id: crypto.randomUUID(),
          playlist: template.playlist.map(video => ({
            ...video,
            id: crypto.randomUUID()
          }))
        }))

        this.saveToStorage()
      },

      addTemplate(template) {
        this.templates.push({
          ...template,
          id: crypto.randomUUID()
        })

        this.saveToStorage()
      },

      duplicateTemplate(template) {
        this.templates.push({
          ...template,
          id: crypto.randomUUID(),
          playlist: template.playlist.map(video => ({
            ...video,
            id: crypto.randomUUID()
          }))
        })

        this.saveToStorage()
      },

      updateTemplate(updatedTemplate) {
        const index = this.templates.findIndex(
          template => template.id === updatedTemplate.id
        )

        if (index !== -1) {
          this.templates[index] = {
            ...this.templates[index],
            ...updatedTemplate
          }

          this.saveToStorage()
        }
      },

      getTemplate(id) {
        return this.templates.find(
          template => template.id === id
        )
      },

      deleteTemplate(id) {
        this.templates = this.templates.filter(
          template => template.id !== id
        )

        this.saveToStorage()
      },

      clearTemplates() {
        this.templates = []

        this.saveToStorage()
      }
    }
  }
)
