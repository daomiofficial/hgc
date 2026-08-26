/* eslint-env node */

const { configure } = require('quasar/wrappers')

module.exports = configure(function () {
  return {
    boot: [
      'i18n',
      'axios'
    ],

    css: [
      'app.scss'
    ],

    extras: [
      'mdi-v6',
      'roboto-font',
      'material-icons',
      'material-icons-outlined'
    ],

    build: {
      vueRouterMode: 'history'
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

    animations: []
  }
})
