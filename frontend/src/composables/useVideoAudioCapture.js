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
const captureLiveFallback = ref(false)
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
let liveOverdriveApplied = -1
let externalMuteApplied = false
let muteSyncControls = null
let detachGestureResume = null
let outputWindow = null
let liveOutputCapable = false
let reverbIrTimer = null
let reverbIrKey = ''
let captureToggleHandler = null
let captureKeyForwarder = null
const liveParamTargets = new Map()

export function isVideoAudioCaptureSupported() {
  return typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getDisplayMedia)
}

export function registerVideoCaptureToggleHandler(handler) {
  captureToggleHandler = typeof handler === 'function' ? handler : null
}

export function requestVideoCaptureToggle(enabled) {
  if (!captureToggleHandler) {
    return Promise.resolve(false)
  }

  return Promise.resolve(captureToggleHandler(enabled === true))
}

export function registerVideoCaptureKeyForwarder(handler) {
  captureKeyForwarder = typeof handler === 'function' ? handler : null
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

function openLiveOutputWindow() {
  if (outputWindow && !outputWindow.closed) {
    window.focus?.()
    return outputWindow
  }

  let win

  try {
    win = window.open(
      '',
      'hgc_live_audio_output',
      'popup=yes,width=300,height=120,left=60,top=60'
    )
  } catch {
    return null
  }

  if (!win) {
    return null
  }

  outputWindow = win

  try {
    win.document.title = 'HGC Live-Audio'
    win.document.body.innerHTML = [
      '<div style="box-sizing:border-box;height:100vh;padding:12px;',
      'background:#141218;color:#eee;font:600 13px system-ui,sans-serif">',
      'HGC Live-Audio',
      '<div style="margin-top:4px;font-weight:400;font-size:11px;opacity:.72">',
      'Fenster offen lassen – Audio-Ausgabe für Live-Modus/Surfer.',
      '</div></div>'
    ].join('')
  } catch {
    // about:blank sollte beschreibbar sein; Fenster bleibt sonst leer.
  }

  // Tastatur-Fallback: Falls das Popup den Fokus behält, Surfer-Keybinds
  // (W/S/A/D, Space, R, F …) an das HGC-Fenster weiterreichen.
  try {
    const forwardKey = event => {
      const payload = {
        key: event.key,
        code: event.code,
        ctrlKey: event.ctrlKey,
        shiftKey: event.shiftKey,
        altKey: event.altKey,
        metaKey: event.metaKey,
        repeat: event.repeat
      }

      // Direkter Weg in den Surfer-Key-Handler des Hauptfensters (zuverlässiger
      // als synthetische Events, auch wenn das Popup den Fokus hält).
      if (captureKeyForwarder?.(event.type, payload)) {
        event.preventDefault()
        return
      }

      try {
        const clone = new KeyboardEvent(event.type, {
          ...payload,
          bubbles: true,
          cancelable: true
        })

        window.dispatchEvent(clone)

        if (clone.defaultPrevented) {
          event.preventDefault()
        }
      } catch {
        // Event nicht klonbar (z. B. IME); ignorieren.
      }
    }

    win.addEventListener('keydown', forwardKey)
    win.addEventListener('keyup', forwardKey)
  } catch {
    // Popup-Fenster nicht zugänglich; Keybinds funktionieren im HGC-Fenster.
  }

  // Fokus zurück auf den Player, damit Surfer-Keybinds direkt weitergehen.
  window.focus?.()
  return win
}

function closeLiveOutputWindow() {
  if (outputWindow && !outputWindow.closed) {
    try {
      outputWindow.close()
    } catch {
      // Fenster bereits geschlossen/blockiert.
    }
  }

  outputWindow = null
}

function applyCaptureOutputModeToControls() {
  if (!linkedControls) {
    return
  }

  // Kein Quell-Mute mehr: suppressLocalAudioPlayback übernimmt die lokale
  // Stummschaltung, der Capture-Ausgang (Popup-Fenster) spielt das Audio.
  linkedControls.setOutputMuted?.(false)
  linkedControls.setCaptureOutputActive?.(liveOutputCapable)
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
  liveOverdriveApplied = -1
  liveParamTargets.clear()
  liveOutputCapable = false

  if (reverbIrTimer !== null) {
    clearTimeout(reverbIrTimer)
    reverbIrTimer = null
  }

  reverbIrKey = ''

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
  closeLiveOutputWindow()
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
  // Vor dem Entfernen der Bridge Originalvideo/Volume wieder freigeben.
  const controls = linkedControls
  externalMuteApplied = false
  muteSyncControls = controls
  controls?.setOutputMuted?.(false)
  controls?.setCaptureOutputActive?.(false)

  cleanupNodes()
  isCapturing.value = false
  isStarting.value = false
  captureLiveFallback.value = false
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

  if (linkedControls) {
    muteSyncControls = linkedControls
    applyCaptureOutputModeToControls()
  }
}

export function updateLinkedPlaybackState(state = {}) {
  if (outputWindow && outputWindow.closed) {
    stopVideoAudioCapture()
    return
  }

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

function createCaptureReverbImpulse(context, room, decay, damping) {
  const sampleRate = context.sampleRate || 48000
  const roomNorm = Math.min(1, Math.max(0, Number(room) / 100))
  const decaySeconds = Math.min(12, Math.max(0.2, Number(decay) || 2.5))
  const dampingNorm = Math.min(1, Math.max(0, Number(damping) / 100))
  const duration = Math.min(
    18,
    Math.max(0.25, decaySeconds * (0.45 + roomNorm * 1.55))
  )
  const length = Math.max(1, Math.floor(sampleRate * duration))
  const buffer = context.createBuffer(2, length, sampleRate)
  const smoothing = Math.min(0.97, 0.12 + dampingNorm * 0.85)
  const earlySpan = duration * (0.35 + roomNorm * 1.3)
  const earlyTaps = [0.013, 0.029, 0.047, 0.071]

  for (let channel = 0; channel < 2; channel++) {
    const data = buffer.getChannelData(channel)
    let filtered = 0

    for (let i = 0; i < length; i++) {
      const t = i / length
      const envelope = (
        Math.pow(1 - t, 1.6 + roomNorm * 1.8) *
        Math.exp(-t * 1.8)
      )
      const noise = Math.random() * 2 - 1

      filtered = filtered * smoothing + noise * (1 - smoothing)
      data[i] = filtered * envelope
    }

    for (let index = 0; index < earlyTaps.length; index++) {
      const delay = earlySpan * earlyTaps[index] * (1 + channel * 0.11)
      const position = Math.min(
        length - 1,
        Math.max(0, Math.floor(delay * sampleRate))
      )

      data[position] += (
        (index % 2 === 0 ? 1 : -1) *
        (0.55 / (index + 1))
      )
    }
  }

  return buffer
}

function scheduleCaptureReverbImpulse(context, graph, room, decay, damping) {
  if (!context || !graph) {
    return
  }

  const roomNorm = Math.round(Number(room) || 50)
  const decayNorm = Math.round((Number(decay) || 2.5) * 10) / 10
  const dampingNorm = Math.round(Number(damping) || 50)
  const key = `${roomNorm}|${decayNorm}|${dampingNorm}`

  if (key === reverbIrKey && graph.reverbConvolver.buffer) {
    return
  }

  if (reverbIrTimer !== null) {
    clearTimeout(reverbIrTimer)
  }

  reverbIrTimer = setTimeout(() => {
    reverbIrTimer = null

    if (liveGraph !== graph || audioContext !== context) {
      return
    }

    try {
      graph.reverbConvolver.buffer = createCaptureReverbImpulse(
        context,
        roomNorm,
        decayNorm,
        dampingNorm
      )
      reverbIrKey = key
    } catch {
      graph.reverbConvolver.buffer = null
    }
  }, 140)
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
  const reverbSendGain = context.createGain()
  const reverbBand = context.createBiquadFilter()
  const reverbPreDelay = context.createDelay(1.5)
  const reverbConvolver = context.createConvolver()
  const reverbDamping = context.createBiquadFilter()
  const reverbReturnGain = context.createGain()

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

  reverbSendGain.gain.value = 0
  reverbBand.type = 'bandpass'
  reverbBand.frequency.value = 1000
  reverbBand.Q.value = 2
  reverbBand.gain.value = 0
  reverbPreDelay.delayTime.value = 0.04
  reverbConvolver.normalize = true
  reverbDamping.type = 'lowpass'
  reverbDamping.frequency.value = 6000
  reverbDamping.Q.value = 0.7
  reverbReturnGain.gain.value = 0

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
    masterGain,
    reverbSendGain,
    reverbBand,
    reverbPreDelay,
    reverbConvolver,
    reverbDamping,
    reverbReturnGain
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

  live.outputGain.connect(live.reverbSendGain)
  live.reverbSendGain.connect(live.reverbBand)
  live.reverbBand.connect(live.reverbPreDelay)
  live.reverbPreDelay.connect(live.reverbConvolver)
  live.reverbConvolver.connect(live.reverbDamping)
  live.reverbDamping.connect(live.reverbReturnGain)
  live.reverbReturnGain.connect(live.mixBus)

  live.mixBus.connect(live.masterGain)
  live.masterGain.connect(context.destination)

  liveParamTargets.clear()
  liveOverdriveApplied = -1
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
  // Mit Popup-Ausgabe immer hörbar (inaktiv = Dry-Pfad, aktiv = Wet-Pfad);
  // ohne Popup bleibt der Capture-Ausgang stumm (Visualizer-only).
  const target = liveOutputCapable ? volume : 0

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

  // Liveschaltung nur mit verifizierter Popup-Ausgabe + Tab-Suppression;
  // sonst strikt visuell (kein Feedback, Originalton unverändert).
  const active = params.active === true && liveOutputCapable
  setExternalMute(false)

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

  if (liveGraph.reverbSendGain && liveGraph.reverbConvolver) {
    const reverbOn = active && params.reverbMode === true
    const mixScale = reverbOn
      ? clampNumber(params.reverbMix, 0, 100, 30) / 100
      : 0
    const bandOnly = params.reverbBandOnly !== false
    const desiredBandType = bandOnly ? 'bandpass' : 'peaking'

    if (liveGraph.reverbBand.type !== desiredBandType) {
      liveGraph.reverbBand.type = desiredBandType
    }

    const delayMs = active
      ? clampNumber(params.reverbDelayMs, 0, 1500, 40)
      : 40
    const dampingNorm = active
      ? clampNumber(params.reverbDamping, 0, 100, 50) / 100
      : 50 / 100
    const bandFreq = active
      ? clampNumber(params.reverbBandFreq, 40, 16000, 1000)
      : 1000
    const bandQ = active
      ? clampNumber(params.reverbBandQ, 0.7, 6, 2)
      : 0.7

    setLiveParam(
      liveGraph.reverbPreDelay.delayTime,
      'reverbDelay',
      delayMs / 1000,
      audioTime,
      0.05,
      0.001
    )
    setLiveParam(
      liveGraph.reverbBand.frequency,
      'reverbBandFreq',
      bandOnly ? bandFreq : 1000,
      audioTime,
      0.04,
      0.5
    )
    setLiveParam(
      liveGraph.reverbBand.Q,
      'reverbBandQ',
      bandOnly ? bandQ : 0.7,
      audioTime,
      0.05,
      0.01
    )
    setLiveParam(
      liveGraph.reverbBand.gain,
      'reverbBandGain',
      0,
      audioTime,
      0.05,
      0.01
    )
    setLiveParam(
      liveGraph.reverbDamping.frequency,
      'reverbDampingFreq',
      20000 * Math.pow(0.045, dampingNorm),
      audioTime,
      0.05,
      10
    )
    setLiveParam(
      liveGraph.reverbSendGain.gain,
      'reverbSend',
      reverbOn ? 1 : 0,
      audioTime,
      0.03,
      0.001
    )
    setLiveParam(
      liveGraph.reverbReturnGain.gain,
      'reverbReturn',
      reverbOn ? mixScale : 0,
      audioTime,
      0.04,
      0.001
    )

    if (reverbOn) {
      scheduleCaptureReverbImpulse(
        audioContext,
        liveGraph,
        params.reverbRoom,
        params.reverbDecay,
        params.reverbDamping
      )
    }
  }

  applyCaptureMasterGain()
}

export async function startVideoAudioCapture({
  video,
  title = '',
  liveOutput = false
} = {}) {
  if (isStarting.value) {
    return false
  }

  // Alte Freigabe synchron schließen, bevor die neue User-Geste läuft.
  if (isCapturing.value || mediaStream || audioContext) {
    forceOutputMuteState(false)
    linkedControls?.setCaptureOutputActive?.(false)
    cleanupNodes()
    isCapturing.value = false
  }

  captureError.value = ''
  captureLiveFallback.value = false
  liveOutputCapable = false

  if (!isVideoAudioCaptureSupported()) {
    captureError.value = 'unavailable'
    return false
  }

  const MainAudioContextCtor =
    window.AudioContext || window.webkitAudioContext

  if (!MainAudioContextCtor) {
    captureError.value = 'unsupported'
    return false
  }

  isStarting.value = true

  const liveOutputRequested = liveOutput === true
  let liveOutputPrepared = false
  let context = null

  // Live-Ausgabe (C-28/C-29): Capture-Audio wird in einem eigenen kleinen
  // Popup-Fenster ausgegeben, damit es nicht vom Tab-Capture wieder
  // eingespeist wird (kein Feedback/Echo). Das AudioContext wird VOR dem
  // await (Permission-Picker) im User-Gesture angelegt.
  if (liveOutputRequested) {
    const win = openLiveOutputWindow()

    if (win) {
      try {
        const PopupAudioContextCtor =
          win.AudioContext || win.webkitAudioContext

        if (PopupAudioContextCtor) {
          context = new PopupAudioContextCtor()
          liveOutputPrepared = true
        }
      } catch {
        context = null
        liveOutputPrepared = false
      }

      if (!liveOutputPrepared) {
        closeLiveOutputWindow()
      }
    }
  }

  if (!context) {
    try {
      context = new MainAudioContextCtor()
    } catch {
      isStarting.value = false
      captureError.value = 'failed'
      return false
    }
  }

  context.resume?.().catch(() => {})

  let stream

  try {
    // getDisplayMedia verlangt Video; die Bildspur wird sofort wieder
    // gestoppt, behalten wird nur die Audiospur (Tab-/Systemton). Für die
    // Live-Ausgabe wird der lokale Tab-Ton unterdrückt (weiter im Capture)
    // und der HGC-Tab als aktuelle Tab-Auswahl bevorzugt.
    const displayOptions = liveOutputPrepared
      ? {
        video: true,
        audio: {suppressLocalAudioPlayback: true},
        preferCurrentTab: true
      }
      : {video: true, audio: true}

    stream = await navigator.mediaDevices.getDisplayMedia(displayOptions)
  } catch (error) {
    isStarting.value = false
    context?.close?.().catch?.(() => {})
    closeLiveOutputWindow()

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
    closeLiveOutputWindow()
    isStarting.value = false
    captureError.value = 'no-audio'
    return false
  }

  let liveOutputVerified = false

  if (liveOutputPrepared) {
    const videoSettings = (
      stream.getVideoTracks()[0]?.getSettings?.() || {}
    )
    const audioSettings = audioTracks[0]?.getSettings?.() || {}
    const supportedConstraints =
      navigator.mediaDevices?.getSupportedConstraints?.() || {}
    const suppressSupported =
      supportedConstraints.suppressLocalAudioPlayback === true
    const suppressReported =
      audioSettings.suppressLocalAudioPlayback === true
    // Manche Chrome-Builds unterdrücken den lokalen Ton korrekt, melden das
    // Flag aber nicht (undefined) in getSettings(); bei unterstützter
    // Constraint gilt der Tab-Capture daher als verifiziert.
    const suppressApplied = suppressReported || (
      suppressSupported &&
      audioSettings.suppressLocalAudioPlayback === undefined
    )

    liveOutputVerified = (
      videoSettings.displaySurface === 'browser' &&
      suppressApplied
    )

    if (!liveOutputVerified) {
      // Kein Tab-Capture oder lokale Wiedergabe nicht unterdrückt: Popup-
      // Kontext schließen und im Hauptfenster nur den Visualizer betreiben
      // (Originalton bleibt normal hörbar, kein Doppelton/Feedback).
      try {
        context.close?.()
      } catch {
        // Kontext bereits geschlossen.
      }
      closeLiveOutputWindow()
      liveOutputPrepared = false

      try {
        context = new MainAudioContextCtor()
        context.resume?.().catch(() => {})
      } catch {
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
      }
    }
  }

  liveOutputCapable = liveOutputPrepared && liveOutputVerified

  if (liveOutputRequested && !liveOutputCapable) {
    captureLiveFallback.value = true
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

    if (liveOutputCapable) {
      applyCaptureMasterGain()
      applyCaptureOutputModeToControls()
    }

    return true
  } catch {
    cleanupNodes()
    context?.close?.().catch?.(() => {})
    closeLiveOutputWindow()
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
    captureLiveFallback,
    captureKey,
    captureTitle,
    isLiveOutputCapable: () => liveOutputCapable && isCapturing.value,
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
