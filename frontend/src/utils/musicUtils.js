/**
 * -------------------------------------------------------------------------
 * Musik-Anzeige
 *
 * Beschreibung:
 * Zentrale Regeln für Titel- und Interpret-Anzeige. Beide können aus den
 * Metadaten oder aus Teilen des Dateinamens kommen. Reine UI-Präferenzen.
 * -------------------------------------------------------------------------
 */

export const MUSIC_TITLE_SOURCES = Object.freeze([
  'title',
  'fileName',
  'fileNameBeforeDash',
  'fileNameAfterDash'
])

export const MUSIC_ARTIST_SOURCES = Object.freeze([
  'artist',
  'fileNameBeforeDash',
  'fileNameAfterDash',
  'none'
])

export const MUSIC_THIRD_LINE_SOURCES = Object.freeze([
  'none',
  'genre',
  'year',
  'genreYear',
  'tags',
  'folder',
  'fileName',
  'path',
  'album'
])

export const DEFAULT_MUSIC_TITLE_SOURCE = 'title'
export const DEFAULT_MUSIC_ARTIST_SOURCE = 'artist'
export const DEFAULT_MUSIC_THIRD_LINE_SOURCE = 'none'

/**
 * @param {*} value Gespeicherter Modus
 * @returns {'title'|'fileName'|'fileNameBeforeDash'|'fileNameAfterDash'}
 */
export function normalizeMusicTitleSource(value) {
  return MUSIC_TITLE_SOURCES.includes(value)
    ? value
    : DEFAULT_MUSIC_TITLE_SOURCE
}

/**
 * @param {*} value Gespeicherter Modus
 * @returns {'artist'|'fileNameBeforeDash'|'fileNameAfterDash'|'none'}
 */
export function normalizeMusicArtistSource(value) {
  return MUSIC_ARTIST_SOURCES.includes(value)
    ? value
    : DEFAULT_MUSIC_ARTIST_SOURCE
}

/**
 * @param {*} value Gespeicherter Modus
 * @returns {string} gültige Quelle für die dritte Zeile
 */
export function normalizeMusicThirdLineSource(value) {
  return MUSIC_THIRD_LINE_SOURCES.includes(value)
    ? value
    : DEFAULT_MUSIC_THIRD_LINE_SOURCE
}

/**
 * @param {string} fileName Dateiname inkl. Endung
 * @returns {string} Dateiname ohne Endung
 */
function stripFileExtension(fileName) {
  return String(fileName ?? '')
    .replace(/\.[^/.]+$/, '')
    .trim()
}

/**
 * Zerlegt den Dateinamen am ersten Bindestrich. Beide Teile werden
 * getrimmt; ohne Bindestrich bleibt der ganze Basisname stehen.
 *
 * @param {string} fileName Dateiname inkl. Endung
 * @returns {{before: string, after: string}}
 */
export function splitMusicFileName(fileName) {
  const base = stripFileExtension(fileName)
  const separatorIndex = base.indexOf('-')

  if (separatorIndex <= 0) {
    return {before: base, after: base}
  }

  return {
    before: base.slice(0, separatorIndex).trim(),
    after: base.slice(separatorIndex + 1).trim()
  }
}

/**
 * @param {Object} track Musik-Track
 * @param {string} source Anzeigequelle
 * @param {boolean} withExtension Dateiendung anzeigen
 * @returns {string} Anzeigetitel
 */
export function getMusicTitle(track, source, withExtension = false) {
  const title = String(track?.title ?? '').trim()
  const fileName = String(
    track?.fileName ?? track?.name ?? ''
  ).trim()
  const displayFileName = withExtension
    ? fileName
    : stripFileExtension(fileName)
  const parts = splitMusicFileName(fileName)

  if (source === 'fileName') {
    return displayFileName || title
  }

  if (source === 'fileNameBeforeDash') {
    return parts.before || title
  }

  if (source === 'fileNameAfterDash') {
    return parts.after || title
  }

  return title || displayFileName
}

/**
 * @param {Object} track Musik-Track
 * @param {string} source Anzeigequelle
 * @returns {string} Anzeige-Interpret
 */
export function getMusicArtist(track, source) {
  if (source === 'none') {
    return ''
  }

  const artist = String(track?.artist ?? '').trim()
  const fileName = String(
    track?.fileName ?? track?.name ?? ''
  ).trim()
  const parts = splitMusicFileName(fileName)

  if (source === 'fileNameBeforeDash') {
    return parts.before || artist
  }

  if (source === 'fileNameAfterDash') {
    return parts.after || artist
  }

  return artist
}

/**
 * @param {Object} track Musik-Track
 * @param {string} source Anzeigequelle für die dritte Zeile
 * @param {boolean} withExtension Dateiendung anzeigen
 * @returns {string} Text oder leer
 */
export function getMusicThirdLine(track, source, withExtension = false) {
  if (!track || source === 'none') {
    return ''
  }

  if (source === 'genre') {
    return String(track.genre ?? '').trim()
  }

  if (source === 'year') {
    return track.year ? String(track.year) : ''
  }

  if (source === 'genreYear') {
    return [track.genre, track.year]
      .filter(Boolean)
      .join(' · ')
  }

  if (source === 'tags') {
    return Array.isArray(track.tags) ? track.tags.join(', ') : ''
  }

  if (source === 'folder') {
    return track.folderPath || 'Hauptordner'
  }

  if (source === 'fileName') {
    const fileName = String(track.fileName ?? '').trim()

    return withExtension ? fileName : stripFileExtension(fileName)
  }

  if (source === 'path') {
    return String(track.path ?? '').trim()
  }

  if (source === 'album') {
    return String(track.album ?? '').trim()
  }

  return ''
}