/**
 * -------------------------------------------------------------------------
 * Website-Vollbild mit Header-Kopplung — EINE Logik
 *
 * Es gibt genau einen Vollbild-Zustand: das Fullscreen-API auf
 * `document.documentElement` (höchste Ebene), also `document.fullscreenElement`.
 * Einstiege:
 * - Button (Header-Menü, Settings, Skilltree, Music) → `toggleWebsiteFullscreen()`.
 * - F11 → wird abgefangen (`preventDefault`) und läuft über denselben Aufruf.
 *   So entsteht kein zweites, „natives" Browser-Vollbild, das am API-Zustand
 *   vorbeiläuft, und `fullscreenchange` bleibt der einzige Taktgeber.
 *
 * Verhalten (Nutzer-Einstellung hat Vorrang):
 * - Header war sichtbar → im Vollbild ausblenden, beim Verlassen wieder zeigen.
 * - Header war schon ausgeblendet → im Vollbild und danach ausgeblendet lassen.
 * - Modus `hidden`/`pinned`/`scroll` bleibt unangetastet.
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
let listening = false

/**
 * @returns {boolean} echtes Vollbild – ausschließlich über die API
 */
function isFullscreenNow() {
  return Boolean(document.fullscreenElement)
}

/**
 * Wendet den Vollbild-Zustand auf den Header an – nach Richtlinie:
 * - auto/scroll: Header nur ausblenden, wenn er vorher sichtbar war; beim
 *   Verlassen nur zurückholen, wenn WIR ihn ausgeblendet haben (Nutzerwahl
 *   „schon eingeklappt" bleibt erhalten).
 * - hidden / pinned: keine Automatik (Nutzerrichtlinie gewinnt).
 *
 * @param {boolean} active
 * @param {boolean} [force]
 */
function applyFullscreenState(active, force = false) {
  // Zentraler Vollbild-Merker für Header, Settings, Player & Co.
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

  if (mode === 'hidden') {
    /*
     * `hidden`: Der Header bleibt zu – auch ein temporär freigegebener
     * Chevron-Zustand endet mit dem Vollbild-Eintritt (er soll nur für die
     * aktuelle Ansicht gelten).
     */
    if (active) {
      headerStore.resetTemporaryReveal()
    }

    return
  }

  if (mode === 'pinned') {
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
  updateFullscreenState()
}

/**
 * F11 gehört der App: Das native Browser-Vollbild wird verhindert und über
 * dieselbe API wie der Button angefordert/beendet. Damit ist `fullscreenchange`
 * der einzige Taktgeber – auch für den F11-Ausstieg.
 *
 * Fremde Element-Vollbilder (Video-Player) werden nicht überschrieben.
 *
 * @param {KeyboardEvent} event
 */
function handleKeydown(event) {
  if (event.key !== 'F11' || event.repeat) {
    return
  }

  // Ein anderes Element (Player/Video) hält das Vollbild – dort nichts tun.
  if (
    document.fullscreenElement &&
    !AppFullscreen.isActive &&
    document.fullscreenElement !== document.documentElement
  ) {
    return
  }

  event.preventDefault()
  toggleWebsiteFullscreen()
}

function ensureListener() {
  if (listening) {
    return
  }

  listening = true
  document.addEventListener('fullscreenchange', handleFullscreenChange)
  // Capture: F11 darf nicht von einem fokussierten Element geschluckt werden.
  window.addEventListener('keydown', handleKeydown, true)

  updateFullscreenState()
}

/**
 * Startet den globalen Vollbild-Beobachter (einmal pro App).
 */
export function initWebsiteFullscreenWatcher() {
  ensureListener()
}

/**
 * Schaltet das Website-Vollbild um und blendet den Header mit aus/ein.
 * Muss aus einer User-Geste kommen (Klick/Keydown), sonst lehnt der Browser ab.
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
