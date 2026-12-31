import {computed, markRaw, ref, shallowRef, watch} from 'vue'

import {getAudioSource, resolveTrackFile} from '@/composables/useMusicPlayer'
import {useStoreConfig} from '@/stores/storeConfig'

/*
 * Zusätzliche Audio-Player-Instanzen für das Library-Toggle „Neuer Player“.
 * Der neueste Titel läuft immer im bestehenden Haupt-Player (Singleton,
 * `useMusicPlayer`); ältere Titel wandern als Extra-Layer darüber.
 * Jede Extra-Instanz hat ein eigenes <audio>-Element und eigene Queue.
 * Maximal 12 Player gleichzeitig (Haupt-Player + Extra-Layer).
 */

export const MAX_AUDIO_LAYERS = 12

const layers = shallowRef([])
let sequence = 0

function createAudioLayerController({onClose} = {}) {
  const config = useStoreConfig()

  const isPlayerVisible = ref(true)
  const isLibraryOpen = ref(false)
  const playlistMenuOpen = ref(false)
  const focusPlayerRequest = ref(0)
  const queueFocusRequest = ref(0)

  const queue = ref([])
  const queueIndex = ref(-1)
  const queueLabel = ref('')
  const queueOrigin = ref('')
  const currentTrack = ref(null)

  const isPlaying = ref(false)
  const currentTime = ref(0)
  const duration = ref(0)
  const error = ref('')
  const isLooping = ref(false)
  const playbackRate = ref(1)

  const initialVolume = Math.min(
    1,
    Math.max(0, Number(config.settings.volume) || 0.5)
  )
  const volume = ref(initialVolume)
  let rememberVolume = initialVolume > 0 ? initialVolume : 0.5

  let audio = null
  let currentObjectUrl = ''
  let disposed = false

  const hasTrack = computed(() => Boolean(currentTrack.value))
  const hasNext = computed(
    () => queueIndex.value >= 0 && queueIndex.value < queue.value.length - 1
  )
  const hasPrevious = computed(
    () => queueIndex.value > 0 || currentTime.value > 3
  )

  function updateDuration() {
    duration.value = Number.isFinite(audio?.duration) ? audio.duration : 0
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

  async function loadQueueIndex(index, {startTime = 0, autoplay = true} = {}) {
    const item = queue.value[index]
    const player = getAudio()

    if (!item || !player) {
      return false
    }

    if (!getAudioSource(item)) {
      isPlaying.value = false
      error.value = 'Keine abspielbare Quelle gefunden.'
      return false
    }

    const file = await resolveTrackFile(item)

    if (disposed) {
      return false
    }

    if (!file) {
      isPlaying.value = false
      error.value = 'Datei nicht gefunden. Bitte die Ordnerverbindung prüfen.'
      return false
    }

    player.pause()
    player.removeAttribute('src')
    player.load()
    revokeObjectUrl()
    resetPlaybackState()

    queueIndex.value = index
    currentTrack.value = item

    currentObjectUrl = URL.createObjectURL(file)
    player.src = currentObjectUrl
    player.volume = volume.value
    player.playbackRate = playbackRate.value
    player.load()
    isPlayerVisible.value = true

    const targetTime = Math.max(0, Number(startTime) || 0)

    if (targetTime > 0) {
      await new Promise(resolve => {
        if (player.readyState >= 1) {
          resolve()
          return
        }

        const done = () => {
          player.removeEventListener('loadedmetadata', done)
          resolve()
        }

        player.addEventListener('loadedmetadata', done)
        setTimeout(done, 400)
      })

      try {
        player.currentTime = targetTime
      } catch {
        // Metadaten noch nicht bereit – Start ab 0 akzeptieren.
      }

      currentTime.value = targetTime
    }

    if (!autoplay) {
      isPlaying.value = false
      return true
    }

    try {
      await player.play()
      return true
    } catch (playError) {
      console.error('Audio layer playback could not be started:', playError)
      isPlaying.value = false
      error.value = 'Wiedergabe konnte nicht gestartet werden.'
      return false
    }
  }

  async function playQueue(
    tracks,
    startIndex = 0,
    label = '',
    origin = '',
    options = {}
  ) {
    if (!Array.isArray(tracks) || tracks.length === 0) {
      return false
    }

    queue.value = [...tracks]
    queueLabel.value = label
    if (origin) {
      queueOrigin.value = origin
    }
    isPlayerVisible.value = true

    const index = Math.min(
      Math.max(Number(startIndex) || 0, 0),
      tracks.length - 1
    )

    return loadQueueIndex(index, options)
  }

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
    return true
  }

  function addToQueue(tracks, {playNext = false} = {}) {
    const items = (Array.isArray(tracks) ? tracks : [tracks]).filter(Boolean)

    if (!items.length) {
      return false
    }

    if (!queue.value.length || queueIndex.value < 0) {
      queue.value = [...items]
      queueIndex.value = 0
      currentTrack.value = items[0]
      isPlayerVisible.value = true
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

  async function removeFromQueue(index) {
    if (index < 0 || index >= queue.value.length) {
      return false
    }

    const wasCurrent = index === queueIndex.value
    const wasPlaying = isPlaying.value
    const nextQueue = queue.value.filter((_, itemIndex) => itemIndex !== index)

    if (!nextQueue.length) {
      stopPlayer()
      return true
    }

    queue.value = nextQueue

    if (index < queueIndex.value) {
      queueIndex.value -= 1
      return true
    }

    if (wasCurrent) {
      queueIndex.value = Math.min(index, nextQueue.length - 1)

      if (wasPlaying) {
        await loadQueueIndex(queueIndex.value)
      } else {
        currentTrack.value = nextQueue[queueIndex.value]
        currentTime.value = 0
        duration.value = 0
      }
    }

    return true
  }

  function clearQueue() {
    const player = getAudio()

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
    error.value = ''
  }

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

    return playQueue([
      {
        id: `file:${file.name}:${file.lastModified}`,
        title: file.name.replace(/\.[^/.]+$/, '').trim(),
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

    if (!player.src) {
      if (queueIndex.value >= 0 && queue.value.length) {
        await loadQueueIndex(queueIndex.value)
      }

      return
    }

    if (player.paused) {
      try {
        await player.play()
      } catch (playError) {
        console.error('Audio layer playback could not be started:', playError)
        isPlaying.value = false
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
    cleanupPlayback()
    isPlayerVisible.value = false
    onClose?.()
  }

  function stopPlayer() {
    cleanupPlayback()
    isPlayerVisible.value = false
    onClose?.()
  }

  function cleanupPlayback() {
    const player = getAudio()

    if (player) {
      player.pause()
      player.removeAttribute('src')
      player.load()
    }

    revokeObjectUrl()
    resetPlaybackState()
    isPlaying.value = false
  }

  function dispose() {
    disposed = true
    cleanupPlayback()
  }

  function focusPlayer() {
    isPlayerVisible.value = true
    focusPlayerRequest.value += 1
  }

  function requestQueueFocus() {
    queueFocusRequest.value += 1
  }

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

  function pausePlayback() {
    getAudio()?.pause()
    isPlaying.value = false
  }

  function openLibrary() {
    isLibraryOpen.value = true
  }

  function openPlaylistMenu() {
    isPlayerVisible.value = true
    playlistMenuOpen.value = true
  }

  watch(volume, value => {
    if (audio) {
      audio.volume = value
    }

    config.settings.volume = Math.min(1, Math.max(0, Number(value) || 0))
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
    addToQueue,
    removeFromQueue,
    clearQueue,
    moveQueueItem,
    togglePlay,
    seek,
    next,
    previous,
    toggleMute,
    toggleLoop,
    dispose
  }
}

export function useAudioPlayerLayers() {
  function spawnAudioLayer({
    tracks,
    startIndex = 0,
    label = '',
    origin = '',
    startTime = 0,
    autoplay = true
  } = {}) {
    if (!Array.isArray(tracks) || tracks.length === 0) {
      return false
    }

    // Maximal 12 Player insgesamt: 1 Haupt-Player + maximal 11 Extra-Layer.
    if (layers.value.length >= MAX_AUDIO_LAYERS - 1) {
      return false
    }

    const id = `audio-layer-${++sequence}`
    const controller = markRaw(createAudioLayerController({
      onClose: () => removeAudioLayer(id)
    }))

    // Neueste Extra-Layer stehen oben im Stapel; bestehende bleiben stehen.
    layers.value = [{id, controller}, ...layers.value]
    void controller.playQueue(tracks, startIndex, label, origin, {
      startTime,
      autoplay
    })

    return true
  }

  function removeAudioLayer(id) {
    const layer = layers.value.find(entry => entry.id === id)

    if (!layer) {
      return
    }

    layer.controller?.dispose?.()
    layers.value = layers.value.filter(entry => entry.id !== id)
  }

  function clearAudioLayers() {
    for (const layer of layers.value) {
      layer.controller?.dispose?.()
    }

    layers.value = []
  }

  return {
    layers,
    maxLayers: MAX_AUDIO_LAYERS,
    spawnAudioLayer,
    removeAudioLayer,
    clearAudioLayers
  }
}
