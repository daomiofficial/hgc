/**
 * -------------------------------------------------------------------------
 * Website-Vollbild mit Header-Kopplung
 *
 * Zwei Wege führen ins Vollbild:
 * - Quasar `AppFullscreen` (Button) → `fullscreenchange` + `document.fullscreenElement`.
 * - F11 (Browser-Vollbild) → **kein** Fullscreen-API-Element und in den
 *   meisten Browsern auch kein `fullscreenchange`. Darum wird F11 über
 *   `keydown` erkannt und über Fenstermaße bestätigt.
 *
 * Verhalten (Nutzer-Einstellung hat Vorrang):
 * - Header war sichtbar → im Vollbild ausblenden, beim Verlassen wieder zeigen.
 * - Header war schon ausgeblendet → im Vollbild und danach ausgeblendet lassen.
 *
 * `hidHeader` und die Listener liegen bewusst **modulweit**: Layout-Header
 * und Music-Page zeigen beide einen Vollbild-Button und teilen den Zustand.
 * -------------------------------------------------------------------------
 */

import {AppFullscreen} from 'quasar'

import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'
import {useStoreConfig} from '@/stores/storeConfig'

let hidHeader = false
let fullscreenActive = false
let f11Active = false
let listening = false
let resizeTimer = null

/**
 * Bestätigt F11 über die Fenstermaße – zoom- und skalierungsfest:
 * Im Browser-Vollbild gibt es kein Chrome, Außen- und Innenmaße sind
 * identisch. Ein maximiertes Fenster hat immer Titel-/Tab-Leisten
 * (`outerHeight > innerHeight`) und zählt damit nicht als Vollbild.
 *
 * @returns {boolean}
 */
function windowLooksFullscreen() {
  if (typeof window.outerHeight !== 'number') {
    return false
  }

  return Math.abs(window.outerHeight - window.innerHeight) <= 2 &&
    Math.abs(window.outerWidth - window.innerWidth) <= 2
}

/**
 * @returns {boolean} echtes Vollbild (API oder F11)
 */
function isFullscreenNow() {
  return Boolean(document.fullscreenElement) || f11Active
}

/**
 * Wendet den Vollbild-Zustand auf den Header an – nach Richtlinie:
 * - auto/scroll: Header nur ausblenden, wenn er vorher sichtbar war; beim
 *   Verlassen nur zurückholen, wenn WIR ihn ausgeblendet haben (Nutzerwahl
 *   „schon eingeklappt" bleibt erhalten).
 * - hidden / pinned: keine Automatik (Nutzerrichtlinie gewinnt).
 *
 * @param {boolean} active
 * @param force
 */
function applyFullscreenState(active, force = false) {
  // Zentraler Vollbild-Merker für Header, Settings, Player & Co. (F11 inkl.).
  useStoreConfig().setFullscreen(active)

  if (!force && active === fullscreenActive) {
    return
  }

  const wasActive = fullscreenActive
  fullscreenActive = active
  const headerStore = useLayoutHeaderStore()
  const mode = headerStore.currentMode()

  // Zentrale Sperre: Im auto-Vollbild blockiert der Store jedes Reveal.
  headerStore.setFullscreenLock(active && mode === 'auto')

  if (mode === 'hidden' || mode === 'pinned') {
    return
  }

  if (active) {
    /*
     * Nur ausblenden, wenn der Header vor dem Vollbild wirklich sichtbar war.
     * `hidHeader` kann schon vom Button-Pfad gesetzt sein (er blendet vor dem
     * Request aus); dann nicht überschreiben, sonst bliebe der Header nach
     * dem Verlassen des Vollbilds weg.
     */
    if (!wasActive && !hidHeader) {
      hidHeader = headerStore.headerVisible
    }

    if (hidHeader) {
      headerStore.hideHeaderInstantly()
    }

    return
  }

  // Beim Verlassen nur zurückholen, wenn WIR ihn ausgeblendet haben.
  if (hidHeader) {
    hidHeader = false
    headerStore.revealHeader()
  }
}

function updateFullscreenState() {
  applyFullscreenState(isFullscreenNow())
}

/**
 * Prüft den Vollbild-Zustand erneut – z. B. nach einem Wechsel der
 * Header-Richtlinie (auto soll im laufenden Vollbild sofort ausblenden).
 */
export function refreshWebsiteFullscreenState() {
  if (!listening) {
    return
  }

  applyFullscreenState(isFullscreenNow(), true)
}

function handleFullscreenChange() {
  /*
   * Endet ein API-Vollbild (Button/ESC), ist F11 nicht mehr die Wahrheit.
   * Ohne dieses Aufräumen bliebe `f11Active` nach „API-Vollbild → F11"
   * fälschlich stehen und der Header bliebe versteckt.
   */
  if (!document.fullscreenElement && !windowLooksFullscreen()) {
    f11Active = false
  }

  updateFullscreenState()
}

function handleResize() {
  /*
   * Sofort prüfen, nicht erst nach dem Debounce: Schickt der Browser beim
   * F11-Wechsel kein `keydown` (oder verschluckt es), soll der Header nicht
   * 220 ms sichtbar im Vollbild stehen. Der Debounce bleibt für das
   * Nachziehen danach (Maße können kurz nachlaufen).
   */
  syncFullscreenFromMetrics()
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(syncFullscreenFromMetrics, 220)
}

/**
 * Leitet den F11-Zustand aus den Fenstermaßen ab (Fallback ohne keydown).
 * API-Vollbild bleibt Sache von `fullscreenchange`.
 */
function syncFullscreenFromMetrics() {
  const looksFullscreen = windowLooksFullscreen()

  if (
    looksFullscreen &&
    !document.fullscreenElement &&
    !fullscreenActive
  ) {
    f11Active = true
    updateFullscreenState()
    return
  }

  if (
    f11Active &&
    !document.fullscreenElement &&
    !looksFullscreen
  ) {
    f11Active = false
    updateFullscreenState()
  }
}

function handleKeydown(event) {
  if (event.key === 'F11') {
    /*
     * F11 schaltet das Browser-Vollbild direkt – ohne Fullscreen-API und
     * (je nach Browser) ohne `fullscreenchange`. Wir vertrauen dem
     * Tastendruck und wenden den Zustand SOFORT an; die Fenstermaße
     * bestätigen ihn nur nachträglich für den Ausstieg.
     */
    if (event.repeat) {
      return
    }

    /*
     * Läuft gerade ein API-Vollbild (Button), beendet F11 dieses – nicht
     * zusätzlich ein F11-Vollbild „einschalten“. Der `fullscreenchange`
     * räumt den Rest auf.
     */
    if (document.fullscreenElement) {
      f11Active = false
      updateFullscreenState()
      return
    }

    f11Active = !f11Active
    updateFullscreenState()
    return
  }

  /*
   * Escape kann einen Dialog schließen UND das Vollbild beenden. Nach dem
   * Layout prüfen, ob wir noch Vollbild sind – sonst `f11Active` löschen.
   */
  if (event.key === 'Escape' && f11Active) {
    setTimeout(() => {
      if (!document.fullscreenElement && !windowLooksFullscreen()) {
        f11Active = false
        updateFullscreenState()
      }
    }, 250)
  }
}

function ensureListener() {
  if (listening) {
    return
  }

  listening = true
  document.addEventListener('fullscreenchange', handleFullscreenChange)
  // Capture: F11 darf nicht von einem fokussierten Element geschluckt werden.
  window.addEventListener('keydown', handleKeydown, true)
  window.addEventListener('resize', handleResize)

  updateFullscreenState()
}

/**
 * Startet den globalen Vollbild-Beobachter (einmal pro App).
 * Reagiert auf `fullscreenchange` (App-Button) und F11.
 */
export function initWebsiteFullscreenWatcher() {
  ensureListener()
}

/**
 * Schaltet das Website-Vollbild um und blendet den Header mit aus/ein.
 * Muss aus einer User-Geste kommen (Klick), sonst lehnt der Browser ab.
 */
export async function toggleWebsiteFullscreen() {
  ensureListener()

  if (AppFullscreen.isActive || document.fullscreenElement) {
    await AppFullscreen.exit().catch(() => {})
    // Nicht nur auf `fullscreenchange` verlassen: Der Header muss auch
    // dann zurückkommen, wenn der Browser das Event verschluckt.
    applyFullscreenState(isFullscreenNow(), true)
    return
  }

  /*
   * F11-Vollbild lässt sich nicht per Fullscreen-API beenden – die Taste
   * selbst ist der einzige Ausstieg. Kein zweites (API-)Vollbild darüber
   * legen.
   */
  if (useStoreConfig().fullscreen) {
    return
  }

  const headerStore = useLayoutHeaderStore()
  const mode = headerStore.currentMode()
  const shouldHide = mode === 'auto' || mode === 'scroll'
  // Nur einblenden, wenn der Header vor dem Vollbild sichtbar war.
  const wasVisible = headerStore.headerVisible

  if (shouldHide && wasVisible) {
    /*
     * Header sofort mitnehmen, nicht erst nach dem Request: Der Browser
     * wechselt nahezu ohne Übergang, unser 0,3-s-Slide würde sichtbar
     * nachlaufen. Schlägt der Request fehl, kommt er zurück.
     */
    hidHeader = true
    headerStore.hideHeaderInstantly()
  }

  try {
    await AppFullscreen.request()
    applyFullscreenState(isFullscreenNow(), true)
  } catch {
    if (shouldHide && hidHeader) {
      hidHeader = false
      headerStore.revealHeader()
    }
  }
}
