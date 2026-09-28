const routes = [
  {
    path: '/',
    component: () => import('@/layouts/MainLayout.vue'),
    children: [
      // HOME PAGE
      { path: 'home', alias: '', component: () => import('@/pages/HomePage.vue') },
      // TOOLS
      { path: 'builder', component: () => import('@/pages/WorkoutBuilder.vue') },
      { path: 'video-library', component: () => import('@/pages/VideoLibrary.vue') },
      { path: 'rlg', component: () => import('@/pages/RLGPage.vue') },
      { path: 'statistics', component: () => import('@/pages/WorkoutStatistics.vue') },
      { path: 'skill-tree', component: () => import('@/pages/SkillTreePage.vue') },
      { path: 'world-peace-map', component: () => import('@/pages/WorldPeaceMapPage.vue') },
      // MISC
      { path: 'share/:id', component: () => import('@/pages/SharePage.vue') },
      // INFO PAGES
      { path: 'introduction', alias: 'about', component: () => import('@/pages/AboutUs.vue') },
      // TODO: /blog/ get's 403 error on page reload
      { path: 'blog', component: () => import('@/pages/blog/BlogHomePage.vue') },
      { path: 'blog/breathwork', component: () => import('@/pages/blog/BreathworkIntro.vue') },
      { path: 'blog/nsdr', component: () => import('@/pages/blog/NSDRIntro.vue') },
      { path: 'blog/yoga', component: () => import('@/pages/blog/YogaIntro.vue') },
      { path: 'blog/meditation', component: () => import('@/pages/blog/MeditationIntro.vue') }
    ]
  },
  {
    path: '/:catchAll(.*)*',
    component: () => import('@/pages/ErrorNotFound.vue')
  }
]

export default routes
