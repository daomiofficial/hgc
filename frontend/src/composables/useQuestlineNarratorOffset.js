import {ref} from 'vue'

// Gemeinsame Höhe des globalen Narrator-Dialogs. Seiten bekommen so viel
// Padding unten, dass der Dialog den Inhalt nicht verdeckt.
const narratorOffset = ref(0)

export function useQuestlineNarratorOffset() {
  return {narratorOffset}
}
