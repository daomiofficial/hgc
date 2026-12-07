import {onBeforeUnmount, onMounted} from 'vue'

/**
 * Zusatzauswahl im Rich-Text-Editor (Doppelklick, optional mit Ctrl/Cmd).
 *
 * Der Browser erlaubt nur eine Selection, deshalb merken wir uns die
 * Bereiche als Range-Liste und zeichnen sie über die CSS Custom Highlight
 * API (Mutation-frei, kein Eingriff in QEditors Modell/Undo).
 * Ein einfacher Klick ohne Ctrl/Cmd löscht die Zusatzauswahl wieder,
 * Fokusverlust im Editor ebenfalls. Beim Kopieren werden alle Bereiche
 * in Dokumentreihenfolge als ein Text in die Zwischenablage gelegt.
 */
const HIGHLIGHT_NAME = 'hgc-rich-text-multi'

// Klick vs. Doppelklick: Der einfache Klick löscht erst nach dieser Pause,
// damit der zweite Klick eines Doppelklicks die Auswahl noch retten kann.
const SINGLE_CLICK_CLEAR_MS = 300

// Mehrere Editoren (z. B. Beschreibung + Notiz) teilen sich einen
// Highlight-Namen; pro Instanz wird die eigene Range-Liste gehalten.
const highlightRegistry = new Map()
let nextHighlightKey = 0

function supportsHighlightApi() {
  return typeof CSS !== 'undefined' &&
    Boolean(CSS.highlights) &&
    typeof Highlight !== 'undefined'
}

function pushHighlights() {
  if (!supportsHighlightApi()) {
    return
  }

  const ranges = []

  for (const list of highlightRegistry.values()) {
    ranges.push(...list.filter(range => range.startContainer?.isConnected))
  }

  if (ranges.length === 0) {
    CSS.highlights.delete(HIGHLIGHT_NAME)
    return
  }

  CSS.highlights.set(HIGHLIGHT_NAME, new Highlight(...ranges))
}

function isEditorContent(target) {
  return Boolean(target?.closest?.('.q-editor__content'))
}

function isEditorRoot(target) {
  return Boolean(target?.closest?.('.q-editor'))
}

function isEditorToolbar(target) {
  return Boolean(target?.closest?.('.q-editor__toolbar'))
}

// Range.START_TO_START / END_TO_END (globale Range-Konstante vermeiden).
const RANGE_START_TO_START = 0
const RANGE_END_TO_END = 2

function rangesMatch(a, b) {
  return a.compareBoundaryPoints(RANGE_START_TO_START, b) === 0 &&
    a.compareBoundaryPoints(RANGE_END_TO_END, b) === 0
}

export function useRichTextMultiSelection() {
  const key = nextHighlightKey++
  let clearTimer = null

  highlightRegistry.set(key, [])

  function ownRanges() {
    return highlightRegistry.get(key) ?? []
  }

  function cancelPendingClear() {
    if (clearTimer) {
      clearTimeout(clearTimer)
      clearTimer = null
    }
  }

  function clear() {
    cancelPendingClear()

    const ranges = ownRanges()

    if (ranges.length === 0) {
      return
    }

    ranges.length = 0
    pushHighlights()
  }

  function scheduleClear() {
    cancelPendingClear()

    clearTimer = setTimeout(() => {
      clearTimer = null
      clear()
    }, SINGLE_CLICK_CLEAR_MS)
  }

  function addRange(range) {
    if (range.collapsed || !range.startContainer?.isConnected) {
      return
    }

    const ranges = ownRanges()

    if (!ranges.some(existing => rangesMatch(existing, range))) {
      ranges.push(range)
    }

    pushHighlights()
  }

  // Klick außerhalb des Editors bzw. in der Editor-Toolbar:
  // außerhalb sofort lösen, Toolbar unangetastet lassen.
  function handleDocumentMouseDown(event) {
    if (ownRanges().length === 0) {
      return
    }

    if (event.ctrlKey || event.metaKey) {
      return
    }

    if (isEditorToolbar(event.target)) {
      return
    }

    if (isEditorContent(event.target)) {
      return
    }

    // Klicks in der restlichen Editor-Fläche (z. B. Rahmen) auch lösen.
    if (isEditorRoot(event.target)) {
      clear()
      return
    }

    clear()
  }

  // Einzelklick in den Inhalt: verzögert lösen; der Doppelklick bricht den
  // Timer ab und fügt stattdessen ein weiteres Wort hinzu.
  function handleDocumentClick(event) {
    if (ownRanges().length === 0) {
      return
    }

    if (event.ctrlKey || event.metaKey) {
      return
    }

    if (!isEditorContent(event.target)) {
      return
    }

    if (event.detail > 1) {
      cancelPendingClear()
      return
    }

    scheduleClear()
  }

  function handleDoubleClick(event) {
    if (!isEditorContent(event.target)) {
      return
    }

    const selection = window.getSelection()

    if (!selection || selection.rangeCount === 0) {
      return
    }

    cancelPendingClear()
    addRange(selection.getRangeAt(0).cloneRange())
  }

  // Kopieren: alle markierten Bereiche + aktive Auswahl in Dokument-
  // reihenfolge hintereinander als Klartext.
  function handleCopy(event) {
    const ranges = ownRanges()

    if (ranges.length === 0 || !isEditorContent(event.target)) {
      return
    }

    const toCopy = ranges
      .filter(range => range.startContainer?.isConnected)

    const selection = window.getSelection()

    if (selection && selection.rangeCount > 0) {
      const current = selection.getRangeAt(0)

      if (
        !current.collapsed &&
        current.startContainer?.isConnected &&
        !toCopy.some(range => rangesMatch(range, current))
      ) {
        toCopy.push(current.cloneRange())
      }
    }

    const text = toCopy
      .slice()
      .sort((a, b) => {
        try {
          return a.compareBoundaryPoints(RANGE_START_TO_START, b)
        } catch {
          return 0
        }
      })
      .map(range => range.toString().trim())
      .filter(Boolean)
      .join(' ')

    if (!text || !event.clipboardData) {
      return
    }

    event.clipboardData.setData('text/plain', text)
    event.preventDefault()
  }

  onMounted(() => {
    document.addEventListener('mousedown', handleDocumentMouseDown, true)
    document.addEventListener('click', handleDocumentClick, true)
  })

  onBeforeUnmount(() => {
    cancelPendingClear()
    document.removeEventListener('mousedown', handleDocumentMouseDown, true)
    document.removeEventListener('click', handleDocumentClick, true)
    highlightRegistry.delete(key)
    pushHighlights()
  })

  return {
    clear,
    handleDoubleClick,
    handleCopy
  }
}
