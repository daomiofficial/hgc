/**
 * Emoji-Picker-Loader
 *
 * `vue3-emoji-picker` bringt ~190 KB Emoji-Daten mit und liegt bewusst nicht
 * im Start-Bundle. Der erste Aufruf importiert das Modul; alle weiteren
 * nutzen dieselbe Promise (Modul-Cache). Zusätzlich kann der Import beim
 * App-Start in einer ruhigen Sekunde vorgeladen werden, damit das erste
 * Öffnen im Detail-Panel nicht mehrere Sekunden wartet.
 */

let pickerPromise = null
let idleScheduled = false

const PERF_KEY = '__hgcEmojiPerf'

function now () {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

export function emojiPerfStart () {
  return now()
}

/**
 * Schreibt eine Messung in `window.__hgcEmojiPerf` und loggt sie einmal.
 * Zweck: entscheiden, ob der Flaschenhals Laden/Parsen oder Rendern ist.
 */
export function emojiPerfRecord (name, start) {
  if (typeof window === 'undefined') {
    return
  }

  const ms = Math.round((now() - start) * 10) / 10
  const list = window[PERF_KEY] ?? []
  list.push({name, ms, at: Date.now()})
  window[PERF_KEY] = list

  if (typeof console !== 'undefined') {
    console.info(`[emoji-picker] ${name}: ${ms} ms`)
  }

  return ms
}

export function loadEmojiPicker() {
  if (!pickerPromise) {
    const start = now()

    pickerPromise = import('vue3-emoji-picker')
      .then(module => {
        emojiPerfRecord('chunk-load', start)
        return module
      })
      .catch(error => {
        // Fehlschlag nicht dauerhaft cachen: der nächste Aufruf versucht es neu.
        pickerPromise = null
        throw error
      })
  }

  return pickerPromise
}

/**
 * Lädt das Picker-Bundle sofort (z. B. beim Hover über den Button).
 * Fehler werden geschluckt – der Async-Component-Aufruf versucht es erneut.
 */
export function preloadEmojiPicker() {
  loadEmojiPicker().catch(() => {})
}

/**
 * Lädt den Picker beim App-Start, sobald der Browser Luft hat. Fällt auf
 * einen kurzen Timeout zurück, wo `requestIdleCallback` fehlt (z. B. Safari).
 */
export function preloadEmojiPickerOnIdle() {
  if (idleScheduled || typeof window === 'undefined') {
    return
  }

  idleScheduled = true

  if (typeof window.requestIdleCallback === 'function') {
    window.requestIdleCallback(
      () => preloadEmojiPicker(),
      {timeout: 4000}
    )

    return
  }

  window.setTimeout(() => preloadEmojiPicker(), 1500)
}
