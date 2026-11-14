/**
 * -------------------------------------------------------------------------
 * Local File Access Store
 *
 * Zentraler Zugriff auf die per File System Access verbundenen Ordner
 * (Video + Musik). Ziel:
 * - Browser-Prompts nur nach einem expliziten Klick (Header-Hub/Dialog)
 * - pro Ordner höchstens ein Request gleichzeitig (Single-Flight)
 * - Seiten prüfen nur noch queryPermission(), nie automatisch requestPermission()
 *
 * Die Handles selbst liegen weiterhin in IndexedDB (utils/localFileSystem).
 * -------------------------------------------------------------------------
 */

import {computed, ref} from 'vue'
import {defineStore} from 'pinia'

import {
  clearDirectoryHandle,
  clearMusicDirectoryHandle,
  getDirectoryPermissionState,
  loadDirectoryHandle,
  loadMusicDirectoryHandle,
  saveDirectoryHandle,
  saveMusicDirectoryHandle
} from '@/utils/localFileSystem'

const SUPPORTED =
  typeof window !== 'undefined' && 'showDirectoryPicker' in window

const KINDS = {
  video: {
    label: 'Video-Ordner',
    pickerId: 'hgc-video',
    load: loadDirectoryHandle,
    save: saveDirectoryHandle,
    clear: clearDirectoryHandle
  },
  music: {
    label: 'Musik-Ordner',
    pickerId: 'hgc-music',
    load: loadMusicDirectoryHandle,
    save: saveMusicDirectoryHandle,
    clear: clearMusicDirectoryHandle
  }
}

export const useLocalFileAccessStore = defineStore('localFileAccess', () => {
  const supported = SUPPORTED

  const handles = ref({video: null, music: null})
  const permissions = ref({video: 'unknown', music: 'unknown'})
  const connecting = ref({video: false, music: false})
  const initialized = ref(false)
  const revision = ref(0)

  let initPromise = null
  const pending = {video: null, music: null}

  const videoHandle = computed(() => handles.value.video)
  const musicHandle = computed(() => handles.value.music)
  const videoPermission = computed(() => permissions.value.video)
  const musicPermission = computed(() => permissions.value.music)
  const videoName = computed(() => videoHandle.value?.name ?? '')
  const musicName = computed(() => musicHandle.value?.name ?? '')

  const videoConnected = computed(
    () => Boolean(videoHandle.value) && videoPermission.value === 'granted'
  )
  const musicConnected = computed(
    () => Boolean(musicHandle.value) && musicPermission.value === 'granted'
  )

  function handleFor(kind) {
    return handles.value[kind] ?? null
  }

  function permissionFor(kind) {
    return permissions.value[kind] ?? 'unknown'
  }

  async function queryPermission(kind) {
    if (!supported) {
      permissions.value = {...permissions.value, [kind]: 'unavailable'}
      return 'unavailable'
    }

    const handle = handleFor(kind)

    if (!handle) {
      permissions.value = {...permissions.value, [kind]: 'unavailable'}
      return 'unavailable'
    }

    const state = await getDirectoryPermissionState(handle)

    permissions.value = {...permissions.value, [kind]: state}

    return state
  }

  /**
   * Lädt beide Handles und prüft NUR die Berechtigung. Kein Prompt.
   * Mehrfache Aufrufe teilen sich denselben Vorgang.
   */
  async function init() {
    if (initialized.value) {
      return
    }

    if (initPromise) {
      return initPromise
    }

    initPromise = (async () => {
      if (!supported) {
        permissions.value = {video: 'unavailable', music: 'unavailable'}
        initialized.value = true
        return
      }

      const [video, music] = await Promise.all([
        KINDS.video.load().catch(() => null),
        KINDS.music.load().catch(() => null)
      ])

      handles.value = {video, music}

      await Promise.all([
        queryPermission('video'),
        queryPermission('music')
      ])

      initialized.value = true
    })()

    try {
      await initPromise
    } finally {
      initPromise = null
    }
  }

  /**
   * Verbindet einen Ordner. MUSS aus einer User-Gesture kommen.
   * - forcePick: Ordner-Picker immer öffnen (Ordner wechseln)
   * - sonst Handle vorhanden: requestPermission()
   * - sonst: showDirectoryPicker()
   *
   * @param {'video'|'music'} kind
   * @param {{forcePick?: boolean}} [options]
   * @returns {Promise<boolean>} true = verbunden
   */
  async function connect(kind, {forcePick = false} = {}) {
    const config = KINDS[kind]

    if (!config || !supported) {
      return false
    }

    if (pending[kind]) {
      return pending[kind]
    }

    connecting.value = {...connecting.value, [kind]: true}

    pending[kind] = (async () => {
      try {
        let handle = handleFor(kind)

        if (forcePick || !handle) {
          handle = await window.showDirectoryPicker({
            id: config.pickerId,
            mode: 'read'
          })

          await config.save(handle)

          handles.value = {...handles.value, [kind]: handle}
          permissions.value = {...permissions.value, [kind]: 'granted'}
          revision.value += 1

          return true
        }

        const state = await handle.requestPermission({mode: 'read'})

        permissions.value = {...permissions.value, [kind]: state}

        if (state === 'granted') {
          revision.value += 1
        }

        return state === 'granted'
      } catch (error) {
        if (error?.name !== 'AbortError') {
          console.warn(
            `[LocalFiles] ${kind} konnte nicht verbunden werden:`,
            error
          )
        }

        return false
      } finally {
        connecting.value = {...connecting.value, [kind]: false}
        pending[kind] = null
      }
    })()

    return pending[kind]
  }

  /**
   * Entfernt die gespeicherte Ordner-Verbindung (löscht keine Dateien).
   *
   * @param {'video'|'music'} kind
   */
  async function disconnect(kind) {
    const config = KINDS[kind]

    if (!config) {
      return
    }

    try {
      await config.clear()
    } catch (error) {
      console.warn(`[LocalFiles] ${kind} konnte nicht getrennt werden:`, error)
    }

    handles.value = {...handles.value, [kind]: null}
    permissions.value = {...permissions.value, [kind]: 'unavailable'}
    revision.value += 1
  }

  /**
   * Prüft die Berechtigung erneut, ohne einen Prompt auszulösen.
   *
   * @param {'video'|'music'} kind
   * @returns {Promise<boolean>}
   */
  async function refreshPermission(kind) {
    if (!initialized.value) {
      await init()
    }

    const state = await queryPermission(kind)

    return state === 'granted'
  }

  return {
    supported,
    initialized,
    revision,
    connecting,
    videoHandle,
    musicHandle,
    videoPermission,
    musicPermission,
    videoName,
    musicName,
    videoConnected,
    musicConnected,
    init,
    connect,
    disconnect,
    refreshPermission,
    queryPermission,
    handleFor,
    permissionFor
  }
})
