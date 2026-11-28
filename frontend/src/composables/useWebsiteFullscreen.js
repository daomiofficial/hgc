/**
 * -------------------------------------------------------------------------
 * Website-Vollbild (Quasar AppFullscreen) mit Header-Kopplung
 *
 * Beim Aktivieren geht der App-Header mit aus – sonst bliebe die App-Chrome
 * im „Vollbild" stehen. Beim Deaktivieren (Button, ESC, F11) kommt er zurück,
 * nicht nur über den Button.
 *
 * `hidHeader` und der Listener liegen bewusst **modulweit**: Layout-Header
 * und Music-Page zeigen beide einen Vollbild-Button und sollen denselben
 * Zustand teilen, statt zwei unabhängige Merker zu pflegen.
 * -------------------------------------------------------------------------
 */

import {AppFullscreen} from 'quasar'

import {useLayoutHeaderStore} from '@/stores/layoutHeaderStore'

let hidHeader = false
let listening = false

function handleFullscreenChange() {
  const headerStore = useLayoutHeaderStore()

  /*
   * Jede Vollbild-Art zählt – unser Button, F11 oder das
   * Navigations-Vollbild des Browsers. Der Header geht mit aus, sonst
   * bliebe die App-Chrome im Vollbild stehen. Beim Verlassen kommt er nur
   * zurück, wenn wir ihn selbst ausgeblendet haben (Player-Vollbild nicht).
   */
  if (document.fullscreenElement) {
    // Nur eingreifen, wenn der Header gerade sichtbar war (z. B. nicht beim
    // Player-Vollbild, das der Player selbst verwaltet).
    if (!hidHeader && headerStore.headerVisible) {
      hidHeader = true
      headerStore.hideHeaderInstantly()
    }

    return
  }

  if (hidHeader) {
    hidHeader = false
    headerStore.revealHeader()
  }
}

function ensureListener() {
  if (listening) {
    return
  }

  listening = true
  document.addEventListener('fullscreenchange', handleFullscreenChange)
}

/**
 * Startet den globalen Vollbild-Beobachter (einmal pro App). Reagiert auf
 * `fullscreenchange` – also auch auf F11/Navigations-Vollbild, ohne selbst
 * Tastendrücke abzufangen.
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

  if (AppFullscreen.isActive) {
    await AppFullscreen.exit().catch(() => {})
    return
  }

  const headerStore = useLayoutHeaderStore()

  /*
   * Header sofort mitnehmen, nicht erst nach dem Request: Der Browser
   * wechselt nahezu ohne Übergang, unser 0,3-s-Slide würde sichtbar
   * nachlaufen. Schlägt der Request fehl, kommt er zurück.
   */
  headerStore.hideHeaderInstantly()

  try {
    await AppFullscreen.request()
  } catch {
    headerStore.revealHeader()
    return
  }

  hidHeader = true
}
