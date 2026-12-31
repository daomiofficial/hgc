/**
 * -------------------------------------------------------------------------
 * Lifestyle Tools
 *
 * Zentrale Liste der Werkzeuge, die im Header-Dropdown "LIFESTYLE TOOLS"
 * und im Werkzeug-Select (ToolSwitcherSelect) angeboten werden. Eine Quelle,
 * damit beide Menüs niemals auseinanderlaufen.
 *
 * Nur `titleKey` (kein eingefrorener Text), damit der Sprachwechsel live wirkt.
 * icon ist optional – nur Einträge mit icon zeigen eins an.
 * -------------------------------------------------------------------------
 */

export const lifestyleTools = [
  {
    titleKey: 'navigation.tools.storyline.title',
    summaryKey: 'navigation.tools.storyline.summary',
    link: '/storyline',
    icon: 'mdi-book-open-page-variant-outline'
  },
  {
    titleKey: 'navigation.tools.rlg.title',
    summaryKey: 'navigation.tools.rlg.summary',
    link: '/rlg',
    icon: 'mdi-checkbox-marked-circle-auto-outline'
  },
  {
    titleKey: 'navigation.tools.builder.title',
    link: '/builder',
    icon: 'mdi-dumbbell'
  },
  {
    titleKey: 'navigation.tools.videoLibrary.title',
    link: '/video-library',
    icon: 'mdi-bookshelf'
  },
  {
    titleKey: 'navigation.tools.maps.title',
    summaryKey: 'navigation.tools.maps.summary',
    link: '/maps',
    icon: 'mdi-map-outline'
  },
  {
    titleKey: 'navigation.tools.statistics.title',
    summaryKey: 'navigation.tools.statistics.summary',
    link: '/statistics',
    icon: 'mdi-chart-areaspline'
  },
  {
    titleKey: 'navigation.tools.skillTree.title',
    summaryKey: 'navigation.tools.skillTree.summary',
    link: '/skill-tree',
    icon: 'mdi-sitemap-outline'
  },
  {
    titleKey: 'navigation.tools.nutrition.title',
    link: '/nutrition',
    icon: 'mdi-food-apple'
  },
  {
    titleKey: 'navigation.tools.challenges.title',
    link: '/challenges',
    icon: 'mdi-sword-cross'
  },
  {
    titleKey: 'navigation.tools.questlines.title',
    summaryKey: 'navigation.tools.questlines.summary',
    link: '/questlines',
    icon: 'mdi-playlist-edit'
  }
]
