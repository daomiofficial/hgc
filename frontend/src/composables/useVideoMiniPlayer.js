/**
 * Globaler Mini-Player-Zustand (schwebender, unverankerter Videoplayer).
 *
 * Eine einzige Instanz app-weit: Der Player kann aus jedem VideoPlayer
 * geöffnet werden (Dialog, Content-Node, Library, Workout). Session-only,
 * keine Persistenz – die Position lebt in der Komponente.
 *
 * `handoff` übernimmt die Wiedergabe beim Schließen: Die Music-Page liest
 * die Position aus und startet ihren eigenen Video-Bereich dort weiter,
 * damit nie zwei Player parallel laufen.
 */

import {ref} from 'vue'

const isOpen = ref(false)
const activeVideo = ref(null)
const autoplay = ref(false)
const startTime = ref(0)
const source = ref('video')
const handoff = ref(null)

// Die Mini-Ansicht registriert hier ihren Zustandsleser (VideoPlayer-Ref).
let stateGetter = null

export function useVideoMiniPlayer() {
  function openMiniPlayer(video, options = {}) {
    if (!video) {
      return false
    }

    activeVideo.value = video
    autoplay.value = options.autoplay !== false
    startTime.value = Number(options.startTime) > 0
      ? Number(options.startTime)
      : 0
    // 'music' = Online-Track: die Music-Page übernimmt die Wiedergabe.
    source.value = options.source === 'music' ? 'music' : 'video'
    isOpen.value = true

    return true
  }

  function closeMiniPlayer() {
    isOpen.value = false
    activeVideo.value = null
    autoplay.value = false
    startTime.value = 0
    source.value = 'video'
  }

  /** Zustand der laufenden Mini-Wiedergabe (Zeit, läuft?) oder `null`. */
  function readMiniPlayerState() {
    return stateGetter?.() ?? null
  }

  function registerMiniPlayerState(getter) {
    stateGetter = typeof getter === 'function' ? getter : null
  }

  /**
   * Position für einen anderen Player merken (z. B. Music-Page). Der
   * Verbraucher ruft `clearHandoff()`, sobald er sie übernommen hat.
   */
  function handOffToStage(video, state = null) {
    const current = state ?? readMiniPlayerState()

    handoff.value = {
      video,
      currentTime: Number(current?.currentTime) || 0,
      playing: current?.playing !== false
    }
  }

  function clearHandoff() {
    handoff.value = null
  }

  return {
    isOpen,
    activeVideo,
    autoplay,
    startTime,
    source,
    handoff,
    openMiniPlayer,
    closeMiniPlayer,
    readMiniPlayerState,
    registerMiniPlayerState,
    handOffToStage,
    clearHandoff
  }
}
