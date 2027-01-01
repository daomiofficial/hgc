/**
 * Temporäre Audio-Capture für Online-/YouTube-Videos.
 *
 * Der Ton eines Cross-Origin-Videos (YouTube-IFrame) ist für Web Audio nicht
 * direkt erreichbar. Auf Klick (User-Geste) wird daher per `getDisplayMedia`
 * die Tab-/System-Audio-Freigabe des Browsers angefragt; nur die Audiospur
 * bleibt bestehen und wird in AnalyserNodes (für die Visualizer) gespeist.
 *
 * Für den Live-Mode (Konzept C-28) hängt zusätzlich ein hörbarer Pfad im
 * selben Graph: Dry-Pfad + Filterkette (Low/Mid/High-Shelf, Surfer-Peak,
 * Overdrive-WaveShaper, Limiter) → Wet-Pfad → Mix-Bus → Master-Gain
 * (`linkedVolume`) → Destination. Solange der Live-Effekt aktiv ist, wird das
 * Original-Video extern stummgeschaltet (`setOutputMuted`), damit kein
 * Doppelton entsteht; sonst bleibt der Capture-Ausgang stumm und das Video
 * spielt wie bisher direkt aus dem iframe.
 */

import {ref} from 'vue'

const isCapturing = ref(false)
const isStarting = ref(false)
const captureError = ref('')
const captureKey = ref('')
const captureTitle = ref('')

// Gekoppelter Wiedergabezustand des Video-Players (Quelle der Wahrheit bleibt
// der VideoPlayer/YouTube-Player; die Audio-Player-Leiste spiegelt ihn nur).
const linkedTime = ref(0)
const linkedDuration = ref(0)
const linkedPlaying = ref(false)
const linkedVolume = ref(0.5)

let linkedControls = null
let audioContext = null
let mediaStream = null
let sourceNode = null
let analyserNode = null
let leftAnalyserNode = null
let rightAnalyserNode = null
let analyserSinkGain = null
let activeTrack = null
let handleTrackEnded = null

// Live-Mode-Pfad im Capture-Graph (C-28).
let liveGraph = null
let liveActive = false
let liveOverdriveApplied = -1
let externalMuteApplied = false
let muteSyncControls = null
let detachGestureResume = null
const liveParamTargets = new Map()

export function isVideoAudioCaptureSupported() {
  return typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getDisplayMedia)
}

export function getVideoCaptureKey(video) {
  if (!video) {
    return ''
  }

  return String(
    video.id ??
    video.youtubeId ??
    video.localFilePath ??
    video.url ??
    ''
  )
}

function detachTrackListener() {
  if (activeTrack && handleTrackEnded) {
    activeTrack.removeEventListener('ended', handleTrackEnded)
  }

  activeTrack = null
  handleTrackEnded = null
}

function disconnectNode(node) {
  try {
    node?.disconnect?.()
  } catch {
    // Bereits getrennt.
  }
}

function cleanupNodes() {
  detachTrackListener()
  detachGestureResume?.()
  detachGestureResume = null

  const nodes = [
    sourceNode,
    analyserNode,
    leftAnalyserNode,
    rightAnalyserNode,
    analyserSinkGain
  ]

  if (liveGraph) {
    nodes.push(
      liveGraph.lowShelf,
      liveGraph.midPeak,
      liveGraph.highShelf,
      liveGraph.surferPeak,
      liveGraph.shaper,
      liveGraph.limiter,
      liveGraph.outputGain,
      liveGraph.dryGain,
      liveGraph.wetGain,
      liveGraph.mixBus,
      liveGraph.masterGain
    )
  }

  for (const node of nodes) {
    disconnectNode(node)
  }

  sourceNode = null
  analyserNode = null
  leftAnalyserNode = null
  rightAnalyserNode = null
  analyserSinkGain = null

  liveGraph = null
  liveActive = false
  liveOverdriveApplied = -1
  liveParamTargets.clear()

  if (mediaStream) {
    mediaStream.getTracks().forEach(track => {
      try {
        track.stop()
      } catch {
        // Track bereits beendet.
      }
    })
  }

  mediaStream = null

  if (audioContext) {
    try {
      audioContext.close?.()
    } catch {
      // Kontext bereits geschlossen.
    }
  }

  audioContext = null
}

function forceOutputMuteState(muted) {
  const controls = linkedControls
  const next = muted === true

  externalMuteApplied = next
  muteSyncControls = controls

  if (controls) {
    controls.setOutputMuted?.(next)
  }
}

function setExternalMute(muted) {
  const next = muted === true

  if (
    externalMuteApplied === next &&
    muteSyncControls === linkedControls
  ) {
    return
  }

  externalMuteApplied = next
  muteSyncControls = linkedControls
  linkedControls?.setOutputMuted?.(next)
}

export function stopVideoAudioCapture() {
  // Vor dem Entfernen der Bridge das Originalvideo wieder freigeben.
  const controls = linkedControls
  externalMuteApplied = false
  muteSyncControls = controls
  controls?.setOutputMuted?.(false)

  cleanupNodes()
  isCapturing.value = false
  isStarting.value = false
  captureKey.value = ''
  captureTitle.value = ''
  captureError.value = ''
  linkedTime.value = 0
  linkedDuration.value = 0
  linkedPlaying.value = false
  linkedVolume.value = 0.5
  linkedControls = null
  muteSyncControls = null
}

export function registerVideoAudioLinkControls(controls) {
  linkedControls = controls || null
  muteSyncControls = null

  // Falls der Live-Effekt schon vor der Bridge-Registrierung aktiv war.
  if (linkedControls) {
    muteSyncControls = linkedControls
    linkedControls.setOutputMuted?.(externalMuteApplied)
  }
}

export function updateLinkedPlaybackState(state = {}) {
  const time = Number(state.currentTime)
  const duration = Number(state.duration)
  const volume = Number(state.volume)

  linkedTime.value = Number.isFinite(time) && time >= 0 ? time : 0
  linkedDuration.value = Number.isFinite(duration) && duration > 0
    ? duration
    : 0
  linkedPlaying.value = Boolean(state.playing)

  if (Number.isFinite(volume)) {
    linkedVolume.value = Math.max(0, Math.min(1, volume))
    applyCaptureMasterGain()
  }

  if (audioContext?.state === 'suspended') {
    audioContext.resume?.().catch(() => {})
  }
}

export function setLinkedVolume(value) {
  const numeric = Number(value)

  if (!Number.isFinite(numeric)) {
    return
  }

  const next = Math.max(0, Math.min(1, numeric))

  linkedVolume.value = next
  applyCaptureMasterGain()
  linkedControls?.setVolume?.(next)
}

export function toggleLinkedMute() {
  linkedControls?.toggleMute?.()
}

export function toggleLinkedPlayback() {
  linkedControls?.togglePlayback?.()
}

export function seekLinkedPlayback(seconds) {
  const value = Math.max(0, Number(seconds) || 0)

  linkedTime.value = value
  linkedControls?.seek?.(value)
}

export async function resumeVideoAudioCapture() {
  if (!audioContext || audioContext.state === 'running') {
    return
  }

  try {
    await audioContext.resume()
  } catch {
    // Browser verweigert Resume ohne Geste.
  }
}

function attachGestureResume(context) {
  detachGestureResume?.()

  const resume = () => {
    if (context && context.state !== 'running') {
      context.resume?.().catch(() => {})
    }
  }
  const events = ['pointerdown', 'keydown', 'touchstart']

  events.forEach(name => window.addEventListener(name, resume, true))
  detachGestureResume = () => {
    events.forEach(name => window.removeEventListener(name, resume, true))
  }
  resume()
}

function createOverdriveCurve(amount) {
  const samples = 1024
  const curve = new Float32Array(samples)
  const normalized = Math.min(1, Math.max(0, Number(amount) || 0))

  for (let i = 0; i < samples; i++) {
    const x = (i / (samples - 1)) * 2 - 1

    if (normalized <= 0.001) {
      curve[i] = x
      continue
    }

    const drive = 1 + normalized * 18
    const shaped = Math.tanh(x * drive) / Math.tanh(drive)

    curve[i] = x * (1 - normalized) + shaped * normalized
  }

  return curve
}

function createCaptureLiveGraph(context) {
  if (
    !context?.createBiquadFilter ||
    !context.createGain ||
    !context.createDynamicsCompressor ||
    !context.createWaveShaper
  ) {
    return null
  }

  const lowShelf = context.createBiquadFilter()
  const midPeak = context.createBiquadFilter()
  const highShelf = context.createBiquadFilter()
  const surferPeak = context.createBiquadFilter()
  const shaper = context.createWaveShaper()
  const limiter = context.createDynamicsCompressor()
  const outputGain = context.createGain()
  const dryGain = context.createGain()
  const wetGain = context.createGain()
  const mixBus = context.createGain()
  const masterGain = context.createGain()

  lowShelf.type = 'lowshelf'
  lowShelf.frequency.value = 250
  lowShelf.gain.value = 0

  midPeak.type = 'peaking'
  midPeak.frequency.value = 1000
  midPeak.Q.value = 1
  midPeak.gain.value = 0

  highShelf.type = 'highshelf'
  highShelf.frequency.value = 4000
  highShelf.gain.value = 0

  surferPeak.type = 'peaking'
  surferPeak.frequency.value = 1000
  surferPeak.Q.value = 2
  surferPeak.gain.value = 0

  shaper.oversample = 'none'
  shaper.curve = createOverdriveCurve(0)

  limiter.threshold.value = -1
  limiter.knee.value = 0
  limiter.ratio.value = 20
  limiter.attack.value = 0.003
  limiter.release.value = 0.15

  outputGain.gain.value = 1
  dryGain.gain.value = 1
  wetGain.gain.value = 0
  mixBus.gain.value = 1
  masterGain.gain.value = 0

  return {
    lowShelf,
    midPeak,
    highShelf,
    surferPeak,
    shaper,
    limiter,
    outputGain,
    dryGain,
    wetGain,
    mixBus,
    masterGain
  }
}

function connectCaptureLiveGraph(context, source, live) {
  // Dry-Pfad (unbearbeitet) und Wet-Pfad (Filterkette) laufen über den
  // Mix-Bus; der Master-Gain regelt die Hörbarkeit des Capture-Ausgangs.
  source.connect(live.dryGain)
  live.dryGain.connect(live.mixBus)

  source.connect(live.lowShelf)
  live.lowShelf.connect(live.midPeak)
  live.midPeak.connect(live.highShelf)
  live.highShelf.connect(live.surferPeak)
  live.surferPeak.connect(live.shaper)
  live.shaper.connect(live.limiter)
  live.limiter.connect(live.outputGain)
  live.outputGain.connect(live.wetGain)
  live.wetGain.connect(live.mixBus)

  live.mixBus.connect(live.masterGain)
  live.masterGain.connect(context.destination)

  liveParamTargets.clear()
  liveOverdriveApplied = -1
  liveActive = false
  live.masterGain.gain.value = 0
}

function setLiveParam(
  param,
  key,
  value,
  audioTime,
  timeConstant = 0.035,
  epsilon = 0.001
) {
  if (!param) {
    return
  }

  const previous = liveParamTargets.get(key)

  if (previous !== undefined && Math.abs(previous - value) <= epsilon) {
    return
  }

  liveParamTargets.set(key, value)

  try {
    param.setTargetAtTime(value, audioTime, timeConstant)
  } catch {
    try {
      param.value = value
    } catch {
      // AudioParam nicht beschreibbar/Context bereits geschlossen.
    }
  }
}

function clampNumber(value, min, max, fallback) {
  const numeric = Number(value)

  if (!Number.isFinite(numeric)) {
    return fallback
  }

  return Math.min(max, Math.max(min, numeric))
}

function applyCaptureMasterGain() {
  if (!liveGraph || !audioContext) {
    return
  }

  const volume = clampNumber(linkedVolume.value, 0, 1, 0.5)
  const target = liveActive ? volume : 0

  setLiveParam(
    liveGraph.masterGain.gain,
    'master',
    target,
    audioContext.currentTime,
    0.025,
    0.001
  )
}

/**
 * Schiebt die Live-Mode-Parameter aus dem AudioPlayer in den Capture-Graph
 * (C-28). `active` koppelt Original-Mute, Dry/Wet-Crossfade und Master-Gain;
 * alle AudioParams werden per Rampe gesetzt (kein Klick).
 */
export function setVideoAudioCaptureLive(params = {}) {
  if (!liveGraph || !audioContext) {
    return
  }

  const active = params.active === true
  liveActive = active
  setExternalMute(active)

  const audioTime = audioContext.currentTime
  // Inaktiv: Filterkette und Pegel bleiben neutral, nur Bypass-Zustand.
  const lowDb = active ? clampNumber(params.lowDb, -12, 12, 0) : 0
  const midDb = active ? clampNumber(params.midDb, -12, 12, 0) : 0
  const highDb = active ? clampNumber(params.highDb, -12, 12, 0) : 0
  const surferDb = active ? clampNumber(params.surferDb, -12, 12, 0) : 0
  const surferFreq = active
    ? clampNumber(params.surferFreq, 40, 16000, 1000)
    : 1000
  const surferQ = active ? clampNumber(params.surferQ, 0.3, 12, 2) : 2
  const outputScale = active
    ? clampNumber(params.outputScale, 0.5, 1.5, 1)
    : 1
  const overdrive = active ? clampNumber(params.overdrive, 0, 1, 0) : 0
  const overdriveApplied = Math.round(overdrive * 100)

  if (liveOverdriveApplied !== overdriveApplied) {
    liveOverdriveApplied = overdriveApplied
    liveGraph.shaper.curve = createOverdriveCurve(overdrive)
    liveGraph.shaper.oversample = overdrive > 0.001 ? '2x' : 'none'
  }

  setLiveParam(
    liveGraph.outputGain.gain,
    'outputGain',
    outputScale,
    audioTime,
    0.035,
    0.001
  )
  setLiveParam(
    liveGraph.dryGain.gain,
    'dry',
    active ? 0 : 1,
    audioTime,
    0.025,
    0.001
  )
  setLiveParam(
    liveGraph.wetGain.gain,
    'wet',
    active ? 1 : 0,
    audioTime,
    0.025,
    0.001
  )
  setLiveParam(
    liveGraph.lowShelf.gain,
    'lowDb',
    lowDb,
    audioTime,
    0.04,
    0.01
  )
  setLiveParam(
    liveGraph.midPeak.gain,
    'midDb',
    midDb,
    audioTime,
    0.04,
    0.01
  )
  setLiveParam(
    liveGraph.highShelf.gain,
    'highDb',
    highDb,
    audioTime,
    0.04,
    0.01
  )
  setLiveParam(
    liveGraph.surferPeak.frequency,
    'surferFreq',
    surferFreq,
    audioTime,
    0.04,
    0.5
  )
  setLiveParam(
    liveGraph.surferPeak.Q,
    'surferQ',
    surferQ,
    audioTime,
    0.05,
    0.01
  )
  setLiveParam(
    liveGraph.surferPeak.gain,
    'surferDb',
    surferDb,
    audioTime,
    0.025,
    0.01
  )

  applyCaptureMasterGain()
}

export async function startVideoAudioCapture({video, title = ''} = {}) {
  if (isStarting.value) {
    return false
  }

  // Alte Freigabe synchron schließen, bevor die neue User-Geste läuft.
  if (isCapturing.value || mediaStream || audioContext) {
    forceOutputMuteState(false)
    cleanupNodes()
    isCapturing.value = false
  }

  captureError.value = ''

  if (!isVideoAudioCaptureSupported()) {
    captureError.value = 'unavailable'
    return false
  }

  const AudioContextCtor = window.AudioContext || window.webkitAudioContext

  if (!AudioContextCtor) {
    captureError.value = 'unsupported'
    return false
  }

  isStarting.value = true

  // AudioContext VOR dem await (Permission-Picker) im User-Gesture anlegen,
  // damit der Browser ihn nicht als suspended startet (sonst bleibt der
  // Capture-Analyser stumm und Spektrum/Surfer bewegen sich nicht).
  let context

  try {
    context = new AudioContextCtor()
    context.resume?.().catch(() => {})
  } catch {
    isStarting.value = false
    captureError.value = 'failed'
    return false
  }

  let stream

  try {
    // getDisplayMedia verlangt Video; die Bildspur wird sofort wieder
    // gestoppt, behalten wird nur die Audiospur (Tab-/Systemton).
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: true
    })
  } catch (error) {
    isStarting.value = false
    context?.close?.().catch?.(() => {})

    if (error?.name === 'NotAllowedError' || error?.name === 'AbortError') {
      captureError.value = 'denied'
    } else if (
      error?.name === 'NotSupportedError' ||
      error?.name === 'TypeError'
    ) {
      captureError.value = 'unavailable'
    } else {
      captureError.value = 'failed'
    }

    return false
  }

  stream.getVideoTracks().forEach(track => {
    try {
      track.stop()
    } catch {
      // Bereits beendet.
    }
  })

  const audioTracks = stream.getAudioTracks()

  if (!audioTracks.length) {
    stream.getTracks().forEach(track => {
      try {
        track.stop()
      } catch {
        // Bereits beendet.
      }
    })
    context.close?.().catch?.(() => {})
    isStarting.value = false
    captureError.value = 'no-audio'
    return false
  }

  try {
    resumeAudioContext(context)

    const source = context.createMediaStreamSource(stream)
    const analyser = context.createAnalyser()
    const leftAnalyser = context.createAnalyser()
    const rightAnalyser = context.createAnalyser()
    const splitter = context.createChannelSplitter(2)
    const sinkGain = context.createGain()

    for (const node of [analyser, leftAnalyser, rightAnalyser]) {
      node.fftSize = 1024
      node.smoothingTimeConstant = 0.8
    }

    // Null-Gain: die Analyser-Nodes bleiben im aktiven Graph, ohne selbst
    // hörbar zu werden (die Hörbarkeit regelt allein der Live-Master-Gain).
    sinkGain.gain.value = 0

    source.connect(analyser)
    analyser.connect(sinkGain)
    source.connect(splitter)
    splitter.connect(leftAnalyser, 0)
    splitter.connect(rightAnalyser, 1)
    leftAnalyser.connect(sinkGain)
    rightAnalyser.connect(sinkGain)
    sinkGain.connect(context.destination)

    const live = createCaptureLiveGraph(context)

    audioContext = context
    mediaStream = stream
    sourceNode = source
    analyserNode = analyser
    leftAnalyserNode = leftAnalyser
    rightAnalyserNode = rightAnalyser
    analyserSinkGain = sinkGain

    if (live) {
      connectCaptureLiveGraph(context, source, live)
      liveGraph = live
    }

    attachGestureResume(context)

    activeTrack = audioTracks[0]
    handleTrackEnded = () => stopVideoAudioCapture()
    activeTrack.addEventListener('ended', handleTrackEnded)

    captureKey.value = getVideoCaptureKey(video)
    captureTitle.value = String(title || video?.name || video?.title || '')
    isCapturing.value = true
    captureError.value = ''
    return true
  } catch {
    cleanupNodes()
    context?.close?.().catch?.(() => {})
    stream.getTracks().forEach(track => {
      try {
        track.stop()
      } catch {
        // Bereits beendet.
      }
    })
    isStarting.value = false
    captureError.value = 'failed'
    return false
  } finally {
    isStarting.value = false
  }
}

async function resumeAudioContext(context) {
  if (context.state === 'running') {
    return
  }

  try {
    await context.resume()
  } catch {
    // Falls Resume ohne Geste blockiert: Graph bleibt suspended, Toolbar
    // versucht es bei der nächsten Interaktion erneut.
  }
}

export function useVideoAudioCapture() {
  return {
    isCapturing,
    isStarting,
    captureError,
    captureKey,
    captureTitle,
    linkedTime,
    linkedDuration,
    linkedPlaying,
    linkedVolume,
    setLinkedVolume,
    toggleLinkedMute,
    toggleLinkedPlayback,
    seekLinkedPlayback,
    getAnalyser: () => analyserNode,
    getLeftAnalyser: () => leftAnalyserNode,
    getRightAnalyser: () => rightAnalyserNode,
    getAudioContext: () => audioContext,
    startCapture: startVideoAudioCapture,
    stopCapture: stopVideoAudioCapture,
    resumeCapture: resumeVideoAudioCapture,
    getVideoKey: getVideoCaptureKey,
    isSupported: isVideoAudioCaptureSupported
  }
}
