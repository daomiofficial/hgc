/**
 * Globaler Mini-Player-Zustand (schwebender, unverankerter Videoplayer).
 *
 * Eine einzige Instanz app-weit: Der Player kann aus jedem VideoPlayer
 * geöffnet werden (Dialog, Content-Node, Library, Workout). Session-only,
 * keine Persistenz – die Position lebt in der Komponente.
 */

import {ref} from 'vue'

const isOpen = ref(false)
const activeVideo = ref(null)
const autoplay = ref(false)

export function useVideoMiniPlayer() {
  function openMiniPlayer(video, options = {}) {
    if (!video) {
      return false
    }

    activeVideo.value = video
    autoplay.value = options.autoplay !== false
    isOpen.value = true

    return true
  }

  function closeMiniPlayer() {
    isOpen.value = false
    activeVideo.value = null
    autoplay.value = false
  }

  return {
    isOpen,
    activeVideo,
    autoplay,
    openMiniPlayer,
    closeMiniPlayer
  }
}
