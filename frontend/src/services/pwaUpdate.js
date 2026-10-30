/**
 * -------------------------------------------------------------------------
 * PWA-Update
 *
 * Beschreibung:
 * Gemeinsame Ereignisnamen zwischen dem Service-Worker-
 * Registrierungscode (src-pwa/register-sw.js) und der UI
 * (Update-Banner / Settings). Bewusst ohne Vue-/Quasar-Abhängigkeit,
 * damit die Registrierung schlank bleibt und auch vor dem App-Start
 * funktioniert.
 *
 * Ablauf:
 * - register-sw.js prüft aktiv auf Updates (Start, Sichtbarkeit,
 *   online, Intervall, manueller Knopf).
 * - Ist ein neuer Service Worker installiert, meldet es
 *   PWA_UPDATE_AVAILABLE_EVENT. Die UI zeigt den Banner.
 * - Der Nutzer bestätigt → PWA_ACTIVATE_EVENT → register-sw.js
 *   sendet SKIP_WAITING an den wartenden Worker und lädt genau
 *   einmal neu, sobald der neue Worker die Seite übernommen hat.
 *
 * Wird verwendet von:
 * - src-pwa/register-sw.js
 * - components/layout/PwaUpdateBanner.vue
 * - components/layout/LayoutSettings.vue (manuelle Prüfung)
 * -------------------------------------------------------------------------
 */

// region EVENTS

export const PWA_UPDATE_AVAILABLE_EVENT = 'hgc:pwa-update-available'
export const PWA_CHECK_EVENT = 'hgc:pwa-check-update'
export const PWA_ACTIVATE_EVENT = 'hgc:pwa-activate-update'
export const PWA_CHECK_RESULT_EVENT = 'hgc:pwa-check-result'

// endregion EVENTS


// region HELPERS

/**
 * Stößt eine manuelle Update-Prüfung an (Settings-Knopf).
 * Das Ergebnis kommt als PWA_CHECK_RESULT_EVENT zurück.
 */
export function requestPwaUpdateCheck() {
  window.dispatchEvent(new CustomEvent(PWA_CHECK_EVENT))
}

/**
 * Gibt den wartenden Service Worker frei. Der eigentliche Reload
 * passiert in register-sw.js, sobald der neue Worker aktiv ist.
 */
export function activatePwaUpdate() {
  window.dispatchEvent(new CustomEvent(PWA_ACTIVATE_EVENT))
}

// endregion HELPERS
