/**
 * Einträge der globalen Quick-Access-Toolbar (Homepage + Lifestyle-Menü).
 * Anzeige wird über `hgc-config.quickAccessItems` gefiltert, Reihenfolge
 * bleibt wie hier definiert.
 */
export const QUICK_ACCESS_TOOLS = [
  {
    key: 'music',
    to: '/music-library',
    icon: 'mdi-playlist-music',
    labelKey: 'home.quickAccess.music'
  },
  {
    key: 'video',
    to: '/video-library',
    icon: 'mdi-bookshelf',
    labelKey: 'home.quickAccess.video'
  },
  {
    key: 'journal',
    to: '/journal',
    icon: 'mdi-notebook-outline',
    labelKey: 'home.quickAccess.journal'
  },
  {
    key: 'sources',
    to: '/knowledge/sources',
    icon: 'mdi-link-variant',
    labelKey: 'home.quickAccess.sources'
  },
  {
    key: 'files',
    to: '/file-links',
    icon: 'mdi-link-variant',
    labelKey: 'home.quickAccess.files',
    tooltipKey: 'home.quickAccess.filesTooltip'
  }
]

// Default: nur Musik und Videos aktiv, Rest bewusst aus.
export const DEFAULT_QUICK_ACCESS_ITEMS = {
  music: true,
  video: true,
  journal: false,
  sources: false,
  files: false
}

export function normalizeQuickAccessItems(value) {
  const saved = value && typeof value === 'object' ? value : {}

  return Object.fromEntries(
    QUICK_ACCESS_TOOLS.map(tool => [
      tool.key,
      typeof saved[tool.key] === 'boolean'
        ? saved[tool.key]
        : DEFAULT_QUICK_ACCESS_ITEMS[tool.key]
    ])
  )
}
