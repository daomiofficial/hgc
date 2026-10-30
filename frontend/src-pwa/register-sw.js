import { register } from 'register-service-worker'

import {
  PWA_ACTIVATE_EVENT,
  PWA_CHECK_EVENT,
  PWA_CHECK_RESULT_EVENT,
  PWA_UPDATE_AVAILABLE_EVENT
} from '../src/services/pwaUpdate'

// Ruhezeit zwischen automatischen Prüfungen, solange die App offen
// bleibt. Browser drosseln Timer im Hintergrund – die Prüfung bei
// Sichtbarkeit/online deckt genau diesen Fall zusätzlich ab.
const UPDATE_INTERVAL_MS = 15 * 60 * 1000

// Nach registration.update() kurz warten: der neue Worker wechselt
// erst nach dem Installieren in den "installed"-Zustand.
const UPDATE_SETTLE_MS = 1500

// Kurzer Moment zwischen Banner-Klick und Reload. Mit skipWaiting
// ist der neue Worker bereits aktiv; der Reload wird dann sicher
// von ihm bedient.
const RELOAD_DELAY_MS = 250

let registration = null
let wired = false
let checking = false

// Wurde in DIESEM Seitenleben ein neues Update gefunden? Bleibt bis
// zum Reload true – so meldet auch eine spätere manuelle Prüfung
// weiterhin "neue Version verfügbar" (die Seite ist ja noch alt).
let updateDetected = false

function emit(name, detail = null) {
  window.dispatchEvent(new CustomEvent(name, {detail}))
}

/**
 * Merkt sich die Registration.
 *
 * @param {ServiceWorkerRegistration} next
 */
function setRegistration(next) {
  if (next) {
    registration = next
  }
}

/**
 * Meldet der UI, dass eine neue Version bereitliegt (Banner).
 *
 * @param {ServiceWorkerRegistration} reg
 */
function announceUpdate(reg = registration) {
  emit(PWA_UPDATE_AVAILABLE_EVENT, {registration: reg})
}

/**
 * Prüft aktiv auf eine neue Version.
 *
 * @param {{manual?: boolean}} [options] manual = Ergebnis für die
 *   Statusmeldung in den Settings melden.
 */
async function checkForUpdate({manual = false} = {}) {
  if (checking) {
    if (manual) {
      emit(PWA_CHECK_RESULT_EVENT, {status: 'checking'})
    }
    return
  }

  if (!registration) {
    if (manual) {
      emit(PWA_CHECK_RESULT_EVENT, {status: 'unavailable'})
    }
    return
  }

  checking = true

  if (manual) {
    emit(PWA_CHECK_RESULT_EVENT, {status: 'checking'})
  }

  try {
    // Ein bereits gefundenes Update bleibt gemeldet, bis die Seite
    // neu geladen wurde.
    if (updateDetected) {
      if (manual) {
        announceUpdate(registration)
        emit(PWA_CHECK_RESULT_EVENT, {status: 'available'})
      }
      return
    }

    // Läuft bereits eine Installation, würde update() mit
    // InvalidStateError abbrechen – stattdessen als "lädt" melden.
    if (registration.installing) {
      if (manual) {
        emit(PWA_CHECK_RESULT_EVENT, {status: 'downloading'})
      }
      return
    }

    await registration.update()

    // update() startet die Installation asynchron. Kurz warten,
    // damit der updated-Hook den neuen Worker melden kann.
    await new Promise(resolve => setTimeout(resolve, UPDATE_SETTLE_MS))

    if (updateDetected || registration.waiting) {
      if (manual) {
        announceUpdate(registration)
        emit(PWA_CHECK_RESULT_EVENT, {status: 'available'})
      }
      return
    }

    if (registration.installing) {
      // Update gefunden, wird aber noch heruntergeladen.
      if (manual) {
        emit(PWA_CHECK_RESULT_EVENT, {status: 'downloading'})
      }
      return
    }

    if (manual) {
      emit(PWA_CHECK_RESULT_EVENT, {status: 'current'})
    }
  } catch (error) {
    console.warn('[PWA] Update-Prüfung fehlgeschlagen:', error)

    if (manual) {
      emit(PWA_CHECK_RESULT_EVENT, {status: 'error', error})
    }
  } finally {
    checking = false
  }
}

/**
 * Lädt nach der Bestätigung neu. Mit skipWaiting ist der neue
 * Worker bereits aktiv; der kurze Delay deckt den letzten
 * Zustandswechsel ab. Der alte Tab bleibt bis dahin auf seinem
 * alten Cache (kein Chunk-Mismatch).
 */
function activateUpdate() {
  if (!registration) {
    window.location.reload()
    return
  }

  // Fallback für Browser, die den Worker trotz skipWaiting warten
  // lassen (z.B. sehr alte Engines).
  if (registration.waiting) {
    registration.waiting.postMessage({type: 'SKIP_WAITING'})
  }

  window.setTimeout(() => {
    window.location.reload()
  }, RELOAD_DELAY_MS)
}

/**
 * Hängt die Update-Netze genau einmal an.
 */
function wireUpdateChecks() {
  if (wired || typeof window === 'undefined') {
    return
  }

  wired = true

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      void checkForUpdate()
    }
  })

  window.addEventListener('online', () => {
    void checkForUpdate()
  })

  window.addEventListener(PWA_CHECK_EVENT, () => {
    void checkForUpdate({manual: true})
  })

  window.addEventListener(PWA_ACTIVATE_EVENT, activateUpdate)

  setInterval(() => {
    void checkForUpdate()
  }, UPDATE_INTERVAL_MS)
}

register(import.meta.env.QUASAR_SERVICE_WORKER_FILE, {
  // Der Worker-Code selbst darf nie aus dem HTTP-Cache kommen –
  // sonst merkt der Browser einen Deploy erst viel später.
  registrationOptions: {updateViaCache: 'none'},

  registered (reg) {
    setRegistration(reg)
    wireUpdateChecks()
    void checkForUpdate()
  },

  ready (reg) {
    setRegistration(reg)

    // Sicherheitsnetz: Falls doch ein Worker wartet (ältere Engine),
    // sofort melden.
    if (reg?.waiting) {
      updateDetected = true
      announceUpdate(reg)
    }
  },

  updatefound (reg) {
    setRegistration(reg)
  },

  updated (reg) {
    setRegistration(reg)
    updateDetected = true
    announceUpdate(reg)
  },

  error (error) {
    console.warn('[PWA] Service Worker:', error)
  }
})
