const routes = [
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    children: [
      // HOME PAGE
      { path: 'home', alias: '', component: () => import('@/pages/HomePage.vue') },
      // TOOLS
      { path: 'builder', component: () => import('@/pages/WorkoutBuilderPage.vue') },
      { path: 'video-library', component: () => import('@/pages/VideoLibraryPage.vue') },
      { path: 'music', component: () => import('@/pages/MusicPage.vue') },
      { path: 'music-library', alias: 'musiclibrary', component: () => import('@/pages/MusicLibraryPage.vue') },
      { path: 'maps', component: () => import('@/pages/MapsPage.vue') },
      {
        path: 'file-links',
        alias: ['filelinks', 'links'],
        component: () => import('@/pages/FileLinksPage.vue')
      },
      { path: 'rlg', component: () => import('@/pages/RLGPage.vue') },
      {
        path: 'quests',
        alias: ['questlog', 'quest-log', 'quest', 'quest-logs', 'todo', 'tasks'],
        component: () => import('@/pages/QuestsPage.vue')
      },
      { path: 'groceries', component: () => import('@/pages/GroceriesPage.vue') },
      {
        path: 'dailies',
        alias: ['daily', 'heute', 'today', 'täglich', 'taeglich'],
        component: () => import('@/pages/DailiesPage.vue')
      },
      { path: 'statistics', alias: 'statistic', component: () => import('@/pages/StatisticsPage.vue') },
      { path: 'skill-tree',  alias: ['skill-trees', 'skilltree', 'skilltrees'], component: () => import('@/pages/SkillTreePage.vue') },
      { path: 'skill-tree/manage', component: () => import('@/pages/SkillTreesPage.vue') },
      { path: 'community', component: () => import('@/pages/CommunityHubPage.vue') },
      { path: 'skill-tree/focus', component: () => import('@/pages/SkillTreeFocusPage.vue') },
      // Demo: Einzelansicht eines Skills (noch ohne Navigations-Eintrag;
      // Einstieg nur über die Skilltree-Bibliothek).
      { path: 'skills', component: () => import('@/pages/SkillsPage.vue') },
      { path: 'buffs', alias: 'buff', component: () => import('@/pages/BuffsPage.vue') },
      { path: 'nutrition', component: () => import('@/pages/NutritionPage.vue') },
      { path: 'questlines', component: () => import('@/pages/QuestlinesPage.vue') },
      {
        path: 'storyline',
        alias: ['konsole', 'console'],
        component: () => import('@/pages/StorylinePage.vue')
      },
      { path: 'breath', component: () => import('@/pages/sorted_out/misc/BreathingToolPage.vue') },
      { path: 'journal', alias: 'diary', component: () => import('@/pages/JournalPage.vue') },
      {
        path: 'journal/template',
        component: () => import('@/pages/JournalPage.vue'),
        meta: {journalTemplate: true}
      },
      { path: 'profile', alias: 'character', component: () => import('@/pages/CharacterProfilePage.vue') },
      {
        path: 'achievements',
        alias: ['erfolge'],
        component: () => import('@/pages/AchievementsPage.vue')
      },
      { path: 'world-peace-map', alias: 'wpm', component: () => import('@/pages/WorldPeaceMapPage.vue') },
      // FOCUS / ATTENTION (eigene Route je Seite, gemeinsame Hülle)
      { path: 'focus', component: () => import('@/pages/FocusPage.vue') },
      { path: 'open-awareness', component: () => import('@/pages/OpenAwarenessPage.vue') },
      { path: 'release', component: () => import('@/pages/ReleasePage.vue') },
      // MISC
      {
        path: 'share/:slug',
        alias: 's/:slug',
        component: () => import('@/pages/SharePage.vue')
      },
      { path: 'shares', component: () => import('@/pages/ShareLinksPage.vue') },
      // INFO PAGES
      { path: 'introduction', alias: 'about', component: () => import('@/pages/AboutUsPage.vue') },
      { path: 'credits', component: () => import('@/pages/CreditsPage.vue') },
      { path: 'system-map', alias: 'systemmap', component: () => import('@/pages/SystemMapPage.vue') },
      { path: 'algorithms', component: () => import('@/pages/AlgorithmsPage.vue') },
      { path: 'tools-test', component: () => import('@/pages/ToolsTestPage.vue') },
      // Demo: Spielwiese für die Default-Bausteine (Wrapper, Liste, Dialoge).
      { path: 'design-test', component: () => import('@/pages/DesignTestPage.vue') },
      // Anschlagtafel-Demo (Design-Test).
      { path: 'questboard', component: () => import('@/pages/QuestboardPage.vue') },
      // Eigene Seite für den Sleep-Tracker (Modul ohne RLG-Layout).
      { path: 'sleep-tracker', alias: ['/sleep', '/sleeptracker', '/wake', '/wach'], component: () => import('@/pages/SleepPage.vue') },
      { path: 'changelog', component: () => import('@/pages/ChangelogPage.vue') },
      // Rechtstexte (Texte in src/data/legal.js)
      { path: 'impressum', alias: 'imprint', component: () => import('@/pages/ImpressumPage.vue') },
      { path: 'datenschutz', alias: 'privacy', component: () => import('@/pages/DatenschutzPage.vue') },
      // TODO: /knowledge/ get's 403 error on page reload
      { path: 'knowledge', component: () => import('@/pages/knowledge/KnowledgeHomePage.vue') },
      { path: 'knowledge/breathwork', component: () => import('@/pages/knowledge/articles/BreathworkIntro.vue') },
      { path: 'knowledge/nsdr', component: () => import('@/pages/knowledge/articles/NSDRIntro.vue') },
      { path: 'knowledge/yoga', component: () => import('@/pages/knowledge/articles/YogaIntro.vue') },
      { path: 'knowledge/meditation', component: () => import('@/pages/knowledge/articles/MeditationIntro.vue') },
      { path: 'knowledge/brand-connections', component: () => import('@/pages/knowledge/collections/BrandConnectionsPage.vue') },
      { path: 'knowledge/recommended-sources', component: () => import('@/pages/knowledge/collections/RecommendedSourcesPage.vue') },
      { path: 'knowledge/sources', component: () => import('@/pages/knowledge/collections/SourcesPage.vue') },
      { path: 'knowledge/anatomy', component: () => import('@/pages/knowledge/tools/AnatomyPage.vue') },
      { path: 'challenges', component: () => import('@/pages/ChallengesPage.vue') }
    ]
  },
  {
    path: '/:catchAll(.*)*',
    component: () => import('@/pages/ErrorNotFoundPage.vue')
  }
]

export default routes
