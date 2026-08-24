const routes = [
  {
    path: '/',
    component: () => import('layouts/MainLayout.vue'),
    children: [
      { path: 'home', alias: '', component: () => import('pages/HomePage.vue') },
      { path: 'builder', alias: '', component: () => import('pages/WorkoutBuilder.vue') },
      // { path: 'test', component: () => import('pages/misc/BreathingToolPage.vue') },
      {
        path: 'introduction',
        alias: 'about',
        component: () => import('pages/AboutUs.vue')
      },
      // TODO: /blog/ get's 403 error on page reload
      {
        path: 'blog',
        component: () => import('pages/blog/BlogHomePage.vue')
      },
      {
        path: 'blog/breathwork',
        component: () => import('pages/blog/BreathworkIntro.vue')
      },
      { path: 'blog/nsdr', component: () => import('pages/blog/NSDRIntro.vue') },
      { path: 'blog/yoga', component: () => import('pages/blog/YogaIntro.vue') },
      {
        path: 'blog/meditation',
        component: () => import('pages/blog/MeditationIntro.vue')
      }
    ]
  },

  // Always leave this as last one,
  // but you can also remove it
  {
    path: '/:catchAll(.*)*',
    component: () => import('pages/ErrorNotFound.vue')
  }
]

export default routes
