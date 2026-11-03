/**
 * Layout-Header-Sichtbarkeit
 *
 * Drei Verhaltensweisen (Setting `headerMode`, siehe data/headerModes.js):
 *
 *   normal  Header immer sichtbar. `hideHeader()` ist wirkungslos.
 *   scroll  Scrollen/Pannen blendet AUS, nie ein. Zurück ausschließlich auf
 *           explizite Anfrage (Chevron, Pull-Geste am oberen Rand).
 *   auto    Header ist von sich aus weg. Es gibt keine Scroll-Logik –
 *           zurück ebenfalls nur über die Chevron-Zugänge.
 *
 * Nach einer expliziten Anfrage verschwindet der Header in beiden Modi wieder
 * von selbst: nach REVEAL_TIMEOUT_MS ohne Interaktion. Scrollen räumt ihn nur
 * im Modus `scroll` weg (im Modus `auto` gibt es keine Scroll-Logik).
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

    function headerMode() {
      return useStoreConfig().settings.headerMode ?? 'normal'
    }

    function autoHideEnabled() {
      return headerMode() !== 'normal'
    }

    function clearRevealTimer() {
      clearTimeout(revealTimer)
      revealTimer = null
    }

    /**
     * Header ausblenden (idempotent).
     *
     * Aufrufer: Scroll-Handler (nur Modus `scroll`), Canvas-Pan und der
     * Chevron-Up im Header (beide Modi).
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
     * Header explizit anfragen (Chevron, 3-Dots-Menü, Pull-Geste).
     *
     * Danach räumt er sich nach REVEAL_TIMEOUT_MS selbst weg – außer der
     * Mauszeiger ist noch im Header.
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
     * bis gescrollt wird (Modus `scroll`) – niemand soll beim Klicken
     * weggeräumt werden.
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
     * Wird beim Wechsel des Modus aufgerufen:
     * - `normal`: sofort dauerhaft einblenden
     * - `auto`:   sofort ausblenden (das ist der Sinn des Modus)
     * - `scroll`: Zustand lassen; das erste Scrollen blendet aus
     *
     * @param {string} mode Eintrag aus data/headerModes.js
     */
    function syncFromMode(mode) {
      clearRevealTimer()
      headerHovered = false

      if (mode === 'normal') {
        headerVisible.value = true
        return
      }

      if (mode === 'auto') {
        headerVisible.value = false
      }
    }

    return {
      headerVisible,

      hideHeader,
      revealHeader,
      setHeaderHovered,
      syncFromMode
    }
  }
)
