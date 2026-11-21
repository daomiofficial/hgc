import { boot } from 'quasar/wrappers'
import { createI18n } from 'vue-i18n'
import messages from '@/i18n'
import {currentAppLocale, loadAppLocale} from '@/i18n/locale'

const i18n = createI18n({
  locale: currentAppLocale.value, // Browsersprache, bis die gespeicherte Wahl geladen ist
  fallbackLocale: 'en',
  silentFallbackWarn: true,
  messages, // set source of messages
  legacy: false
})

export default boot(async ({ app }) => {
  const locale = await loadAppLocale()

  i18n.global.locale.value = locale
  document.documentElement.lang = locale

  // Set i18n instance on app
  app.use(i18n)
})

export { i18n }
