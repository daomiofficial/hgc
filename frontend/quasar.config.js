import { configure } from 'quasar/wrappers'

export default configure(function () {
  return {
    boot: [
      'i18n',
      'axios'
    ],

    css: [
      'app.scss'
    ],

    extras: [
      'mdi-v7',
      'fontawesome-v7',
      'roboto-font',
      'material-icons',
      'material-icons-outlined'
    ],

    build: {
      vueRouterMode: 'history'
    },

    pwa: {
      workboxMode: 'GenerateSW'
    },

    devServer: {
      server: {
        type: 'http'
      },
      port: 8081,
      open: true
    },

    framework: {
      config: {
        notify: {}
      },

      components: [
        'QVideo'
      ],

      plugins: [
        'Notify',
        'AppFullscreen'
      ]
    },
  }
})
