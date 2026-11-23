import { boot } from 'quasar/wrappers'
import { createI18n } from 'vue-i18n'
import messages from '@/i18n'
import {currentAppLocale} from '@/i18n/locale'

const i18n = createI18n({
  locale: currentAppLocale.value, // Startwert: Browsersprache (Session-Switch möglich)
  fallbackLocale: 'en',
  silentFallbackWarn: true,
  messages, // set source of messages
  legacy: false
})

export default boot(({ app }) => {
  document.documentElement.lang = currentAppLocale.value

  // Set i18n instance on app
  app.use(i18n)
})

export { i18n }
