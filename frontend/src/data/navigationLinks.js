/*
 * Navigation (Drawer + Icon-Quelle für Antwort-Buttons).
 *
 * Nur Keys, keine Texte: Die Übersetzung passiert beim Rendern. Ein beim
 * Modul-Import eingefrorener Text hätte nach einem Sprachwechsel die falsche
 * Sprache behalten (und früher sogar Links ausgeblendet).
 */

export const navigationToolLinks = [
  {
    titleKey: 'navigation.tools.storyline.title',
    captionKey: 'navigation.tools.storyline.caption',
    link: '/storyline'
  },
  {
    titleKey: 'navigation.tools.rlg.title',
    captionKey: 'navigation.tools.rlg.caption',
    link: '/rlg'
  },
  {
    titleKey: 'navigation.tools.builder.title',
    captionKey: 'navigation.tools.builder.caption',
    link: '/builder'
  },
  {
    titleKey: 'navigation.tools.videoLibrary.title',
    captionKey: 'navigation.tools.videoLibrary.caption',
    link: '/video-library'
  },
  {
    titleKey: 'navigation.tools.maps.title',
    captionKey: 'navigation.tools.maps.caption',
    link: '/maps',
    icon: 'mdi-map-outline'
  },
  {
    titleKey: 'navigation.tools.statistics.title',
    captionKey: 'navigation.tools.statistics.caption',
    link: '/statistics'
  },
  {
    titleKey: 'navigation.tools.skillTree.title',
    captionKey: 'navigation.tools.skillTree.caption',
    link: '/skill-tree'
  },
  {
    titleKey: 'navigation.tools.nutrition.title',
    captionKey: 'navigation.tools.nutrition.caption',
    link: '/nutrition'
  },
  {
    titleKey: 'navigation.tools.questlines.title',
    captionKey: 'navigation.tools.questlines.caption',
    link: '/questlines'
  },
  {
    titleKey: 'navigation.tools.worldPeaceMap.title',
    captionKey: 'navigation.tools.worldPeaceMap.caption',
    link: '/world-peace-map'
  },
  {
    titleKey: 'navigation.tools.anatomy.title',
    captionKey: 'navigation.tools.anatomy.caption',
    link: '/knowledge/anatomy'
  },
  {
    titleKey: 'navigation.tools.challenges.title',
    captionKey: 'navigation.tools.challenges.caption',
    link: '/challenges'
  }
  // {
  //   titleKey: 'navigation.tools.breathing.title',
  //   captionKey: 'navigation.tools.breathing.caption',
  //   icon: 'mdi-meditation',
  //   link: '/breath'
  // }
]

export const navigationPageLinks = [
  {
    titleKey: 'navigation.pages.home.title',
    captionKey: 'global.title.home.subtitle',
    link: '/home'
  },
  {
    titleKey: 'navigation.aboutus.title',
    captionKey: 'navigation.aboutus.subtitle',
    link: '/about'
  },
  {
    titleKey: 'knowledge.home.title',
    captionKey: 'knowledge.home.subtitle',
    link: '/knowledge'
  }
  // {
  //   titleKey: 'navigation.tools.breathing.title',
  //   captionKey: 'navigation.tools.breathing.caption',
  //   icon: 'mdi-meditation',
  //   link: '/breath'
  // }
]

// Fußzeilen-Links der Navigation. Auch eine Icon-Quelle für den globalen
// Icon-Service (Antwort-Buttons orientieren sich an der Navigation).
export const navigationFooterLinks = [
  {to: '/credits', labelKey: 'navigation.footer.credits', icon: 'mdi-license'},
  {
    to: '/system-map',
    labelKey: 'navigation.footer.systemMap',
    icon: 'mdi-transit-connection-variant'
  },
  {
    to: '/impressum',
    labelKey: 'navigation.footer.imprint',
    icon: 'mdi-file-document-outline'
  },
  {
    to: '/datenschutz',
    labelKey: 'navigation.footer.privacy',
    icon: 'mdi-shield-lock-outline'
  }
]
