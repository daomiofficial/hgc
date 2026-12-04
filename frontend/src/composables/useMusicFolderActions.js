import { Notify, useQuasar } from 'quasar'
import { useStoreMusicLibrary } from '@/stores/music/storeMusicLibrary'
import { fileSystemService } from '@/services/files/fileSystemService'

/*
 * Gemeinsame UI-Aktionen für den Musikordner (Player-Leiste und
 * Library-Dialog). Der Store kennt nur Daten und File System Access –
 * Rückmeldungen und Bestätigungen gehören in die UI-Schicht.
 */
export function useMusicFolderActions() {
  const $q = useQuasar()
  const store = useStoreMusicLibrary()
  const supportsFileSystemAccess = fileSystemService.isSupported()

  async function connect() {
    try {
      const connected = await store.connectFolder()

      if (!connected) {
        if (!supportsFileSystemAccess) {
          Notify.create({
            type: 'warning',
            message: 'Dieser Browser unterstützt keinen lokalen Ordnerzugriff.'
          })
        }

        return false
      }

      Notify.create({
        type: 'positive',
        message: `Musikordner verbunden: ${store.directoryName}`
      })

      return true
    } catch (connectError) {
      if (connectError?.name === 'AbortError') {
        return false
      }

      console.error('Musikordner konnte nicht verbunden werden:', connectError)

      Notify.create({
        type: 'negative',
        message: 'Der Musikordner konnte nicht geöffnet werden.'
      })

      return false
    }
  }

  async function reconnect() {
    const connected = await store.reconnectFolder()

    if (!connected) {
      Notify.create({
        type: 'warning',
        message: 'Ordnerverbindung nicht möglich – bitte den Ordner erneut auswählen.'
      })

      return false
    }

    Notify.create({
      type: 'positive',
      message: `Musikordner verbunden: ${store.directoryName}`
    })

    return true
  }

  async function sync() {
    const synced = await store.syncWithFolder()

    if (!synced) {
      Notify.create({
        type: 'warning',
        message: 'Synchronisierung nicht möglich – bitte die Ordnerverbindung prüfen.'
      })

      return false
    }

    return true
  }

  function removeMissing() {
    if (store.missingCount === 0) {
      return
    }

    $q.dialog({
      title: 'Fehlende Titel entfernen',
      message: `${store.missingCount} Einträge verweisen auf Dateien, die im Ordner nicht mehr gefunden wurden. Entfernen?`,
      cancel: true,
      persistent: true,
      ok: {
        label: 'Entfernen',
        color: 'negative',
        flat: true
      }
    }).onOk(async () => {
      const removed = await store.removeMissingTracks()

      Notify.create({
        type: 'positive',
        message: `${removed} Einträge entfernt.`
      })
    })
  }

  return {
    store,
    connect,
    reconnect,
    sync,
    removeMissing
  }
}
