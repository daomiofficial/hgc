/**
 * Reaktive Fassade für den globalen Icon-Service: Die Schnellstart-Buttons
 * der Storyline dürfen sich ändern, ohne dass Antwort-Buttons neu gebaut
 * werden müssen.
 */

import {resolveResponseIcon} from '@/data/appIcons'
import {useStoreStoryline} from '@/stores/storyline/storeStoryline'

export function useAppIcons() {
  const storylineStore = useStoreStoryline()

  function responseIcon(response) {
    return resolveResponseIcon(response, {
      quickButtons: storylineStore.quickButtons
    })
  }

  return {
    responseIcon
  }
}
