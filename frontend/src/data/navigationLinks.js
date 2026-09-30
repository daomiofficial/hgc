import { i18n } from '@/boot/i18n'
import { getGlobalLanguage } from '@/utils/browserUtils'

export const navigationLinks = [
  {
    title: 'Home',
    caption: i18n.global.t('global.title.home.subtitle'),
    link: '/home',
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
    title: 'Quest Log (The Real Life Game)',
    caption: 'Your Gamified Personal Task Manager!',
    link: '/rlg',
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
    title: 'World Peace Map',
    caption: 'The Road To World Peace!',
    link: '/world-peace-map',
    lang: getGlobalLanguage()
  },
  {
    title: i18n.global.t('navigation.aboutus.title'),
    caption: i18n.global.t('navigation.aboutus.subtitle'),
    link: '/about',
    lang: getGlobalLanguage()
  },
  {
    title: i18n.global.t('blog.home.title'),
    caption: i18n.global.t('blog.home.subtitle'),
    link: '/blog',
    lang: getGlobalLanguage()
  }
  // {
  //   title: 'Knowledge Base',
  //   caption: 'Our library of self found knowledge!',
  //   icon: 'mdi-bookshelf',
  //   link: '/knowledge'
  // }
  // {
  //   title: 'Breathing Tool',
  //   caption: 'Guided breathing with breath speed control and addons!',
  //   icon: 'mdi-meditation',
  //   link: '/breath'
  // }
]
