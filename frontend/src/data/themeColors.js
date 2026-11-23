/**
 * Theme-Farben pro Modus.
 *
 * `secondary` und `accent` werden weiterhin aus `primary` abgeleitet
 * (color-mix in storeConfig/LayoutSettings) – hier gibt es nur Primärfarben.
 *
 * Der Light-Default wird beim Modul-Import aus dem Quasar-SCSS gelesen,
 * bevor der Store eine gespeicherte Farbe anwendet.
 */

import {getCssVar} from 'quasar'

export const DEFAULT_PRIMARY_DARK = '#00c410'

const DEFAULT_PRIMARY_LIGHT = getCssVar('primary') || '#12bfbf'

export function defaultPrimaryLight() {
  return DEFAULT_PRIMARY_LIGHT
}
