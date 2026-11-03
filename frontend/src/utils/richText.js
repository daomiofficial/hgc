import DOMPurify from 'dompurify'

// Tags, die der Rich-Text-Editor erzeugt bzw. die beim Rendern erlaubt sind.
// Alles andere (script, iframe, img, ...) wird von DOMPurify entfernt.
const RICH_TEXT_TAGS = [
  'p', 'div', 'br',
  'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'del',
  'ul', 'ol', 'li',
  'blockquote', 'pre', 'code',
  'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
  'span', 'font', 'a', 'hr', 'sub', 'sup'
]

// Bewusst ohne `style`: per Copy/Paste eingeschleuste CSS-Regeln (z. B.
// position: fixed) könnten sonst das Layout der App überdecken. QEditor
// schreibt Farben als <font color="..."> – das bleibt erhalten.
const RICH_TEXT_ATTRIBUTES = [
  'color', 'size', 'face', 'align',
  'href', 'target', 'rel'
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

function escapeHtml(value) {
  return value
    .replace(/&/g, '&amp;')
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
