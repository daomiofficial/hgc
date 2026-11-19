<template>
  <q-page>
    <wrapper-card>
      <wrapper-header
        title="Storyline"
        enable-back-button
      >
        <template #back>
          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            color="primary"
            icon="mdi-arrow-left"
            to="/questlines"
            aria-label="Zurück zu Questlines"
          >
            <q-tooltip>Zurück zu Questlines</q-tooltip>
          </q-btn>
        </template>

        <template #info>
          <p class="q-mb-sm">
            Die Storyline ist dein narrativer Einstieg: ein Verlauf, der dich
            durch den Tag begleitet und dir die nächsten Schritte zeigt.
          </p>

          <p class="q-mb-none">
            Demo: Der Verlauf wird lokal gespeichert. Die Verknüpfung mit
            echten Modulen und Questlines folgt Schritt für Schritt.
          </p>
        </template>

        <template #actions>
          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="settings"
            aria-label="Storyline-Ansicht"
          >
            <q-tooltip>Storyline-Ansicht</q-tooltip>

            <q-menu
              anchor="bottom right"
              self="top right"
            >
              <q-list class="storyline-view-menu">
                <q-item-label header>
                  Ansicht
                </q-item-label>

                <q-item>
                  <q-item-section>
                    <q-select
                      v-model="viewMode"
                      :options="VIEW_MODE_OPTIONS"
                      option-label="label"
                      option-value="value"
                      emit-value
                      map-options
                      dense
                      outlined
                      label="Modus"
                    />
                  </q-item-section>
                </q-item>

                <q-item-label header>
                  Verlauf
                </q-item-label>

                <q-item>
                  <q-item-section>
                    <q-select
                      v-model="historyMode"
                      :options="HISTORY_MODE_OPTIONS"
                      option-label="label"
                      option-value="value"
                      emit-value
                      map-options
                      dense
                      outlined
                      label="Verlauf"
                    />
                  </q-item-section>
                </q-item>

                <q-item>
                  <q-item-section>
                    <q-checkbox
                      v-model="showHint"
                      dense
                      label="Hinweis anzeigen"
                    />
                  </q-item-section>
                </q-item>

                <q-item-label caption class="q-px-md q-pb-sm">
                  User: Dialoge und Aktionen. Dev: Trigger, Starts und alle
                  Antwortmöglichkeiten. „Pro Öffnung“ startet jedes Mal leer,
                  „Behalten“ zeigt die vergangene Storyline.
                </q-item-label>
              </q-list>
            </q-menu>
          </q-btn>
        </template>
      </wrapper-header>

      <q-card-section class="storyline">
        <div
          v-if="hasOlderEntries"
          class="storyline__archive"
        >
          <q-btn
            class="toolbar-btn"
            flat
            dense
            no-caps
            color="primary"
            icon="mdi-archive-arrow-up-outline"
            label="Ältere Nachrichten laden"
            @click="showOlder = true"
          >
            <q-tooltip>Vergangene Sessions aus der Historie anzeigen</q-tooltip>
          </q-btn>
        </div>

        <div
          v-if="showHint"
          class="storyline__intro"
        >
          <q-icon name="mdi-account-voice" size="22px" color="primary"/>

          <div>
            <div class="text-subtitle1">
              Dein Weg durch den Club
            </div>
            <div class="text-caption text-grey-6">
              Schreibe einen Begriff aus der Vorschlagsliste oder nutze die
              Schnellstart-Buttons. Die Storyline ordnet ihn ein und antwortet
              als Narrator.
            </div>
          </div>
        </div>

        <div
          ref="historyRef"
          class="storyline__history"
          aria-live="polite"
        >
          <template
            v-for="entry in visibleHistory"
            :key="entry.id"
          >
            <div
              v-if="entry.kind === 'session'"
              class="storyline__session-divider"
            >
              <div class="storyline__session-label">
                Ende der Session · {{ formatDateTime(entry.sessionEndAt) }}
              </div>

              <div class="storyline__session-line"/>

              <div class="storyline__session-label">
                Anfang der Session · {{ formatDateTime(entry.sessionStartAt) }}
              </div>
            </div>

            <div
              v-else-if="entry.kind === 'action' || entry.kind === 'start'"
              class="storyline__event"
            >
              <q-icon
                :name="entry.kind === 'start'
                  ? 'mdi-play-circle-outline'
                  : 'mdi-arrow-right'"
                size="14px"
              />
              <span class="storyline__event-text">{{ entry.text }}</span>
              <span class="storyline__time">{{ formatTime(entry.at) }}</span>
            </div>

            <div
              v-else
              class="storyline__entry"
              :class="entry.role === 'user'
                ? 'storyline__entry--user'
                : 'storyline__entry--narrator'"
            >
              <div class="storyline__bubble">
                <div class="storyline__meta">
                  <template v-if="entry.questlineTitle">
                    <q-icon
                      name="mdi-book-open-page-variant-outline"
                      size="12px"
                    />
                    <span class="storyline__questline-title">
                      {{ entry.questlineTitle }}
                    </span>
                  </template>

                  <template v-else>
                    <q-icon
                      :name="entry.role === 'user'
                        ? 'mdi-account'
                        : 'mdi-account-voice'"
                      size="14px"
                    />
                    <span>{{ entry.role === 'user' ? 'Du' : 'Narrator' }}</span>
                  </template>

                  <span
                    v-if="entry.visibility === 'dev'"
                    class="storyline__dev-chip"
                  >DEV</span>

                  <span class="storyline__time">{{ formatTime(entry.at) }}</span>
                </div>

                <div
                  v-if="entry.kind === 'options'"
                  class="storyline__text"
                >
                  {{ entry.text }}
                </div>

                <div
                  v-else-if="entry.questlineTitle"
                  class="storyline__text storyline__text--rich"
                >
                  <RichTextView :model-value="entry.text"/>
                </div>

                <div
                  v-else
                  class="storyline__text"
                >
                  {{ entry.text }}
                </div>

                <div
                  v-if="entry.options.length"
                  class="storyline__options"
                >
                  <div
                    v-for="(option, index) in entry.options"
                    :key="index"
                    class="storyline__option"
                  >
                    <q-icon name="mdi-arrow-right-thin" size="16px"/>

                    <span class="storyline__option-title">
                      {{ option.title }}
                    </span>

                    <span
                      v-if="option.detail"
                      class="storyline__option-detail"
                    >
                      {{ option.detail }}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </template>
        </div>

        <div class="storyline__composer">
          <div class="storyline__quick">
            <span class="text-caption text-grey-6">Schnellstart</span>

            <q-btn
              v-for="button in quickButtons"
              :key="button.id"
              class="toolbar-btn"
              dense
              no-caps
              outline
              color="primary"
              :icon="button.icon"
              :label="button.label"
              @click="sendIntent(button)"
            />

            <q-btn
              class="toolbar-btn storyline__quick-settings"
              flat
              round
              dense
              icon="tune"
              aria-label="Schnellstart bearbeiten"
              @click="openQuickSettings"
            >
              <q-tooltip>Schnellstart bearbeiten</q-tooltip>
            </q-btn>
          </div>

          <div class="storyline__input-wrap">
            <q-input
              ref="messageInputRef"
              v-model="message"
              class="storyline__input"
              outlined
              dense
              hide-bottom-space
              :error="inputError"
              error-message="Bitte einen Vorschlag auswählen."
              placeholder="Schreibe z. B. wake, sleep oder task …"
              aria-label="Storyline-Eingabe"
              @update:model-value="handleInput"
              @focus="openSuggestions"
              @blur="handleBlur"
              @keydown.enter.exact.prevent="sendMessage"
            >
              <template #prepend>
                <q-icon name="mdi-chat-processing-outline" size="18px"/>
              </template>
            </q-input>

            <q-btn
              class="storyline__send"
              round
              unelevated
              color="primary"
              icon="send"
              aria-label="Eingabe senden"
              :disable="!canSend"
              @click="sendMessage"
            />

            <q-menu
              v-model="suggestionsOpen"
              anchor="top left"
              self="bottom left"
              :offset="[0, 6]"
              no-focus
              no-refocus
              class="storyline__suggestions"
            >
              <q-list dense>
                <q-item
                  v-for="intent in suggestions"
                  :key="intent.value"
                  clickable
                  v-close-popup
                  @click="pickIntent(intent)"
                >
                  <q-item-section avatar>
                    <q-icon :name="intent.icon" size="18px"/>
                  </q-item-section>

                  <q-item-section>
                    <q-item-label>{{ intent.label }}</q-item-label>
                    <q-item-label caption>
                      {{ intent.description }}
                    </q-item-label>
                    <q-item-label caption class="storyline__synonyms">
                      {{ intent.synonyms.join(' · ') }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </div>
        </div>
      </q-card-section>
    </wrapper-card>

    <!-- SCHNELLSTART BEARBEITEN -->
    <q-dialog
      v-model="quickSettingsOpen"
      transition-show="scale"
      transition-hide="scale"
    >
      <q-card class="storyline-quick-dialog">
        <q-card-section class="storyline-quick-dialog__header">
          <div class="text-h6">
            Schnellstart
          </div>

          <q-space/>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="close"
            aria-label="Schnellstart schließen"
            @click="closeQuickSettings"
          />
        </q-card-section>

        <q-separator color="grey-7"/>

        <q-card-section class="storyline-quick-dialog__body">
          <div class="text-caption text-grey-6">
            Reihenfolge per Griff ändern; der Stift öffnet die
            Button-Einstellungen.
          </div>

          <VueDraggable
            v-model="quickButtonDraft"
            class="storyline-quick-list"
            handle=".storyline-quick-list__drag"
            :animation="150"
            item-key="id"
          >
            <q-item
              v-for="button in quickButtonDraft"
              :key="button.id"
              class="storyline-quick-list__item"
              dense
            >
              <q-item-section side class="storyline-quick-list__drag">
                <q-icon name="mdi-drag-vertical" size="18px"/>
              </q-item-section>

              <q-item-section avatar>
                <q-icon :name="button.icon" size="18px"/>
              </q-item-section>

              <q-item-section>
                <q-item-label lines="1">{{ button.label }}</q-item-label>
              </q-item-section>

              <q-item-section side>
                <q-btn
                  class="toolbar-btn"
                  flat
                  round
                  dense
                  icon="edit"
                  aria-label="Schnellstart-Button bearbeiten"
                  @click="openQuickButtonEditor(button)"
                >
                  <q-tooltip>Button bearbeiten</q-tooltip>
                </q-btn>
              </q-item-section>
            </q-item>
          </VueDraggable>
        </q-card-section>

        <q-separator color="grey-7"/>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            flat
            no-caps
            label="Abbrechen"
            @click="closeQuickSettings"
          />

          <q-btn
            unelevated
            no-caps
            color="primary"
            label="Fertig"
            @click="saveQuickSettings"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>

    <!-- SCHNELLSTART-BUTTON BEARBEITEN -->
    <q-dialog
      v-model="quickButtonEditorOpen"
      transition-show="scale"
      transition-hide="scale"
    >
      <q-card class="storyline-quick-editor">
        <q-card-section class="storyline-quick-editor__header">
          <div class="text-h6">
            Button bearbeiten
          </div>

          <q-space/>

          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            icon="close"
            aria-label="Button-Editor schließen"
            @click="quickButtonEditorOpen = false"
          />
        </q-card-section>

        <q-separator color="grey-7"/>

        <q-card-section
          v-if="editingQuickButton"
          class="storyline-quick-editor__body"
        >
          <q-input
            v-model="editingQuickButton.label"
            outlined
            dense
            hide-bottom-space
            label="Titel"
            maxlength="40"
          />

          <q-select
            v-model="editingQuickButton.icon"
            outlined
            dense
            hide-bottom-space
            label="Icon"
            :options="ICON_OPTIONS"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            options-dense
          >
            <template #prepend>
              <q-icon :name="editingQuickButton.icon" size="18px"/>
            </template>

            <template #option="scope">
              <q-item v-bind="scope.itemProps">
                <q-item-section avatar>
                  <q-icon :name="scope.opt.value" size="18px"/>
                </q-item-section>

                <q-item-section>
                  <q-item-label>{{ scope.opt.label }}</q-item-label>
                </q-item-section>
              </q-item>
            </template>
          </q-select>

          <q-select
            v-model="editingQuickButton.questlineId"
            outlined
            dense
            hide-bottom-space
            clearable
            label="Questline"
            :options="questlineOptions"
            option-label="label"
            option-value="value"
            emit-value
            map-options
            options-dense
          >
            <template #no-option>
              <q-item>
                <q-item-section class="text-grey-6">
                  Noch keine Questline angelegt
                </q-item-section>
              </q-item>
            </template>
          </q-select>
        </q-card-section>

        <q-separator color="grey-7"/>

        <q-card-actions align="right">
          <q-btn
            class="toolbar-btn"
            flat
            no-caps
            label="Abbrechen"
            @click="quickButtonEditorOpen = false"
          />

          <q-btn
            unelevated
            no-caps
            color="primary"
            label="Übernehmen"
            :disable="!editingQuickButton?.label?.trim()"
            @click="applyQuickButtonEdit"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup>
import {computed, nextTick, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {storeToRefs} from 'pinia'
import {VueDraggable} from 'vue-draggable-plus'

import RichTextView from '@/components/general/RichTextView.vue'
import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import {APP_ROUTES} from '@/data/appRoutes'
import {resolveQuestlineTrigger} from '@/data/questlines/questlineTriggers'
import {resolveQuestlineResponseTrigger} from '@/data/questlines/questlineResponseTriggers'
import {buildSkillTreeCatalog} from '@/data/skilltree/catalog'
import {
  STORYLINE_INTENTS,
  filterStorylineIntents,
  resolveStorylineIntentExact
} from '@/data/storyline/storylineIntents'
import {onStorylineEvent} from '@/data/storyline/storylineEvents'
import {useStoreQuestlines} from '@/stores/questlines/storeQuestlines'
import {useStoreQuestlineRunner} from '@/stores/questlines/storeQuestlineRunner'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useStoreStoryline} from '@/stores/storyline/storeStoryline'

const INTENT_REPLIES = {
  wake: 'Tagesanfang erkannt. Hier könnte jetzt deine Aufwach-Routine starten: Aufwachzeit erfassen, eine erste Questline öffnen und dich in den Tag begleiten. Die Module dafür folgen.',
  sleep: 'Tagesende erkannt. Hier könnte jetzt dein Tagesabschluss starten: Schlafenszeit erfassen, den Tag reflektieren und eine Abschluss-Questline abspielen.',
  task: 'Task erkannt. Hier könnte die Storyline jetzt passende Todos oder Dailies aus dem RLG vorschlagen und auf Workout oder Ernährung verweisen. Die Anbindung folgt.',
  workout: 'Workout erkannt. Hier könnte die Storyline jetzt den Workout Builder oder den Skilltree öffnen. Die Anbindung folgt.',
  food: 'Food erkannt. Hier könnte die Storyline jetzt den Ernährungstracker öffnen. Die Anbindung folgt.',
  skills: 'Skills erkannt. Hier könnte die Storyline jetzt den Skilltree öffnen. Die Anbindung folgt.',
  help: 'Ich kann dir aktuell mit wake (Tagesanfang), sleep (Sleep), task (Task), workout (Workout), food (Food) und skills (Skills) helfen. Schreib einen Begriff oder nutze die Schnellstart-Buttons.'
}

const ICON_OPTIONS = [
  {label: 'Tagesanfang', value: 'mdi-weather-sunset-up'},
  {label: 'Nacht / Schlaf', value: 'mdi-weather-night'},
  {label: 'Aufgabe', value: 'mdi-format-list-checks'},
  {label: 'Ziel', value: 'mdi-target'},
  {label: 'Training', value: 'mdi-dumbbell'},
  {label: 'Ernährung', value: 'mdi-food-apple'},
  {label: 'Skilltree', value: 'mdi-sitemap-outline'},
  {label: 'Timer', value: 'mdi-timer-outline'},
  {label: 'Notiz', value: 'mdi-note-text-outline'},
  {label: 'Herz', value: 'mdi-heart-outline'},
  {label: 'Stern', value: 'mdi-star-outline'}
]

const UNKNOWN_REPLY =
  'Das verstehe ich in dieser Demo noch nicht. Probiere „wake“ oder „sleep“ im Eingabefeld.'

const WELCOME_MESSAGES = [
  'Hei! Willkommen bei den Wachstums-Werkzeugen des Human Growth Club!',
  'Womit kann ich dir helfen? (Schreibe "Hilfe")'
]

const VIEW_MODE_OPTIONS = [
  {label: 'User (schlank)', value: 'user'},
  {label: 'Dev (detailliert)', value: 'dev'}
]

const HISTORY_MODE_OPTIONS = [
  {label: 'Pro Öffnung leeren', value: 'session'},
  {label: 'Verlauf behalten', value: 'persist'}
]

const store = useStoreStoryline()
const {history, quickButtons} = storeToRefs(store)

// Persistierter Ansichtsmodus: User = nur Dialoge/Aktionen, Dev = Details.
const viewMode = computed({
  get: () => store.viewMode,
  set: value => store.setViewMode(value)
})

const historyMode = computed({
  get: () => store.historyMode,
  set: value => store.setHistoryMode(value)
})

const showHint = computed({
  // Null/fehlend gilt bewusst als „an“.
  get: () => store.showHint !== false,
  set: value => store.setShowHint(value !== false)
})

const visibleEntries = computed(
  () => history.value.filter(entry => (
    viewMode.value === 'dev' || entry.visibility !== 'dev'
  ))
)

const olderEntries = computed(
  () => visibleEntries.value.filter(
    entry => entry.sessionId !== currentSessionId
  )
)

const hasOlderEntries = computed(
  () => !showOlder.value && olderEntries.value.length > 0
)

const visibleHistory = computed(() => {
  const scoped = showOlder.value
    ? visibleEntries.value
    : visibleEntries.value.filter(
      entry => entry.sessionId === currentSessionId
    )

  return viewMode.value === 'dev'
    ? withSessionSeparators(scoped)
    : scoped
})

const questlinesStore = useStoreQuestlines()
const questlineRunner = useStoreQuestlineRunner()
const skillTreeSettings = useSkillTreeSettingsStore()

const skillTreeCatalog = computed(() => buildSkillTreeCatalog({
  customSkillTrees: skillTreeSettings.customSkillTrees,
  skillTreeTitles: skillTreeSettings.skillTreeTitles,
  skillTreeOrder: skillTreeSettings.skillTreeOrder
}))

const historyRef = ref(null)
const messageInputRef = ref(null)
const message = ref('')
const suggestionsOpen = ref(false)
const inputError = ref(false)

// Jede Öffnung der Storyline ist eine eigene Session. Ältere Einträge
// bleiben im Store, werden aber erst über den Archiv-Button eingeblendet.
const currentSessionId = crypto.randomUUID()
const showOlder = ref(false)

const quickSettingsOpen = ref(false)
const quickButtonEditorOpen = ref(false)
const quickButtonDraft = ref([])
const editingQuickButton = ref(null)

const questlineOptions = computed(
  () => questlinesStore.questlines.map(questline => ({
    label: questline.title,
    value: questline.id
  }))
)

const suggestions = computed(
  () => filterStorylineIntents(message.value)
)

const canSend = computed(
  () => Boolean(resolveStorylineIntentExact(message.value))
)

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleTimeString('de-DE', {
    hour: '2-digit',
    minute: '2-digit'
  })
}

function formatDateTime(timestamp) {
  return new Date(timestamp).toLocaleString('de-DE', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

/**
 * Dev-Modus: zwischen zwei Sessions eine gestrichelte Linie mit Ende/Anfang.
 * Die Einträge bleiben unverändert; der Trenner ist nur ein Render-Objekt.
 */
function withSessionSeparators(entries) {
  const result = []
  let previousSessionId = null
  let previousAt = null

  for (const entry of entries) {
    if (
      previousSessionId !== null &&
      entry.sessionId !== previousSessionId
    ) {
      result.push({
        id: `session-${entry.id}`,
        kind: 'session',
        sessionEndAt: previousAt,
        sessionStartAt: entry.at,
        at: entry.at
      })
    }

    result.push(entry)
    previousSessionId = entry.sessionId
    previousAt = entry.at
  }

  return result
}

function appendEntry(
  role,
  text,
  intent = '',
  questlineTitle = '',
  extra = {}
) {
  return store.addEntry({
    role,
    text,
    intent,
    questlineTitle,
    sessionId: currentSessionId,
    ...extra
  })
}

function responseTargetLabel(response) {
  const target = String(response?.target || '').trim()

  if (response?.trigger === 'open-route') {
    return APP_ROUTES.find(route => route.path === target)?.label ?? target
  }

  if (response?.trigger === 'open-skilltree') {
    return skillTreeCatalog.value[target]?.title ?? target
  }

  return target
}

function responseOptionDetail(response) {
  const trigger = resolveQuestlineResponseTrigger(response?.trigger)
  const target = responseTargetLabel(response)

  return target ? `${trigger.label} · ${target}` : trigger.label
}

// Verlauf aus dem Questline-Runner: Start (Dev), pro Block eine Nachricht
// (User) und die Antwortmöglichkeiten (Dev). Doppelte Block-IDs werden pro
// Lauf ignoriert; ein Neustart derselben Questline loggt wieder.
const loggedBlockKeys = new Set()
let loggedQuestlineId = ''
let unsubscribeStorylineEvents = null

function logQuestlineStart(questline) {
  if (!questline) {
    return
  }

  const trigger = resolveQuestlineTrigger(questline.trigger)

  appendEntry(
    'narrator',
    `Questline „${questline.title}“ gestartet · Trigger: ${trigger.label}`,
    '',
    questline.title,
    {
      kind: 'start',
      visibility: 'dev',
      sourceQuestlineId: questline.id
    }
  )
}

function logQuestlineBlock(questline, block) {
  if (!questline || !block) {
    return
  }

  const key = `${questline.id}:${block.id}`

  if (loggedBlockKeys.has(key)) {
    return
  }

  loggedBlockKeys.add(key)

  appendEntry('narrator', block.text, '', questline.title, {
    sourceQuestlineId: questline.id,
    sourceBlockId: block.id
  })

  const responses = (block.responses ?? []).filter(
    response => String(response?.title || '').trim() !== ''
  )

  if (responses.length) {
    appendEntry(
      'narrator',
      'Antwortmöglichkeiten',
      '',
      questline.title,
      {
        kind: 'options',
        visibility: 'dev',
        sourceQuestlineId: questline.id,
        sourceBlockId: block.id,
        options: responses.map(response => ({
          title: String(response.title || '').trim(),
          detail: responseOptionDetail(response)
        }))
      }
    )
  }
}

function syncQuestlineHistory() {
  const questline = questlineRunner.currentQuestline
  const block = questlineRunner.currentBlock

  if (!questline || !block) {
    return
  }

  if (loggedQuestlineId !== questline.id) {
    loggedQuestlineId = questline.id
    logQuestlineStart(questline)
  }

  logQuestlineBlock(questline, block)
}

function handleStorylineEvent(event) {
  if (event?.type !== 'response') {
    return
  }

  const questlineTitle = String(event.questlineTitle || '')

  appendEntry('user', String(event.responseTitle || ''), '', questlineTitle)

  if (event.actionLabel) {
    appendEntry(
      'narrator',
      String(event.actionLabel),
      '',
      questlineTitle,
      {kind: 'action'}
    )
  }

  scrollToBottom()
}

watch(
  () => questlineRunner.currentId,
  id => {
    if (!id) {
      loggedQuestlineId = ''
      loggedBlockKeys.clear()
    }
  }
)

watch(
  () => questlineRunner.currentBlock?.id,
  () => {
    syncQuestlineHistory()
    scrollToBottom()
  },
  {flush: 'post'}
)

onBeforeUnmount(() => {
  unsubscribeStorylineEvents?.()
  unsubscribeStorylineEvents = null
})

async function scrollToBottom() {
  await nextTick()

  if (historyRef.value) {
    historyRef.value.scrollTop = historyRef.value.scrollHeight
  }
}

function handleInput(value) {
  const hasText = Boolean(String(value || '').trim())

  suggestionsOpen.value = hasText && suggestions.value.length > 0

  if (inputError.value && resolveStorylineIntentExact(value)) {
    inputError.value = false
  }
}

function handleBlur() {
  // Freitext wird nicht übernommen: nur exakte Intents bleiben stehen.
  if (
    message.value.trim() &&
    !resolveStorylineIntentExact(message.value)
  ) {
    message.value = ''
    inputError.value = false
    suggestionsOpen.value = false
  }
}

function openSuggestions() {
  suggestionsOpen.value = suggestions.value.length > 0
}

function pickIntent(intent) {
  message.value = intent.label
  suggestionsOpen.value = false
  inputError.value = false
  messageInputRef.value?.focus?.()
}

function replyForIntent(intent) {
  return INTENT_REPLIES[intent.value] ?? UNKNOWN_REPLY
}

function intentForQuickButton(button) {
  const fromId = String(button?.id || '').replace(/^quick-/, '')

  return STORYLINE_INTENTS.find(intent => intent.value === fromId)
    ?? resolveStorylineIntentExact(button?.label)
    ?? null
}

async function sendIntent(button) {
  const intent = intentForQuickButton(button)

  appendEntry('user', button.label, intent?.value)

  if (button.questlineId) {
    const questline = questlinesStore.getQuestline(button.questlineId)
    const title = questline?.title ?? button.label
    const alreadyQueued = questlineRunner.currentId === button.questlineId ||
      questlineRunner.queue.some(item => item.id === button.questlineId)
    const started = questlineRunner.startQuestline(button.questlineId)

    if (started) {
      // Der Verlauf entsteht über die Runner-Watcher: Start (Dev) und pro
      // Block eine Nachricht; Antworten/Dev-Optionen kommen beim Anzeigen.
    } else {
      appendEntry(
        'narrator',
        alreadyQueued
          ? `Questline „${title}“ läuft bereits.`
          : `Die verknüpfte Questline „${title}“ ist noch leer oder inaktiv.`
      )
    }
  } else {
    appendEntry('narrator', intent ? replyForIntent(intent) : UNKNOWN_REPLY)
  }

  message.value = ''
  suggestionsOpen.value = false
  inputError.value = false

  await scrollToBottom()
}

async function sendMessage() {
  const raw = message.value.trim()

  if (!raw) {
    return
  }

  const intent = resolveStorylineIntentExact(raw)

  if (!intent) {
    inputError.value = true

    return
  }

  appendEntry('user', intent.label, intent.value)
  appendEntry('narrator', replyForIntent(intent))

  message.value = ''
  suggestionsOpen.value = false
  inputError.value = false

  await scrollToBottom()
}

function openQuickSettings() {
  quickButtonDraft.value = quickButtons.value.map(button => ({...button}))
  quickSettingsOpen.value = true
}

function saveQuickSettings() {
  store.saveQuickButtons(quickButtonDraft.value)
  quickSettingsOpen.value = false
}

function openQuickButtonEditor(button) {
  editingQuickButton.value = {...button}
  quickButtonEditorOpen.value = true
}

function applyQuickButtonEdit() {
  const edited = editingQuickButton.value

  if (!edited) {
    return
  }

  const index = quickButtonDraft.value.findIndex(
    button => button.id === edited.id
  )

  if (index !== -1) {
    quickButtonDraft.value.splice(index, 1, {
      ...edited,
      questlineId: edited.questlineId || ''
    })
  }

  quickButtonEditorOpen.value = false
  editingQuickButton.value = null
}

function closeQuickSettings() {
  quickButtonEditorOpen.value = false
  editingQuickButton.value = null
  quickSettingsOpen.value = false
}

onMounted(async () => {
  unsubscribeStorylineEvents = onStorylineEvent(handleStorylineEvent)

  await store.loadStore()
  await questlinesStore.loadStore()
  await skillTreeSettings.loadStore()

  // 'session' leert bei jedem Öffnen; 'persist' behält den Verlauf und
  // zeigt ältere Sessions erst über den Archiv-Button. Jede Öffnung ist
  // eine eigene Session und beginnt mit der Begrüßung.
  if (store.historyMode === 'session') {
    await store.replaceHistory(
      WELCOME_MESSAGES.map(text => ({
        role: 'narrator',
        text,
        sessionId: currentSessionId
      }))
    )
  } else {
    WELCOME_MESSAGES.forEach(text => appendEntry('narrator', text))
  }

  loggedQuestlineId = ''
  loggedBlockKeys.clear()

  // Persistierter Verlauf: bereits geloggte Blöcke und Starts nicht doppeln.
  for (const entry of history.value) {
    if (entry.sourceQuestlineId && entry.sourceBlockId) {
      loggedBlockKeys.add(`${entry.sourceQuestlineId}:${entry.sourceBlockId}`)
    }
  }

  if (
    questlineRunner.currentId &&
    history.value.some(entry => (
      entry.kind === 'start' &&
      entry.sourceQuestlineId === questlineRunner.currentId
    ))
  ) {
    loggedQuestlineId = questlineRunner.currentId
  }

  syncQuestlineHistory()

  await scrollToBottom()
})
</script>

<style scoped>
.storyline {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.storyline__archive {
  display: flex;
  justify-content: center;
}

.storyline__session-divider {
  display: flex;
  flex-direction: column;
  gap: 4px;

  padding: 4px 0;
}

.storyline__session-label {
  text-align: center;

  font-size: 11px;
  opacity: 0.6;
}

.storyline__session-line {
  border-top: 1px dashed color-mix(
    in srgb,
    currentColor 30%,
    transparent
  );
}

.storyline__intro {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 10px 12px;

  border: 1px solid color-mix(
    in srgb,
    var(--q-primary) 24%,
    transparent
  );
  border-radius: 10px;

  background: color-mix(
    in srgb,
    var(--q-primary) 6%,
    transparent
  );
}

.storyline__history {
  display: flex;
  flex-direction: column;
  gap: 10px;

  min-height: 220px;
  max-height: 48vh;
  overflow-y: auto;

  padding: 4px 2px;
}

.storyline__entry {
  display: flex;
}

.storyline__entry--user {
  justify-content: flex-end;
}

.storyline__entry--narrator {
  justify-content: flex-start;
}

.storyline__bubble {
  max-width: 84%;

  padding: 8px 12px;

  border: 1px solid color-mix(
    in srgb,
    currentColor 16%,
    transparent
  );
  border-radius: 12px;

  background: color-mix(
    in srgb,
    var(--q-primary) 8%,
    transparent
  );
}

.storyline__entry--user .storyline__bubble {
  background: color-mix(
    in srgb,
    var(--q-primary) 18%,
    transparent
  );
}

.storyline__meta {
  display: flex;
  align-items: center;
  gap: 6px;

  margin-bottom: 3px;

  font-size: 11px;
  opacity: 0.72;
}

.storyline__time {
  margin-left: auto;
}

.storyline__questline-title {
  max-width: 60%;
  overflow: hidden;

  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.02em;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.storyline__text {
  font-size: 14px;
  line-height: 1.5;

  overflow-wrap: anywhere;
  white-space: pre-wrap;
}

.storyline__text--rich {
  white-space: normal;
}

.storyline__event {
  display: flex;
  align-items: center;
  gap: 6px;

  padding: 2px 8px;

  font-size: 12px;
  opacity: 0.72;
}

.storyline__event-text {
  min-width: 0;
  overflow-wrap: anywhere;
}

.storyline__dev-chip {
  padding: 0 4px;

  border-radius: 4px;

  background: color-mix(
    in srgb,
    var(--q-primary) 22%,
    transparent
  );

  font-size: 9px;
  font-weight: 700;
  letter-spacing: 0.04em;
}

.storyline__options {
  display: flex;
  flex-direction: column;
  gap: 4px;

  margin-top: 8px;
  padding-top: 8px;

  border-top: 1px dashed color-mix(
    in srgb,
    currentColor 20%,
    transparent
  );
}

.storyline__option {
  display: flex;
  align-items: baseline;
  gap: 6px;

  font-size: 13px;
}

.storyline__option-title {
  font-weight: 500;
}

.storyline__option-detail {
  font-size: 11px;
  opacity: 0.65;
}

.storyline-view-menu {
  min-width: 260px;
  max-width: 320px;
}

.storyline__composer {
  display: flex;
  flex-direction: column;
  gap: 8px;

  padding-top: 10px;

  border-top: 1px solid color-mix(
    in srgb,
    currentColor 16%,
    transparent
  );
}

.storyline__quick {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px;
}

.storyline__quick-settings {
  margin-left: auto;
}

.storyline__input-wrap {
  position: relative;

  display: flex;
  align-items: center;
  gap: 6px;
}

.storyline__input {
  flex: 1 1 auto;
  min-width: 0;
}

.storyline__send {
  flex: 0 0 auto;
}

.storyline__suggestions {
  min-width: 300px;
  max-width: min(420px, 90vw);
}

.storyline__synonyms {
  font-size: 10px;
  opacity: 0.65;
}

.storyline-quick-dialog {
  width: min(520px, 95vw);
}

.storyline-quick-dialog__header,
.storyline-quick-editor__header {
  display: flex;
  align-items: center;
  gap: 8px;
}

.storyline-quick-dialog__body,
.storyline-quick-editor__body {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.storyline-quick-list {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.storyline-quick-list__item {
  border: 1px solid rgba(128, 128, 128, 0.28);
  border-radius: 8px;

  padding: 2px 4px;
}

.storyline-quick-list__drag {
  cursor: grab;
  opacity: 0.6;
}

.storyline-quick-list__drag:active {
  cursor: grabbing;
}

.storyline-quick-editor {
  width: min(420px, 95vw);
}

@media (max-width: 599px) {
  .storyline__history {
    max-height: 42vh;
  }

  .storyline__bubble {
    max-width: 92%;
  }

  .storyline__suggestions {
    min-width: min(300px, 88vw);
  }
}
</style>
