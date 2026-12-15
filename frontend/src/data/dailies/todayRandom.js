/**
 * Vorschlags-Pool für `today-random` (nur lesend aus bestehenden Stores).
 *
 * Die Pool-Einträge sind reine Laufzeit-Objekte und werden nicht gespeichert:
 * `{key, category, title, subtitle, meta, imageUrl, payload}`.
 * - audio:   lokale Musik-Tracks + Online-Tracks aus `hgc-sources`
 *            (Adapter `sourceToOnlineTrack`, gleiche Sicht wie die Musikbibliothek)
 * - video:   kombinierte Video-Library (`storeVideoLibrary.videos`)
 * - journal: Journal-Tage mit echtem Text (`storeJournal.entries`)
 * - sources: Quellen aus `hgc-sources` mit sicherer http/https-URL
 *
 * Leere/fehlende Einträge (Journal ohne Text, Quelle ohne gültige URL,
 * fehlende Medien) werden vor dem Mischen herausgefiltert.
 */

import {sourceToOnlineTrack} from '@/utils/sources/libraryAdapters'
import {normalizeSourceUrl} from '@/utils/sources/sourceModel'
import {extractYouTubeId, youtubeThumbnailUrl} from '@/utils/youtube'

const SNIPPET_LENGTH = 150

function cleanString(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function clipText(value, maxLength = SNIPPET_LENGTH) {
  const text = String(value || '').replace(/\s+/g, ' ').trim()

  if (text.length <= maxLength) {
    return text
  }

  return `${text.slice(0, Math.max(0, maxLength - 1)).trimEnd()}…`
}

export function isSafeHttpUrl(value) {
  const input = cleanString(value)

  if (!input) {
    return false
  }

  try {
    const parsed = new URL(input)

    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

/**
 * Ergänzt fehlende Protokolle nur für schemafreie Eingaben; fremde Schemata
 * (z. B. `ftp:`, `javascript:`) werden verworfen statt zu `https://ftp://…`
 * umgeschrieben.
 */
export function resolveSafeHttpUrl(value) {
  const raw = cleanString(value)

  if (!raw) {
    return ''
  }

  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw) && !/^https?:\/\//i.test(raw)) {
    return ''
  }

  const normalized = normalizeSourceUrl(raw)

  return isSafeHttpUrl(normalized) ? normalized : ''
}

function hostnameOf(url) {
  try {
    return new URL(url).hostname.replace(/^www\./i, '')
  } catch {
    return ''
  }
}

function formatJournalDay(day, locale) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(cleanString(day))

  if (!match) {
    return cleanString(day)
  }

  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3])
  )

  if (Number.isNaN(date.getTime())) {
    return cleanString(day)
  }

  try {
    return date.toLocaleDateString(locale || 'de', {
      weekday: 'short',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    })
  } catch {
    return cleanString(day)
  }
}

function buildAudioPool({localTracks, sources}) {
  const items = []
  const seenKeys = new Set()

  function push(item) {
    if (!item || seenKeys.has(item.key)) {
      return
    }

    seenKeys.add(item.key)
    items.push(item)
  }

  for (const track of Array.isArray(localTracks) ? localTracks : []) {
    if (!track || track.missing) {
      continue
    }

    if (!track.audio && !track.video && !track.path) {
      continue
    }

    const id = cleanString(track.id) || cleanString(track.path)

    if (!id) {
      continue
    }

    const title = cleanString(track.title) ||
      cleanString(track.fileName) ||
      cleanString(track.path)
    const subtitle = [
      cleanString(track.artist),
      cleanString(track.album)
    ].filter(Boolean).join(' · ')

    if (!title) {
      continue
    }

    push({
      key: `audio:${id}`,
      category: 'audio',
      title,
      subtitle,
      meta: clipText(cleanString(track.genre)),
      imageUrl: '',
      payload: {track}
    })
  }

  for (const source of Array.isArray(sources) ? sources : []) {
    const track = sourceToOnlineTrack(source)

    if (!track) {
      continue
    }

    const id = cleanString(track.id) || cleanString(track.youtubeId)

    if (!id) {
      continue
    }

    const title = cleanString(track.title) || cleanString(track.youtubeId)
    const subtitle = [
      cleanString(track.artist),
      cleanString(track.album) || cleanString(track.playlistTitle)
    ].filter(Boolean).join(' · ')

    if (!title) {
      continue
    }

    push({
      key: `audio:${id}`,
      category: 'audio',
      title,
      subtitle,
      meta: clipText(cleanString(track.genre)),
      imageUrl: youtubeThumbnailUrl(track.youtubeId, 'mq'),
      payload: {track}
    })
  }

  return items
}

function buildVideoPool({videos}) {
  const items = []
  const seenKeys = new Set()

  for (const video of Array.isArray(videos) ? videos : []) {
    if (!video) {
      continue
    }

    const youtubeId = extractYouTubeId(video.youtubeId) ||
      extractYouTubeId(video.url) ||
      ''
    const localPath = cleanString(video.localFilePath)
    const url = cleanString(video.url)
    const hasPlayableSource = Boolean(
      youtubeId || localPath || isSafeHttpUrl(url)
    )

    if (!hasPlayableSource) {
      continue
    }

    const id = cleanString(video.id) ||
      youtubeId ||
      localPath ||
      url

    if (!id || seenKeys.has(`video:${id}`)) {
      continue
    }

    const title = cleanString(video.name) ||
      cleanString(video.originalTitle) ||
      youtubeId ||
      localPath

    if (!title) {
      continue
    }

    seenKeys.add(`video:${id}`)
    items.push({
      key: `video:${id}`,
      category: 'video',
      title,
      subtitle: cleanString(video.category),
      meta: clipText(cleanString(video.description)),
      imageUrl: youtubeId
        ? youtubeThumbnailUrl(youtubeId, 'hq')
        : '',
      payload: {video}
    })
  }

  return items
}

function buildJournalPool({journalEntries}, locale) {
  const entries = journalEntries && typeof journalEntries === 'object'
    ? journalEntries
    : {}
  const items = []

  for (const day of Object.keys(entries).sort()) {
    const raw = entries[day]
    const text = typeof raw === 'string'
      ? raw
      : (typeof raw?.text === 'string' ? raw.text : '')
    const clean = text.replace(/\s+/g, ' ').trim()

    if (!clean) {
      continue
    }

    items.push({
      key: `journal:${day}`,
      category: 'journal',
      title: formatJournalDay(day, locale),
      subtitle: clipText(clean),
      meta: '',
      imageUrl: '',
      payload: {day}
    })
  }

  return items
}

function buildSourcesPool({sources}) {
  const items = []
  const seenKeys = new Set()

  for (const source of Array.isArray(sources) ? sources : []) {
    if (!source) {
      continue
    }

    const url = resolveSafeHttpUrl(source.url)

    if (!url) {
      continue
    }

    const sourceId = cleanString(source.id)
    const key = sourceId || url

    if (seenKeys.has(`sources:${key}`)) {
      continue
    }

    const host = hostnameOf(url)
    const title = cleanString(source.name) || host || url
    const category = cleanString(source.category)

    if (!title) {
      continue
    }

    seenKeys.add(`sources:${key}`)
    items.push({
      key: `sources:${key}`,
      category: 'sources',
      title,
      subtitle: [category, host]
        .filter((part, index, parts) => part && parts.indexOf(part) === index)
        .join(' · '),
      meta: clipText(cleanString(source.description)),
      imageUrl: '',
      payload: {
        url,
        sourceId
      }
    })
  }

  return items
}

/**
 * Baut alle vier Pools aus den aktuellen Store-Daten. Reine Funktion ohne
 * Seiteneffekte; die Reihenfolge ist stabil, gemischt wird erst im Composable.
 */
export function buildTodayRandomPools({
  localTracks = [],
  sources = [],
  videos = [],
  journalEntries = {}
} = {}, locale = 'de') {
  return {
    audio: buildAudioPool({localTracks, sources}),
    video: buildVideoPool({videos}),
    journal: buildJournalPool({journalEntries}, locale),
    sources: buildSourcesPool({sources})
  }
}
