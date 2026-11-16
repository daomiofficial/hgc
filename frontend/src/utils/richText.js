import DOMPurify from 'dompurify'

// Tags, die der Rich-Text-Editor erzeugt bzw. die beim Rendern erlaubt sind.
// Alles andere (script, iframe, img, ...) wird von DOMPurify entfernt.
// Tabellen kommen aus dem CSV-Import (siehe csvToTableHtml).
const RICH_TEXT_TAGS = [
  'p', 'div', 'br',
  'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del',
  'ul', 'ol', 'li',
  'blockquote', 'pre', 'code',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'span', 'font', 'a', 'hr', 'sub', 'sup',
  'table', 'thead', 'tbody', 'tfoot', 'tr', 'th', 'td',
  'caption', 'colgroup', 'col'
]

// Bewusst ohne `style`: per Copy/Paste eingeschleuste CSS-Regeln (z. B.
// position: fixed) könnten sonst das Layout der App überdecken. QEditor
// schreibt Farben als <font color="..."> – das bleibt erhalten.
const RICH_TEXT_ATTRIBUTES = [
  'color', 'size', 'face', 'align',
  'href', 'target', 'rel',
  'colspan', 'rowspan'
]

const HTML_TAG_PATTERN = new RegExp(
  `<(${RICH_TEXT_TAGS.join('|')})\\b[^>]*>`,
  'i'
)

/**
 * Heuristik: Enthält der Wert bereits von uns erzeugtes Rich-Text-HTML?
 * Reiner Text (auch mit "<" oder ">") wird dadurch nicht fälschlich als
 * HTML interpretiert.
 */
export function isRichTextHtml(value) {
  return typeof value === 'string' && HTML_TAG_PATTERN.test(value)
}

// Bereits vorhandene HTML-Entities (z. B. `&amp;`, `&#38;`) dürfen beim
// wiederholten Normalisieren nicht erneut escaped werden. Sonst wird aus
// „Tom & Jerry“ nach dem zweiten Laden „Tom &amp;amp; Jerry“.
const HTML_ENTITY_PATTERN = /&(?!(?:#\d+|#x[0-9a-f]+|[a-z][a-z0-9]*);)/gi

function escapeHtml(value) {
  return value
    .replace(HTML_ENTITY_PATTERN, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
}

/**
 * Wandelt Altbestand (reiner Text) in HTML um. Zeilenumbrüche bleiben als
 * <br> erhalten, Sonderzeichen werden escaped.
 */
export function plainTextToHtml(value) {
  const text = String(value ?? '').replace(/\r\n?/g, '\n')

  if (text.trim() === '') {
    return ''
  }

  return text
    .split('\n')
    .map(line => escapeHtml(line))
    .join('<br>')
}

/**
 * Einheitlicher Eingang für beide Richtungen: HTML bleibt HTML, reiner Text
 * wird zu HTML mit erhaltenen Zeilenumbrüchen.
 */
export function normalizeRichText(value) {
  const text = String(value ?? '')

  if (text.trim() === '') {
    return ''
  }

  return isRichTextHtml(text) ? text : plainTextToHtml(text)
}

/**
 * Rendering-Pfad: normalisieren und auf die erlaubten Tags/Attribute
 * beschränken. Wird nur für die Ausgabe (v-html) verwendet.
 */
export function sanitizeRichText(value) {
  const html = normalizeRichText(value)

  if (html === '') {
    return ''
  }

  return DOMPurify.sanitize(html, {
    ALLOWED_TAGS: RICH_TEXT_TAGS,
    ALLOWED_ATTR: RICH_TEXT_ATTRIBUTES,
    ALLOW_DATA_ATTR: false
  })
}

/**
 * Prüft, ob nach dem Entfernen aller Tags noch sichtbarer Inhalt übrig ist.
 * QEditor liefert für "leer" je nach Browser z. B. `<br>` oder `<div><br></div>`.
 */
export function isRichTextEmpty(value) {
  const text = String(value ?? '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim()

  return text === ''
}

// region CSV → TABELLE

/**
 * Erkennt das wahrscheinlichste Trennzeichen der ersten Zeile.
 * Unterstützt Komma, Semikolon und Tab (Excel/Sheets-Kopien).
 */
function detectCsvDelimiter(text) {
  const firstLine = text.split('\n')[0] ?? ''
  const candidates = [',', ';', '\t']
  let best = ','
  let bestCount = 0

  for (const candidate of candidates) {
    const count = firstLine.split(candidate).length - 1

    if (count > bestCount) {
      best = candidate
      bestCount = count
    }
  }

  return best
}

/**
 * Minimaler RFC-4180-Parser: unterstützt Anführungszeichen, `""` als
 * escaped Quote sowie \n und \r\n als Zeilenende.
 */
function parseCsv(text, delimiter) {
  const rows = []
  let row = []
  let cell = ''
  let inQuotes = false

  for (let index = 0; index < text.length; index++) {
    const char = text[index]

    if (inQuotes) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          cell += '"'
          index++
        } else {
          inQuotes = false
        }
      } else {
        cell += char
      }

      continue
    }

    if (char === '"') {
      inQuotes = true
    } else if (char === delimiter) {
      row.push(cell)
      cell = ''
    } else if (char === '\n') {
      row.push(cell)
      rows.push(row)
      row = []
      cell = ''
    } else {
      cell += char
    }
  }

  row.push(cell)
  rows.push(row)

  return rows
}

/**
 * Wandelt CSV-Text in sauberes HTML um (Tabelle).
 *
 * @param {string} csv
 * @param {{header?: boolean}} [options] erste Zeile als Kopfzeile
 * @returns {string} HTML oder '' wenn nichts Verwertbares drinsteht
 */
export function csvToTableHtml(csv, options = {}) {
  const text = String(csv ?? '').replace(/\r\n?/g, '\n').trim()

  if (!text) {
    return ''
  }

  const delimiter = detectCsvDelimiter(text)
  const parsedRows = parseCsv(text, delimiter).filter(
    row => row.some(cell => String(cell).trim() !== '')
  )

  if (parsedRows.length === 0) {
    return ''
  }

  const columnCount = Math.max(...parsedRows.map(row => row.length))
  const rows = parsedRows.map(row => {
    const cells = [...row]

    while (cells.length < columnCount) {
      cells.push('')
    }

    return cells
  })

  const useHeader = options.header !== false
  const headerRow = useHeader ? rows.shift() : null

  const renderCells = (cells, tag) => cells
    .map(cell => `<${tag}>${escapeHtml(String(cell)).trim()}</${tag}>`)
    .join('')

  const head = headerRow
    ? `<thead><tr>${renderCells(headerRow, 'th')}</tr></thead>`
    : ''

  const body = rows.length > 0
    ? `<tbody>${
      rows.map(row => `<tr>${renderCells(row, 'td')}</tr>`).join('')
    }</tbody>`
    : ''

  return `<table>${head}${body}</table>`
}

// endregion
