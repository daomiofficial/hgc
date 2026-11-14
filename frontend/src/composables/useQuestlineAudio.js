/**
 * -------------------------------------------------------------------------
 * Questline-Audio (Phase 1)
 *
 * Kleiner, unabhängiger Audio-Layer für Narrator-Sounds:
 * - Next-Sound: kurzer Sound beim Wechsel zum nächsten Text
 * - Intro-Sound: startet beim Öffnen einer Questline, optional als Loop
 * - Preview: Anspielen im Editor/den Sound-Einstellungen
 *
 * Bewusst NICHT der Musik-Player (`useMusicPlayer`): Quest-Sounds sollen
 * die normale Musikbibliothek nicht ersetzen oder stoppen. Später kann
 * eine Ducking-/Music-Mapping-Schicht (Phase 2) dazukommen.
 *
 * Fehlende Dateien, Browser-Autoplay-Sperren und 404s dürfen die App
 * nicht stören – Play-Fehler werden abgefangen.
 * -------------------------------------------------------------------------
 */

import {ref} from 'vue'

import {
  DEFAULT_QUESTLINE_SOUND_VOLUME,
  normalizeQuestlineSoundUrl
} from '@/data/questlines/questlineSounds'

let nextAudio = null
let nextSrc = ''

let introAudio = null
let introSrc = ''
let introLoop = false
let introVolume = DEFAULT_QUESTLINE_SOUND_VOLUME

let previewAudio = null
let previewSrc = ''

let pendingIntroRetry = null

/**
 * true, wenn der Intro-Sound vom Browser (Autoplay-Policy) blockiert
 * wurde. Die Narrator-UI zeigt dann einen „Ton starten“-Button.
 */
export const questlineIntroBlocked = ref(false)

function clampVolume(value) {
  const volume = Number(value)

  if (!Number.isFinite(volume)) {
    return DEFAULT_QUESTLINE_SOUND_VOLUME
  }

  return Math.min(1, Math.max(0, volume))
}

function createAudio(preload = 'auto') {
  if (typeof Audio === 'undefined') {
    return null
  }

  const audio = new Audio()
  audio.preload = preload

  return audio
}

function safePlay(audio, onBlocked = null, onStarted = null) {
  const promise = audio.play()

  if (promise?.then) {
    promise
      .then(() => {
        onStarted?.()
      })
      .catch(() => {
        onBlocked?.()
      })
  }
}

function seekToStart(audio) {
  try {
    audio.currentTime = 0
  } catch {
    // Manche Browser werfen vor dem Laden – dann startet der Sound
    // trotzdem beim nächsten play().
  }
}

function getNextAudio() {
  if (!nextAudio) {
    nextAudio = createAudio()
  }

  return nextAudio
}

function getIntroAudio() {
  if (!introAudio) {
    introAudio = createAudio()
  }

  return introAudio
}

function getPreviewAudio() {
  if (!previewAudio) {
    previewAudio = createAudio()
  }

  return previewAudio
}

function removePendingIntroRetry() {
  if (typeof window === 'undefined' || !pendingIntroRetry) {
    pendingIntroRetry = null

    return
  }

  window.removeEventListener('pointerdown', pendingIntroRetry)
  window.removeEventListener('keydown', pendingIntroRetry)
  pendingIntroRetry = null
}

/**
 * Autoplay-Sperre (z. B. beim App-Open-Trigger): Beim ersten
 * Nutzer-Input wird der Intro-Sound einmalig nachgeholt.
 */
function queueIntroRetry(src, loop, volume) {
  if (typeof window === 'undefined') {
    return
  }

  removePendingIntroRetry()

  const retry = () => {
    removePendingIntroRetry()

    const audio = introAudio

    if (!audio || introSrc !== src) {
      return
    }

    audio.loop = loop
    audio.volume = clampVolume(volume)
    seekToStart(audio)

    safePlay(
      audio,
      () => {
        questlineIntroBlocked.value = true
        queueIntroRetry(src, loop, volume)
      },
      () => {
        questlineIntroBlocked.value = false
      }
    )
  }

  pendingIntroRetry = retry

  window.addEventListener('pointerdown', retry, {once: true})
  window.addEventListener('keydown', retry, {once: true})
}

// region NEXT SOUND

/**
 * Lädt den Next-Sound vor, damit der erste Klick nicht auf das Netz wartet.
 */
export function preloadNextSound(url) {
  const src = normalizeQuestlineSoundUrl(url)

  if (!src) {
    return
  }

  const audio = getNextAudio()

  if (!audio || nextSrc === src) {
    return
  }

  nextSrc = src
  audio.src = src
  audio.load?.()
}

export function playNextSound(url, volume) {
  const src = normalizeQuestlineSoundUrl(url)

  if (!src) {
    return
  }

  const audio = getNextAudio()

  if (!audio) {
    return
  }

  if (nextSrc !== src) {
    nextSrc = src
    audio.src = src
    audio.load?.()
  }

  audio.volume = clampVolume(volume)
  seekToStart(audio)
  safePlay(audio)
}

// endregion NEXT SOUND


// region INTRO SOUND

export function playIntroSound(url, {loop = false, volume} = {}) {
  const src = normalizeQuestlineSoundUrl(url)

  if (!src) {
    stopIntroSound()

    return
  }

  const audio = getIntroAudio()

  if (!audio) {
    return
  }

  removePendingIntroRetry()

  // Direkt nach einem Nutzer-Klick (Start-Button) bereits gestartet →
  // der nachgelagerte Watcher darf den Sound nicht neu starten.
  if (introSrc === src && !audio.paused) {
    introLoop = Boolean(loop)
    introVolume = clampVolume(volume)
    audio.loop = introLoop
    audio.volume = introVolume
    questlineIntroBlocked.value = false

    return
  }

  if (introSrc !== src) {
    introSrc = src
    audio.src = src
    audio.load?.()
  }

  introLoop = Boolean(loop)
  introVolume = clampVolume(volume)

  audio.loop = introLoop
  audio.volume = introVolume
  seekToStart(audio)

  safePlay(
    audio,
    () => {
      questlineIntroBlocked.value = true
      queueIntroRetry(src, introLoop, introVolume)
    },
    () => {
      questlineIntroBlocked.value = false
    }
  )
}

/**
 * Manueller Retry für den Fall, dass der Browser den Intro-Sound beim
 * App-Open ohne Geste blockiert hat. Wird vom „Ton starten“-Button
 * (oder dem ersten Pointerdown) aufgerufen.
 */
export function resumeIntroSound() {
  const audio = introAudio

  if (!audio || !introSrc) {
    return
  }

  removePendingIntroRetry()

  // Der globale Pointerdown-Retry kann bereits gestartet haben;
  // dann nicht erneut von vorne beginnen.
  if (!audio.paused) {
    questlineIntroBlocked.value = false

    return
  }

  audio.loop = introLoop
  audio.volume = clampVolume(introVolume)
  seekToStart(audio)

  safePlay(
    audio,
    () => {
      questlineIntroBlocked.value = true
      queueIntroRetry(introSrc, introLoop, introVolume)
    },
    () => {
      questlineIntroBlocked.value = false
    }
  )
}

export function stopIntroSound() {
  removePendingIntroRetry()
  questlineIntroBlocked.value = false

  if (!introAudio) {
    return
  }

  introAudio.pause()
  seekToStart(introAudio)
}

// endregion INTRO SOUND


// region PREVIEW

export function previewSound(url, volume) {
  const src = normalizeQuestlineSoundUrl(url)

  if (!src) {
    return
  }

  const audio = getPreviewAudio()

  if (!audio) {
    return
  }

  if (previewSrc !== src) {
    previewSrc = src
    audio.src = src
    audio.load?.()
  }

  audio.loop = false
  audio.volume = clampVolume(volume)
  seekToStart(audio)
  safePlay(audio)
}

export function stopPreviewSound() {
  if (!previewAudio) {
    return
  }

  previewAudio.pause()
  seekToStart(previewAudio)
}

// endregion PREVIEW


export function stopAllQuestlineAudio() {
  stopIntroSound()
  stopPreviewSound()

  if (nextAudio) {
    nextAudio.pause()
    seekToStart(nextAudio)
  }
}