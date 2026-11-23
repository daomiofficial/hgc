/**
 * -------------------------------------------------------------------------
 * Header-Verläufe
 *
 * Ein Quelle für Einstellungen (Swatches im Select) und Header (Inline-Style).
 * Alle Varianten leiten sich aus `--q-primary` ab – der Nutzer wählt keine
 * zweite Farbe, sondern nur die Charakteristik.
 *
 * WICHTIG: vertikale Verläufe mit `to bottom` schreiben, nicht mit Gradzahlen.
 * Die Gradient-Achse wird aus Breite UND Höhe berechnet – bei z. B. 355deg auf
 * einem 1200px breiten, 60px hohen Balken ist die Achse ~165px lang, sichtbar
 * sind dann nur ~26 % der Rampe und der Verlauf wirkt fast einfarbig.
 * Keywords wie `to bottom` sind unabhängig vom Seitenverhältnis.
 * -------------------------------------------------------------------------
 */

export const headerGradients = [
  {
    id: 'solid',
    labelKey: 'settings.menu.headerGradients.solid',
    css: 'var(--q-primary)'
  },
  {
    id: 'depth',
    labelKey: 'settings.menu.headerGradients.depth',
    css: 'linear-gradient(to bottom, var(--q-primary), color-mix(in srgb, var(--q-primary) 60%, black))'
  },
  {
    id: 'glow',
    labelKey: 'settings.menu.headerGradients.glow',
    css: 'linear-gradient(to bottom, color-mix(in srgb, var(--q-primary) 30%, black), color-mix(in srgb, var(--q-primary) 60%, black))'
  },
  {
    id: 'edge',
    labelKey: 'settings.menu.headerGradients.edge',
    css: 'linear-gradient(to bottom, var(--q-primary) 0%, var(--q-primary) 65%, color-mix(in srgb, var(--q-primary) 60%, black) 100%)'
  },
  {
    id: 'diagonal',
    labelKey: 'settings.menu.headerGradients.diagonal',
    css: 'linear-gradient(to bottom right, var(--q-primary), color-mix(in srgb, var(--q-primary) 60%, black))'
  }
]

export const headerGradientIds = headerGradients.map(gradient => gradient.id)

/**
 * Liefert den Verlauf zu einer ID – unbekannte oder alte Werte (z. B. das
 * frühere Boolean `true`) fallen auf einen sinnvollen Eintrag zurück.
 *
 * @param {string|boolean|null} value Gespeicherter Wert
 * @returns {Object} Eintrag aus headerGradients
 */
export function resolveHeaderGradient(value) {
  if (value === true) {
    return headerGradients.find(gradient => gradient.id === 'depth')
  }

  return headerGradients.find(gradient => gradient.id === value) ?? headerGradients[0]
}
