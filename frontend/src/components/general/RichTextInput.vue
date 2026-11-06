<template>
  <div class="rich-text-input">
    <q-editor
      ref="editorRef"
      class="rich-text-input__editor"
      :model-value="editorValue"
      :placeholder="placeholder"
      :readonly="readonly"
      :disable="disable"
      :min-height="minHeight"
      :max-height="maxHeight"
      :toolbar="toolbar"
      :definitions="mergedDefinitions"
      :content-style="contentStyle"
      :dense="dense"
      :square="square"
      :flat="flat"
      @update:model-value="updateValue"
      @focus="emit('focus', $event)"
      @blur="emit('blur', $event)"
    />

    <q-dialog
      v-model="csvDialog"
      @hide="applyPendingCsv"
    >
      <q-card class="rich-text-input__csv-dialog">
        <q-card-section class="q-pb-none">
          <div class="text-subtitle2">
            CSV als Tabelle einfügen
          </div>

          <div class="text-caption rich-text-input__csv-hint">
            Trennzeichen: Komma, Semikolon oder Tab (z. B. direkt aus Excel).
            Anführungszeichen werden unterstützt.
          </div>
        </q-card-section>

        <q-card-section class="q-pt-sm">
          <q-input
            v-model="csvText"
            class="rich-text-input__csv-field"
            type="textarea"
            outlined
            dense
            autogrow
            :rows="6"
            placeholder="Name;Wert&#10;Kraft;80&#10;Ausdauer;65"
            @keydown.enter.ctrl.prevent="insertCsv"
          />

          <q-checkbox
            v-model="csvHeader"
            dense
            label="Erste Zeile als Kopfzeile"
          />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            v-close-popup
            flat
            no-caps
            label="Abbrechen"
          />

          <q-btn
            unelevated
            no-caps
            color="primary"
            label="Einfügen"
            :disable="!csvText.trim()"
            @click="insertCsv"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </div>
</template>

<script setup>
import {computed, ref} from 'vue'
import {csvToTableHtml, sanitizeRichText} from '@/utils/richText'

// Textfarben: QEditor bringt dafür keinen fertigen Toolbar-Eintrag mit,
// `foreColor` ist aber ein natives contenteditable-Kommando.
const COLOR_DEFINITIONS = {
  'color-default': {
    tip: 'Standardfarbe',
    icon: 'mdi-format-color-text',
    handler: (event, editor) => {
      // Aktuelle Textfarbe des Editors (hell/dunkel) statt festem Hexwert.
      // `contentRef` ist Teil des internen eVm; getContentEl() hängt nur am
      // öffentlichen Component-Proxy.
      const contentEl = editor.contentRef?.value

      if (contentEl) {
        editor.runCmd('foreColor', getComputedStyle(contentEl).color)
      }
    }
  },
  'color-red': {
    cmd: 'foreColor',
    param: '#ef4444',
    icon: 'mdi-format-color-text',
    tip: 'Rot'
  },
  'color-orange': {
    cmd: 'foreColor',
    param: '#f97316',
    icon: 'mdi-format-color-text',
    tip: 'Orange'
  },
  'color-green': {
    cmd: 'foreColor',
    param: '#16a34a',
    icon: 'mdi-format-color-text',
    tip: 'Grün'
  },
  'color-blue': {
    cmd: 'foreColor',
    param: '#2563eb',
    icon: 'mdi-format-color-text',
    tip: 'Blau'
  },
  'color-purple': {
    cmd: 'foreColor',
    param: '#a855f7',
    icon: 'mdi-format-color-text',
    tip: 'Violett'
  }
}

// CSV-Import: öffnet einen kleinen Dialog und fügt eine echte HTML-Tabelle
// ein (wird wie aller andere Rich-Text als HTML gespeichert).
const CSV_TABLE_DEFINITION = {
  'insert-csv-table': {
    icon: 'mdi-table-plus',
    tip: 'CSV als Tabelle einfügen',
    handler: () => openCsvDialog()
  }
}

const props = defineProps({
  // HTML (oder Altbestand als reiner Text) – wird beim Einlesen normalisiert.
  modelValue: {
    type: String,
    default: ''
  },
  placeholder: {
    type: String,
    default: ''
  },
  readonly: {
    type: Boolean,
    default: false
  },
  disable: {
    type: Boolean,
    default: false
  },
  // Leer = ca. 4 Zeilen bei 14px/1.5 (104px inkl. Editor-Padding).
  minHeight: {
    type: String,
    default: '6.5rem'
  },
  // Ab dieser Höhe scrollt der Editor intern (ca. 65 % Viewport-Höhe).
  maxHeight: {
    type: String,
    default: '65vh'
  },
  toolbar: {
    type: Array,
    default: () => [
      ['bold', 'italic', 'underline'],
      [{
        icon: 'mdi-format-color-text',
        fixedIcon: true,
        options: [
          'color-default',
          'color-red',
          'color-orange',
          'color-green',
          'color-blue',
          'color-purple'
        ]
      }],
      ['unordered', 'ordered'],
      ['insert-csv-table'],
      ['removeFormat', 'undo', 'redo']
    ]
  },
  // Eigene Toolbar-Definitionen; überschreiben einzelne Farben.
  definitions: {
    type: Object,
    default: null
  },
  contentStyle: {
    type: Object,
    default: () => ({
      fontSize: '14px',
      lineHeight: '1.5'
    })
  },
  dense: {
    type: Boolean,
    default: true
  },
  square: {
    type: Boolean,
    default: false
  },
  flat: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits([
  'update:modelValue',
  'focus',
  'blur'
])

const editorRef = ref(null)

// CSV-Import-Dialog
const csvDialog = ref(false)
const csvText = ref('')
const csvHeader = ref(true)

// Auswahl im Editor, die vor dem Öffnen des Dialogs gespeichert wurde.
let savedRange = null

// HTML, das nach dem Schließen des Dialogs eingefügt wird. Während der
// Dialog offen ist, liegt ein Fokus-Trap auf ihm – execCommand würde
// dann nicht im Editor landen.
let pendingTableHtml = ''

// Letzter Wert, den der Editor selbst abgegeben hat. Nur Werte von außen
// (Node-Wechsel, Import, Backup) werden bereinigt – sonst würde DOMPurify
// bei jedem Tastendruck das HTML neu serialisieren und den Cursor verschieben.
const lastEmitted = ref(null)

const editorValue = computed(() => {
  const raw = props.modelValue

  if (lastEmitted.value !== null && raw === lastEmitted.value) {
    return raw
  }

  return sanitizeRichText(raw)
})

const mergedDefinitions = computed(() => ({
  ...COLOR_DEFINITIONS,
  ...CSV_TABLE_DEFINITION,
  ...(props.definitions ?? {})
}))

function getContentEl() {
  return editorRef.value?.getContentEl?.() ?? null
}

function openCsvDialog() {
  savedRange = null

  const selection = window.getSelection?.()
  const contentEl = getContentEl()

  // Nur merken, wenn die Auswahl wirklich im Editor liegt.
  if (selection?.rangeCount && contentEl) {
    const range = selection.getRangeAt(0)

    if (contentEl.contains(range.commonAncestorContainer)) {
      savedRange = range.cloneRange()
    }
  }

  csvText.value = ''
  csvHeader.value = true
  csvDialog.value = true
}

function insertCsv() {
  const html = csvToTableHtml(csvText.value, {
    header: csvHeader.value
  })

  if (!html) {
    return
  }

  // Der eigentliche Insert passiert erst nach dem Schließen des Dialogs
  // (Fokus-Trap), siehe applyPendingCsv().
  pendingTableHtml = html
  csvDialog.value = false
}

function applyPendingCsv() {
  const html = pendingTableHtml

  pendingTableHtml = ''

  if (!html) {
    return
  }

  const contentEl = getContentEl()

  if (!contentEl) {
    return
  }

  contentEl.focus()

  const selection = window.getSelection()

  if (savedRange) {
    selection.removeAllRanges()
    selection.addRange(savedRange)
  } else {
    // Kein Cursor im Editor: Tabelle ans Ende hängen.
    const range = document.createRange()

    range.selectNodeContents(contentEl)
    range.collapse(false)

    selection.removeAllRanges()
    selection.addRange(range)
  }

  const before = contentEl.innerHTML

  document.execCommand('insertHTML', false, html)

  // Fallback: Browser ohne insertHTML hängt die Tabelle ans Ende.
  if (contentEl.innerHTML === before) {
    contentEl.insertAdjacentHTML('beforeend', html)
  }

  updateValue(contentEl.innerHTML)

  savedRange = null
}

function updateValue(value) {
  lastEmitted.value = value
  emit('update:modelValue', value)
}

defineExpose({
  focus: () => editorRef.value?.focus(),
  runCmd: (cmd, param) => editorRef.value?.runCmd(cmd, param),
  getContentEl: () => editorRef.value?.getContentEl()
})
</script>

<style scoped lang="scss">
.rich-text-input {
  &__editor {
    // Schmale Panels (360px): Toolbar umbrechen statt horizontal scrollen.
    :deep(.q-editor__toolbar) {
      flex-wrap: wrap;
      overflow: visible;
    }

    :deep(.q-editor__content) {
      overflow-wrap: anywhere;
    }

    // Die App setzt global `body { font-weight: 300 }`. Dadurch wird
    // `<b>`/`<strong>` (font-weight: bolder) nur zu 400 – Fett wäre im
    // Editor praktisch unsichtbar. Deshalb hier fest auf 700.
    :deep(.q-editor__content b),
    :deep(.q-editor__content strong) {
      font-weight: 700;
    }

    :deep(.q-editor__content i),
    :deep(.q-editor__content em) {
      font-style: italic;
    }

    :deep(.q-editor__content u) {
      text-decoration: underline;
    }

    :deep(.q-editor__content s),
    :deep(.q-editor__content strike),
    :deep(.q-editor__content del) {
      text-decoration: line-through;
    }

    // Native Auswahl färbt den Text weiß und überdeckt so die gewählte
    // Textfarbe. Transparenter Hintergrund + geerbte Farbe macht die
    // Formatierung schon während der Markierung sichtbar.
    :deep(.q-editor__content)::selection,
    :deep(.q-editor__content) ::selection {
      background: rgba(124, 58, 237, 0.35);
      color: inherit;
    }

    // Tabellen (CSV-Import): gleiche Optik wie in der View.
    :deep(.q-editor__content table) {
      width: 100%;
      margin: 0.4em 0;

      border-collapse: collapse;
      table-layout: fixed;

      font-size: 12px;
    }

    :deep(.q-editor__content th),
    :deep(.q-editor__content td) {
      padding: 3px 6px;

      border: 1px solid color-mix(
        in srgb,
        currentColor 35%,
        transparent
      );

      text-align: left;
      vertical-align: top;

      overflow-wrap: anywhere;
    }

    :deep(.q-editor__content th) {
      font-weight: 700;

      background: color-mix(
        in srgb,
        currentColor 10%,
        transparent
      );
    }

    :deep(.q-editor) {
      border-radius: 8px;
    }
  }

  &__csv-dialog {
    width: min(420px, 92vw);
  }

  &__csv-hint {
    margin-top: 2px;

    opacity: 0.7;
  }

  &__csv-field :deep(textarea) {
    font-family: monospace;
    font-size: 12px;
  }
}
</style>
