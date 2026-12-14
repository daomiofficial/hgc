/*
 * HomePage-Mitglieder und Tool-Listen.
 *
 * Nur Keys, keine eingefrorenen Texte: Die Übersetzung passiert beim Rendern
 * (`$t`), damit ein Sprachwechsel ohne Reload wirkt – wie im Header-Menü
 * „LIFESTYLE TOOLS". Marken-/Personennamen bleiben literal.
 */

export const hgcProjectsData = [
  {
    name: 'HGC Lifestyle Tools',
    quickAccess: true,
    infoKey: 'home.projects.tools.info',
    badgeKey: 'home.projects.alpha',
    img: '../hgc_logo_cut.png',
    textColor: 'linear-gradient(0deg, #048, #0FF);',
    borderColor: '#0DA;',
    headerInfoKey: 'home.projects.tools.headerInfo',
    content: [
      {
        titleKey: 'home.tools.storyline.title',
        descriptionKey: 'home.tools.storyline.description',
        link: '/storyline',
        demo: true,
        separatorAfter: true
      },
      {
        titleKey: 'home.tools.rlg.title',
        descriptionKey: 'home.tools.rlg.description',
        link: '/rlg'
      },
      {
        titleKey: 'home.tools.builder.title',
        descriptionKey: 'home.tools.builder.description',
        link: '/builder'
      },
      {
        titleKey: 'home.tools.videoLibrary.title',
        librarySplit: true
      },
      {
        titleKey: 'home.tools.skillTree.title',
        descriptionKey: 'home.tools.skillTree.description',
        link: '/skill-tree',
        demo: true
      },
      {
        titleKey: 'home.tools.nutrition.title',
        descriptionKey: 'home.tools.nutrition.description',
        link: '/nutrition',
        demo: true
      },
      {
        titleKey: 'home.tools.challenges.title',
        descriptionKey: 'home.tools.challenges.description',
        link: '/challenges',
        demo: true,
        separatorAfter: true
      },
      {
        titleKey: 'home.tools.statistics.title',
        descriptionKey: 'home.tools.statistics.description',
        link: '/statistics'
      }
    ],
    // Dev-Tools: eigene, standardmäßig eingeklappte Expansion-Section.
    devContent: [
      {
        titleKey: 'home.tools.sources.title',
        descriptionKey: 'home.tools.sources.description',
        link: '/knowledge/sources',
        demo: true
      },
      {
        titleKey: 'home.tools.questlines.title',
        descriptionKey: 'home.tools.questlines.description',
        link: '/questlines',
        demo: true
      }
    ]
  },
  {
    name: 'Greeen Coach',
    infoKey: 'home.projects.greeen.info',
    img: '../custom/greeen coach.jpg',
    textColor: 'linear-gradient(90deg, #460, #8C0);',
    borderColor: '#8C0;',
    content: [
      {
        titleKey: 'home.greeen.podcast.title',
        descriptionKey: 'home.greeen.podcast.description',
        link: 'https://open.spotify.com/show/2D7LOQevXUoaucgI4xilfy?si=71c259d5385f46da'
      },
      {
        titleKey: 'home.greeen.youtube.title',
        descriptionKey: 'home.greeen.youtube.description',
        link: 'https://youtube.com/@HumanGrowthClubHGC-nh9lu'
      },
      {
        titleKey: 'home.greeen.instagram.title',
        descriptionKey: 'home.greeen.instagram.description',
        link: 'https://www.instagram.com/greeen_coach'
      }
    ]
  },
  {
    name: 'Daomi',
    infoKey: 'home.projects.daomi.info',
    img: '../custom/daomi-icon.svg',
    textColor: 'linear-gradient(270deg, orange, darkmagenta);',
    borderColor: 'orange;',
    content: [
      {
        titleKey: 'home.daomi.spotify.title',
        descriptionKey: 'home.daomi.spotify.description',
        link: 'https://open.spotify.com/artist/5ZKVfPvP2IqSSJYsxxAXSY?si=LcdntQZ6QUOHYcANiG4c4g'
      },
      {
        titleKey: 'home.daomi.youtube.title',
        descriptionKey: 'home.daomi.youtube.description',
        link: 'https://music.youtube.com/channel/UCXl8X20S0HaEYG0DQBmdPqQ'
      },
      {
        titleKey: 'home.daomi.instagram.title',
        descriptionKey: 'home.daomi.instagram.description',
        link: 'https://www.instagram.com/daomi_music/'
      }
    ]
  }
]
