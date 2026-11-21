/**
 * -------------------------------------------------------------------------
 * RLG Module Dialog Store
 *
 * Beschreibung:
 * Öffnet ein RLG-Modul in `RLGModuleDialog.vue` – unabhängig davon, ob die
 * RLG-Seite gerade sichtbar ist. Bewusst NUR Speicherzustand (kein
 * Storage-Key, kein Sync): Es wird nichts persistiert, nur ein Dialog
 * geöffnet.
 *
 * Erster geplanter Nutzer: Questline-Antworten und Storyline-Buttons.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

export const useRLGModuleDialogStore = defineStore(
  'RLGModuleDialog',
  () => {

    // region STATE

    const open = ref(false)
    const moduleId = ref('')
    const moduleType = ref('')
    const title = ref('')
    const persistent = ref(false)

    // endregion STATE


    // region FUNCTIONS

    /**
     * Öffnet den Modul-Dialog.
     *
     * @param {Object} [options]
     * @param {string} [options.moduleId] Konkretes Modul (bevorzugt)
     * @param {string} [options.moduleType] Sonst erster Eintrag dieses Typs
     * @param {string} [options.title] Optionaler eigener Kopftitel
     * @param {boolean} [options.persistent] Klick außerhalb schließt nicht
     */
    function openModule({
      moduleId: id = '',
      moduleType: type = '',
      title: caption = '',
      persistent: lock = false
    } = {}) {
      moduleId.value = id
      moduleType.value = type
      title.value = caption
      persistent.value = lock
      open.value = true
    }

    function close() {
      open.value = false
    }

    // endregion FUNCTIONS


    // region PUBLIC API

    return {
      open,
      moduleId,
      moduleType,
      title,
      persistent,

      openModule,
      close
    }

    // endregion PUBLIC API
  }
)
