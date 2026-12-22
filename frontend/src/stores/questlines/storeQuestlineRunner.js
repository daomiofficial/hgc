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
 * - `interval`:    alle X Minuten (`intervalMinutes`) – Start, Rückkehr und
 *                  ein minütlicher Tick prüfen die Fälligkeit.
 * - `time-window`: einmal pro Tag im Fenster ab `timeOfDay`
 *                  (`timeWindowMinutes`).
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
import {
  normalizeQuestlineIntervalMinutes,
  normalizeQuestlineWindowBeforeMinutes,
  normalizeQuestlineWindowAfterMinutes
} from '@/data/questlines/questlineTriggers'
import {emitStorylineEvent} from '@/data/storyline/storylineEvents'
import {
  DAILY_START_QUESTLINE_SEED_ID,
  STORYLINE_KEEPER_QUESTLINE_SEED_ID
} from '@/data/questlines/seedQuestlines'
import {useStoreQuestlines} from '@/stores/questlines/storeQuestlines'
import {useStoreSleep} from '@/stores/RLG/storeSleep'
import {averageWakeMinutes} from '@/utils/sleep/sleepAverage'
import {useWakeWindow} from '@/composables/useWakeWindow'
import {isMinutesInWindow} from '@/services/sleep/wakeWindow'

// Schutz gegen Doppel-Trigger: visibilitychange + focus feuern bei der
// Rückkehr oft direkt hintereinander.
const RETURN_COOLDOWN_MS = 2000

// Prüfintervall für `interval`/`time-window`; 1 Minute reicht für
// „alle 2 Stunden“ und Uhrzeiten.
const TIMED_TRIGGER_TICK_MS = 60_000

// Kurze Pause zwischen zwei Questlines, damit der Dialog sauber wechselt
// (muss länger sein als die Slide-Down-Animation des Dialogs).
const QUEUE_GAP_MS = 350

export const useStoreQuestlineRunner = defineStore(
  'storeQuestlineRunner',
  () => {
    const questlineStore = useStoreQuestlines()
    const sleepStore = useStoreSleep()
    const {getEffectiveWakeWindow} = useWakeWindow()

    // region STATE

    const queue = ref([])
    const currentId = ref(null)
    const stepIndex = ref(0)
    const visible = ref(false)
    // Pro Questline-Lauf: stabile ID für den Storyline-Verlauf und Flag, ob
    // der Nutzer eine echte Modul-/Seiten-Interaktion ausgelöst hat.
    const runId = ref(null)
    const runUsed = ref(false)
    // Solange ein RLG-Modul-Dialog offen ist, darf die Queue nicht weiter-
    // laufen (sonst startet die nächste Questline hinter dem Modul).
    const queuePaused = ref(false)

    let initialized = false
    let wasAway = false
    let lastReturnAt = 0
    let queueTimer = null
    let timedTriggerTimer = null
    // Tagesanfang markiert `lastRunAt` erst bei echter Nutzeraktion/
    // Abschluss (nicht beim Öffnen), damit ein Reload die Questline im
    // Wake-Fenster erneut starten kann. Guard gegen Doppel-Markierung.
    let completionMarked = false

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

    function blockParentId(block) {
      return String(block?.parentResponseId || '')
    }

    function siblingBlocks(block) {
      const parentId = blockParentId(block)

      return playableBlocks.value.filter(
        item => blockParentId(item) === parentId
      )
    }

    function nextSiblingBlock(block) {
      if (!block) {
        return null
      }

      const siblings = siblingBlocks(block)
      const index = siblings.findIndex(item => item.id === block.id)

      return index === -1 ? null : siblings[index + 1] ?? null
    }

    function previousSiblingBlock(block) {
      if (!block) {
        return null
      }

      const siblings = siblingBlocks(block)
      const index = siblings.findIndex(item => item.id === block.id)

      return index <= 0 ? null : siblings[index - 1] ?? null
    }

    /**
     * Dialog, in dem die aktuelle Antwort steht. Dient als Rückweg, wenn
     * ein Unterdialog keinen vorherigen Geschwister-Dialog hat.
     */
    function parentBlockOf(block) {
      const parentResponseId = blockParentId(block)

      if (!parentResponseId) {
        return null
      }

      const parent = (currentQuestline.value?.blocks ?? []).find(
        item => (item.responses ?? []).some(
          response => response.id === parentResponseId
        )
      )

      if (!parent || isRichTextEmpty(parent.text)) {
        return null
      }

      return parent
    }

    function firstRootIndex() {
      return playableBlocks.value.findIndex(
        block => blockParentId(block) === ''
      )
    }

    function hasPlayableRoot(questline) {
      return (questline?.blocks ?? []).some(
        block => !isRichTextEmpty(block.text) && !blockParentId(block)
      )
    }

    /**
     * Aktionen ohne Dialog (Weg A): Buttons auf Questline-Ebene. Nur ein
     * Titel macht sie sichtbar – der Narrator blendet unbenannte aus.
     */
    function hasQuestlineActions(questline) {
      return (questline?.actions ?? []).some(
        action => String(action?.title || '').trim() !== ''
      )
    }

    /**
     * Spielfähig = Text-Blöcke ODER Aktionen. Vorher verlangte der Runner
     * zwingend einen Wurzel-Block mit Text; eine reine Aktions-Questline
     * galt dadurch als leer und ließ sich nicht starten.
     */
    function hasPlayableContent(questline) {
      return hasPlayableRoot(questline) || hasQuestlineActions(questline)
    }

    /**
     * Erster spielbarer Unterdialog einer Antwort. Die Besitzerkante liegt
     * in `parentResponseId`; `nextBlockId` bleibt für Verweise.
     */
    function responseChildBlock(response) {
      const responseId = String(response?.id || '').trim()

      if (!responseId) {
        return null
      }

      return playableBlocks.value.find(
        block => blockParentId(block) === responseId
      ) ?? null
    }

    function followResponseBranch(response) {
      const child = responseChildBlock(response)

      if (child) {
        return jumpToBlock(child.id)
      }

      const referenceId = String(response?.nextBlockId || '').trim()

      return referenceId ? jumpToBlock(referenceId) : false
    }

    const currentBlock = computed(
      () => playableBlocks.value[stepIndex.value] ?? null
    )

    const stepCount = computed(() => playableBlocks.value.length)

    const isLastStep = computed(() => {
      const block = currentBlock.value

      if (!block) {
        return true
      }

      if ((block.nextMode ?? 'auto') === 'end') {
        return true
      }

      if (block.nextMode === 'block') {
        return !playableBlocks.value.some(
          item => item.id === block.nextBlockId
        )
      }

      return !nextSiblingBlock(block)
    })

    const isFirstStep = computed(() => {
      const block = currentBlock.value

      return !previousSiblingBlock(block) && !parentBlockOf(block)
    })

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
      questlineStore.loadStore().finally(() => {
        runStartupTriggers()
        startTimedTriggers()
      })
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
      stopTimedTriggers()
    }

    function startTimedTriggers() {
      if (timedTriggerTimer === null) {
        timedTriggerTimer = setInterval(
          checkTimedTriggers,
          TIMED_TRIGGER_TICK_MS
        )
      }
    }

    function stopTimedTriggers() {
      if (timedTriggerTimer !== null) {
        clearInterval(timedTriggerTimer)
        timedTriggerTimer = null
      }
    }

    // endregion LIFECYCLE


    // region TRIGGER

    function runStartupTriggers() {
      for (const questline of questlineStore.questlines) {
        // Der Keeper darf nie beim App-Start/Reload starten – auch wenn ein
        // alter gespeicherter Stand versehentlich `app-open` trägt.
        if (questline.id === STORYLINE_KEEPER_QUESTLINE_SEED_ID) {
          continue
        }

        if (questline.active && questline.trigger === 'app-open') {
          enqueueQuestline(questline)
        }
      }

      // session-start, interval und time-window prüft der gemeinsame Tick.
      checkTimedTriggers()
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
      checkTimedTriggers()
    }

    /**
     * Prüft `session-start`, `interval` und `time-window`. Wird beim Start,
     * bei Rückkehr und minütlich aufgerufen; im Hintergrund passiert nichts,
     * der nächste sichtbare Tick holt es nach.
     */
    function checkTimedTriggers() {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') {
        return
      }

      const now = Date.now()
      const today = getLocalDateKey(new Date(now))

      for (const questline of questlineStore.questlines) {
        if (!questline.active) {
          continue
        }

        if (questline.trigger === 'session-start') {
          const lastRunKey = questline.lastRunAt
            ? getLocalDateKey(new Date(questline.lastRunAt))
            : null

          if (lastRunKey !== today) {
            enqueueQuestline(questline)
          }

          continue
        }

        if (questline.trigger === 'interval') {
          if (isIntervalDue(questline, now)) {
            enqueueQuestline(questline)
          }

          continue
        }

        if (questline.trigger === 'time-window' || questline.trigger === 'wake-window') {
          if (isOutsideTimeWindow(questline, now)) {
            continue
          }

          const lastRunKey = questline.lastRunAt
            ? getLocalDateKey(new Date(questline.lastRunAt))
            : null

          if (lastRunKey !== today) {
            enqueueQuestline(questline)
          }
        }
      }
    }

    /**
     * Liegt die Questline außerhalb ihres Zeitfensters? (Für `time-window`
     * und `wake-window`.) Außerhalb darf sie weder automatisch noch manuell
     * starten.
     *
     * `time-window` nutzt `dynamicWakeWindow` über das gemeinsame
     * `getEffectiveWakeWindow` (dynamischer Präsenz-/Wake-Median ±3 h, sonst
     * manuelles Fenster; zu wenig Daten fallen sauber auf manuell zurück).
     * Start + Dauer werden zirkulär geprüft, damit Fenster über Mitternacht
     * funktionieren.
     *
     * @param {Object} questline
     * @param {number} now
     * @returns {boolean}
     */
    function isOutsideTimeWindow(questline, now = Date.now()) {
      if (
        questline.trigger !== 'time-window' &&
        questline.trigger !== 'wake-window'
      ) {
        return false
      }

      const date = new Date(now)
      const minutesNow = (date.getHours() * 60) + date.getMinutes()

      if (questline.trigger === 'time-window') {
        const effective = getEffectiveWakeWindow(questline, now)

        return !isMinutesInWindow(
          minutesNow,
          effective.startMinutes,
          effective.durationMinutes
        )
      }

      const center = averageWakeMinutes(sleepStore.entries, {now})
      const before = normalizeQuestlineWindowBeforeMinutes(
        questline.timeWindowBeforeMinutes
      )
      const after = normalizeQuestlineWindowAfterMinutes(
        questline.timeWindowAfterMinutes,
        questline.timeWindowMinutes
      )
      const elapsed = minutesNow - center

      return elapsed < -before || elapsed > after
    }

    function isIntervalDue(questline, now) {
      const intervalMs =
        normalizeQuestlineIntervalMinutes(questline.intervalMinutes) * 60_000
      // Ohne bisherigen Lauf zählt die Anlage der Questline als Startpunkt.
      const base = Number(questline.lastRunAt) || Number(questline.createdAt)

      return Number.isFinite(base) && base > 0 && now - base >= intervalMs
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

      // Zeitfenster-Questlines starten nur innerhalb ihres Fensters.
      if (isOutsideTimeWindow(questline)) {
        return false
      }

      const hasContent = hasPlayableContent(questline)

      if (!hasContent) {
        return false
      }

      if (currentId.value === questline.id) {
        return false
      }

      if (queue.value.some(item => item.id === questline.id)) {
        return false
      }

      // Keeper ist reiner Fallback: Sobald eine echte Questline startet,
      // weicht er sofort, damit die Pipeline frei ist.
      if (
        currentQuestline.value?.trigger === 'storyline-route' &&
        questline.id !== STORYLINE_KEEPER_QUESTLINE_SEED_ID
      ) {
        close()
      }

      if (currentId.value === null && queue.value.length === 0) {
        openQuestline(questline)
        return true
      }

      queue.value.push({id: questline.id})

      return true
    }

    /**
     * Bricht die laufende Questline (und die Warteschlange) ab und öffnet
     * die angegebene Questline sofort. Für den Schnellstart-Wechsel in der
     * Storyline gedacht.
     */
    function openQuestlineNow(id) {
      const questline = questlineStore.getQuestline(id)

      if (!questline || !questline.active) {
        return false
      }

      if (isOutsideTimeWindow(questline)) {
        return false
      }

      const hasContent = hasPlayableContent(questline)

      if (!hasContent) {
        return false
      }

      abandonUnusedRun()
      clearQueueTimer()
      queue.value = []
      openQuestline(questline)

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
      if (currentId.value && currentId.value !== questline.id) {
        completeDeferredRun()
        abandonUnusedRun()
      }

      clearQueueTimer()

      currentId.value = questline.id
      completionMarked = false
      const startIndex = firstRootIndex()

      // Kein Wurzel-Dialog, aber Aktionen: Der Narrator öffnet als
      // Aktions-Fläche (stepIndex = -1, kein Text, nur Buttons).
      if (startIndex === -1 && !hasQuestlineActions(questline)) {
        // Weder Dialog noch Aktion: Die Questline hat keinen Start.
        currentId.value = null
        scheduleNext()

        return
      }

      stepIndex.value = startIndex
      visible.value = true
      runId.value = crypto.randomUUID()
      runUsed.value = false
      queuePaused.value = false

      if (questline.id !== DAILY_START_QUESTLINE_SEED_ID) {
        questlineStore.markQuestlineRun(questline.id)
      }
    }

    /**
     * Markiert den Tagesanfang-Lauf einmalig als abgeschlossen/gesehen.
     * Nur wenn er gerade läuft und noch nicht markiert wurde (Guard gegen
     * Doppel-Saves und gegen Läufe anderer Questlines).
     */
    function completeDeferredRun() {
      const id = currentId.value

      if (
        !id ||
        id !== DAILY_START_QUESTLINE_SEED_ID ||
        completionMarked
      ) {
        return false
      }

      completionMarked = true
      questlineStore.markQuestlineRun(id)

      return true
    }

    /**
     * Markiert den aktuellen Lauf als genutzt, sobald eine Antwort eine
     * Seite/ein Modul öffnet (nicht bei next/close oder bloßer Vorschlags-
     * Auswahl).
     */
    function markRunUsed() {
      if (currentId.value) {
        runUsed.value = true
        completeDeferredRun()
      }
    }

    /**
     * Nutzer hat eine Antwort/Aktion ausgeführt (auch `next`/`close`).
     * Für den Tagesanfang ist erst das ein „echter“ Lauf.
     */
    function markRunResponded() {
      if (currentId.value) {
        completeDeferredRun()
      }
    }

    /**
     * Entfernt den Verlauf eines Laufs, wenn der Nutzer ihn nur durch-
     * geblättert und wieder geschlossen hat.
     */
    function abandonUnusedRun() {
      if (!runId.value || runUsed.value) {
        return
      }

      emitStorylineEvent({
        type: 'questline-abandoned',
        runId: runId.value
      })
      runUsed.value = true
    }

    function next() {
      if (!visible.value) {
        return
      }

      const block = currentBlock.value
      const mode = block?.nextMode ?? 'auto'

      if (mode === 'end') {
        close()

        return
      }

      if (mode === 'block') {
        const targetIndex = playableBlocks.value.findIndex(
          item => item.id === block.nextBlockId
        )

        if (targetIndex === -1) {
          close()

          return
        }

        stepIndex.value = targetIndex

        return
      }

      const sibling = nextSiblingBlock(block)

      if (!sibling) {
        close()

        return
      }

      const siblingIndex = playableBlocks.value.findIndex(
        item => item.id === sibling.id
      )

      if (siblingIndex === -1) {
        close()

        return
      }

      stepIndex.value = siblingIndex
    }

    function previous() {
      if (!visible.value) {
        return
      }

      const block = currentBlock.value
      const target = previousSiblingBlock(block) ?? parentBlockOf(block)

      if (!target) {
        return
      }

      const index = playableBlocks.value.findIndex(
        item => item.id === target.id
      )

      if (index !== -1) {
        stepIndex.value = index
      }
    }

    /**
     * Springt innerhalb der laufenden Questline zu einem bestimmten Block.
     * Wird von Antworten (erster Unterdialog oder `nextBlockId`-Verweis)
     * genutzt.
     */
    function jumpToBlock(blockId) {
      const id = String(blockId || '').trim()

      if (!id || !currentId.value) {
        return false
      }

      const index = playableBlocks.value.findIndex(block => block.id === id)

      if (index === -1 || index === stepIndex.value) {
        return false
      }

      stepIndex.value = index

      return true
    }

    function close() {
      completeDeferredRun()
      abandonUnusedRun()

      visible.value = false
      currentId.value = null
      stepIndex.value = 0
      runId.value = null
      runUsed.value = false
      completionMarked = false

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

      if (queuePaused.value || queue.value.length === 0) {
        return
      }

      queueTimer = setTimeout(showNextQueued, QUEUE_GAP_MS)
    }

    function pauseQueue() {
      queuePaused.value = true
      clearQueueTimer()
    }

    function resumeQueue() {
      if (!queuePaused.value) {
        return
      }

      queuePaused.value = false

      if (currentId.value === null) {
        scheduleNext()
      }
    }

    function showNextQueued() {
      queueTimer = null

      if (queuePaused.value || currentId.value !== null) {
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
      runId,
      runUsed,
      queuePaused,

      currentQuestline,
      currentBlock,
      stepCount,
      isLastStep,
      isFirstStep,

      init,
      destroy,

      startQuestline,
      openQuestlineNow,
      markRunUsed,
      markRunResponded,
      pauseQueue,
      resumeQueue,
      next,
      previous,
      jumpToBlock,
      followResponseBranch,
      close,
      stopQuestline
    }

    // endregion PUBLIC API
  }
)
