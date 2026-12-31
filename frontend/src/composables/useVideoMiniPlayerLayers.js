import {shallowRef} from 'vue'

/*
 * Zusätzliche Mini-Player-Instanzen für das Library-Toggle „Neuer Player“.
 * Der neueste Film läuft immer im bestehenden globalen Mini-Player
 * (`useVideoMiniPlayer`, Haupt-Player/Fallback); ältere Filme wandern als
 * Extra-Panels in die Reihe links daneben. Maximal 12 Player insgesamt.
 */

export const MAX_VIDEO_MINI_LAYERS = 12

const layers = shallowRef([])
let sequence = 0

export function useVideoMiniPlayerLayers() {
  function spawnVideoMiniLayer(video, options = {}) {
    if (!video) {
      return false
    }

    // Maximal 12 Player insgesamt: 1 Haupt-Mini + maximal 11 Extra-Panels.
    if (layers.value.length >= MAX_VIDEO_MINI_LAYERS - 1) {
      return false
    }

    const id = `video-mini-layer-${++sequence}`

    // Neueste Extra-Panels erscheinen links in der Reihe; bestehende bleiben
    // an ihrem Platz, der rechte Haupt-Mini bleibt der erste/älteste Film.
    layers.value = [
      {
        id,
        video,
        autoplay: options.autoplay !== false,
        startTime: Number(options.startTime) > 0
          ? Number(options.startTime)
          : 0,
        playbackRate: Number(options.playbackRate) > 0
          ? Number(options.playbackRate)
          : 1
      },
      ...layers.value
    ]

    return id
  }

  function closeVideoMiniLayer(id) {
    layers.value = layers.value.filter(layer => layer.id !== id)
  }

  function clearVideoMiniLayers() {
    layers.value = []
  }

  return {
    layers,
    maxLayers: MAX_VIDEO_MINI_LAYERS,
    spawnVideoMiniLayer,
    closeVideoMiniLayer,
    clearVideoMiniLayers
  }
}
