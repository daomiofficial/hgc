<template>
  <div
    class="rich-text-input"
    @dblclick="handleMultiDoubleClick"
    @copy="handleMultiCopy"
    @focusout="handleEditorFocusOut"
    @keydown="handleEditorKeydown"
  >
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
    >
      <!-- Textfarbe: eigener, dünner Picker statt Quasars Icon-Dropdown. -->
      <template #rich-text-color>
        <q-btn
          class="toolbar-btn rich-text-input__color-trigger"
          icon="mdi-format-color-text"
          dense
          flat
          size="sm"
          :disable="readonly || disable"
          :style="activeTextColor ? {color: activeTextColor} : null"
          :aria-label="$t('richText.textColor')"
        >
          <q-tooltip>{{ $t('richText.textColor') }}</q-tooltip>

          <q-menu
            anchor="bottom left"
            self="top left"
            class="rich-text-input__color-menu"
          >
            <!-- Dünne Swatch-Leiste oben, gleiche Farben wie die Liste. -->
            <div class="rich-text-input__color-swatches">
              <q-btn
                v-for="option in textColorOptions"
                :key="`color-swatch-${option.value}`"
                class="rich-text-input__color-swatch-btn"
                flat
                dense
                round
                v-close-popup
                :aria-label="option.label"
                @click="applyTextColor(option)"
              >
                <span
                  class="rich-text-input__color-swatch"
                  :class="{
                    'rich-text-input__color-swatch--default': !option.swatch
                  }"
                  :style="option.swatch
                    ? {background: option.swatch}
                    : null"
                />

                <q-tooltip>{{ option.label }}</q-tooltip>
              </q-btn>
            </div>

            <q-separator />

            <q-list dense class="rich-text-input__color-list">
              <q-item
                v-for="option in textColorOptions"
                :key="`color-item-${option.value}`"
                class="rich-text-input__color-item"
                clickable
                v-close-popup
                @click="applyTextColor(option)"
              >
                <q-item-section avatar>
                  <span
                    class="rich-text-input__color-dot"
                    :class="{
                      'rich-text-input__color-swatch--default': !option.swatch
                    }"
                    :style="option.swatch
                      ? {background: option.swatch}
                      : null"
                  />
                </q-item-section>

                <q-item-section
                  class="rich-text-input__color-label"
                  :style="option.swatch ? {color: option.swatch} : null"
                >
                  {{ option.label }}
                </q-item-section>
              </q-item>
            </q-list>
          </q-menu>
        </q-btn>
      </template>
    </q-editor>

    <q-dialog
      v-model="csvDialog"
      @hide="applyPendingCsv"
    >
      <q-card class="rich-text-input__csv-dialog">
        <q-card-section class="q-pb-none">
          <div class="text-subtitle2">
            {{ $t('richText.csvTitle') }}
          </div>

          <div class="text-caption rich-text-input__csv-hint">
            {{ $t('richText.csvHint') }}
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
            :placeholder="$t('richText.csvPlaceholder')"
            @keydown.enter.ctrl.prevent="insertCsv"
          />

          <q-checkbox
            v-model="csvHeader"
            dense
            :label="$t('richText.csvHeader')"
          />
        </q-card-section>

        <q-card-actions align="right">
          <q-btn
            v-close-popup
            flat
            no-caps
            :label="$t('global.label.cancel')"
          />

          <q-btn
            unelevated
            no-caps
            color="primary"
            :label="$t('richText.insert')"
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
import {useI18n} from 'vue-i18n'
import {csvToTableHtml, sanitizeRichText} from '@/utils/richText'
import {useRichTextMultiSelection} from '@/composables/useRichTextMultiSelection'

const {
  clear: clearMultiSelection,
  handleDoubleClick: handleMultiDoubleClick,
  handleCopy: handleMultiCopy
} = useRichTextMultiSelection()

// Fokus verlässt den Editor (oder die App) → Zusatzauswahl immer lösen.
function handleEditorFocusOut(event) {
  const next = event.relatedTarget

  if (next && event.currentTarget.contains(next)) {
    return
  }

  clearMultiSelection()
}

function isEditorContentTarget(target) {
  return Boolean(target?.closest?.('.q-editor__content'))
}

function clearColorStyles(scope) {
  if (!scope?.querySelectorAll) {
    return
  }

  scope.querySelectorAll('font, [style]').forEach(element => {
    if (element.tagName === 'FONT') {
      element.removeAttribute('color')
    }

    element.style?.removeProperty('color')

    if (element.getAttribute('style') === '') {
      element.removeAttribute('style')
    }
  })
}

function isVisuallyEmpty(element) {
  return String(element?.textContent ?? '')
    .replace(/[\s\u200B-\u200D\uFEFF]/g, '') === ''
}

/**
 * Enter beginnt einen neuen Block. Die Textfarbe des vorherigen Blocks
 * darf nicht mitwandern: neuer Absatz + Farbe auf Default (inherit)
 * zurücksetzen. Shift/Ctrl/Cmd/Alt+Enter bleiben unverändert.
 */
function handleEditorKeydown(event) {
  if (
    event.key !== 'Enter' ||
    event.shiftKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.isComposing ||
    event.keyCode === 229 ||
    !isEditorContentTarget(event.target)
  ) {
    return
  }

  const editor = editorRef.value
  const contentEl = editor?.getContentEl?.()

  if (!editor || !contentEl) {
    return
  }

  event.preventDefault()

  document.execCommand('insertParagraph')

  const selection = window.getSelection()
  const range = selection?.rangeCount ? selection.getRangeAt(0) : null

  if (!range || !contentEl.contains(range.startContainer)) {
    return
  }

  const anchor = range.startContainer.nodeType === 3
    ? range.startContainer.parentElement
    : range.startContainer

  let block = anchor?.closest?.('div,p,li,blockquote,h1,h2,h3,h4,h5,h6')

  if (!block || !contentEl.contains(block)) {
    return
  }

  // Nur einen frisch angelegten, leeren Block bereinigen – niemals
  // bestehenden Text entfärben.
  if (!isVisuallyEmpty(block)) {
    return
  }

  clearColorStyles(block)

  // Leere Wrapper zwischen Block und Inhalt (z. B. geklontes <font>)
  // ebenfalls von der Farbe befreien.
  let cursor = block.parentElement

  while (cursor && cursor !== contentEl) {
    if (isVisuallyEmpty(cursor)) {
      clearColorStyles(cursor)
    }

    cursor = cursor.parentElement
  }
}

// region CLEAR FORMATTING

const INLINE_FORMAT_SELECTOR = [
  'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del', 'sub', 'sup',
  'font', 'span', 'small', 'big', 'mark', 'code'
].join(',')

const BLOCK_FORMAT_SELECTOR = 'h1,h2,h3,h4,h5,h6,blockquote,pre'

function closestEditableBlock(node, root) {
  let element = node?.nodeType === 1 ? node : node?.parentElement

  while (element && element !== root) {
    if ([
      'DIV', 'P', 'LI', 'TD', 'TH',
      'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
      'BLOCKQUOTE', 'PRE'
    ].includes(element.tagName)) {
      return element
    }

    element = element.parentElement
  }

  return root
}

function textLengthBefore(root, node, offset) {
  const probe = document.createRange()

  probe.selectNodeContents(root)
  probe.setEnd(node, offset)

  return probe.toString().length
}

function elementTextBounds(root, element) {
  return {
    start: textLengthBefore(root, element, 0),
    end: textLengthBefore(root, element, element.childNodes.length)
  }
}

function isElementOverlappingSelection(root, element, offsets) {
  const bounds = elementTextBounds(root, element)

  return bounds.start < offsets.end && bounds.end > offsets.start
}

function isElementFullySelected(root, element, offsets) {
  const bounds = elementTextBounds(root, element)

  return bounds.start >= offsets.start && bounds.end <= offsets.end
}

function unwrapElement(element) {
  const parent = element.parentNode

  if (!parent) {
    return
  }

  while (element.firstChild) {
    parent.insertBefore(element.firstChild, element)
  }

  parent.removeChild(element)
}

function resetBlockFormatting(contentEl, offsets) {
  contentEl.querySelectorAll(BLOCK_FORMAT_SELECTOR).forEach(element => {
    if (!isElementOverlappingSelection(contentEl, element, offsets)) {
      return
    }

    const replacement = document.createElement('div')

    while (element.firstChild) {
      replacement.appendChild(element.firstChild)
    }

    element.replaceWith(replacement)
  })
}

function stripFormattingAttributes(contentEl, offsets) {
  const walker = document.createTreeWalker(contentEl, NodeFilter.SHOW_ELEMENT)

  while (walker.nextNode()) {
    const element = walker.currentNode

    if (!isElementOverlappingSelection(contentEl, element, offsets)) {
      continue
    }

    element.removeAttribute('style')
    element.removeAttribute('class')
    element.removeAttribute('align')

    if (element.tagName === 'FONT') {
      element.removeAttribute('color')
      element.removeAttribute('size')
      element.removeAttribute('face')
    }
  }
}

function unwrapInlineFormatting(contentEl, offsets) {
  const elements = [...contentEl.querySelectorAll(INLINE_FORMAT_SELECTOR)]
  const attributeNames = ['style', 'class', 'color', 'size', 'face']

  // Tiefste zuerst: verschachtelte Tags werden von innen nach außen gelöst.
  for (let index = elements.length - 1; index >= 0; index--) {
    const element = elements[index]

    if (!contentEl.contains(element)) {
      continue
    }

    if (!isElementOverlappingSelection(contentEl, element, offsets)) {
      continue
    }

    if (isElementFullySelected(contentEl, element, offsets)) {
      unwrapElement(element)
      continue
    }

    // Nur teilweise ausgewählt: Format-Attribute entfernen.
    attributeNames.forEach(name => element.removeAttribute(name))

    if (
      !element.attributes.length &&
      ['FONT', 'SPAN'].includes(element.tagName)
    ) {
      unwrapElement(element)
    }
  }
}

function removeEmptyInlineFormatting(contentEl) {
  contentEl.querySelectorAll(INLINE_FORMAT_SELECTOR).forEach(element => {
    if (element.textContent) {
      return
    }

    if (element.querySelector('br')) {
      unwrapElement(element)
      return
    }

    element.remove()
  })
}

function textPointAtOffset(root, offset) {
  const target = Math.max(0, Number(offset) || 0)
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  let remaining = target
  let lastText = null

  while (walker.nextNode()) {
    const node = walker.currentNode
    const length = node.nodeValue?.length ?? 0

    if (remaining <= length) {
      return {node, offset: remaining}
    }

    remaining -= length
    lastText = node
  }

  if (lastText) {
    return {node: lastText, offset: lastText.nodeValue.length}
  }

  return {node: root, offset: root.childNodes.length}
}

function restoreTextSelection(root, start, end, collapsed = false) {
  const selection = window.getSelection?.()

  if (!selection) {
    return
  }

  const range = document.createRange()
  const startPoint = textPointAtOffset(root, start)

  range.setStart(startPoint.node, startPoint.offset)

  if (collapsed) {
    range.collapse(true)
  } else {
    const endPoint = textPointAtOffset(root, end)

    range.setEnd(endPoint.node, endPoint.offset)
  }

  selection.removeAllRanges()
  selection.addRange(range)
}

/**
 * „Formatierung entfernen“: löscht zusätzlich zu Quasars removeFormat
 * Schriftgrößen/Farben, Inline-Stile und Überschriften/Zitate, damit Text
 * sicher auf der Standardschriftgröße landet.
 */
function clearFormattingInEditor(editor) {
  if (props.readonly || props.disable) {
    return
  }

  const contentEl = editor.getContentEl?.() ?? editor.contentRef?.value

  if (!contentEl) {
    return
  }

  contentEl.focus({preventScroll: true})
  editor.caret?.restore?.()

  const selection = window.getSelection?.()

  if (!selection?.rangeCount) {
    return
  }

  const initialRange = selection.getRangeAt(0)

  if (!contentEl.contains(initialRange.commonAncestorContainer)) {
    return
  }

  const wasCollapsed = initialRange.collapsed
  const caretOffset = wasCollapsed
    ? textLengthBefore(
      contentEl,
      initialRange.startContainer,
      initialRange.startOffset
    )
    : null

  document.execCommand('styleWithCSS', false, false)
  document.execCommand('removeFormat')

  const liveRange = selection.rangeCount
    ? selection.getRangeAt(0)
    : null

  if (!liveRange || !contentEl.contains(liveRange.commonAncestorContainer)) {
    return
  }

  let offsets

  if (wasCollapsed) {
    const block = closestEditableBlock(liveRange.startContainer, contentEl)

    offsets = block === contentEl
      ? {
          start: 0,
          end: textLengthBefore(
            contentEl,
            contentEl,
            contentEl.childNodes.length
          )
        }
      : elementTextBounds(contentEl, block)
  } else {
    offsets = {
      start: textLengthBefore(
        contentEl,
        liveRange.startContainer,
        liveRange.startOffset
      ),
      end: textLengthBefore(
        contentEl,
        liveRange.endContainer,
        liveRange.endOffset
      )
    }
  }

  resetBlockFormatting(contentEl, offsets)
  unwrapInlineFormatting(contentEl, offsets)
  stripFormattingAttributes(contentEl, offsets)
  removeEmptyInlineFormatting(contentEl)

  if (wasCollapsed) {
    restoreTextSelection(contentEl, caretOffset, caretOffset, true)
  } else {
    restoreTextSelection(contentEl, offsets.start, offsets.end)
  }

  contentEl.dispatchEvent(new Event('input', {bubbles: true}))
  editor.refreshToolbar?.()
}

// endregion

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
      ['rich-text-color', 'font-size'],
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

// Textfarben für den eigenen Toolbar-Picker (Swatch-Leiste + Liste).
const {t} = useI18n({useScope: 'global'})

const textColorOptions = computed(() => [
  {value: 'color-default', label: t('richText.colors.default'), swatch: null},
  {value: 'color-red', label: t('richText.colors.red'), swatch: '#ef4444'},
  {value: 'color-orange', label: t('richText.colors.orange'), swatch: '#f97316'},
  {value: 'color-green', label: t('richText.colors.green'), swatch: '#16a34a'},
  {value: 'color-blue', label: t('richText.colors.blue'), swatch: '#2563eb'},
  {value: 'color-purple', label: t('richText.colors.purple'), swatch: '#a855f7'}
])

// Schriftgrößen über Quasars fontSize-Befehl (<font size="2..6">); die
// Pixelwerte liegen zentral im Editor- und View-CSS.
const fontSizeDefinitions = computed(() => ({
  'font-size': {
    type: 'dropdown',
    icon: 'mdi-format-size',
    fixedIcon: true,
    label: t('richText.fontSize'),
    tip: t('richText.fontSize'),
    list: 'no-icons',
    options: [
      {cmd: 'fontSize', param: '2', tip: t('richText.sizes.small')},
      {cmd: 'fontSize', param: '3', tip: t('richText.sizes.normal')},
      {cmd: 'fontSize', param: '4', tip: t('richText.sizes.large')},
      {cmd: 'fontSize', param: '5', tip: t('richText.sizes.xlarge')},
      {cmd: 'fontSize', param: '6', tip: t('richText.sizes.huge')}
    ]
  }
}))

const clearFormatDefinitions = computed(() => ({
  removeFormat: {
    type: 'no-state',
    icon: 'mdi-format-clear',
    tip: t('richText.clearFormatting'),
    handler: (event, editor) => clearFormattingInEditor(editor)
  }
}))

// Zuletzt gesetzte Farbe: färbt das Toolbar-Icon als Rückmeldung.
const activeTextColor = ref(null)

function applyTextColor(option) {
  const editor = editorRef.value

  if (!editor || props.readonly || props.disable) {
    return
  }

  if (option.swatch) {
    editor.runCmd('foreColor', option.swatch)
    activeTextColor.value = option.swatch

    return
  }

  // Standard: aktuelle Textfarbe des Editors (hell/dunkel) übernehmen.
  const contentEl = editor.getContentEl?.() ?? editor.contentRef?.value

  if (contentEl) {
    editor.runCmd('foreColor', getComputedStyle(contentEl).color)
  }

  activeTextColor.value = null
}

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
  ...fontSizeDefinitions.value,
  ...clearFormatDefinitions.value,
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
      min-height: 0;
      padding: 0;

      flex-wrap: wrap;
      overflow: visible;
    }

    // Toolbar komplett randlos/dicht: Quasar setzt 4-px-Margins an
    // Buttons und Gruppen; hier auf 0, Buttons ohne Padding.
    :deep(.q-editor .q-btn) {
      min-width: 22px;
      min-height: 22px;
      margin: 0;
      padding: 0;

      .q-icon {
        font-size: 16px;
      }
    }

    :deep(.q-editor__toolbar .q-btn-dropdown) {
      padding: 0 4px;
    }

    :deep(.q-editor__toolbar-group) {
      margin: 0;
    }

    // Trenner zwischen Gruppen flush (Quasar: 4-px-Einrückung).
    :deep(.q-editor__toolbar-group + .q-editor__toolbar-group:before) {
      top: 0;
      bottom: 0;
      left: 0;
    }

    :deep(.q-editor__content) {
      overflow-wrap: anywhere;
    }

    // Schriftgrößen aus dem Toolbar-Dropdown: feste Pixelwerte, damit
    // verschachtelte <font size>-Tags sich nicht gegenseitig aufschaukeln.
    :deep(.q-editor__content font[size="1"]) {
      font-size: 10px;
    }

    :deep(.q-editor__content font[size="2"]) {
      font-size: 12px;
    }

    :deep(.q-editor__content font[size="3"]) {
      font-size: 14px;
    }

    :deep(.q-editor__content font[size="4"]) {
      font-size: 17px;
    }

    :deep(.q-editor__content font[size="5"]) {
      font-size: 21px;
    }

    :deep(.q-editor__content font[size="6"]) {
      font-size: 26px;
    }

    :deep(.q-editor__content font[size="7"]) {
      font-size: 32px;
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

  // Textfarben-Picker: dünner Trigger, kompaktes Menü mit Swatch-Leiste.
  &__color-trigger {
    min-width: 22px;
    min-height: 22px;
    padding: 0;
  }

  &__color-menu {
    min-width: 156px;
  }

  &__color-swatches {
    display: flex;
    flex-wrap: wrap;
    gap: 3px;

    padding: 6px 8px;
  }

  &__color-swatch-btn {
    width: 20px;
    min-width: 20px;
    height: 20px;
    padding: 0;
  }

  &__color-swatch {
    display: block;

    width: 15px;
    height: 15px;

    border-radius: 50%;

    box-shadow: inset 0 0 0 1px rgba(127, 127, 127, 0.5);
  }

  &__color-dot {
    display: block;

    width: 12px;
    height: 12px;

    border-radius: 50%;

    box-shadow: inset 0 0 0 1px rgba(127, 127, 127, 0.5);
  }

  &__color-swatch--default {
    border: 1px dashed currentColor;

    box-shadow: none;

    opacity: 0.65;
  }

  &__color-list {
    padding: 2px 0;
  }

  &__color-item {
    min-height: 28px;

    font-size: 12px;
  }

  &__color-label {
    font-weight: 600;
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
