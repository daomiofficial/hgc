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
  if (document.fullscreenElement || !hidHeader) {
    return
  }

  hidHeader = false
  useLayoutHeaderStore().revealHeader()
}

function ensureListener() {
  if (listening) {
    return
  }

  listening = true
  document.addEventListener('fullscreenchange', handleFullscreenChange)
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
