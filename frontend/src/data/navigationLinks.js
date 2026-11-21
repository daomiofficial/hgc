import { i18n } from '@/boot/i18n'
import { getGlobalLanguage } from '@/utils/browserUtils'

export const navigationToolLinks = [
  {
    title: 'The Real Life Game (Quest Log)',
    caption: 'Your Gamified Personal Task Manager!',
    link: '/rlg',
    lang: getGlobalLanguage()
  },
  {
    title: 'Workout Builder',
    caption: 'Build Your Own Workout!',
    link: '/builder',
    lang: getGlobalLanguage()
  },
  {
    title: 'Video Library',
    caption: 'Your YouTube & Local Videos Library :)',
    link: '/video-library',
    lang: getGlobalLanguage()
  },
  {
    title: 'Statistics',
    caption: 'Track your workouts!',
    link: '/statistics',
    lang: getGlobalLanguage()
  },
  {
    title: 'Skill-Tree',
    caption: 'Create Skill Trees!',
    link: '/skill-tree',
    lang: getGlobalLanguage()
  },
  {
    title: 'Nutrient-Tracker',
    caption: 'Track your calories, macros and micros!',
    link: '/nutrition',
    lang: getGlobalLanguage()
  },
  {
    title: 'Questlines',
    caption: 'Session questlines with app triggers!',
    link: '/questlines',
    lang: getGlobalLanguage()
  },
  {
    title: 'Storyline',
    caption: 'Your narrative entry point!',
    link: '/storyline',
    lang: getGlobalLanguage()
  },
  {
    title: 'World Peace Map (Demo)',
    caption: 'The Road To World Peace!',
    link: '/world-peace-map',
    lang: getGlobalLanguage()
  },
  {
    title: 'Anatomy Tool (Demo)',
    caption: 'Check out your muscles!',
    link: '/knowledge/anatomy',
    lang: getGlobalLanguage()
  },
  {
    title: 'Challenges',
    caption: 'Challenge your friends!',
    link: '/challenges',
    lang: getGlobalLanguage()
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
    link: '/home',
    lang: getGlobalLanguage()
  },
  {
    title: i18n.global.t('navigation.aboutus.title'),
    caption: i18n.global.t('navigation.aboutus.subtitle'),
    link: '/about',
    lang: getGlobalLanguage()
  },
  {
    title: i18n.global.t('knowledge.home.title'),
    caption: i18n.global.t('knowledge.home.subtitle'),
    link: '/knowledge',
    lang: getGlobalLanguage()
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
