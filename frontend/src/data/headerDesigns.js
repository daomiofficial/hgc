/**
 * Header-Designs (Select im Design-Menü).
 *
 * `default` = bisheriges Verhalten (Header-Verlauf als Hintergrund).
 * Alle anderen Werte aktivieren eine CSS-Klasse am LayoutHeader und
 * blenden den Inline-Hintergrund aus; die Optik liegt in LayoutHeader.vue.
 */

export const headerDesigns = [
  {value: 'default', labelKey: 'settings.menu.headerDesigns.default'},
  {value: 'glass-50', labelKey: 'settings.menu.headerDesigns.glass50'},
  {value: 'glass-50-blur', labelKey: 'settings.menu.headerDesigns.glass50Blur'},
  {value: 'glass-25-blur', labelKey: 'settings.menu.headerDesigns.glass25Blur'},
  {value: 'glass-10-blur', labelKey: 'settings.menu.headerDesigns.glass10Blur'},
  {value: 'line', labelKey: 'settings.menu.headerDesigns.line'},
  {value: 'line-glow', labelKey: 'settings.menu.headerDesigns.lineGlow'},
  {value: 'ghost', labelKey: 'settings.menu.headerDesigns.ghost'},
  {value: 'tint', labelKey: 'settings.menu.headerDesigns.tint'},
  {value: 'neon', labelKey: 'settings.menu.headerDesigns.neon'}
]

export const headerDesignIds = headerDesigns.map(item => item.value)
