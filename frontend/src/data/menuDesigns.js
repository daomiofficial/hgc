/**
 * Menü-Design für `QMenuWrapper` (App-weit umschaltbar).
 *
 * default = ruhige Karte wie das Skilltree-Einstellungs-Menü
 *           (dezente Fläche, dünner Rand, weicher Schatten).
 * dark    = bisheriger Look (nur Erhebung/Schatten als Rand).
 */
export const menuDesigns = [
  {
    id: 'default',
    labelKey: 'settings.menu.menuDesigns.default.label',
    captionKey: 'settings.menu.menuDesigns.default.caption'
  },
  {
    id: 'dark',
    labelKey: 'settings.menu.menuDesigns.dark.label',
    captionKey: 'settings.menu.menuDesigns.dark.caption'
  }
]

export const menuDesignIds = menuDesigns.map(design => design.id)

export function normalizeMenuDesign(value) {
  return menuDesignIds.includes(value) ? value : 'default'
}
