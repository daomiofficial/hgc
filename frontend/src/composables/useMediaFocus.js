/**
 * Gemeinsame Tastatur-Zuordnung für Audio- und Video-Player.
 *
 * Es gibt immer nur einen „aktiven“ Player: den zuletzt fokussierten bzw.
 * benutzten. Die Leertaste geht an ihn – auch wenn der Nutzer danach
 * irgendwo auf die Seite geklickt hat. Beide Player prüfen `activeMedia`,
 * bevor sie auf globale Tasten reagieren.
 */

import {ref} from 'vue'

const activeMedia = ref('')

export function useMediaFocus() {
  function setActiveMedia(kind) {
    if (kind === 'audio' || kind === 'video') {
      activeMedia.value = kind
    }
  }

  return {
    activeMedia,
    setActiveMedia
  }
}
