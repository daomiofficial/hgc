import {useLanguageText} from '@/composables/useLanguageText'

/**
 * Zentrale Beschriftung für Questlines und Schnellstart-Buttons.
 *
 * Seeds liefern DE/EN direkt in `hgc-language-texts`; Nicht-Seeds fallen
 * auf ihren gespeicherten Titel/z ihr Label zurück, bis der Nutzer im
 * Sprachtext-Editor etwas ergänzt.
 */
export function useQuestlineLabels() {
  const {resolveText} = useLanguageText()

  function questlineTitle(questline) {
    if (!questline) {
      return ''
    }

    return resolveText({
      context: 'questline',
      entityId: questline.id,
      field: 'title',
      fallback: questline.title
    })
  }

  function quickButtonLabel(button) {
    if (!button) {
      return ''
    }

    return resolveText({
      context: 'quick-button',
      entityId: button.id,
      field: 'label',
      fallback: button.label
    })
  }

  function quickButtonSubtitle(button) {
    if (!button) {
      return ''
    }

    return resolveText({
      context: 'quick-button',
      entityId: button.id,
      field: 'subtitle',
      fallback: button.subtitle
    })
  }

  function blockTitle(block) {
    if (!block) {
      return ''
    }

    return resolveText({
      context: 'questline-block',
      entityId: block.id,
      field: 'title',
      fallback: block.title
    })
  }

  function responseTitle(response) {
    if (!response) {
      return ''
    }

    return resolveText({
      context: 'questline-response',
      entityId: response.id,
      field: 'title',
      fallback: response.title
    })
  }

  return {
    questlineTitle,
    quickButtonLabel,
    quickButtonSubtitle,
    blockTitle,
    responseTitle
  }
}
