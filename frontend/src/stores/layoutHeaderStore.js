/**
 * Layout-Header-Sichtbarkeit
 *
 * Zwei Verhaltensweisen (Setting `headerMode`, siehe data/headerModes.js):
 *
 *   normal  Header ist sichtbar. Ausblenden ist eine Handlung (Chevron,
 *           Pull-Geste); zurück ebenfalls per Chevron. Keine Scroll-Logik,
 *           kein Auto-Hide nach Zeit.
 *   scroll  Wie `normal`, zusätzlich blendet Scrollen/Pannen aus. Ein per
 *           Chevron eingeblendeter Header räumt sich nach
 *           REVEAL_TIMEOUT_MS wieder weg (nur wenn der Mauszeiger nicht
 *           im Header steht).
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

    /*
     * Vollbild-Sperre (nur Modus `auto`): Während des Vollbilds darf kein
     * Reveal-Pfad den Header zurückholen. Der Vollbild-Watcher setzt sie;
     * `revealHeader()` respektiert sie an zentraler Stelle.
     */
    const fullscreenLock = ref(false)

    function setFullscreenLock(value) {
      fullscreenLock.value = Boolean(value)
    }

    // Wie lange ein angefragter Header ohne Interaktion stehen bleibt.
    const REVEAL_TIMEOUT_MS = 8000

    let revealTimer = null
    let headerHovered = false

    function headerMode() {
      return useStoreConfig().settings.headerMode ?? 'auto'
    }

    /** Öffentlich für den Vollbild-Watcher (auto/scroll/hidden/pinned). */
    function currentMode() {
      return headerMode()
    }

    function scrollMode() {
      return headerMode() === 'scroll'
    }

    function clearRevealTimer() {
      clearTimeout(revealTimer)
      revealTimer = null
    }

    /**
     * Nur Modus `hidden`: Der Chevron ist der Notausgang und holt den Header
     * **temporär** zurück. Der Zustand endet beim nächsten Vollbild,
     * bei „Header ein/aus" und beim Seitenwechsel (`resetTemporaryReveal()`).
     */
    const temporarilyRevealed = ref(false)

    /**
     * Header ausblenden (idempotent).
     *
     * Aufrufer: Chevron im Header, Settings-Schnellzeile, 3-Dots-Menü,
     * Scroll-Handler (nur Modus `scroll`), Canvas-Pan.
     */
    function hideHeader() {
      // „Halten“: Header bleibt immer sichtbar.
      if (headerMode() === 'pinned') {
        return
      }

      // Auch wenn er schon weg ist: die temporäre Freigabe ist damit beendet.
      temporarilyRevealed.value = false

      if (!headerVisible.value) {
        return
      }

      clearRevealTimer()

      // Der Header verschwindet unter dem Mauszeiger – Hover-Zustand darf
      // nicht "hängen bleiben", sonst würde ein späteres Reveal nie ablaufen.
      headerHovered = false

      headerVisible.value = false
    }

    /**
     * Automatisches Ausblenden durch Scrollen/Pannen – **nur** im Modus
     * `scroll`. In `normal` blendet der Header ausschließlich auf explizite
     * Handlung aus (Chevron, „Ansicht & Layout"-Menü, Vollbild).
     */
    function hideHeaderOnScroll() {
      if (!scrollMode()) {
        return
      }

      hideHeader()
    }

    /*
     * Kein Übergang für den nächsten Hide: Der Browser wechselt ins Vollbild
     * praktisch sofort, die normale 0.3-s-Animation würde sichtbar
     * nachlaufen. Das Flag wird nach einem Frame zurückgesetzt – der
     * Zustand steht dann schon, es wird nichts mehr animiert.
     */
    const instant = ref(false)

    let instantTimer = null

    function hideHeaderInstantly() {
      instant.value = true
      hideHeader()

      /*
       * Das Flag muss den nächsten Frame überleben: Wird es schon im ersten
       * requestAnimationFrame zurückgesetzt, kann der Browser die
       * `transition: none`-Phase überspringen und der Header läuft beim
       * Vollbild-Eintritt sichtbar nach. Darum bleibt sie kurz (länger als
       * die 0,3-s-Transition) stehen.
       */
      clearTimeout(instantTimer)
      instantTimer = setTimeout(() => {
        instant.value = false
        instantTimer = null
      }, 500)
    }

    /**
     * Header explizit anfragen (Chevron, 3-Dots-Menü, Pull-Geste).
     *
     * Im Modus `scroll` räumt er sich nach REVEAL_TIMEOUT_MS selbst weg –
     * außer der Mauszeiger ist noch im Header. In `normal` bleibt er stehen,
     * weil dort nur die Chevron-Handlung zählt.
     *
     * @param {boolean} [force] Expliziter Nutzer-Klick (Chevron/Menü). Er
     *   gewinnt auch im Vollbild; nur automatische Pfade (Seiten-Mount,
     *   Moduswechsel) bleiben dort gesperrt.
     */
    function revealHeader(force = false) {
      // „Ausblenden“: Header bleibt weg – außer der Nutzer klickt ausdrücklich
      // (Chevron/Escape-Hatch); sonst gäbe es keinen Weg zurück, weil das
      // Settings-Menü selbst im Header sitzt. Die Freigabe ist temporär.
      if (headerMode() === 'hidden') {
        if (!force) {
          return
        }

        temporarilyRevealed.value = true
      }

      // Im Vollbild (auto) bleibt der Header eingeklappt – außer der Nutzer
      // fordert ihn ausdrücklich per Klick an.
      if (!force && fullscreenLock.value && headerMode() === 'auto') {
        return
      }

      clearRevealTimer()
      headerVisible.value = true

      if (!scrollMode()) {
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
     * - `normal`: sofort einblenden (Ausgangszustand „sichtbar")
     * - `scroll`: Zustand lassen; das erste Scrollen blendet aus
     *
     * @param {string} mode Eintrag aus data/headerModes.js
     */
    function syncFromMode(mode) {
      clearRevealTimer()
      headerHovered = false
      temporarilyRevealed.value = false

      if (mode === 'hidden') {
        headerVisible.value = false
        return
      }

      if (mode === 'pinned' || mode === 'auto') {
        headerVisible.value = !(mode === 'auto' && fullscreenLock.value)
      }

      // `scroll`: Zustand lassen; das erste Scrollen blendet aus.
    }

    /**
     * Beendet die temporäre Freigabe aus dem Modus `hidden`
     * (Vollbild-Eintritt, Seitenwechsel). In allen anderen Modi ein No-op.
     */
    function resetTemporaryReveal() {
      if (!temporarilyRevealed.value) {
        return
      }

      temporarilyRevealed.value = false

      if (headerMode() === 'hidden') {
        clearRevealTimer()
        headerVisible.value = false
      }
    }

    return {
      headerVisible,
      instant,

      currentMode,
      hideHeader,
      hideHeaderOnScroll,
      hideHeaderInstantly,
      revealHeader,
      resetTemporaryReveal,
      setFullscreenLock,
      setHeaderHovered,
      syncFromMode
    }
  }
)
