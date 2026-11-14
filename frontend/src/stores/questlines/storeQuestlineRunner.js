/**
 * -------------------------------------------------------------------------
 * Questline Runner
 *
 * Beschreibung:
 * Führt aktive Session-Questlines aus (Phase 1: reine Text-Anzeige).
 * Der Store ist NICHT persistiert – er hält nur die laufende Warteschlange
 * und den aktuellen Narrator-Schritt.
 *
 * Trigger (Phase 1):
 * - `app-open`:    einmal pro App-Start (jeder Seiten-Reload zählt).
 * - `app-return`:  wenn der Nutzer zur App zurückkehrt (Tab-/Fensterwechsel).
 * - `session-start`: einmal pro Kalendertag (Gating über `lastRunAt`).
 * - `manual`:      startet nur über den Start-Button der Seite.
 *
 * Mehrere fällige Questlines werden nacheinander abgespielt. Eine Questline
 * mit leerem Inhalt wird übersprungen.
 * -------------------------------------------------------------------------
 */

import {computed, ref} from 'vue'
import {defineStore} from 'pinia'

import {getLocalDateKey} from '@/utils/dateUtils'
import {isRichTextEmpty} from '@/utils/richText'
import {useStoreQuestlines} from '@/stores/questlines/storeQuestlines'

// Schutz gegen Doppel-Trigger: visibilitychange + focus feuern bei der
// Rückkehr oft direkt hintereinander.
const RETURN_COOLDOWN_MS = 2000

// Kurze Pause zwischen zwei Questlines, damit der Dialog sauber wechselt
// (muss länger sein als die Slide-Down-Animation des Dialogs).
const QUEUE_GAP_MS = 350

export const useStoreQuestlineRunner = defineStore(
  'storeQuestlineRunner',
  () => {
    const questlineStore = useStoreQuestlines()

    // region STATE

    const queue = ref([])
    const currentId = ref(null)
    const stepIndex = ref(0)
    const visible = ref(false)

    let initialized = false
    let wasAway = false
    let lastReturnAt = 0
    let queueTimer = null

    // endregion STATE


    // region COMPUTED

    const currentQuestline = computed(
      () => questlineStore.getQuestline(currentId.value)
    )

    /**
     * Nur Blöcke mit sichtbarem Inhalt kommen in den Narrator – der Editor
     * erlaubt bewusst auch leere Text-Blöcke.
     */
    const playableBlocks = computed(
      () => (currentQuestline.value?.blocks ?? []).filter(
        block => !isRichTextEmpty(block.text)
      )
    )

    const currentBlock = computed(
      () => playableBlocks.value[stepIndex.value] ?? null
    )

    const stepCount = computed(() => playableBlocks.value.length)

    const isLastStep = computed(
      () => stepIndex.value >= stepCount.value - 1
    )

    const isFirstStep = computed(
      () => stepIndex.value <= 0
    )

    // endregion COMPUTED


    // region LIFECYCLE

    function init() {
      if (initialized) {
        return
      }

      initialized = true

      document.addEventListener('visibilitychange', handleVisibilityChange)
      window.addEventListener('focus', handleWindowFocus)
      window.addEventListener('blur', handleWindowBlur)

      // Erst nach dem Laden der Questlines starten, sonst wäre die Liste
      // beim App-Start noch leer.
      questlineStore.loadStore().finally(runStartupTriggers)
    }

    function destroy() {
      if (!initialized) {
        return
      }

      initialized = false

      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', handleWindowFocus)
      window.removeEventListener('blur', handleWindowBlur)

      clearQueueTimer()
    }

    // endregion LIFECYCLE


    // region TRIGGER

    function runStartupTriggers() {
      const today = getLocalDateKey(new Date())

      for (const questline of questlineStore.questlines) {
        if (!questline.active) {
          continue
        }

        if (questline.trigger === 'app-open') {
          enqueueQuestline(questline)
          continue
        }

        if (questline.trigger === 'session-start') {
          const lastRunKey = questline.lastRunAt
            ? getLocalDateKey(new Date(questline.lastRunAt))
            : null

          if (lastRunKey !== today) {
            enqueueQuestline(questline)
          }
        }
      }
    }

    function enqueueByTrigger(trigger) {
      for (const questline of questlineStore.questlines) {
        if (questline.active && questline.trigger === trigger) {
          enqueueQuestline(questline)
        }
      }
    }

    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        wasAway = true
        return
      }

      if (wasAway) {
        wasAway = false
        triggerReturn()
      }
    }

    function handleWindowBlur() {
      // Fokus in ein eingebettetes iframe (z. B. YouTube) löst ebenfalls
      // ein blur aus – das ist kein Verlassen der App. Nach dem Event
      // prüfen, ob das Dokument noch irgendwo Fokus hat.
      setTimeout(() => {
        if (!document.hasFocus()) {
          wasAway = true
        }
      }, 0)
    }

    function handleWindowFocus() {
      if (!wasAway) {
        return
      }

      wasAway = false
      triggerReturn()
    }

    function triggerReturn() {
      const now = Date.now()

      if (now - lastReturnAt < RETURN_COOLDOWN_MS) {
        return
      }

      lastReturnAt = now

      enqueueByTrigger('app-return')
    }

    // endregion TRIGGER


    // region PLAYBACK

    /**
     * @param {Object} questline
     * @returns {boolean} true, wenn die Questline eingeplant/gestartet wurde
     */
    function enqueueQuestline(questline) {
      if (!questline || !questline.active) {
        return false
      }

      const hasContent = (questline.blocks ?? []).some(
        block => !isRichTextEmpty(block.text)
      )

      if (!hasContent) {
        return false
      }

      if (currentId.value === questline.id) {
        return false
      }

      if (queue.value.some(item => item.id === questline.id)) {
        return false
      }

      if (currentId.value === null && queue.value.length === 0) {
        openQuestline(questline)
        return true
      }

      queue.value.push({id: questline.id})

      return true
    }

    /**
     * Öffentlicher Einstieg für den Start-Button der Questlines-Seite.
     * Erwartet, dass die Questline vorher aktiviert wurde.
     */
    function startQuestline(id) {
      return enqueueQuestline(questlineStore.getQuestline(id))
    }

    function openQuestline(questline) {
      clearQueueTimer()

      currentId.value = questline.id
      stepIndex.value = 0
      visible.value = true

      questlineStore.markQuestlineRun(questline.id)
    }

    function next() {
      if (!visible.value) {
        return
      }

      if (stepIndex.value < stepCount.value - 1) {
        stepIndex.value++

        return
      }

      close()
    }

    function previous() {
      if (!visible.value || stepIndex.value <= 0) {
        return
      }

      stepIndex.value--
    }

    function close() {
      visible.value = false
      currentId.value = null
      stepIndex.value = 0

      scheduleNext()
    }

    /**
     * Entfernt eine Questline aus Warteschlange und Anzeige – z. B. wenn
     * der Nutzer sie deaktiviert oder löscht.
     */
    function stopQuestline(id) {
      queue.value = queue.value.filter(item => item.id !== id)

      if (currentId.value === id) {
        close()
      }
    }

    function scheduleNext() {
      clearQueueTimer()

      if (queue.value.length === 0) {
        return
      }

      queueTimer = setTimeout(showNextQueued, QUEUE_GAP_MS)
    }

    function showNextQueued() {
      queueTimer = null

      if (currentId.value !== null) {
        return
      }

      while (queue.value.length > 0) {
        const item = queue.value.shift()
        const questline = questlineStore.getQuestline(item.id)

        if (questline && questline.active) {
          openQuestline(questline)

          return
        }
      }
    }

    function clearQueueTimer() {
      if (queueTimer !== null) {
        clearTimeout(queueTimer)
        queueTimer = null
      }
    }

    // endregion PLAYBACK


    // region PUBLIC API

    return {
      queue,
      currentId,
      stepIndex,
      visible,

      currentQuestline,
      currentBlock,
      stepCount,
      isLastStep,
      isFirstStep,

      init,
      destroy,

      startQuestline,
      next,
      previous,
      close,
      stopQuestline
    }

    // endregion PUBLIC API
  }
)
