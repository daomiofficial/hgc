import { computed, ref, watch } from 'vue'
import { useStoreMusicLibrary } from '@/stores/music/storeMusicLibrary'
import { useStoreConfig } from '@/stores/storeConfig'
import { fileSystemService } from '@/services/files/fileSystemService'
import {
  extractYouTubeStartTime,
  normalizeYouTubeStartTime,
  withYouTubeStartTime,
  youtubeWatchUrl
} from '@/utils/youtube'

/*
 * Zentraler Musik-Player-State.
 *
 * Das <audio>-Element lebt bewusst hier und nicht in AudioPlayer.vue:
 * - Wiedergabe läuft weiter, wenn die Leiste zugeklappt oder die
 *   Komponente neu gerendert wird.
 * - Queue, Auto-Next und die Library-Liste steuern denselben Player.
 * - Object-URLs werden an genau einer Stelle erzeugt und widerrufen.
 */

const isPlayerVisible = ref(false)
const isLibraryOpen = ref(false)
const playlistMenuOpen = ref(false)

// Zähler: bittet die Player-Karte um Tastaturfokus (nach Play/Shuffle).
const focusPlayerRequest = ref(0)
// Zähler: bittet die Music-Page, den aktuellen Queue-Eintrag anzuzeigen.
const queueFocusRequest = ref(0)

const queue = ref([])
const queueIndex = ref(-1)
const queueLabel = ref('')
// Herkunft der aktuellen Wiedergabeliste: 'tracks' | 'playlists' | ''.
const queueOrigin = ref('')
const currentTrack = ref(null)

const isPlaying = ref(false)
const currentTime = ref(0)
const duration = ref(0)
const volume = ref(1)
const error = ref('')
const isLooping = ref(false)
const playbackRate = ref(1)

let audio = null
let currentObjectUrl = ''
let rememberVolume = 1

let volumeInitialized = false
let loadedTrackKey = ''
let loadRequestId = 0
let preloadToken = 0

function trackSourceKey(track) {
  if (!track) {
    return ''
  }

  return String(
    track.id ||
    track.path ||
    track.fileName ||
    track.title ||
    ''
  )
}

const hasTrack = computed(() => Boolean(currentTrack.value))

const hasNext = computed(
  () => queueIndex.value >= 0 && queueIndex.value < queue.value.length - 1
)

const hasPrevious = computed(
  () => queueIndex.value > 0 || currentTime.value > 3
)

function updateDuration() {
  duration.value = Number.isFinite(audio.duration) ? audio.duration : 0
}

function bindAudioEvents(player) {
  player.addEventListener('loadedmetadata', updateDuration)
  player.addEventListener('durationchange', updateDuration)

  player.addEventListener('timeupdate', () => {
    currentTime.value = player.currentTime
  })

  player.addEventListener('play', () => {
    isPlaying.value = true
    error.value = ''
  })

  player.addEventListener('pause', () => {
    isPlaying.value = false
  })

  player.addEventListener('ended', () => {
    isPlaying.value = false
    void next()
  })

  player.addEventListener('error', () => {
    if (!player.src) {
      return
    }

    isPlaying.value = false
    error.value = 'Die Audiodatei konnte nicht abgespielt werden.'
  })
}

function getAudio() {
  if (audio) {
    return audio
  }

  if (typeof Audio === 'undefined') {
    return null
  }

  audio = new Audio()
  audio.preload = 'metadata'
  audio.volume = volume.value
  bindAudioEvents(audio)

  return audio
}

function revokeObjectUrl() {
  if (!currentObjectUrl) {
    return
  }

  URL.revokeObjectURL(currentObjectUrl)
  currentObjectUrl = ''
}

function resetPlaybackState() {
  currentTime.value = 0
  duration.value = 0
  isPlaying.value = false
  error.value = ''
  playbackRate.value = 1
}

/**
 * Audio-Quelle eines Datensatzes: `audio` (bevorzugt) oder der alte
 * Top-Level-Pfad/die Datei aus dem Picker.
 */
export function getAudioSource(track) {
  if (!track) {
    return null
  }

  if (track.audio?.kind === 'local' && track.audio.path) {
    return track.audio
  }

  if (track.path) {
    return {
      kind: 'local',
      path: track.path,
      fileName: track.fileName
    }
  }

  if (track.file) {
    return {kind: 'file', file: track.file}
  }

  return null
}

/**
 * Video-Quelle eines Datensatzes: `video` (bevorzugt) oder die alten
 * YouTube-Felder der Online-Einträge.
 */
export function getVideoSource(track) {
  if (!track) {
    return null
  }

  if (track.video?.youtubeId) {
    const startTime = normalizeYouTubeStartTime(track.video.startTime) ||
      extractYouTubeStartTime(track.video.url) ||
      normalizeYouTubeStartTime(track.startTime) ||
      extractYouTubeStartTime(track.url)
    const rawUrl = track.video.url ||
      youtubeWatchUrl(track.video.youtubeId, startTime)

    return {
      ...track.video,
      url: withYouTubeStartTime(rawUrl, startTime),
      startTime
    }
  }

  if (track.youtubeId) {
    const startTime = normalizeYouTubeStartTime(track.startTime) ||
      extractYouTubeStartTime(track.url)
    const rawUrl = track.url || youtubeWatchUrl(track.youtubeId, startTime)

    return {
      kind: 'youtube',
      youtubeId: track.youtubeId,
      url: withYouTubeStartTime(rawUrl, startTime),
      startTime
    }
  }

  return null
}

/**
 * Löst einen Queue-Eintrag zur echten Datei auf. Library-Tracks laufen
 * über den FSA-Ordner, Einzeldateien aus dem Picker bringen ihr File mit.
 */
export async function resolveTrackFile(track, options = {}) {
  const audio = getAudioSource(track)

  if (!audio) {
    return null
  }

  if (audio.kind === 'file') {
    return audio.file
  }

  const store = useStoreMusicLibrary()
  const fileHandle = await store.getFileHandleForTrack({
    ...track,
    path: audio.path,
    fileName: audio.fileName
  }, options)

  if (!fileHandle) {
    return null
  }

  try {
    // Handle kann hängen (Chromium 587468319) – der Service begrenzt die Zeit.
    return await fileSystemService.readFile(fileHandle)
  } catch (loadError) {
    console.error('Musikdatei konnte nicht gelesen werden:', loadError)
    return null
  }
}

/**
 * Setzt eine bereits aufgelöste Datei als Audioquelle (ohne Autoplay).
 * Räumt vorherige Object-URL/Quelle auf und merkt sich den geladenen Track.
 */
function applyAudioFile(file, track) {
  const player = getAudio()

  if (!player) {
    return false
  }

  player.pause()
  player.removeAttribute('src')
  player.load()
  revokeObjectUrl()

  resetPlaybackState()

  currentObjectUrl = URL.createObjectURL(file)
  player.src = currentObjectUrl
  player.volume = volume.value
  player.playbackRate = playbackRate.value
  player.load()
  loadedTrackKey = trackSourceKey(track)
  return true
}

/**
 * Lädt die Datei des aktuellen Queue-Titels vorab in das <audio>-Element
 * (preload/metadata, kein Autoplay). So ist nach einem Reload/Queue-Restore
 * die Datei schon geladen, bevor der User Play drückt; bei fehlender
 * Ordner-Berechtigung wird nur ge-queryt (Prompt erst per Play-Klick).
 */
async function preloadCurrentTrack() {
  const item = currentTrack.value
  const player = getAudio()

  if (!item || !player || !getAudioSource(item)) {
    return false
  }

  const key = trackSourceKey(item)

  if (loadedTrackKey === key && player.src) {
    return true
  }

  if (isPlaying.value) {
    return false
  }

  const token = ++preloadToken

  try {
    const file = await resolveTrackFile(item)

    if (token !== preloadToken) {
      return false
    }

    if (
      trackSourceKey(currentTrack.value) !== key ||
      isPlaying.value
    ) {
      return false
    }

    if (!file) {
      return false
    }

    return applyAudioFile(file, item)
  } catch (loadError) {
    console.error('Musikdatei konnte nicht vorgeladen werden:', loadError)
    return false
  }
}

async function loadQueueIndex(index) {
  const item = queue.value[index]
  const player = getAudio()

  if (!item || !player) {
    return false
  }

  // Laufenden Preload abbrechen – der User startet jetzt explizit.
  preloadToken += 1
  const requestId = ++loadRequestId

  // Video-Fallback: kein Audio vorhanden → nur als aktueller Datensatz
  // setzen; die Music-Page rendert den YouTube-Player.
  if (!getAudioSource(item)) {
    if (!getVideoSource(item)) {
      isPlaying.value = false
      error.value = 'Keine abspielbare Quelle gefunden.'
      return false
    }

    player.pause()
    player.removeAttribute('src')
    player.load()
    revokeObjectUrl()
    loadedTrackKey = ''
    resetPlaybackState()

    queueIndex.value = index
    currentTrack.value = item
    isPlayerVisible.value = true

    return true
  }

  // Lokales Audio läuft unabhängig vom Video-Mini-Player: Audio- und
  // Video-Wiedergabe dürfen parallel bestehen. Beim expliziten Start darf
  // die Ordner-Berechtigung per User-Geste angefragt werden.
  const file = await resolveTrackFile(item, {requestPermission: true})

  if (requestId !== loadRequestId) {
    return false
  }

  if (!file) {
    isPlaying.value = false
    error.value = 'Datei nicht gefunden. Bitte die Ordnerverbindung prüfen.'
    return false
  }

  queueIndex.value = index
  currentTrack.value = item
  applyAudioFile(file, item)
  isPlayerVisible.value = true

  try {
    await player.play()
    return true
  } catch (playError) {
    console.error('Audio playback could not be started:', playError)
    isPlaying.value = false
    error.value = 'Wiedergabe konnte nicht gestartet werden.'
    return false
  }
}

async function playQueue(tracks, startIndex = 0, label = '', origin = '') {
  if (!Array.isArray(tracks) || tracks.length === 0) {
    return false
  }

  queue.value = [...tracks]
  queueLabel.value = label

  // Herkunft der Wiedergabeliste (Playlist oder Einzeltitel) für die
  // Bibliotheks-Ziele im Player; leer = bisherige Herkunft behalten.
  if (origin) {
    queueOrigin.value = origin
  }

  isPlayerVisible.value = true

  const index = Math.min(
    Math.max(Number(startIndex) || 0, 0),
    tracks.length - 1
  )

  return loadQueueIndex(index)
}

/**
 * Stellt eine Queue ohne Wiedergabe wieder her (z. B. letzte Playlist nach
 * einem Reload). Play lädt die Datei beim ersten Klick nach.
 */
function loadQueue(tracks, label = '', origin = '') {
  if (!Array.isArray(tracks) || tracks.length === 0) {
    return false
  }

  queue.value = [...tracks]
  queueLabel.value = label

  if (origin) {
    queueOrigin.value = origin
  }

  queueIndex.value = 0
  currentTrack.value = tracks[0]
  currentTime.value = 0
  duration.value = 0
  error.value = ''

  // Datei des wiederhergestellten Titels sofort vorladen (ohne Autoplay),
  // damit Play nach einem Reload direkt abspielt.
  void preloadCurrentTrack()

  return true
}

/**
 * Hängt Titel an die Wiedergabeliste an oder schiebt sie als Nächstes ein.
 * Eine leere Queue wird nur befüllt (kein Autoplay).
 */
function addToQueue(tracks, {playNext = false} = {}) {
  const items = (Array.isArray(tracks) ? tracks : [tracks]).filter(Boolean)

  if (!items.length) {
    return false
  }

  if (!queue.value.length || queueIndex.value < 0) {
    queue.value = [...items]
    queueIndex.value = 0
    currentTrack.value = items[0]
    currentTime.value = 0
    duration.value = 0
    isPlayerVisible.value = true
    void preloadCurrentTrack()

    return true
  }

  const insertAt = playNext
    ? Math.min(queueIndex.value + 1, queue.value.length)
    : queue.value.length

  queue.value = [
    ...queue.value.slice(0, insertAt),
    ...items,
    ...queue.value.slice(insertAt)
  ]

  if (insertAt <= queueIndex.value) {
    queueIndex.value += items.length
  }

  return true
}

/** Entfernt einen Eintrag; läuft der aktuelle, übernimmt der nächste. */
async function removeFromQueue(index) {
  if (index < 0 || index >= queue.value.length) {
    return false
  }

  const wasCurrent = index === queueIndex.value
  const wasPlaying = isPlaying.value
  const next = queue.value.filter((_, itemIndex) => itemIndex !== index)

  if (!next.length) {
    clearQueue()
    return true
  }

  queue.value = next

  if (index < queueIndex.value) {
    queueIndex.value -= 1
    return true
  }

  if (wasCurrent) {
    queueIndex.value = Math.min(index, next.length - 1)

    if (wasPlaying) {
      await loadQueueIndex(queueIndex.value)
    } else {
      currentTrack.value = next[queueIndex.value]
      currentTime.value = 0
      duration.value = 0
      void preloadCurrentTrack()
    }
  }

  return true
}

/** Leert die Wiedergabeliste und stoppt die Wiedergabe. */
function clearQueue() {
  const player = getAudio()

  preloadToken += 1
  loadRequestId += 1
  loadedTrackKey = ''

  if (player) {
    player.pause()
    player.removeAttribute('src')
    player.load()
  }

  revokeObjectUrl()
  resetPlaybackState()

  queue.value = []
  queueIndex.value = -1
  queueLabel.value = ''
  queueOrigin.value = ''
  currentTrack.value = null
  isPlaying.value = false
  error.value = ''
}

/**
 * Stellt eine zuvor per clearQueue geleerte Wiedergabeliste wieder her
 * (Queue, Index, Label, Herkunft, aktueller Titel). Die Wiedergabe bleibt
 * gestoppt; Play lädt die Datei beim nächsten Klick neu.
 */
function restoreClearedQueue(snapshot) {
  const tracks = Array.isArray(snapshot?.queue) ? [...snapshot.queue] : []

  if (!tracks.length) {
    return false
  }

  const index = Math.min(
    Math.max(Number(snapshot.queueIndex) || 0, 0),
    tracks.length - 1
  )

  queue.value = tracks
  queueIndex.value = index
  queueLabel.value = snapshot.queueLabel || ''
  queueOrigin.value = snapshot.queueOrigin || ''
  currentTrack.value = snapshot.currentTrack || tracks[index]
  currentTime.value = 0
  duration.value = 0
  isPlaying.value = false
  error.value = ''
  loadedTrackKey = ''
  void preloadCurrentTrack()

  return true
}

/** Verschiebt einen Eintrag in der Wiedergabeliste (aktueller folgt mit). */
function moveQueueItem(from, to) {
  const length = queue.value.length

  if (
    from === to ||
    from < 0 || to < 0 ||
    from >= length || to >= length
  ) {
    return false
  }

  const items = [...queue.value]
  const [moved] = items.splice(from, 1)
  items.splice(to, 0, moved)
  queue.value = items

  if (queueIndex.value === from) {
    queueIndex.value = to
  } else if (from < queueIndex.value && to >= queueIndex.value) {
    queueIndex.value -= 1
  } else if (from > queueIndex.value && to <= queueIndex.value) {
    queueIndex.value += 1
  }

  return true
}

async function playFile(file) {
  if (!file) {
    return false
  }

  const title = file.name.replace(/\.[^/.]+$/, '').trim()

  return playQueue([
    {
      id: `file:${file.name}:${file.lastModified}`,
      title,
      fileName: file.name,
      path: file.name,
      file
    }
  ], 0)
}

async function togglePlay() {
  const player = getAudio()

  if (!player || !currentTrack.value) {
    return
  }

  // Video-only: Wiedergabe läuft im eingebetteten YouTube-Player.
  if (!getAudioSource(currentTrack.value) && getVideoSource(currentTrack.value)) {
    return
  }

  const currentKey = trackSourceKey(currentTrack.value)

  if (!player.src || loadedTrackKey !== currentKey) {
    if (queueIndex.value >= 0 && queue.value.length) {
      await loadQueueIndex(queueIndex.value)
    }

    return
  }

  if (player.paused) {
    try {
      await player.play()
    } catch (playError) {
      console.error('Audio playback could not be started:', playError)
      isPlaying.value = false
      error.value = 'Wiedergabe konnte nicht gestartet werden.'
    }

    return
  }

  player.pause()
}

function seek(seconds) {
  const player = getAudio()

  if (!player || !player.src) {
    return
  }

  const max = Number.isFinite(player.duration) ? player.duration : 0
  const value = Math.min(Math.max(Number(seconds) || 0, 0), max || 0)

  player.currentTime = value
  currentTime.value = value
}

async function next() {
  if (!queue.value.length) {
    return false
  }

  if (!hasNext.value) {
    if (!isLooping.value) {
      return false
    }

    return loadQueueIndex(0)
  }

  return loadQueueIndex(queueIndex.value + 1)
}

async function previous() {
  // Klick nach ein paar Sekunden: erst an den Anfang, dann ein Titel zurück.
  if (currentTime.value > 3 || !hasPrevious.value) {
    seek(0)
    return true
  }

  return loadQueueIndex(queueIndex.value - 1)
}

function toggleMute() {
  if (volume.value > 0) {
    rememberVolume = volume.value
    volume.value = 0
    return
  }

  volume.value = rememberVolume > 0 ? rememberVolume : 1
}

function toggleLoop() {
  isLooping.value = !isLooping.value
}

function togglePlayer() {
  isPlayerVisible.value = !isPlayerVisible.value
}

function openPlayer() {
  isPlayerVisible.value = true
}

function closePlayer() {
  isPlayerVisible.value = false
}

/**
 * Beendet die Wiedergabe und hängt die Audioquelle ab (Player unmountet):
 * pausieren, `src` entfernen, Zustand zurücksetzen, Leiste ausblenden.
 * Queue/Titel bleiben, damit ein späterer Start bei der Bibliothek ansetzt.
 */
function stopPlayer() {
  const player = getAudio()

  preloadToken += 1
  loadRequestId += 1
  loadedTrackKey = ''

  if (player) {
    player.pause()
    player.removeAttribute('src')
    player.load()
  }

  revokeObjectUrl()
  resetPlaybackState()
  isPlaying.value = false
  isPlayerVisible.value = false
}

/** Bittet die sichtbare Player-Karte um Fokus (Library/Playlist-Start). */
function focusPlayer() {
  isPlayerVisible.value = true
  focusPlayerRequest.value += 1
}

/** Bittet die Music-Page, den aktuell laufenden Queue-Eintrag anzuzeigen. */
function requestQueueFocus() {
  queueFocusRequest.value += 1
}

/** Prüft, ob der Queue-Eintrag bereits der aktuell geladene Titel ist. */
function isCurrentQueueIndex(index, tracks = queue.value) {
  const item = tracks?.[index]
  const current = currentTrack.value

  if (!item || !current) {
    return false
  }

  if (item === current) {
    return true
  }

  if (item.id && current.id && item.id === current.id) {
    return true
  }

  return Boolean(item.path && current.path && item.path === current.path)
}

/**
 * Hält die lokale Audiowiedergabe an, ohne die Queue zu verändern. Wird
 * gebraucht, wenn stattdessen das YouTube-Video im Mini-Player übernimmt.
 */
function pausePlayback() {
  getAudio()?.pause()
  isPlaying.value = false
}

function openLibrary() {
  isLibraryOpen.value = true
}

/** Player sichtbar machen und das Playlist-Menü der Leiste öffnen. */
function openPlaylistMenu() {
  isPlayerVisible.value = true
  playlistMenuOpen.value = true
}

watch(volume, value => {
  if (audio) {
    audio.volume = value
  }

  const storeConfig = useStoreConfig()

  // Auch 0 (Mute) wird übernommen; der nächste Start nutzt diesen Wert.
  storeConfig.settings.volume = Math.min(1, Math.max(0, Number(value) || 0))
})

watch(playbackRate, value => {
  if (audio) {
    try {
      audio.playbackRate = Math.min(4, Math.max(0.25, Number(value) || 1))
    } catch {
      // Nicht unterstützte Rate ignorieren.
    }
  }
})

export function useMusicPlayer() {
  if (!volumeInitialized) {
    const storeConfig = useStoreConfig()
    const initial = Math.min(
      1,
      Math.max(0, Number(storeConfig.settings.volume) || 0.5)
    )

    volume.value = initial
    rememberVolume = initial > 0 ? initial : 0.5

    if (audio) {
      audio.volume = initial
    }

    volumeInitialized = true
  }

  return {
    isPlayerVisible,
    isLibraryOpen,
    playlistMenuOpen,
    focusPlayerRequest,
    queueFocusRequest,

    queue,
    queueIndex,
    queueLabel,
    queueOrigin,
    currentTrack,

    isPlaying,
    currentTime,
    duration,
    volume,
    error,
    isLooping,
    playbackRate,
    getAudioElement: () => getAudio(),

    hasTrack,
    hasNext,
    hasPrevious,

    togglePlayer,
    openPlayer,
    closePlayer,
    stopPlayer,
    focusPlayer,
    requestQueueFocus,
    isCurrentQueueIndex,
    pausePlayback,
    openLibrary,
    openPlaylistMenu,

    playFile,
    playQueue,
    loadQueue,
    preloadCurrentTrack,
    addToQueue,
    removeFromQueue,
    clearQueue,
    restoreClearedQueue,
    moveQueueItem,
    togglePlay,
    seek,
    next,
    previous,
    toggleMute,
    toggleLoop
  }
}
