<template>
  <!--
    Globaler Narrator: liegt in MainLayout über allen Seiten, damit
    App-Trigger (Öffnen/Rückkehr) unabhängig von der aktuellen Route
    funktionieren.
  -->
  <q-dialog
    v-if="!isBubblePresentation"
    class="questline-narrator-dialog"
    :model-value="showNarratorDialog"
    position="bottom"
    persistent
    :seamless="!dialogModal"
    :allow-focus-outside="!dialogModal"
    :no-focus="!dialogModal"
    :no-refocus="!dialogModal"
    transition-show="slide-up"
    transition-hide="slide-down"
    @update:model-value="ignoreDialogUpdate"
  >
    <OverlayWrapper
      :active="showNarratorDialog"
      :gap="16"
      class="questline-narrator-shell"
    >
    <q-card
      v-if="runner.currentQuestline"
      ref="cardRef"
      class="questline-narrator"
      :class="{
        'questline-narrator--with-character': showCharacter,
        'questline-narrator--collapsed': isCollapsed && !isPeek,
        'questline-narrator--peek': isPeek,
        'questline-narrator--growing': isGrowing
      }"
    >
      <div
        v-show="!isCollapsed && !isPeek"
        class="questline-narrator__expanded"
      >
      <!-- HEADER: Der komplette Kopf komprimiert (Expansion-Header). -->
      <q-card-section
        class="questline-narrator__header"
        role="button"
        tabindex="0"
        aria-label="Narrator komprimieren"
        @pointerdown="beginNarratorSwipe($event, false, true)"
        @click="handleHeaderClick"
        @keydown.enter.prevent="handleHeaderClick"
        @keydown.space.prevent="handleHeaderClick"
      >
        <q-icon
          name="mdi-account-voice"
          size="26px"
          color="primary"
          class="questline-narrator__icon"
        />

        <div class="questline-narrator__heading">
          <div class="questline-narrator__title">
            {{ resolveQuestlineTitle(runner.currentQuestline) }}
          </div>
          <div class="text-caption text-grey-6">
            <template v-if="narratorName">{{ narratorName }} · </template>
            <template v-if="runner.currentBlock">
              Schritt {{ runner.stepIndex + 1 }} von {{ runner.stepCount }}
            </template>
            <template v-else>Aktionen</template>
            <span v-if="isTyping"> · schreibt …</span>
          </div>
        </div>

        <div
          v-if="isKeeper && storylineSession.hasAny"
          class="questline-narrator__session-badges"
        >
          <q-badge
            v-if="storylineSession.totalXp > 0"
            color="primary"
            :label="`+${storylineSession.totalXp} XP`"
          />
          <q-badge
            v-if="storylineSession.totalMastery > 0"
            color="secondary"
            :label="`+${storylineSession.totalMastery} MP`"
          />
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
          @click.stop="resumeIntroSound"
        >
          <q-tooltip>Ton starten</q-tooltip>
        </q-btn>

        <q-btn
          class="toolbar-btn"
          flat
          round
          dense
          icon="mdi-chevron-down"
          aria-label="Narrator einklappen"
          @click.stop="narratorUi.minimize()"
        >
          <q-tooltip>Einklappen</q-tooltip>
        </q-btn>
      </q-card-section>

      <q-separator class="questline-narrator__separator"/>

      <!--
        TEXTBUBBLE: Klick/Touch vervollständigt zuerst den laufenden Text.
        Ist der Text schon vollständig, geht es zur nächsten Nachricht.
      -->
      <div
        v-if="runner.currentBlock"
        class="questline-narrator__content"
      >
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
        <QuestlineResponseButton
          v-for="response in currentResponses"
          :key="response.id"
          :title="resolveResponseTitle(response)"
          :meta="responseMeta(response, {surface: 'dialog'})"
          :disable="!isResponseActionable(response)"
          :tooltip="responseTooltip(response)"
          @select="handleResponse(response)"
        />
      </div>

      <!-- AKTIONEN DER QUESTLINE (ohne Dialog, Weg A) -->
      <div
        v-if="questlineActions.length"
        class="questline-narrator__responses questline-narrator__responses--actions"
      >
        <div class="questline-narrator__actions-label">
          <q-icon name="mdi-flash-outline" size="14px"/>
          <span>Aktionen</span>
        </div>

        <QuestlineResponseButton
          v-for="action in questlineActions"
          :key="action.id"
          :title="resolveResponseTitle(action)"
          :meta="responseMeta(action, {surface: 'dialog'})"
          :disable="!isResponseActionable(action)"
          :tooltip="responseTooltip(action)"
          @select="handleResponse(action)"
        />
      </div>

      <!-- VORSCHLÄGE AUS suggest-skills / suggest-workouts -->
      <div
        v-if="suggestionsLoading || generatedSuggestions.length || suggestionNotice"
        class="questline-narrator__suggestions"
      >
        <div class="questline-narrator__suggestions-label">
          <q-icon name="mdi-lightbulb-on-outline" size="14px"/>
          <span>Vorschläge</span>
        </div>

        <div
          v-if="suggestionsLoading"
          class="row items-center q-gutter-xs"
        >
          <q-spinner-dots size="18px"/>
          <span class="text-caption">Wird berechnet …</span>
        </div>

        <div
          v-else-if="generatedSuggestions.length"
          class="questline-narrator__suggestions-list"
        >
          <QuestlineResponseButton
            v-for="suggestion in generatedSuggestions"
            :key="suggestion.id"
            :title="suggestion.title"
            :meta="suggestionMeta(suggestion)"
            @select="handleSuggestion(suggestion)"
          />
        </div>

        <div
          v-else
          class="text-caption text-grey-6"
        >
          {{ suggestionNotice }}
        </div>
      </div>

      <!-- REWARDS DIESES LAUFS -->
      <div
        v-if="rewardChips.length"
        class="questline-narrator__rewards"
      >
        <span
          v-for="chip in rewardChips"
          :key="chip.key"
          class="questline-narrator__reward-chip"
          :class="`questline-narrator__reward-chip--${chip.tone}`"
        >
          <q-icon :name="chip.icon" size="13px"/>
          {{ chip.text }}
        </span>

        <div
          v-if="rewardBreakdown
            && (rewardBreakdown.xp.length || rewardBreakdown.mastery.length)"
          class="questline-narrator__reward-dev"
        >
          <div v-if="rewardBreakdown.xp.length">
            <span class="questline-narrator__reward-dev-title">XP</span>
            <span
              v-for="line in rewardBreakdown.xp"
              :key="line"
              class="questline-narrator__reward-dev-line"
            >{{ line }}</span>
          </div>

          <div v-if="rewardBreakdown.mastery.length">
            <span class="questline-narrator__reward-dev-title">Mastery</span>
            <span
              v-for="line in rewardBreakdown.mastery"
              :key="line"
              class="questline-narrator__reward-dev-line"
            >{{ line }}</span>
          </div>
        </div>
      </div>

      <q-separator class="questline-narrator__separator"/>

      <!-- ACTIONS: links Zurück, mittig Storyline-Sprung, rechts Weiter/Schließen -->
      <q-card-actions class="questline-narrator__actions">
        <div class="questline-narrator__actions-side">
          <q-btn
            class="toolbar-btn"
            round
            flat
            dense
            icon="mdi-arrow-left"
            aria-label="Zurück"
            :disable="runner.isFirstStep && !hasSurfaceBack"
            @click.stop="goPrevious"
          >
            <q-tooltip>
              {{ hasSurfaceBack ? `${surfaceBackLabel} schließen` : 'Zurück' }}
            </q-tooltip>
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
            class="toolbar-btn"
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
            class="toolbar-btn"
            unelevated
            no-caps
            color="primary"
            label="Schließen"
            icon-right="mdi-check"
            @click.stop="runner.close"
          />
        </div>
      </q-card-actions>
      </div>

      <q-card-section
        v-show="isCollapsed && !isPeek"
        class="questline-narrator__collapsed"
        role="button"
        tabindex="0"
        aria-label="Narrator ausklappen"
        @pointerdown="beginNarratorSwipe($event, false, true)"
        @click="handleMiniClick"
        @keydown.enter.prevent="narratorUi.expand()"
        @keydown.space.prevent="narratorUi.expand()"
      >
          <!-- Zurück: nur bei echter Historie (Fläche oder Schritt zurück). -->
          <q-btn
            v-if="hasSurfaceBack || !runner.isFirstStep"
            class="toolbar-btn questline-narrator__mini-nav"
            flat
            round
            dense
            color="primary"
            icon="mdi-chevron-left"
            aria-label="Zurück"
            @click.stop="goPrevious"
          >
            <q-tooltip>
              {{ hasSurfaceBack ? `${surfaceBackLabel} schließen` : 'Zurück' }}
            </q-tooltip>
          </q-btn>

          <div class="questline-narrator__collapsed-avatar">
            <q-img
              v-if="displayImageUrl"
              :src="displayImageUrl"
              fit="cover"
              class="questline-narrator__collapsed-img"
            >
              <template #error>
                <q-icon name="mdi-account-voice" size="24px" color="primary"/>
              </template>
            </q-img>

            <q-icon
              v-else
              name="mdi-account-voice"
              size="24px"
              color="primary"
            />
          </div>

          <div class="questline-narrator__collapsed-heading">
            <div class="questline-narrator__title">
              {{ resolveQuestlineTitle(runner.currentQuestline) }}
            </div>
            <div class="questline-narrator__collapsed-step">
              Schritt {{ runner.stepIndex + 1 }} von {{ runner.stepCount }}
            </div>
          </div>

          <div
            v-if="rewardChips.length"
            class="questline-narrator__collapsed-rewards"
          >
            <span
              v-for="chip in rewardChips.slice(0, 2)"
              :key="chip.key"
              class="questline-narrator__reward-chip"
              :class="`questline-narrator__reward-chip--${chip.tone}`"
            >
              <q-icon :name="chip.icon" size="12px"/>
              {{ chip.text }}
            </span>
          </div>

          <q-space/>

          <!-- Weiter: nächster Schritt/Dialog; am Ende zurück zur Storyline. -->
          <q-btn
            class="toolbar-btn questline-narrator__mini-nav"
            flat
            round
            dense
            color="primary"
            icon="mdi-chevron-right"
            aria-label="Weiter"
            @click.stop="goForward"
          >
            <q-tooltip>
              {{ runner.isLastStep ? 'Zur Storyline' : 'Weiter' }}
            </q-tooltip>
          </q-btn>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="mdi-chevron-up"
            aria-label="Narrator ausklappen"
            @click.stop="narratorUi.expand()"
          >
            <q-tooltip>Ausklappen</q-tooltip>
          </q-btn>

          <!-- Dritte Stufe: flache Leiste am unteren Bildschirmrand. -->
          <q-btn
            class="toolbar-btn questline-narrator__mini-peek"
            flat
            round
            dense
            icon="mdi-chevron-down"
            aria-label="Narrator minimieren"
            @click.stop="narratorUi.minimize()"
          >
            <q-tooltip>Minimieren</q-tooltip>
          </q-btn>
        </q-card-section>

        <!--
          Minimiert: fünf gleich breite Flächen (je 1/5), 36 px hoch,
          gleiche Breite wie Expanded/Mini.
        -->
        <div
          v-if="isPeek"
          class="questline-narrator__peek"
          @pointerdown="beginNarratorSwipe($event, true, true)"
        >
          <q-btn
            class="questline-narrator__peek-nav questline-narrator__peek-nav--primary"
            flat
            dense
            icon="mdi-chevron-left"
            aria-label="Zurück"
            @click.stop="handlePeekBack"
          >
            <q-tooltip>
              {{ hasSurfaceBack
                ? `${surfaceBackLabel} schließen`
                : (runner.isFirstStep ? 'Zur Storyline' : 'Zurück') }}
            </q-tooltip>
          </q-btn>

          <!-- Direkter Sprung zurück zur Storyline (wie im großen Fenster). -->
          <q-btn
            v-if="!isStorylinePage"
            class="questline-narrator__peek-nav"
            :class="{'questline-narrator__peek-nav--primary': isStorylinePage}"
            flat
            dense
            icon="mdi-book-open-page-variant-outline"
            aria-label="Zur Storyline"
            @click.stop="handlePeekStoryline"
          >
            <q-tooltip>Zur Storyline</q-tooltip>
          </q-btn>

          <q-btn
            class="questline-narrator__peek-btn"
            flat
            dense
            icon="mdi-chevron-up"
            aria-label="Narrator vergrößern"
            @click.stop="handlePeekClick"
          >
            <q-tooltip>Vergrößern</q-tooltip>
          </q-btn>

          <!-- Sofort schließen (Peek, Dialog und Questline). -->
          <q-btn
            class="questline-narrator__peek-nav"
            flat
            dense
            icon="mdi-close"
            aria-label="Narrator schließen"
            @click.stop="handlePeekClose"
          >
            <q-tooltip>Schließen</q-tooltip>
          </q-btn>

          <q-btn
            class="questline-narrator__peek-nav questline-narrator__peek-nav--primary"
            flat
            dense
            icon="mdi-chevron-right"
            aria-label="Weiter"
            @click.stop="handlePeekForward"
          >
            <q-tooltip>
              {{ runner.isLastStep ? 'Zur Storyline' : 'Weiter' }}
            </q-tooltip>
          </q-btn>
        </div>
    </q-card>
    </OverlayWrapper>
  </q-dialog>

  <!-- Dritte Ansicht: frei schwebende Narrator-Bubble („Freiflug"). -->
  <QuestlineFreeBubble
    v-if="isBubblePresentation && showNarratorDialog
      && (runner.currentBlock || questlineActions.length)"
    :title="resolveQuestlineTitle(runner.currentQuestline)"
    :step="runner.stepIndex + 1"
    :step-count="runner.stepCount || 1"
    :text="runner.currentBlock?.text || ''"
    :image-url="displayImageUrl"
    :actions="questlineActions"
    @advance="advance"
    @select="handleResponse"
  />
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {storeToRefs} from 'pinia'
import {Notify} from 'quasar'
import {useRoute, useRouter} from 'vue-router'

import RichTextView from '@/components/general/RichTextView.vue'
import QuestlineFreeBubble from '@/components/questlines/QuestlineFreeBubble.vue'
import QuestlineResponseButton from '@/components/questlines/QuestlineResponseButton.vue'
import {
  normalizeNarratorImageUrl,
  normalizeQuestlineNarratorMode
} from '@/data/questlines/questlineNarratorModes'
import {normalizeQuestlineSoundUrl} from '@/data/questlines/questlineSounds'
import {useQuestlineResponseActions} from '@/composables/useQuestlineResponseActions'
import {useQuestlineResponsePresentation} from '@/composables/useQuestlineResponsePresentation'
import {useToolSurfaceHistory} from '@/composables/useToolSurfaceHistory'
import {useQuestlineRewards} from '@/composables/useQuestlineRewards'
import {
  buildQuestlineRewardBreakdown,
  buildQuestlineRewardChips
} from '@/data/questlineRewardChips'
import {useStoreNarratorUi} from '@/stores/storeNarratorUi'
import {useStoreStorylineSession} from '@/stores/storyline/storeStorylineSession'
import {useStoreStoryline} from '@/stores/storyline/storeStoryline'
import {useQuestlineLabels} from '@/composables/useQuestlineLabels'
import {useQuestlineNarratorOffset} from '@/composables/useQuestlineNarratorOffset'
import OverlayWrapper from '@/components/overlay/OverlayWrapper.vue'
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
const responseActions = useQuestlineResponseActions()
const {questlineTitle: resolveQuestlineTitle, responseTitle: resolveResponseTitle} = useQuestlineLabels()
const {
  isResponseActionable,
  responseTooltip,
  runResponse,
  handleSuggestion: runSuggestionAction
} = responseActions
const {responseMeta, suggestionMeta} = useQuestlineResponsePresentation()
// Verlauf der über Antworten geöffneten Tool-Flächen (Zurück-Pfeil).
const {
  hasBack: hasSurfaceBack,
  backLabel: surfaceBackLabel,
  closeLast: closeSurface,
  clear: clearSurfaceHistory
} = useToolSurfaceHistory()
// Punkte, die seit dem Start dieses Laufs dazugekommen sind.
const {delta: rewardDelta} = useQuestlineRewards()
const rewardChips = computed(
  () => buildQuestlineRewardChips(rewardDelta.value)
)
// Dev-Modus: Rechnung/Basis zusätzlich zu den Chips.
const storylineStore = useStoreStoryline()
const isDevView = computed(() => storylineStore.viewMode === 'dev')
const rewardBreakdown = computed(() => (
  isDevView.value ? buildQuestlineRewardBreakdown(rewardDelta.value) : null
))
const router = useRouter()
const route = useRoute()

const bodyRef = ref(null)
const cardRef = ref(null)
const textWrapRef = ref(null)
const {narratorOffset} = useQuestlineNarratorOffset()

// Dynamische Antwort-Buttons aus Vorschlags-Triggern (nicht persistiert).
const generatedSuggestions = ref([])
const suggestionsLoading = ref(false)
const suggestionNotice = ref('')

// `isTyping` steuert nur Beschriftung/Tooltips, nicht das DOM. Die Zeichen
// werden direkt in den Textknoten des RichTextViews aufgedeckt.
const isTyping = ref(false)
// Einklapp-Zustand liegt im gemeinsamen Store, damit Antworten, die ein
// Tool öffnen, den Narrator automatisch minimieren können.
const narratorUi = useStoreNarratorUi()
const storylineSession = useStoreStorylineSession()
const {collapsed: isCollapsed, peek: isPeek} = storeToRefs(narratorUi)

const isKeeper = computed(
  () => runner.currentQuestline?.trigger === 'storyline-route'
)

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

// Darstellung: klassischer Bottom-Dialog oder frei schwebende Bubble.
const isBubblePresentation = computed(
  () => runner.currentQuestline?.presentation === 'bubble'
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

// Auf der Storyline läuft die Questline inline im Chat; der Dialog ist dort aus.
const showNarratorDialog = computed(
  () => runner.visible && !isStorylinePage.value
)

let narratorResizeObserver = null

function narratorCardElement() {
  return cardRef.value?.$el ?? cardRef.value ?? null
}

function updateNarratorOffset() {
  const element = narratorCardElement()

  if (!showNarratorDialog.value || !element) {
    narratorOffset.value = 0

    return
  }

  // Layout-Höhe messen (nicht die transformierte): Während des
  // Wachstums-Übergangs darf `scaleY` den Freiraum nicht verfälschen.
  narratorOffset.value = Math.ceil(
    element.offsetHeight || element.getBoundingClientRect().height
  ) + 16
}

function observeNarratorCard() {
  if (narratorResizeObserver) {
    narratorResizeObserver.disconnect()
    narratorResizeObserver = null
  }

  const element = narratorCardElement()

  if (element && showNarratorDialog.value) {
    narratorResizeObserver = new ResizeObserver(updateNarratorOffset)
    narratorResizeObserver.observe(element)
  }

  updateNarratorOffset()
}

watch(
  cardRef,
  () => {
    observeNarratorCard()
  },
  {flush: 'post'}
)

watch(
  showNarratorDialog,
  () => {
    observeNarratorCard()
  },
  {flush: 'post'}
)

// Beim Ein-/Ausklappen (Peek ↔ groß) ändert sich die Kartenhöhe; den
// Seiten-Freiraum sofort nachziehen, damit der Footer nicht auf dem alten
// Wert stehen bleibt.
watch(
  [isCollapsed, isPeek],
  async () => {
    await nextTick()
    updateNarratorOffset()
  },
  {flush: 'post'}
)

// Questlines-Einstellung: modal (Seite blockiert) oder schwebend (Default).
const dialogModal = computed(
  () => storeConfig.settings.questlineDialogModal === true
)

const currentResponses = computed(
  () => (runner.currentBlock?.responses ?? []).filter(
    response => String(response?.title || '').trim() !== ''
  )
)

// Aktionen ohne Dialog: Buttons auf Questline-Ebene. Sie erscheinen in
// jedem Schritt (und allein, wenn die Questline keine Text-Blöcke hat).
const questlineActions = computed(
  () => (runner.currentQuestline?.actions ?? []).filter(
    action => String(action?.title || '').trim() !== ''
  )
)

const nextSound = computed(
  () => normalizeQuestlineSoundUrl(runner.currentQuestline?.nextSound)
)

const soundVolume = computed(
  () => storeConfig.settings.questlineSoundVolume
)

// Bei jedem Schritt zurück nach oben scrollen und die Schreibmaschine
// neu starten. Der Key am RichTextView sorgt für frisches DOM.
watch(
  () => [runner.currentId, runner.currentBlock?.id],
  () => {
    resetSuggestions()
  }
)

// Neue Questline startet aufgeklappt oder – wenn das Gerät zuletzt die
// Peek-Leiste nutzte – direkt minimiert; innerhalb eines Laufs bleibt der
// Einklapp-Zustand erhalten.
watch(
  () => runner.currentId,
  (id, previous) => {
    if (id && id !== previous) {
      if (storeConfig.settings.questlineNarratorPeek === true) {
        narratorUi.minimize()
      } else {
        narratorUi.expand()
      }

      clearSurfaceHistory()
    }
  }
)

// Peek-Stufe pro Gerät merken (`hgc-config`, kein Sync). Der Deep-Watcher
// im MainLayout speichert die Settings automatisch.
watch(isPeek, value => {
  if (storeConfig.settings.questlineNarratorPeek === value) {
    return
  }

  storeConfig.settings.questlineNarratorPeek = value
})

// Beim Schließen des Laufs gibt es nichts mehr zurückzuschließen.
watch(
  () => runner.visible,
  visible => {
    if (!visible) {
      clearSurfaceHistory()
    }
  }
)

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

let suggestionToken = 0

function resetSuggestions() {
  suggestionToken += 1
  generatedSuggestions.value = []
  suggestionNotice.value = ''
  suggestionsLoading.value = false
}

async function loadSuggestions(response) {
  resetSuggestions()

  const token = suggestionToken
  const questlineTitle = resolveQuestlineTitle(runner.currentQuestline)

  suggestionsLoading.value = true

  const result = await runResponse(response, {questlineTitle})

  if (token !== suggestionToken) {
    return
  }

  suggestionsLoading.value = false
  generatedSuggestions.value = result.suggestions ?? []
  suggestionNotice.value = result.notice || ''
}

function handleSuggestion(suggestion) {
  const questlineTitle = resolveQuestlineTitle(runner.currentQuestline)
  const runId = runner.runId || ''
  const sourceQuestlineId = runner.currentId || ''

  runner.markRunUsed()
  runSuggestionAction(suggestion, {
    questlineTitle,
    runId,
    sourceQuestlineId
  })
}

async function handleResponse(response) {
  if (!isResponseActionable(response)) {
    return
  }

  const questlineTitle = resolveQuestlineTitle(runner.currentQuestline)
  const isSuggestion = response.trigger === 'suggest-skills'
    || response.trigger === 'suggest-workouts'

  if (isSuggestion) {
    await loadSuggestions(response)

    return
  }

  const result = await runResponse(response, {questlineTitle})

  if (result.notice) {
    Notify.create({
      type: result.tracked === false ? 'warning' : 'positive',
      message: result.notice,
      timeout: 2600
    })
  }

  if (result.action === 'next') {
    advance()

    return
  }

  if (result.action === 'close') {
    runner.close()
  }
}

function goToStoryline() {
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

// ---------------------------------------------------------------------------
// Wischgesten für die drei Narrator-Stufen:
// expanded ↓ mini ↓ peek, peek ↑ mini ↑ expanded.
// ---------------------------------------------------------------------------

const SWIPE_MIN_DISTANCE = 36

let narratorSwipeStart = null
let narratorSwipeHandledClick = false
let narratorSwipeFlagTimer = null

// Peek → groß: kurzer Wachstums-Übergang (temporär ohne Mini-Stufe).
const isGrowing = ref(false)
let growTimer = null

/**
 * Öffnet aus der Peek-Leiste direkt die große Ansicht und spielt den
 * Wachstums-Übergang (Padding/Inhalt blenden weich ein).
 */
function growToExpanded() {
  narratorUi.expand()

  isGrowing.value = true
  clearTimeout(growTimer)
  growTimer = window.setTimeout(() => {
    isGrowing.value = false
  }, 320)
}

/**
 * Startet die Gestenerkennung. `allowInteractive` erlaubt den Start auf dem
 * Peek-Button, `consumeClick` unterdrückt den Folge-Klick nach einem Wisch.
 *
 * @param {PointerEvent} event
 * @param {boolean} [allowInteractive]
 * @param {boolean} [consumeClick]
 */
function beginNarratorSwipe(event, allowInteractive = false, consumeClick = false) {
  if (event.button !== undefined && event.button !== 0) {
    return
  }

  const target = event.target

  if (!(target instanceof Element)) {
    return
  }

  if (
    !allowInteractive &&
    target.closest('button, a, input, textarea, select')
  ) {
    return
  }

  narratorSwipeStart = {
    pointerId: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    consumeClick
  }
}

/**
 * Wertet die Geste beim Loslassen aus (global, damit ein Ende außerhalb der
 * Leiste nicht verloren geht).
 *
 * @param {PointerEvent} event
 */
function finishNarratorSwipe(event) {
  if (!narratorSwipeStart) {
    return
  }

  const start = narratorSwipeStart

  narratorSwipeStart = null

  if (event.type === 'pointercancel') {
    return
  }

  if (
    event.pointerId !== undefined &&
    event.pointerId !== start.pointerId
  ) {
    return
  }

  const dx = event.clientX - start.x
  const dy = event.clientY - start.y

  if (Math.abs(dy) < SWIPE_MIN_DISTANCE || Math.abs(dy) < Math.abs(dx)) {
    return
  }

  if (start.consumeClick) {
    narratorSwipeHandledClick = true
    clearTimeout(narratorSwipeFlagTimer)
    narratorSwipeFlagTimer = window.setTimeout(() => {
      narratorSwipeHandledClick = false
    }, 350)
  }

  if (dy > 0) {
    stepNarratorDown()
  } else {
    stepNarratorUp()
  }
}

/** Eine Stufe kleiner: expanded → Peek → schließen (Mini deaktiviert). */
function stepNarratorDown() {
  // Peek-Leiste: Down-Swipe schließt Keeper/Dialog/Questline sofort.
  if (isPeek.value) {
    runner.close()

    return
  }

  if (!isCollapsed.value) {
    narratorUi.minimize()
  }
}

/** Eine Stufe größer: Peek → groß (Mini temporär deaktiviert). */
function stepNarratorUp() {
  if (isPeek.value) {
    growToExpanded()
    return
  }

  narratorUi.expand()
}

/** Klick nach einem Wisch schlucken (einmalig). */
function consumeNarratorSwipeClick() {
  if (!narratorSwipeHandledClick) {
    return false
  }

  narratorSwipeHandledClick = false

  return true
}

/** Kompletter Kopf komprimiert den Narrator (Expansion-Header). */
function handleHeaderClick() {
  if (consumeNarratorSwipeClick()) {
    return
  }

  narratorUi.minimize()
}

/** Klick nach einem Wisch schlucken, sonst normal aufklappen. */
function handleMiniClick() {
  if (consumeNarratorSwipeClick()) {
    return
  }

  narratorUi.expand()
}

/** Klick nach einem Wisch schlucken, sonst von Peek direkt groß öffnen. */
function handlePeekClick() {
  if (consumeNarratorSwipeClick()) {
    return
  }

  growToExpanded()
}

/** Peek-Leiste links: zurück (Fläche schließen oder Schritt zurück). */
function handlePeekBack() {
  if (consumeNarratorSwipeClick()) {
    return
  }

  goPrevious()
}

/** Peek-Leiste: Sprung zur Storyline. */
function handlePeekStoryline() {
  if (consumeNarratorSwipeClick()) {
    return
  }

  goToStoryline()
}

/** Peek-Leiste: sofort schließen (Peek/Dialog/Questline). */
function handlePeekClose() {
  if (consumeNarratorSwipeClick()) {
    return
  }

  runner.close()
}

/** Peek-Leiste rechts: weiter bzw. am Ende zurück zur Storyline. */
function handlePeekForward() {
  if (consumeNarratorSwipeClick()) {
    return
  }

  goForward()
}

function goPrevious() {
  // Verlauf-artig: zuerst die zuletzt geöffnete Tool-Fläche schließen.
  if (closeSurface()) {
    return
  }

  // Kein Verlauf mehr: zurück zur Storyline (Fallback).
  if (runner.isFirstStep) {
    goToStoryline()

    return
  }

  runner.previous()
}

/**
 * Mini-Modus vorwärts: nächster Schritt/Dialog; am letzten Schritt zurück
 * zur Storyline und die Questline schließen.
 */
function goForward() {
  if (isTyping.value) {
    finishTyping()

    return
  }

  if (!runner.isLastStep) {
    playNextSound(nextSound.value, soundVolume.value)
    runner.next()

    return
  }

  runner.close()
  goToStoryline()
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
  if (!showNarratorDialog.value || event.repeat) {
    return
  }

  const targetDialog = event.target?.closest?.('.q-dialog')
  const cardElement = cardRef.value?.$el ?? cardRef.value

  if (targetDialog && cardElement && !targetDialog.contains(cardElement)) {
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
  window.addEventListener('pointerup', finishNarratorSwipe, true)
  window.addEventListener('pointercancel', finishNarratorSwipe, true)
  skillTreeSettings.loadStore()
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  window.removeEventListener('pointerup', finishNarratorSwipe, true)
  window.removeEventListener('pointercancel', finishNarratorSwipe, true)
  clearTimeout(narratorSwipeFlagTimer)
  clearTimeout(growTimer)
  narratorSwipeStart = null
  narratorResizeObserver?.disconnect()
  narratorResizeObserver = null
  narratorOffset.value = 0
  typingKey = null
  stopTyping()
  stopAllQuestlineAudio()
  runner.destroy()
})
</script>

<style scoped>
/*
 * Shell um die Narrator-Karte: zentriert, erlaubt Schatten/Glow nach außen
 * (Quasar setzt auf `.q-dialog__inner > div` sonst `overflow: auto`).
 */
.questline-narrator-shell {
  display: flex;
  justify-content: center;

  width: 100%;

  overflow: visible;
}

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

/* Eingeklappt: schmale Audio-Player-Leiste, unabhängig vom Charakter-Modus. */
.questline-narrator--collapsed {
  width: min(760px, 94vw);

  /* Gleichmäßiger Radius rundum – unten wie oben. */
  border-radius: 4px;

  overflow: hidden;
}

/*
 * Dritte Stufe („peek"): flache Leiste am unteren Bildschirmrand.
 * Gleiche Breite wie Expanded/Mini (Basis-Breite, im Charakter-Modus
 * entsprechend breiter), Höhe 36 px, fünf gleich breite Flächen (je 1/5).
 */
.questline-narrator--peek {
  height: 36px;
  min-height: 0;

  padding: 0;

  /* Radius wie Mini, aber nur oben – unten sitzt die Leiste am Rand. */
  border-radius: 4px 4px 0 0;

  overflow: hidden;
}

.questline-narrator__peek {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0;

  height: 100%;

  /* 1 px Innenabstand: Die Buttons enden an der Innenkante, der Rahmen
   * der Leiste bleibt rundum sichtbar (kein Überlauf über die Border). */
  padding: 0 1px;
}

.questline-narrator__peek-btn {
  flex: 1 1 0;

  width: auto;
  min-width: 0;
  min-height: 0;
  height: 100%;

  padding: 0;

  border-radius: 0;

  color: #fff;
}

.questline-narrator__peek-nav {
  flex: 1 1 0;

  width: auto;
  min-width: 0;
  min-height: 0;
  height: 100%;

  padding: 0;

  border-radius: 0;

  color: #fff;
}

/* Nur die Schritt-Pfeile (links/rechts) tragen die Primärfarbe. */
.questline-narrator__peek-nav--primary {
  color: var(--q-primary);
}

.questline-narrator__peek-btn :deep(.q-icon),
.questline-narrator__peek-nav :deep(.q-icon) {
  font-size: 18px;
}

/*
 * Peek → groß: kurzer Wachstums-Übergang. Die Karte wächst aus der unteren
 * Kante heraus, Inhalt/Padding blenden weich ein.
 */
.questline-narrator--growing {
  transform-origin: bottom center;

  animation: narrator-grow 300ms cubic-bezier(0.2, 0.8, 0.3, 1);
}

@keyframes narrator-grow {
  0% {
    opacity: 0.55;
    transform: scaleY(0.86) scaleX(0.985);
  }

  60% {
    opacity: 1;
    transform: scaleY(1.015) scaleX(1);
  }

  100% {
    opacity: 1;
    transform: scaleY(1) scaleX(1);
  }
}

.questline-narrator__collapsed {
  display: flex;
  align-items: center;
  gap: 10px;

  min-height: 84px;
  padding: 12px 14px;

  cursor: pointer;
}

/*
 * Wischgesten (3 Stufen): vertikale Gesten gehören dem Narrator, damit die
 * Seite beim Swipen auf Kopf-/Mini-/Peek-Leiste nicht mitscrollt.
 */
.questline-narrator__header,
.questline-narrator__collapsed,
.questline-narrator__peek {
  touch-action: pan-x;
}

.questline-narrator__collapsed-avatar {
  display: flex;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;

  width: 48px;
  height: 48px;
  overflow: hidden;

  border: 1px solid color-mix(
    in srgb,
    var(--q-primary) 35%,
    transparent
  );
  border-radius: 8px;
  background: color-mix(
    in srgb,
    var(--q-primary) 8%,
    transparent
  );
}

.questline-narrator__collapsed-img {
  width: 100%;
  height: 100%;
}

.questline-narrator__collapsed-heading {
  min-width: 0;

  overflow: hidden;
}

.questline-narrator--collapsed .questline-narrator__title {
  font-size: 15px;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.questline-narrator__collapsed-step {
  margin-top: 2px;

  font-size: 11px;
  line-height: 1.2;
  opacity: 0.65;
}

.questline-narrator__separator {
  height: 1px;

  background: color-mix(in srgb, var(--q-primary) 18%, transparent);
}

.questline-narrator__header {
  display: flex;
  align-items: center;
  gap: 12px;

  cursor: pointer;
}

.questline-narrator__heading {
  min-width: 0;

  overflow-wrap: anywhere;
}

/* Ausflug-Badges (XP/Mastery) im Keeper-Kopf, dicht neben dem Titel. */
.questline-narrator__session-badges {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 0 0 auto;
}

.questline-narrator__session-badges :deep(.q-badge) {
  padding: 1px 5px;

  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.03em;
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
  flex-direction: column;
  align-items: stretch;
  gap: 6px;

  padding: 8px 16px;
}

/* Aktionen ohne Dialog: abgesetzt von den Antworten des Blocks. */
.questline-narrator__responses--actions {
  border-top: 1px dashed color-mix(
    in srgb,
    var(--q-primary) 20%,
    transparent
  );
}

.questline-narrator__actions-label {
  display: flex;
  align-items: center;
  gap: 4px;

  font-size: 11px;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.6;
}

.questline-narrator__suggestions {
  display: flex;
  flex-direction: column;
  gap: 6px;

  padding: 8px 16px;

  border-top: 1px dashed color-mix(
    in srgb,
    var(--q-primary) 20%,
    transparent
  );
}

/* Punkte, die seit dem Start dieses Laufs dazugekommen sind. */
.questline-narrator__rewards {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;

  padding: 0 16px 10px;
}

.questline-narrator__collapsed-rewards {
  display: flex;
  gap: 5px;
  align-items: center;
  min-width: 0;
  overflow: hidden;
}

.questline-narrator__reward-chip {
  display: inline-flex;
  align-items: center;
  flex: 0 0 auto;
  gap: 3px;

  padding: 2px 8px;

  border: 1px solid color-mix(in srgb, currentColor 24%, transparent);
  border-radius: 999px;

  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.questline-narrator__collapsed-rewards .questline-narrator__reward-chip {
  padding: 1px 6px;

  font-size: 10px;
}

.questline-narrator__reward-chip--xp {
  color: var(--q-primary);
}

.questline-narrator__reward-chip--mastery {
  color: #f0a33c;
}

.questline-narrator__reward-chip--skill {
  color: #4cc7e8;
}

.questline-narrator__reward-chip--level {
  color: var(--q-positive);
}

.questline-narrator__reward-chip--mastered {
  color: #e6c14b;
}

.questline-narrator__reward-chip--points {
  color: #ab8df0;
}

.questline-narrator__reward-chip--quests {
  color: color-mix(in srgb, currentColor 78%, transparent);
}

.questline-narrator__reward-chip--minutes {
  color: #6fb1ff;
}

.questline-narrator__reward-chip--trigger {
  color: color-mix(in srgb, currentColor 82%, transparent);
}

.questline-narrator__reward-chip--reps {
  color: #8fd6a0;
}

.questline-narrator__reward-chip--sessions {
  color: #7fd4c6;
}

.questline-narrator__reward-chip--food {
  color: #e88f6b;
}

/* Dev-Modus: Rechnung/Basis unter den Chips. */
.questline-narrator__reward-dev {
  display: flex;
  flex: 1 0 100%;
  flex-direction: column;
  gap: 4px;

  margin-top: 2px;

  font-size: 10px;
  line-height: 1.35;
  opacity: 0.72;
}

.questline-narrator__reward-dev-title {
  display: block;

  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.questline-narrator__reward-dev-line {
  display: block;
}

.questline-narrator__suggestions-label {
  display: flex;
  align-items: center;
  gap: 4px;

  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  opacity: 0.7;
}

.questline-narrator__suggestions-list {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 6px;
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
