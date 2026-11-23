/**
 * -------------------------------------------------------------------------
 * Zurück durch geöffnete Tool-Flächen
 *
 * Liest den Verlauf aus `storeToolSurfaceHistory`, prüft, welche Flächen
 * noch offen sind (Menü, Dialog, Bibliothek) und schließt sie in
 * umgekehrter Reihenfolge. Manuell geschlossene Flächen fallen automatisch
 * aus dem Verlauf.
 * -------------------------------------------------------------------------
 */

import {computed} from 'vue'

import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useRLGModuleDialogStore} from '@/stores/RLG/module-dialog-store'
import {useStoreToolSurfaceHistory} from '@/stores/storeToolSurfaceHistory'
import {useStoreUiSurfaces} from '@/stores/storeUiSurfaces'

const SURFACE_LABELS = {
  settings: 'Einstellungen',
  layout: 'Ansicht & Layout',
  offline: 'Offline-Dateien',
  'profile-tracking': 'Tracking-Punkte',
  'rlg-module': 'RLG-Modul',
  'music-library': 'Musikbibliothek'
}

export function useToolSurfaceHistory() {
  const history = useStoreToolSurfaceHistory()
  const ui = useStoreUiSurfaces()
  const moduleDialog = useRLGModuleDialogStore()
  const music = useMusicPlayer()

  function isSurfaceOpen(kind) {
    switch (kind) {
      case 'settings':
        return ui.settingsMenuOpen
      case 'layout':
        return ui.layoutMenuOpen
      case 'offline':
        return ui.offlineDialogOpen
      case 'profile-tracking':
        return ui.profileTrackingOpen
      case 'rlg-module':
        return moduleDialog.open
      case 'music-library':
        return music.isLibraryOpen.value
      default:
        return false
    }
  }

  function closeSurface(kind) {
    switch (kind) {
      case 'settings':
        ui.settingsMenuOpen = false
        break
      case 'layout':
        ui.layoutMenuOpen = false
        break
      case 'offline':
        ui.offlineDialogOpen = false
        break
      case 'profile-tracking':
        ui.profileTrackingOpen = false
        break
      case 'rlg-module':
        moduleDialog.close()
        break
      case 'music-library':
        music.isLibraryOpen.value = false
        break
      default:
        break
    }
  }

  const openEntries = computed(
    () => history.entries.filter(entry => isSurfaceOpen(entry.kind))
  )

  const hasBack = computed(() => openEntries.value.length > 0)

  const backLabel = computed(() => {
    const entry = openEntries.value.at(-1)

    return entry ? (SURFACE_LABELS[entry.kind] ?? 'Zurück') : ''
  })

  /**
   * Schließt die zuletzt geöffnete, noch offene Fläche.
   * @returns {boolean} true, wenn etwas geschlossen wurde
   */
  function closeLast() {
    const entry = openEntries.value.at(-1)

    if (!entry) {
      return false
    }

    closeSurface(entry.kind)
    history.remove(entry.id)

    // Flächen, die inzwischen manuell geschlossen wurden, aus dem Verlauf
    // entfernen – sonst würde der Pfeil später ins Leere zeigen.
    for (const item of history.entries) {
      if (item.id !== entry.id && !isSurfaceOpen(item.kind)) {
        history.remove(item.id)
      }
    }

    return true
  }

  return {
    entries: history.entries,
    openEntries,
    hasBack,
    backLabel,
    push: history.push,
    clear: history.clear,
    closeLast
  }
}
