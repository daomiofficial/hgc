import {ref} from 'vue'

export const MUSIC_PAGE_PATH = '/music'
export const MUSIC_LIBRARY_PATH = '/music-library'

/*
 * Merkt sich die letzte Seite außerhalb der Music-Page. Damit kehrt der
 * "Minimieren"-Button zuverlässig dorthin zurück – egal ob der Nutzer
 * per Browser-Back, Tool-Menü oder Expand-Button navigiert ist.
 *
 * Der State liegt bewusst auf Modulebene: Player-Leiste und Music-Page
 * teilen sich dieselbe Erinnerung, ohne dass ein Store nötig wäre.
 */
const lastMusicPagePath = ref('/home')

export function useMusicNavigation() {
  function remember(path) {
    if (path && path !== MUSIC_PAGE_PATH) {
      lastMusicPagePath.value = path
    }
  }

  function getReturnPath() {
    return lastMusicPagePath.value || '/home'
  }

  return {
    remember,
    getReturnPath
  }
}
