/**
 * Globaler Mini-Player-Zustand (schwebender, unverankerter Videoplayer).
 *
 * Eine einzige Instanz app-weit: Der Player kann aus jedem VideoPlayer
 * geöffnet werden (Dialog, Content-Node, Library, Workout). Session-only,
 * keine Persistenz – die Position lebt in der Komponente.
 *
 * `handoff` übernimmt die Wiedergabe beim Schließen: Die Music-Page liest
 * die Position aus und startet ihren eigenen Video-Bereich dort weiter,
 * damit dieselbe Wiedergabe nicht doppelt läuft.
 *
 * `sources` ist der Rückweg: Jeder sichtbare VideoPlayer registriert sich mit
 * seiner Position und einer `resume`-Funktion. Der Mini-Player kann damit
 * „zurück zum Player“ – der Ursprungs-Player springt an die Mini-Position und
 * spielt weiter (gleiche Instanz, kein Neustart).
 */

import {computed, ref} from 'vue'

const isOpen = ref(false)
const activeVideo = ref(null)
const autoplay = ref(false)
const startTime = ref(0)
const playbackRate = ref(1)
const source = ref('video')
const handoff = ref(null)

// Welcher Player die aktuelle Mini-Ansicht geöffnet hat (Rückweg-Ziel).
const originId = ref(null)

// Route, auf die der Mini zurückführen kann, wenn der Ursprungs-Player
// (z. B. Video Library) beim Seitenwechsel unmountet wurde.
const originPath = ref(null)

// Nach dem Zurücknavigieren: Video + Zustand, den die Zielseite beim Mount
// übernimmt (z. B. Video Library setzt dasselbe Video an derselben Stelle fort).
const pendingReturn = ref(null)

// Registrierte Ursprungs-Player (nicht der Mini selbst).
const sources = ref([])

// Die Mini-Ansicht registriert hier ihren Zustandsleser (VideoPlayer-Ref).
let stateGetter = null

/** Grober Identitätsvergleich zweier Video-Objekte (gleiche Datei/Quelle). */
export function isSameVideo(a, b) {
  if (!a || !b) {
    return false
  }

  if (a === b) {
    return true
  }

  return ['id', 'youtubeId', 'localFilePath', 'url'].some(
    field => Boolean(a[field]) && a[field] === b[field]
  )
}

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
    playbackRate.value = Number(options.playbackRate) > 0
      ? Number(options.playbackRate)
      : 1
    // 'music' = Online-Track: die Music-Page übernimmt die Wiedergabe.
    source.value = options.source === 'music' ? 'music' : 'video'
    originId.value = options.originId ?? null
    originPath.value = typeof options.originPath === 'string' && options.originPath
      ? options.originPath
      : null
    isOpen.value = true

    return true
  }

  function closeMiniPlayer() {
    isOpen.value = false
    activeVideo.value = null
    autoplay.value = false
    startTime.value = 0
    playbackRate.value = 1
    source.value = 'video'
    originId.value = null
    originPath.value = null
  }

  /** Zustand der laufenden Mini-Wiedergabe (Zeit, läuft?) oder `null`. */
  function readMiniPlayerState() {
    return stateGetter?.() ?? null
  }

  function registerMiniPlayerState(getter) {
    stateGetter = typeof getter === 'function' ? getter : null
  }

  /**
   * Ursprungs-Player anmelden. `resume(state)` setzt ihn auf die
   * übergebene Position und startet ihn bei Bedarf. Gibt die Abmelde-
   * Funktion zurück (im `onBeforeUnmount` aufrufen).
   */
  function registerMiniSource(id, {getVideo, resume} = {}) {
    sources.value = [
      ...sources.value.filter(entry => entry.id !== id),
      {id, getVideo, resume}
    ]

    return () => {
      sources.value = sources.value.filter(entry => entry.id !== id)
    }
  }

  function findSource(video) {
    if (!video) {
      return null
    }

    // Bevorzugt der Player, der den Mini geöffnet hat – auch wenn mehrere
    // Player dasselbe Video zeigen.
    const origin = sources.value.find(entry => entry.id === originId.value)

    if (origin && isSameVideo(origin.getVideo?.(), video)) {
      return origin
    }

    return sources.value.find(entry =>
      isSameVideo(entry.getVideo?.(), video)
    ) ?? null
  }

  /** Gibt es für das laufende Mini-Video einen Player zum Zurückspringen? */
  const canReturnToSource = computed(
    () => Boolean(findSource(activeVideo.value))
  )

  /** Kein Player mehr da, aber die Ursprungsseite ist bekannt (Routenwechsel). */
  const canReturnToOrigin = computed(
    () => !canReturnToSource.value && Boolean(originPath.value)
  )

  /**
   * Einheitlicher Rückweg (Kopf-Pfeil, Overlay-Button, Esc): erst an den
   * gemounteten Player, sonst zurück zur Ursprungsseite navigieren und den
   * Zustand dort übernehmen. Gibt die Ziel-Route zurück, wenn navigiert
   * werden muss; sonst `null`.
   */
  function returnFromMini(state = null) {
    const video = activeVideo.value

    if (!video) {
      return null
    }

    const payload = state ?? readMiniPlayerState() ?? {
      currentTime: startTime.value,
      playing: autoplay.value
    }
    const target = findSource(video)

    if (target?.resume) {
      closeMiniPlayer()
      target.resume(payload)
      return null
    }

    const path = originPath.value

    closeMiniPlayer()

    if (path) {
      pendingReturn.value = {
        video,
        currentTime: Number(payload.currentTime) || 0,
        playing: payload.playing !== false
      }
      return path
    }

    handOffToStage(video, payload)

    return null
  }

  /** Zustand der Rückkehr in die Ursprungsseite abholen (einmalig). */
  function consumePendingReturn() {
    const payload = pendingReturn.value

    pendingReturn.value = null
    return payload
  }

  /**
   * Mini schließen und die Wiedergabe an den Ursprungs-Player zurückgeben.
   * Erst schließen (Mini pausiert/verschwindet), dann dort fortsetzen – so
   * läuft nie kurz doppelter Ton. Ohne Quelle: Übergabe an die Stage
   * (`handoff`, z. B. Music-Page).
   */
  function exitMiniToSource(state = null) {
    const video = activeVideo.value
    const payload = state ?? readMiniPlayerState() ?? {
      currentTime: startTime.value,
      playing: autoplay.value
    }
    const target = findSource(video)

    closeMiniPlayer()

    if (target?.resume) {
      target.resume(payload)
      return true
    }

    if (video) {
      handOffToStage(video, payload)
    }

    return false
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

  /**
   * Mini schließen und die Wiedergabe ganz beenden: alle Ursprungs-Player
   * desselben Videos werden gestoppt/zurückgesetzt, damit der Mini nach
   * Seitenwechsel nicht wieder auftaucht (im Gegensatz zu `closeMiniPlayer`
   * für Rückkehr/Übergabe, das den Ursprung weiterlaufen lässt).
   */
  function dismissMiniPlayer() {
    const video = activeVideo.value

    if (video) {
      const matching = sources.value.filter(entry =>
        isSameVideo(entry.getVideo?.(), video)
      )

      for (const entry of matching) {
        entry.close?.()
      }
    }

    pendingReturn.value = null
    handoff.value = null
    closeMiniPlayer()
  }

  function clearHandoff() {
    handoff.value = null
  }

  return {
    isOpen,
    activeVideo,
    autoplay,
    startTime,
    playbackRate,
    source,
    handoff,
    originPath,
    pendingReturn,
    canReturnToSource,
    canReturnToOrigin,
    openMiniPlayer,
    closeMiniPlayer,
    dismissMiniPlayer,
    readMiniPlayerState,
    registerMiniPlayerState,
    exitMiniToSource,
    returnFromMini,
    consumePendingReturn,
    registerMiniSource,
    handOffToStage,
    clearHandoff
  }
}
