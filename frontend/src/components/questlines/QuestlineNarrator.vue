<template>
  <!--
    Globaler Narrator: liegt in MainLayout über allen Seiten, damit
    App-Trigger (Öffnen/Rückkehr) unabhängig von der aktuellen Route
    funktionieren.
  -->
  <q-dialog
    :model-value="runner.visible"
    position="bottom"
    persistent
    transition-show="slide-up"
    transition-hide="slide-down"
    @update:model-value="ignoreDialogUpdate"
  >
    <q-card
      v-if="runner.currentQuestline"
      class="questline-narrator"
      :class="{'questline-narrator--with-character': showCharacter}"
    >
      <!-- HEADER -->
      <q-card-section class="questline-narrator__header">
        <q-icon
          name="mdi-account-voice"
          size="26px"
          color="primary"
          class="questline-narrator__icon"
        />

        <div class="questline-narrator__heading">
          <div class="questline-narrator__title">
            {{ runner.currentQuestline.title }}
          </div>
          <div class="text-caption text-grey-6">
            <template v-if="narratorName">{{ narratorName }} · </template>
            Schritt {{ runner.stepIndex + 1 }} von {{ runner.stepCount }}
            <span v-if="isTyping"> · schreibt …</span>
          </div>
        </div>

        <q-space/>

        <q-btn
          v-if="questlineIntroBlocked"
          class="toolbar-btn q-mr-xs"
          flat
          round
          dense
          color="primary"
          icon="mdi-volume-high"
          aria-label="Ton starten"
          @click="resumeIntroSound"
        >
          <q-tooltip>Ton starten</q-tooltip>
        </q-btn>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="close"
          aria-label="Questline schließen"
          @click="runner.close"
        >
          <q-tooltip>Questline schließen</q-tooltip>
        </q-btn>
      </q-card-section>

      <q-separator/>

      <!--
        TEXTBUBBLE: Klick/Touch vervollständigt zuerst den laufenden Text.
        Ist der Text schon vollständig, geht es zur nächsten Nachricht.
      -->
      <div class="questline-narrator__content">
        <q-card-section
          ref="bodyRef"
          class="questline-narrator__body"
          tabindex="0"
          role="button"
          :aria-label="textBubbleLabel"
          @click="handleTextClick"
          @keydown.enter.prevent="advance"
          @keydown.space.prevent="advance"
        >
          <div
            ref="textWrapRef"
            class="questline-narrator__text"
          >
            <RichTextView
              v-if="runner.currentBlock"
              :key="runner.currentBlock.id"
              :model-value="runner.currentBlock.text"
            />

            <div
              v-else
              class="text-caption text-grey-6"
            >
              Diese Questline hat keine Inhalte.
            </div>
          </div>
        </q-card-section>

        <!-- OPTIONAL: Charakterbild als "sprechender Narrator" rechts -->
        <div
          v-if="showCharacter"
          class="questline-narrator__character"
        >
          <q-img
            :src="displayImageUrl"
            fit="contain"
            class="questline-narrator__portrait"
          >
            <template #error>
              <div class="questline-narrator__character-error">
                <q-icon name="mdi-image-off-outline" size="26px"/>
                <span class="text-caption">Bild nicht erreichbar</span>
              </div>
            </template>
          </q-img>

          <span
            v-if="narratorName"
            class="questline-narrator__character-label"
          >
            {{ narratorName }}
          </span>
        </div>
      </div>

      <!-- ANTWORTMÖGLICHKEITEN DES AKTUELLEN INHALTS -->
      <div
        v-if="currentResponses.length"
        class="questline-narrator__responses"
      >
        <q-btn
          v-for="response in currentResponses"
          :key="response.id"
          outline
          no-caps
          color="primary"
          :icon="responseIcon(response)"
          :label="response.title"
          :disable="!isResponseActionable(response)"
          @click.stop="handleResponse(response)"
        >
          <q-tooltip>{{ responseTooltip(response) }}</q-tooltip>
        </q-btn>
      </div>

      <q-separator/>

      <!-- ACTIONS: links Zurück, mittig Storyline-Sprung, rechts Weiter/Schließen -->
      <q-card-actions class="questline-narrator__actions">
        <div class="questline-narrator__actions-side">
          <q-btn
            class="toolbar-btn"
            round
            flat
            dense
            icon="mdi-arrow-left"
            aria-label="Vorheriger Text"
            :disable="runner.isFirstStep"
            @click.stop="goPrevious"
          >
            <q-tooltip>Zurück</q-tooltip>
          </q-btn>
        </div>

        <div class="questline-narrator__actions-center">
          <q-btn
            v-if="!isStorylinePage"
            class="toolbar-btn"
            flat
            round
            dense
            color="primary"
            icon="mdi-book-open-page-variant-outline"
            aria-label="Zur Storyline"
            @click.stop="goToStoryline"
          >
            <q-tooltip>Zur Storyline</q-tooltip>
          </q-btn>
        </div>

        <div
          class="questline-narrator__actions-side
            questline-narrator__actions-side--end"
        >
          <q-btn
            v-if="!runner.isLastStep"
            round
            unelevated
            color="primary"
            icon="mdi-arrow-right"
            :aria-label="isTyping ? 'Text vollständig anzeigen' : 'Nächster Text'"
            @click.stop="advance"
          >
            <q-tooltip>{{ isTyping ? 'Text vollständig anzeigen' : 'Weiter' }}</q-tooltip>
          </q-btn>

          <q-btn
            v-else
            unelevated
            no-caps
            color="primary"
            label="Schließen"
            icon-right="mdi-check"
            @click.stop="runner.close"
          />
        </div>
      </q-card-actions>
    </q-card>
  </q-dialog>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {useRoute, useRouter} from 'vue-router'

import RichTextView from '@/components/general/RichTextView.vue'
import {APP_ROUTES} from '@/data/appRoutes'
import {
  normalizeNarratorImageUrl,
  normalizeQuestlineNarratorMode
} from '@/data/questlines/questlineNarratorModes'
import {resolveQuestlineResponseTrigger} from '@/data/questlines/questlineResponseTriggers'
import {normalizeQuestlineSoundUrl} from '@/data/questlines/questlineSounds'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {emitStorylineEvent} from '@/data/storyline/storylineEvents'
import {
  playIntroSound,
  playNextSound,
  preloadNextSound,
  questlineIntroBlocked,
  resumeIntroSound,
  stopAllQuestlineAudio,
  stopIntroSound
} from '@/composables/useQuestlineAudio'
import {useStoreConfig} from '@/stores/storeConfig'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useStoreQuestlineRunner} from '@/stores/questlines/storeQuestlineRunner'
import {sanitizeRichText} from '@/utils/richText'

// Typing-Geschwindigkeit (ms pro Tick) und Obergrenze für sehr lange Texte.
const TYPE_INTERVAL_MS = 26
const MAX_TYPE_DURATION_MS = 7000

const runner = useStoreQuestlineRunner()
const storeConfig = useStoreConfig()
const skillTreeSettings = useSkillTreeSettingsStore()
const router = useRouter()
const route = useRoute()

const bodyRef = ref(null)
const textWrapRef = ref(null)

// `isTyping` steuert nur Beschriftung/Tooltips, nicht das DOM. Die Zeichen
// werden direkt in den Textknoten des RichTextViews aufgedeckt.
const isTyping = ref(false)

let typeTimer = null
let textNodes = []
let fullTexts = []
// Zeichen als Unicode-Codepoints (statt UTF-16-Einheiten), damit Emojis
// beim Tippen nicht zerrissen werden.
let textChars = []
let typedChars = 0
let totalChars = 0
let charsPerTick = 1

// Verhindert, dass zwei Watcher (Schritt + Ref-Mount) denselben Text
// doppelt starten – der zweite Lauf würde sonst bereits geleerte
// Textknoten einsammeln.
let typingKey = null

const textBubbleLabel = computed(() => {
  if (isTyping.value) {
    return 'Text vollständig anzeigen'
  }

  return runner.isLastStep ? 'Questline schließen' : 'Nächster Text'
})

const narratorMode = computed(
  () => normalizeQuestlineNarratorMode(runner.currentQuestline?.narratorMode)
)

const narratorImageUrl = computed(
  () => normalizeNarratorImageUrl(runner.currentQuestline?.narratorImageUrl)
)

// Jeder Text-Block kann das Questline-Bild überschreiben.
const blockImageUrl = computed(
  () => normalizeNarratorImageUrl(runner.currentBlock?.imageUrl)
)

const displayImageUrl = computed(
  () => blockImageUrl.value || narratorImageUrl.value
)

const narratorName = computed(
  () => String(runner.currentQuestline?.narratorName || '').trim()
)

// Nur mit gültiger URL wird die rechte Charakter-Spalte reserviert;
// `default` und leere URLs bleiben bei der reinen Textblase.
const showCharacter = computed(
  () => narratorMode.value === 'narrator' && displayImageUrl.value !== ''
)

// Auf der Storyline-Seite wäre der Sprung-Button sinnlos.
const isStorylinePage = computed(() => route.path === '/storyline')

const currentResponses = computed(
  () => (runner.currentBlock?.responses ?? []).filter(
    response => String(response?.title || '').trim() !== ''
  )
)

// Für Deep-Links in einen bestimmten Skilltree: gleiche Quelle wie der
// Skilltree-Manager (Seeds + eigene Trees + Umbenennungen/Reihenfolge).
const skillTreeCatalog = computed(() => buildSkillTreeCatalog({
  customSkillTrees: skillTreeSettings.customSkillTrees,
  skillTreeTitles: skillTreeSettings.skillTreeTitles,
  skillTreeOrder: skillTreeSettings.skillTreeOrder
}))

const nextSound = computed(
  () => normalizeQuestlineSoundUrl(runner.currentQuestline?.nextSound)
)

const soundVolume = computed(
  () => storeConfig.settings.questlineSoundVolume
)

// Bei jedem Schritt zurück nach oben scrollen und die Schreibmaschine
// neu starten. Der Key am RichTextView sorgt für frisches DOM.
watch(
  () => [runner.currentId, runner.stepIndex],
  async () => {
    await nextTick()

    if (bodyRef.value) {
      bodyRef.value.scrollTop = 0
    }

    startTyping()
  },
  {immediate: true}
)

// Questline wurde während der Anzeige gelöscht oder deaktiviert (z. B. via
// Sync) → Narrator sauber schließen, statt eine leere Box stehen zu lassen.
watch(
  () => [
    runner.visible,
    runner.currentQuestline,
    runner.currentQuestline?.active
  ],
  () => {
    if (
      runner.visible &&
      (!runner.currentQuestline || !runner.currentQuestline.active)
    ) {
      runner.close()
    }
  }
)

// q-dialog rendert seinen Inhalt erst beim Öffnen. Falls der erste
// Typing-Versuch deshalb ins Leere lief, hier nachziehen.
watch(textWrapRef, async element => {
  if (!element) {
    typingKey = null
    stopTyping()

    return
  }

  await nextTick()
  startTyping()
})

// Beim Öffnen die Textbubble fokussieren: Enter/Leertaste blättert dann
// direkt, statt versehentlich den X-Button auszulösen.
watch(
  () => runner.visible,
  async visible => {
    if (!visible) {
      return
    }

    await nextTick()
    bodyRef.value?.focus?.()
  }
)

// Next-Sound erst vorladen, wenn der Narrator wirklich sichtbar ist –
// die Datei ist ggf. groß und soll nicht bei jedem App-Start laden.
watch(
  () => [runner.visible, nextSound.value],
  ([visible, sound]) => {
    if (visible) {
      preloadNextSound(sound)
    }
  },
  {immediate: true}
)

// Intro-Sound gehört zur Questline, nicht zum einzelnen Text-Schritt.
watch(
  () => [runner.visible, runner.currentId],
  ([visible, id], previous = []) => {
    if (!visible) {
      stopIntroSound()

      return
    }

    const wasVisible = previous?.[0] === true
    const previousId = previous?.[1] ?? null

    if (wasVisible && previousId === id) {
      return
    }

    const backgroundMusic = normalizeQuestlineSoundUrl(
      runner.currentQuestline?.backgroundMusic
    )

    if (!backgroundMusic) {
      stopIntroSound()

      return
    }

    playIntroSound(backgroundMusic, {
      loop: true,
      volume: soundVolume.value
    })
  },
  {immediate: true}
)

// Persistentes Dialog: Schließen läuft ausschließlich über die Buttons,
// die Textbubble oder Escape – nicht über Backdrop-Klick.
function ignoreDialogUpdate() {
  // absichtlich leer
}

// region TYPEWRITER

function stopTyping() {
  if (typeTimer !== null) {
    clearInterval(typeTimer)
    typeTimer = null
  }

  isTyping.value = false
}

/**
 * Deckt die ersten `count` Zeichen über alle Textknoten hinweg auf.
 * Die HTML-Struktur (Fett, Farben, Listen, Tabellen) bleibt dabei intakt.
 */
function applyTypedCount(count) {
  let remaining = count

  for (let index = 0; index < textNodes.length; index++) {
    const chars = textChars[index]

    if (remaining <= 0) {
      textNodes[index].nodeValue = ''

      continue
    }

    if (remaining >= chars.length) {
      textNodes[index].nodeValue = fullTexts[index]
      remaining -= chars.length

      continue
    }

    textNodes[index].nodeValue = chars.slice(0, remaining).join('')
    remaining = 0
  }
}

function finishTyping() {
  if (typeTimer !== null) {
    clearInterval(typeTimer)
    typeTimer = null
  }

  typedChars = totalChars
  applyTypedCount(totalChars)
  isTyping.value = false
}

function startTyping() {
  const block = runner.currentBlock
  const key = `${runner.currentId ?? ''}:${runner.stepIndex}:${block?.id ?? ''}`

  if (!runner.visible || !block) {
    typingKey = null
    stopTyping()

    return
  }

  // Für genau diesen Schritt läuft die Animation bereits oder ist fertig.
  if (typingKey === key) {
    return
  }

  stopTyping()

  textNodes = []
  fullTexts = []
  textChars = []
  typedChars = 0
  totalChars = 0
  charsPerTick = 1

  const content = textWrapRef.value?.querySelector('.rich-text-view__content')

  if (!content) {
    return
  }

  // Sicherheitsnetz: Der Typewriter schreibt direkt in die Textknoten.
  // Wird derselbe Inhalt erneut geöffnet, könnten dort noch Teiltexte
  // stehen. Vor dem Einsammeln den vollen, sanitisierten Inhalt
  // wiederherstellen.
  content.innerHTML = sanitizeRichText(block.text)

  typingKey = key

  const walker = document.createTreeWalker(content, NodeFilter.SHOW_TEXT)

  while (walker.nextNode()) {
    const text = walker.currentNode.nodeValue ?? ''
    const chars = Array.from(text)

    textNodes.push(walker.currentNode)
    fullTexts.push(text)
    textChars.push(chars)
    totalChars += chars.length
  }

  if (totalChars === 0) {
    return
  }

  // Barrierefreiheit: bei reduzierter Bewegung sofort den ganzen Text zeigen.
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    applyTypedCount(totalChars)
    typedChars = totalChars

    return
  }

  applyTypedCount(0)
  isTyping.value = true

  // Sehr lange Texte nicht minutenlang tippen: pro Tick mehrere Zeichen,
  // aber weiterhin sichtbar zeichenweise.
  const maxTicks = Math.ceil(MAX_TYPE_DURATION_MS / TYPE_INTERVAL_MS)
  charsPerTick = Math.max(1, Math.ceil(totalChars / maxTicks))

  typeTimer = setInterval(() => {
    typedChars = Math.min(totalChars, typedChars + charsPerTick)
    applyTypedCount(typedChars)

    if (typedChars >= totalChars) {
      finishTyping()
    }
  }, TYPE_INTERVAL_MS)
}

function responseIcon(response) {
  return resolveQuestlineResponseTrigger(response?.trigger)?.icon
    ?? 'mdi-arrow-right'
}

function responseTargetLabel(response) {
  const target = String(response?.target || '').trim()

  if (response?.trigger !== 'open-skilltree') {
    return target
  }

  return skillTreeCatalog.value[target]?.title ?? target
}

function responseTooltip(response) {
  const trigger = resolveQuestlineResponseTrigger(response?.trigger)
  const target = responseTargetLabel(response)

  return target ? `${trigger.label} · ${target}` : trigger.label
}

function responseActionLabel(response) {
  if (response?.trigger === 'open-route') {
    const route = APP_ROUTES.find(item => item.path === response.target)

    return `Seite „${route?.label ?? response.target}“ geöffnet`
  }

  if (response?.trigger === 'open-skilltree') {
    return `Skilltree „${responseTargetLabel(response)}“ geöffnet`
  }

  if (response?.trigger === 'open-url') {
    let host = response.target

    try {
      host = new URL(response.target).host || host
    } catch {
      // Ungültige URL fällt auf den Rohwert zurück.
    }

    return `Externer Link geöffnet: ${host}`
  }

  return ''
}

function isResponseActionable(response) {
  if (response?.trigger === 'open-route') {
    return Boolean(response.target)
  }

  if (response?.trigger === 'open-url') {
    return /^https?:\/\//i.test(response.target || '')
  }

  if (response?.trigger === 'open-skilltree') {
    // Auch bei einem gelöschten Tree bleibt der Weg zur Übersicht offen.
    return Boolean(response.target)
  }

  return true
}

function handleResponse(response) {
  if (!isResponseActionable(response)) {
    return
  }

  // Storyline-Verlauf: gewählte Antwort + ausgeführte Aktion melden, bevor
  // eine Route den Dialog/die Seite verlässt.
  emitStorylineEvent({
    type: 'response',
    questlineTitle: String(runner.currentQuestline?.title || ''),
    responseTitle: String(response.title || ''),
    actionLabel: responseActionLabel(response)
  })

  if (response.trigger === 'open-route') {
    if (response.closeNarrator !== false) {
      runner.close()
    }

    router.push(response.target)

    return
  }

  if (response.trigger === 'open-skilltree') {
    if (skillTreeCatalog.value[response.target]) {
      skillTreeSettings.activeSkillTreeId = response.target
    }

    if (response.closeNarrator !== false) {
      runner.close()
    }

    router.push('/skill-tree')

    return
  }

  if (response.trigger === 'open-url') {
    window.open(response.target, '_blank', 'noopener,noreferrer')

    return
  }

  if (response.trigger === 'close') {
    runner.close()

    return
  }

  advance()
}

function goToStoryline() {
  runner.close()
  router.push('/storyline')
}

/**
 * Klick auf die Textbubble: erst vervollständigen, dann weiterschalten.
 */
function advance() {
  if (isTyping.value) {
    finishTyping()

    return
  }

  if (!runner.isLastStep) {
    playNextSound(nextSound.value, soundVolume.value)
  }

  runner.next()
}

// endregion TYPEWRITER


// region NAVIGATION

function goPrevious() {
  runner.previous()
}

/**
 * Links in Rich-Text-Blöcken sollen normal funktionieren. Eine bestehende
 * Textauswahl soll ebenfalls nicht als "Weiter"-Klick zählen.
 */
function handleTextClick(event) {
  if (event.target.closest('a')) {
    return
  }

  if (window.getSelection?.().toString()) {
    return
  }

  advance()
}

function onKeydown(event) {
  if (!runner.visible || event.repeat) {
    return
  }

  const target = event.target

  if (
    target?.tagName === 'INPUT' ||
    target?.tagName === 'TEXTAREA' ||
    target?.isContentEditable
  ) {
    return
  }

  if (event.key === 'ArrowRight') {
    event.preventDefault()
    advance()

    return
  }

  if (event.key === 'ArrowLeft') {
    event.preventDefault()
    goPrevious()

    return
  }

  if (event.key === 'Escape') {
    event.preventDefault()
    runner.close()
  }
}

// endregion NAVIGATION

onMounted(() => {
  runner.init()
  document.addEventListener('keydown', onKeydown)
  skillTreeSettings.loadStore()
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  typingKey = null
  stopTyping()
  stopAllQuestlineAudio()
  runner.destroy()
})
</script>

<style scoped>
.questline-narrator {
  width: min(760px, 94vw);
  border: 1px solid color-mix(
    in srgb,
    var(--q-primary) 50%,
    transparent
  );

  box-shadow:
    0 0 26px color-mix(in srgb, var(--q-primary) 22%, transparent),
    0 12px 32px rgba(0, 0, 0, 0.35);
}

/* Charakter-Modus braucht Platz für die zweite Spalte. */
.questline-narrator--with-character {
  width: min(940px, 96vw);
}

.questline-narrator__header {
  display: flex;
  align-items: center;
  gap: 12px;
}

.questline-narrator__heading {
  min-width: 0;

  overflow-wrap: anywhere;
}

.questline-narrator__title {
  font-size: 16px;
  font-weight: 600;
  line-height: 1.3;

  overflow-wrap: anywhere;
}

.questline-narrator__content {
  display: flex;
  align-items: stretch;
}

.questline-narrator__body {
  flex: 1 1 auto;
  min-width: 0;
  min-height: 120px;
  max-height: 45vh;

  overflow-y: auto;

  cursor: pointer;

  transition: background-color 0.18s ease;
}

.questline-narrator__body:hover,
.questline-narrator__body:focus-visible {
  background: color-mix(
    in srgb,
    currentColor 5%,
    transparent
  );
}

.questline-narrator__body:focus-visible {
  outline: 1px solid color-mix(
    in srgb,
    var(--q-primary) 55%,
    transparent
  );
  outline-offset: -2px;
}

/* Mindesthöhe hält die Blase stabil, solange der erste Buchstabe noch
   nicht aufgedeckt ist. */
.questline-narrator__text {
  min-height: 3em;
}

.questline-narrator__responses {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;

  padding: 8px 16px;
}

.questline-narrator__actions {
  display: grid;
  grid-template-columns: 1fr auto 1fr;
  align-items: center;
  gap: 8px;

  padding: 8px 16px 12px;
}

.questline-narrator__actions-side {
  display: flex;
  align-items: center;

  min-width: 0;
}

.questline-narrator__actions-side--end {
  justify-content: flex-end;
}

.questline-narrator__actions-center {
  display: flex;
  justify-content: center;
}

/* Rechte Spalte: der Charakter, der mit dem Nutzer spricht. */
.questline-narrator__character {
  flex: 0 0 300px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;

  padding: 12px;

  border-left: 1px solid color-mix(
    in srgb,
    currentColor 18%,
    transparent
  );

  background: color-mix(
    in srgb,
    var(--q-primary) 6%,
    transparent
  );
}

/* Feste Box + contain: 16:9 und 9:16 werden vollständig und zentriert
   gezeigt, ohne Beschnitt. Die Box ist bewusst größer als der frühere
   1:1-Portrait (156 px). */
.questline-narrator__portrait {
  width: 260px;
  height: 260px;
  max-width: 100%;

  overflow: hidden;

  border: 1px solid color-mix(
    in srgb,
    var(--q-primary) 42%,
    transparent
  );
  border-radius: 10px;

  background: color-mix(
    in srgb,
    currentColor 7%,
    transparent
  );

  box-shadow: 0 0 16px color-mix(
    in srgb,
    var(--q-primary) 18%,
    transparent
  );
}

.questline-narrator__character-label {
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;

  opacity: 0.7;
}

.questline-narrator__character-error {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 4px;
  height: 100%;

  padding: 8px;

  text-align: center;
  opacity: 0.75;
}

@media (max-width: 599px) {
  /* Mobil: Bild über der Textblase statt daneben. */
  .questline-narrator__content {
    flex-direction: column-reverse;
  }

  .questline-narrator__character {
    flex: 0 0 auto;
    flex-direction: row;
    gap: 10px;

    padding: 8px 12px;

    border-left: 0;
    border-bottom: 1px solid color-mix(
      in srgb,
      currentColor 18%,
      transparent
    );
  }

  .questline-narrator__portrait {
    width: 120px;
    height: 120px;
  }

  .questline-narrator__character-label {
    font-size: 10px;
  }
}
</style>
