import { i18n } from '@/boot/i18n'

/*
 * Kein `lang`-Feld mehr: Die Einträge sind sprachneutral, und ein beim
 * Modul-Import eingefrorener Sprachwert hätte nach einem Sprachwechsel im
 * Header alle Links ausgeblendet. Die UI-Sprache kommt aus `hgc-locale`
 * (siehe i18n/locale.js).
 */

export const navigationToolLinks = [
  {
    title: 'Storyline',
    caption: 'Your narrative entry point!',
    link: '/storyline'
  },
  {
    title: 'The Real Life Game (Quest Log)',
    caption: 'Your Gamified Personal Task Manager!',
    link: '/rlg'
  },
  {
    title: 'Workout Builder',
    caption: 'Build Your Own Workout!',
    link: '/builder'
  },
  {
    title: 'Video Library',
    caption: 'Your YouTube & Local Videos Library :)',
    link: '/video-library'
  },
  {
    title: 'Statistics',
    caption: 'Track your workouts!',
    link: '/statistics'
  },
  {
    title: 'Skill-Tree',
    caption: 'Create Skill Trees!',
    link: '/skill-tree'
  },
  {
    title: 'Nutrient-Tracker',
    caption: 'Track your calories, macros and micros!',
    link: '/nutrition'
  },
  {
    title: 'Questlines',
    caption: 'Session questlines with app triggers!',
    link: '/questlines'
  },
  {
    title: 'World Peace Map (Demo)',
    caption: 'The Road To World Peace!',
    link: '/world-peace-map'
  },
  {
    title: 'Anatomy Tool (Demo)',
    caption: 'Check out your muscles!',
    link: '/knowledge/anatomy'
  },
  {
    title: 'Challenges',
    caption: 'Challenge your friends!',
    link: '/challenges'
  },
  // {
  //   title: 'Breathing Tool',
  //   caption: 'Guided breathing with breath speed control and addons!',
  //   icon: 'mdi-meditation',
  //   link: '/breath'
  // }
]

export const navigationPageLinks = [
  {
    title: 'Home',
    caption: i18n.global.t('global.title.home.subtitle'),
    link: '/home'
  },
  {
    title: i18n.global.t('navigation.aboutus.title'),
    caption: i18n.global.t('navigation.aboutus.subtitle'),
    link: '/about'
  },
  {
    title: i18n.global.t('knowledge.home.title'),
    caption: i18n.global.t('knowledge.home.subtitle'),
    link: '/knowledge'
  }
  // {
  //   title: 'Breathing Tool',
  //   caption: 'Guided breathing with breath speed control and addons!',
  //   icon: 'mdi-meditation',
  //   link: '/breath'
  // }
]

// Fußzeilen-Links der Navigation. Auch eine Icon-Quelle für den globalen
// Icon-Service (Antwort-Buttons orientieren sich an der Navigation).
export const navigationFooterLinks = [
  {to: '/credits', label: 'Credits', icon: 'mdi-license'},
  {
    to: '/system-map',
    label: 'Systemkarte',
    icon: 'mdi-transit-connection-variant'
  },
  {
    to: '/impressum',
    label: 'Impressum',
    icon: 'mdi-file-document-outline'
  },
  {
    to: '/datenschutz',
    label: 'Datenschutz',
    icon: 'mdi-shield-lock-outline'
  }
]
