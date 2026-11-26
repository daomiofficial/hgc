/**
 * Zentrale Wiedergabe-Steuerung für alle VideoPlayer-Instanzen.
 *
 * Ziele:
 * - höchstens zwei Videos gleichzeitig abspielen (CPU/iframes),
 * - beim dritten Start das älteste pausieren,
 * - Tastatur (Leertaste/Pfeile) nur am zuletzt aktiven Player,
 * - alle pausieren, wenn der Tab in den Hintergrund geht.
 *
 * Die Player registrieren sich beim Mount und melden play/pause. Der
 * Manager kennt keine Stores und keine UI – nur Pause-Funktionen.
 */

export const MAX_CONCURRENT_VIDEOS = 2

const players = new Map()
let activePlayerId = null
let startSequence = 0

export function registerVideoPlayer(id, {pause} = {}) {
  players.set(id, {
    pause,
    playing: false,
    startedAt: 0
  })

  return () => {
    players.delete(id)

    if (activePlayerId === id) {
      activePlayerId = null
    }
  }
}

export function setActiveVideoPlayer(id) {
  if (players.has(id)) {
    activePlayerId = id
  }
}

export function isActiveVideoPlayer(id) {
  return activePlayerId === id
}

export function setVideoPlayerPlaying(id, playing) {
  const entry = players.get(id)

  if (!entry) {
    return
  }

  if (!playing) {
    entry.playing = false
    return
  }

  if (!entry.playing) {
    entry.playing = true
    entry.startedAt = ++startSequence
  }

  activePlayerId = id

  const others = [...players.entries()]
    .filter(([otherId, other]) => otherId !== id && other.playing)
    .sort((a, b) => a[1].startedAt - b[1].startedAt)

  // Beim Überschreiten des Limits das älteste Video pausieren.
  while (others.length + 1 > MAX_CONCURRENT_VIDEOS) {
    const [, oldest] = others.shift()
    oldest.pause?.()
  }
}

export function pauseAllVideoPlayers() {
  for (const entry of players.values()) {
    entry.pause?.()
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      pauseAllVideoPlayers()
    }
  })
}
