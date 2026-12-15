/**
 * Standard-Sprüche und deterministische Tagesauswahl für `today-quote`.
 * Die Auswahl hängt nur vom lokalen Datum (`YYYY-MM-DD`) ab und ist damit
 * auf jedem Gerät am selben Tag identisch.
 */

export const DEFAULT_TODAY_QUOTES = Object.freeze({
  de: Object.freeze([
    'Jeder kleine Schritt zählt – heute ist genug.',
    'Du musst nicht perfekt sein. Nur da sein und anfangen.',
    'Ruhe ist auch Fortschritt.',
    'Was heute leicht wirkt, war gestern noch schwer.',
    'Ein klarer Kopf beginnt mit einem tiefen Atemzug.',
    'Wachse in deinem Tempo, nicht im Vergleich.'
  ]),
  en: Object.freeze([
    'Every small step counts — today is enough.',
    'You do not have to be perfect. Just show up and begin.',
    'Rest is progress too.',
    'What feels easy today was hard yesterday.',
    'A clear mind starts with one deep breath.',
    'Grow at your own pace, not by comparison.'
  ])
})

export function getDefaultTodayQuotes(locale = 'de') {
  return String(locale || '').toLowerCase().startsWith('en')
    ? DEFAULT_TODAY_QUOTES.en
    : DEFAULT_TODAY_QUOTES.de
}

/**
 * Stabiler Tagesindex (FNV-1a über den Datums-Key) – gleicher Tag, gleicher
 * Spruch; keine Zufallsquelle nötig.
 */
export function dailyIndexForKey(dateKey, length) {
  const size = Math.max(0, Math.floor(Number(length) || 0))

  if (size <= 1) {
    return 0
  }

  let hash = 0x811c9dc5
  const text = String(dateKey || '')

  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }

  return hash % size
}
