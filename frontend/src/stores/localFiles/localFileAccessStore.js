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
  clearBackupDirectoryHandle,
  clearDirectoryHandle,
  clearDocsDirectoryHandle,
  clearMusicDirectoryHandle,
  loadBackupDirectoryHandle,
  loadDirectoryHandle,
  loadDocsDirectoryHandle,
  loadMusicDirectoryHandle,
  saveBackupDirectoryHandle,
  saveDirectoryHandle,
  saveDocsDirectoryHandle,
  saveMusicDirectoryHandle,
  withTimeout
} from '@/utils/localFileSystem'
import {fileSystemService} from '@/services/files/fileSystemService'

const SUPPORTED = fileSystemService.isSupported()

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
  },
  docs: {
    label: 'Dokumente-Ordner',
    pickerId: 'hgc-docs',
    load: loadDocsDirectoryHandle,
    save: saveDocsDirectoryHandle,
    clear: clearDocsDirectoryHandle
  },
  backup: {
    label: 'Backup-Ordner',
    pickerId: 'hgc-backup',
    load: loadBackupDirectoryHandle,
    save: saveBackupDirectoryHandle,
    clear: clearBackupDirectoryHandle,
    write: true
  }
}

export const useLocalFileAccessStore = defineStore('localFileAccess', () => {
  const supported = SUPPORTED

  const handles = ref({video: null, music: null, docs: null, backup: null})
  const permissions = ref({
    video: 'unknown',
    music: 'unknown',
    docs: 'unknown',
    backup: 'unknown'
  })
  const connecting = ref({
    video: false,
    music: false,
    docs: false,
    backup: false
  })
  /*
   * `stale` = der gespeicherte Griff ist da, antwortet aber nicht (Browser
   * liefert nie ein Ergebnis, z. B. Chromium 587468319). Kein Dauerzustand im
   * Speicher: sobald eine Abfrage wieder antwortet, fällt das Flag.
   */
  const stale = ref({
    video: false,
    music: false,
    docs: false,
    backup: false
  })
  const initialized = ref(false)
  const revision = ref(0)

  let initPromise = null
  const pending = {video: null, music: null, docs: null, backup: null}

  const videoHandle = computed(() => handles.value.video)
  const musicHandle = computed(() => handles.value.music)
  const docsHandle = computed(() => handles.value.docs)
  const backupHandle = computed(() => handles.value.backup)
  const videoPermission = computed(() => permissions.value.video)
  const musicPermission = computed(() => permissions.value.music)
  const docsPermission = computed(() => permissions.value.docs)
  const backupPermission = computed(() => permissions.value.backup)
  const videoName = computed(() => videoHandle.value?.name ?? '')
  const musicName = computed(() => musicHandle.value?.name ?? '')
  const docsName = computed(() => docsHandle.value?.name ?? '')
  const backupName = computed(() => backupHandle.value?.name ?? '')

  const videoConnected = computed(
    () => Boolean(videoHandle.value) && videoPermission.value === 'granted'
  )
  const musicConnected = computed(
    () => Boolean(musicHandle.value) && musicPermission.value === 'granted'
  )
  const docsConnected = computed(
    () => Boolean(docsHandle.value) && docsPermission.value === 'granted'
  )
  const backupConnected = computed(
    () => Boolean(backupHandle.value) && backupPermission.value === 'granted'
  )

  function permissionMode(kind) {
    return KINDS[kind]?.write ? 'readwrite' : 'read'
  }

  function handleFor(kind) {
    return handles.value[kind] ?? null
  }

  function permissionFor(kind) {
    return permissions.value[kind] ?? 'unknown'
  }

  function staleFor(kind) {
    return Boolean(stale.value[kind])
  }

  function setStale(kind, value) {
    stale.value = {...stale.value, [kind]: value}
  }

  /*
   * Ein Zustands-Schlüssel je Ordnerart für die UI (Dialog-Chip und
   * Header-Tooltip teilen sich diese Reihenfolge, nur die Texte unterscheiden
   * sich). Rückgabe: connecting | notSetUp | connected | noAnswer |
   * renewPermission | denied | disconnected.
   */
  function statusFor(kind) {
    if (connecting.value[kind]) {
      return 'connecting'
    }

    if (!handleFor(kind)) {
      return 'notSetUp'
    }

    const connected = kind === 'video'
      ? videoConnected.value
      : kind === 'music'
        ? musicConnected.value
        : kind === 'backup'
          ? backupConnected.value
          : docsConnected.value

    if (connected) {
      return 'connected'
    }

    const permission = permissionFor(kind)

    if (stale.value[kind] || permission === 'timeout') {
      return 'noAnswer'
    }

    if (permission === 'prompt') {
      return 'renewPermission'
    }

    if (permission === 'denied') {
      return 'denied'
    }

    return 'disconnected'
  }

  async function queryPermission(kind) {
    if (!supported) {
      permissions.value = {...permissions.value, [kind]: 'unavailable'}
      return 'unavailable'
    }

    const handle = handleFor(kind)

    if (!handle) {
      permissions.value = {...permissions.value, [kind]: 'unavailable'}
      setStale(kind, false)
      return 'unavailable'
    }

    const state = await fileSystemService.queryPermissionState(handle, {
      mode: permissionMode(kind)
    })

    setStale(kind, state === 'timeout')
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
        permissions.value = {
          video: 'unavailable',
          music: 'unavailable',
          docs: 'unavailable',
          backup: 'unavailable'
        }
        initialized.value = true
        return
      }

      // Auch das Lesen aus IndexedDB kann hängen (blockierte DB) – begrenzt.
      const [video, music, docs, backup] = await Promise.all([
        withTimeout(KINDS.video.load().catch(() => null), 5000, null),
        withTimeout(KINDS.music.load().catch(() => null), 5000, null),
        withTimeout(KINDS.docs.load().catch(() => null), 5000, null),
        withTimeout(KINDS.backup.load().catch(() => null), 5000, null)
      ])

      handles.value = {video, music, docs, backup}

      await Promise.all([
        queryPermission('video'),
        queryPermission('music'),
        queryPermission('docs'),
        queryPermission('backup')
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
          const startIn = kind === 'backup' ? handle : null

          handle = await fileSystemService.pickDirectory({
            id: config.pickerId,
            mode: config.write ? 'readwrite' : 'read',
            startIn
          })

          await config.save(handle)

          handles.value = {...handles.value, [kind]: handle}
          permissions.value = {...permissions.value, [kind]: 'granted'}
          setStale(kind, false)
          revision.value += 1

          return true
        }

        const state = await fileSystemService.requestPermissionState(handle, {
          mode: permissionMode(kind)
        })

        // Keine Antwort: Griff ist unbrauchbar, aber vorhanden → Ordner neu wählen.
        if (state === 'timeout') {
          setStale(kind, true)
          permissions.value = {...permissions.value, [kind]: 'timeout'}

          // Antwortet der Browser doch noch (Klick nach der Grenze), einsammeln.
          setTimeout(async () => {
            const recovered = await refreshPermission(kind).catch(() => false)

            if (recovered) {
              revision.value += 1
            }
          }, 2000)

          return false
        }

        setStale(kind, false)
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
    setStale(kind, false)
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
    docsHandle,
    backupHandle,
    videoPermission,
    musicPermission,
    docsPermission,
    backupPermission,
    videoName,
    musicName,
    docsName,
    backupName,
    videoConnected,
    musicConnected,
    docsConnected,
    backupConnected,
    init,
    connect,
    disconnect,
    refreshPermission,
    queryPermission,
    handleFor,
    permissionFor,
    staleFor,
    statusFor
  }
})
