/**
 * Reaktive Fassade für user-eigene Sprachtexte.
 *
 * Die Auflösungsreihenfolge ist User-Override → i18n → Fallback.
 * Die eigentliche Persistenz liegt in `useStoreLanguageTexts`.
 */

import {computed} from 'vue'
import {useI18n} from 'vue-i18n'

import {currentAppLocale, normalizeAppLocale} from '@/i18n/locale'
import {
  resolveLanguageText
} from '@/services/i18n/languageTextService'
import {useStoreLanguageTexts} from '@/stores/i18n/storeLanguageTexts'

export function useLanguageText() {
  const store = useStoreLanguageTexts()
  const {t, te} = useI18n({useScope: 'global'})

  const currentLocale = computed(
    () => normalizeAppLocale(currentAppLocale.value)
  )

  function i18nValue(i18nKey, locale) {
    if (!i18nKey || !te(i18nKey)) {
      return ''
    }

    return t(i18nKey, {}, {locale})
  }

  function defaultText({i18nKey = '', fallback = '', locale} = {}) {
    const target = normalizeAppLocale(locale ?? currentLocale.value)

    return resolveLanguageText({
      i18nValue: i18nValue(i18nKey, target),
      fallback
    })
  }

  function resolveText({
    context,
    entityId,
    field = 'label',
    fallback = '',
    i18nKey = '',
    locale
  } = {}) {
    const target = normalizeAppLocale(locale ?? currentLocale.value)

    return resolveLanguageText({
      override: store.getText({
        context,
        entityId,
        field,
        locale: target
      }),
      i18nValue: i18nValue(i18nKey, target),
      fallback
    })
  }

  function getText({context, entityId, field = 'label', locale} = {}) {
    return store.getText({
      context,
      entityId,
      field,
      locale: normalizeAppLocale(locale ?? currentLocale.value)
    })
  }

  function setText({
    context,
    entityId,
    field = 'label',
    locale,
    value
  } = {}) {
    return store.setText({
      context,
      entityId,
      field,
      locale: normalizeAppLocale(locale ?? currentLocale.value),
      value
    })
  }

  function removeText({context, entityId, field = 'label', locale} = {}) {
    return store.removeText({
      context,
      entityId,
      field,
      locale: normalizeAppLocale(locale ?? currentLocale.value)
    })
  }

  return {
    currentLocale,
    defaultText,
    resolveText,
    getText,
    setText,
    removeText
  }
}
