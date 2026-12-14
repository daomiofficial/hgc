/**
 * -------------------------------------------------------------------------
 * Gemeinsame Bühne der Music-Seite (Audio-Cover ↔ Video)
 *
 * Ein Zustand für AudioPlayer-Leiste und MusicPage: Welche Bühne ist aktiv,
 * an welcher Sekunde wird beim Wechsel fortgesetzt, und wie lange läuft das
 * Video schon. Die Bühne nutzt den gemeinsamen `VideoPlayer`, der seine
 * echten Sekunden per `progress` meldet (`markVideoPlayback`); die
 * Wall-Clock-Schätzung bleibt nur als Fallback.
 * -------------------------------------------------------------------------
 */

import {computed, ref} from 'vue'

import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useStoreConfig} from '@/stores/storeConfig'

// 'cover' = MP3/Audio, 'video' = MP4/YouTube-Bühne.
const mediaView = ref('cover')
// Sekunde, an der der nächste Wechsel starten soll.
const switchTime = ref(0)
// Autoplay-Wunsch des auslösenden Schalters (null = nicht gesetzt).
const switchAutoplay = ref(null)

// Video läuft seit … (Date.now) – grobe Zeitbasis ohne Player-API.
const videoStartedAt = ref(0)
const videoStartOffset = ref(0)

export function useMusicStage() {
  /**
   * @param {'cover'|'video'} view
   * @param {{time?: number, autoplay?: boolean|null}} [options]
   */
  function setMediaView(view, {time = 0, autoplay = null} = {}) {
    mediaView.value = view === 'video' ? 'video' : 'cover'
    switchTime.value = Math.max(0, Number(time) || 0)
    switchAutoplay.value = typeof autoplay === 'boolean' ? autoplay : null
  }

  /** Startpunkt/Status des Videos für die Zeit-Schätzung merken. */
  function markVideoPlayback(start = 0, playing = false) {
    videoStartOffset.value = Math.max(0, Number(start) || 0)
    videoStartedAt.value = playing ? Date.now() : 0
  }

  /** Geschätzte aktuelle Video-Sekunde (Wall-Clock, ohne Player-API). */
  function currentVideoTime() {
    if (!videoStartedAt.value) {
      return videoStartOffset.value
    }

    return videoStartOffset.value +
      (Date.now() - videoStartedAt.value) / 1000
  }

  /**
   * Schaltet Cover ↔ Video um (Audio pausieren/seeken).
   * @param {'cover'|'video'} view
   * @returns {boolean} true, wenn tatsächlich gewechselt wurde
   */
  function switchStage(view) {
    if (view === mediaView.value) {
      return false
    }

    const player = useMusicPlayer()
    const config = useStoreConfig()
    const mode = config.settings.musicMediaSwitchMode

    if (view === 'video') {
      const wasPlaying = player.isPlaying.value
      const time = mode === 'continue' ? player.currentTime.value : 0

      if (wasPlaying) {
        player.pausePlayback()
      }

      setMediaView('video', {time, autoplay: wasPlaying})

      return true
    }

    const time = mode === 'continue' ? currentVideoTime() : 0

    markVideoPlayback(0, false)

    if (mode === 'continue') {
      player.seek(time)
    }

    setMediaView('cover', {time, autoplay: false})

    return true
  }

  // Direkt an BtnTabs/q-btn-toggle bindbar.
  const stageSelection = computed({
    get: () => mediaView.value,
    set: value => switchStage(value)
  })

  return {
    mediaView,
    stageSelection,
    switchTime,
    switchAutoplay,
    setMediaView,
    markVideoPlayback,
    currentVideoTime,
    switchStage
  }
}
