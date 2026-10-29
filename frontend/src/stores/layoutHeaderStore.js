/**
 * Layout-Header-Sichtbarkeit
 *
 * Modell: "App-Modus"
 *
 * Ist "Header beim Scrollen ausblenden" aktiv, verhält sich die Seite wie eine
 * App ohne Header. Scrollen blendet den Header AUS – aber nie ein. Einblenden
 * passiert ausschließlich auf explizite Anfrage (Edge-Handle, Geste), denn der
 * Header ist mit seinen vielen Bedienelementen für die App-Ansicht zu viel.
 *
 * Nach einer expliziten Anfrage verschwindet der Header wieder von selbst:
 * - nach REVEAL_TIMEOUT_MS ohne Interaktion, oder
 * - sobald der Nutzer scrollt, oder
 * - sobald der Nutzer den Header mit der Maus verlässt, nachdem er ihn benutzt
 *   hat (dann bleibt er bis zum Scrollen stehen).
 *
 * Der Zustand liegt in einem Store, damit auch Canvas-Seiten (Skilltree,
 * WorldPeaceMap) ihn steuern können – dort gibt es kein `window.scroll`,
 * stattdessen wird die Pan-Geste als "virtuelles Scrollen" gemeldet.
 */
import {defineStore} from 'pinia'
import {ref} from 'vue'

import {useStoreConfig} from '@/stores/storeConfig'

export const useLayoutHeaderStore = defineStore(
  'LayoutHeader',
  () => {
    const headerVisible = ref(true)

    // Wie lange ein angefragter Header ohne Interaktion stehen bleibt.
    const REVEAL_TIMEOUT_MS = 8000

    let revealTimer = null
    let headerHovered = false

    function autoHideEnabled() {
      return Boolean(useStoreConfig().settings.revealLayoutHeader)
    }

    function clearRevealTimer() {
      clearTimeout(revealTimer)
      revealTimer = null
    }

    /**
     * Header ausblenden (idempotent).
     *
     * Wird beim Scrollen/Pannen aufgerufen. Blendet nur aus, nie ein –
     * das ist der Kern des App-Modus.
     */
    function hideHeader() {
      if (!autoHideEnabled() || !headerVisible.value) {
        return
      }

      clearRevealTimer()

      // Der Header verschwindet unter dem Mauszeiger – Hover-Zustand darf
      // nicht "hängen bleiben", sonst würde ein späteres Reveal nie ablaufen.
      headerHovered = false

      headerVisible.value = false
    }

    /**
     * Header explizit anfragen (Edge-Handle, Geste).
     *
     * Anders als früher gibt es kein "Reveal beim Hochscrollen": der Header
     * erscheint nur, wenn der Nutzer ihn wirklich will. Danach räumt er sich
     * selbst wieder weg.
     */
    function revealHeader() {
      clearRevealTimer()
      headerVisible.value = true

      if (!autoHideEnabled()) {
        return
      }

      revealTimer = setTimeout(() => {
        revealTimer = null

        // Der Nutzer arbeitet gerade mit dem Header – stehen lassen.
        if (headerHovered) {
          return
        }

        headerVisible.value = false
      }, REVEAL_TIMEOUT_MS)
    }

    /**
     * Maus ist im Header: Auto-Hide abbrechen. Der Header bleibt dann stehen,
     * bis gescrollt wird – niemand soll beim Klicken weggeräumt werden.
     *
     * @param {boolean} hovered
     */
    function setHeaderHovered(hovered) {
      headerHovered = hovered

      if (hovered) {
        clearRevealTimer()
      }
    }

    /**
     * Wird beim Umschalten der Einstellung aufgerufen: Ist die Option aus,
     * wird der Header sofort wieder eingeblendet.
     */
    function syncFromSetting(enabled) {
      if (enabled) {
        return
      }

      clearRevealTimer()
      headerHovered = false
      headerVisible.value = true
    }

    return {
      headerVisible,

      hideHeader,
      revealHeader,
      setHeaderHovered,
      syncFromSetting
    }
  }
)
