<template>
  <q-page
    :style-fn="pageStyle"
    class="journal-page"
  >
    <wrapper-card class="journal-page__wrapper">
      <wrapper-header :title="isTemplate ? $t('journal.templateTitle') : $t('journal.title')">
        <template #actions>
          <q-btn
            class="toolbar-btn"
            flat
            round
            dense
            color="primary"
            icon="settings"
            :aria-label="$t('journal.settingsAria')"
          >
            <q-tooltip>{{ $t('journal.settings') }}</q-tooltip>

            <q-menu
              anchor="bottom right"
              self="top right"
            >
              <q-list dense>
                <q-item
                  clickable
                  to="/journal/template"
                  v-close-popup
                >
                  <q-item-section avatar>
                    <q-icon name="mdi-file-document-edit-outline" size="18px"/>
                  </q-item-section>

                  <q-item-section>
                    <q-item-label>{{ $t('journal.template') }}</q-item-label>
                    <q-item-label caption>
                      {{ $t('journal.templateCaption') }}
                    </q-item-label>
                  </q-item-section>
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
        </template>
      </wrapper-header>

      <q-card-section class="journal-page__body">
        <div class="journal-sheet">
          <div class="journal-sheet__meta">
            <span class="journal-sheet__name">
              {{ isTemplate ? $t('journal.template') : $t('journal.title') }}
            </span>
            <span
              v-if="!isTemplate"
              class="journal-sheet__date"
            >{{ dayLabel }}</span>

            <span
              v-if="showingTemplate"
              class="journal-sheet__template-chip"
            >{{ $t('journal.template') }}</span>
            <q-space/>
            <span
              class="journal-sheet__status"
              :class="{'journal-sheet__status--dirty': saveStatus === 'saving'}"
            >{{ saveStatusLabel }}</span>
          </div>

          <div
            v-if="!preview"
            class="journal-sheet__editor-wrap"
          >
            <q-input
              v-model="draft"
              class="journal-sheet__editor"
              type="textarea"
              borderless
              dense
              hide-bottom-space
              :maxlength="MAX_LENGTH"
              :placeholder="isTemplate
                ? $t('journal.templatePlaceholder')
                : $t('journal.placeholder')"
              :aria-label="$t('journal.textAria')"
              @blur="flushSave"
              @keydown="handleEditorKeydown"
              @paste="handleEditorPaste"
            />

            <span
              v-if="charCount >= COUNTER_THRESHOLD"
              class="journal-sheet__counter"
              :class="{'journal-sheet__counter--flash': limitFlash}"
            >{{ charCount }}/{{ MAX_LENGTH }}</span>
          </div>

          <!-- eslint-disable-next-line vue/no-v-html -->
          <div
            v-else
            class="journal-sheet__preview"
            v-html="renderedDraft"
          />

          <q-separator class="journal-sheet__separator"/>

          <q-toolbar class="journal-sheet__toolbar">
            <template v-if="!isTemplate">
              <q-btn
                class="toolbar-btn"
                flat
                round
                dense
                color="primary"
                icon="mdi-chevron-left"
                :aria-label="$t('journal.previousDay')"
                @click="shiftDay(-1)"
              >
                <q-tooltip>{{ $t('journal.previousDay') }}</q-tooltip>
              </q-btn>

              <q-btn
                class="toolbar-btn"
                flat
                dense
                no-caps
                color="primary"
                :label="$t('journal.today')"
                :disable="isToday"
                @click="goToday"
              />

              <q-btn
                class="toolbar-btn"
                flat
                round
                dense
                color="primary"
                icon="mdi-chevron-right"
                :aria-label="$t('journal.nextDay')"
                :disable="isToday"
                @click="shiftDay(1)"
              >
                <q-tooltip>{{ $t('journal.nextDay') }}</q-tooltip>
              </q-btn>
            </template>

            <q-btn
              v-else
              class="toolbar-btn"
              flat
              dense
              no-caps
              color="primary"
              icon="mdi-arrow-left"
              :label="$t('journal.backToJournal')"
              to="/journal"
            />

            <q-space/>

            <q-btn
              class="toolbar-btn"
              flat
              round
              dense
              color="primary"
              :icon="preview ? 'mdi-pencil-outline' : 'mdi-eye-outline'"
              :aria-label="preview ? $t('journal.write') : $t('journal.preview')"
              @click="togglePreview"
            >
              <q-tooltip>{{ preview ? $t('journal.write') : $t('journal.preview') }}</q-tooltip>
            </q-btn>
          </q-toolbar>
        </div>
      </q-card-section>
    </wrapper-card>
  </q-page>
</template>

<script setup>
import {computed, onBeforeUnmount, onMounted, ref, watch} from 'vue'
import {useRoute} from 'vue-router'
import {useI18n} from 'vue-i18n'

import WrapperCard from '@/components/wrapper/WrapperCard.vue'
import WrapperHeader from '@/components/wrapper/WrapperHeader.vue'
import {useStoreJournal} from '@/stores/journal/storeJournal'
import {getLocalDateKey} from '@/utils/dateUtils'
import {debounce} from '@/utils/debounce'
import {renderMarkdown} from '@/utils/markdown'

const {t, locale} = useI18n()
const store = useStoreJournal()
const route = useRoute()

const MAX_LENGTH = 20000
const COUNTER_THRESHOLD = 15000

const today = getLocalDateKey(new Date())
const selectedDay = ref(today)
const draft = ref('')
const preview = ref(false)
const saveStatus = ref('saved')
const limitFlash = ref(false)

let limitFlashTimer = null

// Verhindert, dass das Laden eines Tages als Änderung gespeichert wird.
let hydrating = false

// Vorlage = gleiche Seite, eigene, datumsunabhängige Datei im Store.
const isTemplate = computed(() => route.meta?.journalTemplate === true)

const isToday = computed(() => selectedDay.value === today)

const saveStatusLabel = computed(
  () => (saveStatus.value === 'saving' ? t('journal.saving') : t('journal.saved'))
)

const dayLabel = computed(() => {
  if (isTemplate.value) {
    return ''
  }

  const date = new Date(`${selectedDay.value}T00:00:00`)

  if (Number.isNaN(date.getTime())) {
    return selectedDay.value
  }

  return date.toLocaleDateString(locale.value === 'de' ? 'de-DE' : 'en-US', {
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
})

const renderedDraft = computed(
  () => (preview.value ? renderMarkdown(draft.value) : '')
)

// Zeigt der Tag nur die Vorlage (noch kein eigener Eintrag), erscheint ein
// kleiner Hinweis in der Meta-Zeile.
const showingTemplate = computed(() => {
  if (isTemplate.value) {
    return false
  }

  if (store.getEntry(selectedDay.value)) {
    return false
  }

  const templateText = store.getTemplateText()

  return Boolean(templateText) && draft.value.trim() === templateText.trim()
})

const charCount = computed(() => draft.value.length)

// Ziel des ausstehenden Autosaves. Wird beim Einreihen festgehalten, damit
// ein Flush beim gleichzeitigen Seiten-/Tageswechsel nicht in die falsche
// Datei schreibt (Vorlage vs. Tag).
let saveTarget = null

const saveSoon = debounce(() => {
  if (saveTarget?.mode === 'template') {
    store.setTemplateText(draft.value)
  } else if (saveTarget?.mode === 'day') {
    store.setEntryText(saveTarget.day, draft.value)
  }

  saveTarget = null
  saveStatus.value = 'saved'
}, 400)

function flushSave() {
  saveSoon.flush()
}

/**
 * Lädt den Text der aktuellen Fläche (Tag oder Vorlage) ohne Speichern.
 */
function loadCurrentDraft() {
  hydrating = true
  draft.value = isTemplate.value
    ? store.getTemplateText()
    : store.getDayText(selectedDay.value)
  hydrating = false
  saveStatus.value = 'saved'
  preview.value = false
}

watch(draft, () => {
  if (hydrating) {
    return
  }

  saveTarget = isTemplate.value
    ? {mode: 'template'}
    : {mode: 'day', day: selectedDay.value}

  saveStatus.value = 'saving'
  saveSoon()
}, {flush: 'sync'})

watch(selectedDay, () => {
  flushSave()
  loadCurrentDraft()
})

watch(isTemplate, () => {
  flushSave()
  loadCurrentDraft()
})

function shiftDay(delta) {
  const date = new Date(`${selectedDay.value}T00:00:00`)

  if (Number.isNaN(date.getTime())) {
    return
  }

  date.setDate(date.getDate() + delta)

  const next = getLocalDateKey(date)

  if (next > today) {
    return
  }

  selectedDay.value = next
}

function goToday() {
  selectedDay.value = today
}

function togglePreview() {
  flushSave()
  preview.value = !preview.value
}
/** Lässt das Limit-Label kurz rot aufleuchten. */
function flashLimit() {
  limitFlash.value = true

  if (limitFlashTimer) {
    clearTimeout(limitFlashTimer)
  }

  limitFlashTimer = setTimeout(() => {
    limitFlash.value = false
  }, 650)
}

/**
 * Am Limit angekommen: ein weiterer druckbarer Zeichen- oder Enter-Versuch
 * lässt das Label rot leuchten (der Text selbst bleibt unverändert).
 *
 * @param {KeyboardEvent} event
 */
function handleEditorKeydown(event) {
  if (draft.value.length < MAX_LENGTH) {
    return
  }

  if (event.ctrlKey || event.metaKey || event.altKey) {
    return
  }

  if (event.key.length !== 1 && event.key !== 'Enter') {
    return
  }

  flashLimit()
}

/**
 * Einfügen, das über das Limit hinausgehen würde: ebenfalls rotes Signal.
 *
 * @param {ClipboardEvent} event
 */
function handleEditorPaste(event) {
  const pasted = String(event?.clipboardData?.getData('text') || '')

  if (draft.value.length + pasted.length > MAX_LENGTH) {
    flashLimit()
  }
}

function handleVisibilityChange() {
  if (document.visibilityState === 'hidden') {
    flushSave()
  }
}

onMounted(async () => {
  await store.loadStore()

  loadCurrentDraft()

  document.addEventListener('visibilitychange', handleVisibilityChange)
})

onBeforeUnmount(() => {
  flushSave()
  document.removeEventListener('visibilitychange', handleVisibilityChange)

  if (limitFlashTimer) {
    clearTimeout(limitFlashTimer)
  }
})

/**
 * Volle Kartenhöhe wie die Storyline: Viewport minus Header/Footer-Offset.
 *
 * @param {number} offset
 * @param {number} height
 * @returns {{height: string, minHeight: string}}
 */
function pageStyle(offset, height) {
  const available = Math.max(0, height - offset)

  return {
    height: `${available}px`,
    minHeight: `${available}px`
  }
}
</script>

<style scoped>
.journal-page {
  overflow: hidden;
}

.journal-page__wrapper {
  height: 100%;
  align-items: stretch;
}

.journal-page__wrapper :deep(.wrapper-card__card) {
  display: flex;
  flex-direction: column;
  height: 100%;
}

.journal-page__body {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;

  min-height: 0;
  overflow: hidden;
}

/*
 * Innenkarte 1:1 wie die Narrator-Blase in der Storyline (Rahmen 16 %,
 * Primary-Tint 8 %, Radius 12, 8/12 px Innenabstand) – nur full width/height.
 */
.journal-sheet {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;

  /*
   * Fallback, damit die Innenkarte auch dann sichtbar ist, wenn die
   * Flex-Kette (Karte → Section → Sheet) einmal nicht greift.
   */
  min-height: 45vh;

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

.journal-sheet__meta {
  display: flex;
  align-items: center;
  gap: 6px;

  margin-bottom: 3px;

  font-size: 11px;
  opacity: 0.72;
}

.journal-sheet__name {
  font-weight: 600;
}

.journal-sheet__date {
  min-width: 0;

  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.journal-sheet__status--dirty {
  color: var(--q-primary);
}

/* Hinweis „Vorlage", solange der Tag nur den Vorlagen-Text zeigt. */
.journal-sheet__template-chip {
  padding: 0 5px;

  border: 1px solid color-mix(in srgb, var(--q-primary) 45%, transparent);
  border-radius: 999px;

  color: var(--q-primary);

  font-size: 9px;
  font-weight: 600;
  letter-spacing: 0.04em;
  line-height: 15px;
  text-transform: uppercase;
}

/* Editor füllt die Höhe; die Blase scrollt nicht, nur das Feld. */
.journal-sheet__editor-wrap {
  position: relative;

  display: flex;
  flex: 1 1 auto;
  flex-direction: column;

  min-height: 0;
}

.journal-sheet__editor {
  display: flex;
  flex: 1 1 auto;
  flex-direction: column;

  min-height: 0;
}

.journal-sheet__editor :deep(.q-field__control) {
  height: 100%;
  min-height: 0;
}

.journal-sheet__editor :deep(.q-field__native) {
  height: 100%;
  min-height: 0;
  padding: 4px 0;
}

.journal-sheet__editor :deep(textarea) {
  height: 100% !important;

  font-family: inherit;
  font-size: 14px;
  line-height: 1.5;

  resize: none;
}

.journal-sheet__preview {
  flex: 1 1 auto;

  min-height: 0;
  overflow-y: auto;

  font-size: 14px;
  line-height: 1.5;
  overflow-wrap: anywhere;
}

/* Zeichenzähler ab 15.000 – klein, grau, unten rechts im Feld. */
.journal-sheet__counter {
  position: absolute;
  right: 2px;
  bottom: 2px;
  z-index: 1;

  font-size: 10px;
  color: color-mix(in srgb, currentColor 55%, transparent);

  pointer-events: none;
  transition: color 0.15s ease, text-shadow 0.15s ease;
}

.journal-sheet__counter--flash {
  color: var(--q-negative);

  text-shadow: 0 0 6px color-mix(
    in srgb,
    var(--q-negative) 75%,
    transparent
  );
}

.journal-sheet__preview :deep(h1),
.journal-sheet__preview :deep(h2),
.journal-sheet__preview :deep(h3),
.journal-sheet__preview :deep(h4) {
  margin: 0.8em 0 0.4em;

  font-weight: 700;
  line-height: 1.25;
}

.journal-sheet__preview :deep(h1) {
  font-size: 1.5em;
}

.journal-sheet__preview :deep(h2) {
  font-size: 1.25em;
}

.journal-sheet__preview :deep(h3) {
  font-size: 1.1em;
}

.journal-sheet__preview :deep(h4) {
  font-size: 1em;
}

.journal-sheet__preview :deep(p) {
  margin: 0 0 0.6em;
}

.journal-sheet__preview :deep(strong),
.journal-sheet__preview :deep(b) {
  font-weight: 700;
}

.journal-sheet__preview :deep(em),
.journal-sheet__preview :deep(i) {
  font-style: italic;
}

.journal-sheet__preview :deep(del),
.journal-sheet__preview :deep(s) {
  text-decoration: line-through;
}

.journal-sheet__preview :deep(hr) {
  margin: 0.9em 0;

  border: 0;
  border-top: 1px solid color-mix(in srgb, currentColor 20%, transparent);
}

.journal-sheet__preview :deep(table) {
  margin: 0 0 0.6em;

  border-collapse: collapse;
}

.journal-sheet__preview :deep(th),
.journal-sheet__preview :deep(td) {
  padding: 3px 6px;

  border: 1px solid color-mix(in srgb, currentColor 20%, transparent);
}

.journal-sheet__preview :deep(ul),
.journal-sheet__preview :deep(ol) {
  margin: 0 0 0.6em;
  padding-left: 1.4em;
}

.journal-sheet__preview :deep(ul) {
  list-style: disc outside;
}

.journal-sheet__preview :deep(ol) {
  list-style: decimal outside;
}

.journal-sheet__preview :deep(li) {
  margin: 0.15em 0;
}

.journal-sheet__preview :deep(blockquote) {
  margin: 0 0 0.6em;
  padding-left: 10px;

  border-left: 2px solid color-mix(in srgb, var(--q-primary) 40%, transparent);

  opacity: 0.85;
}

.journal-sheet__preview :deep(code) {
  padding: 1px 4px;

  border-radius: 4px;

  background: color-mix(in srgb, currentColor 10%, transparent);
  font-size: 0.9em;
}

.journal-sheet__preview :deep(pre) {
  padding: 8px;

  overflow-x: auto;

  border-radius: 8px;

  background: color-mix(in srgb, currentColor 8%, transparent);
}

.journal-sheet__preview :deep(a) {
  color: var(--q-primary);
}

.journal-sheet__separator {
  margin: 6px 0 0;
}

.journal-sheet__toolbar {
  min-height: 36px;

  padding: 0;
}
</style>
