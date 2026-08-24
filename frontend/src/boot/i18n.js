import { boot } from 'quasar/wrappers'
import { createI18n } from 'vue-i18n'
import messages from 'src/i18n'

const i18n = createI18n({
  locale: navigator.language, // set global language by browser
  // locale: 'en', // set global language manually
  fallbackLocale: 'en',
  silentFallbackWarn: true,
  messages, // set source of messages
  legacy: false
})

export default boot(({ app }) => {
  // Set i18n instance on app
  app.use(i18n)
})

export { i18n }
