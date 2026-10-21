/**
 * -------------------------------------------------------------------------
 * Build Info (Versionsanzeige)
 *
 * Beschreibung:
 * Liefert die Versionszeile für den Fuß des Settings-Menüs (unten
 * rechts, klein/grau). Format x.x.x.x – Konzept 21.10.2026, siehe
 * TODO.md "Versionslogik":
 * - MAJOR.MINOR.PATCH aus package.json (einzige manuelle Quelle,
 *   Minor = Roadmap-Meilenstein V0.x)
 * - BUILD = Anzahl der Commits beim Bauen eingefroren (nie manuell)
 *
 * __APP_BUILD__ wird von quasar.config.js per Vite-define injiziert
 * (sowohl quasar dev als auch quasar build). Ohne Git-Auswertung
 * gibt es nur die Versionsstelle ohne Build-Nummer.
 *
 * Wird verwendet von:
 * - LayoutSettings.vue (Fußzeile des Settings-Menüs)
 * -------------------------------------------------------------------------
 */

/* global __APP_BUILD__ */

const build = typeof __APP_BUILD__ === 'object' && __APP_BUILD__ !== null
  ? __APP_BUILD__
  : null

/**
 * Vollständige Versionszeile, z.B. "V0.5.0.153".
 *
 * @returns {string} Anzeigezeile für den Settings-Fuß
 */
export function getBuildInfoLine() {
  if (build === null) {
    return 'Version n/a'
  }

  return build.build === null || build.build === undefined
    ? `V${build.version}`
    : `V${build.version}.${build.build}`
}
