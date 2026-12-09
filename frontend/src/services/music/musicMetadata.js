/**
 * -------------------------------------------------------------------------
 * Music Metadata
 *
 * Liest die Tags einer Audiodatei, ohne Cover (die kommen lazy aus
 * useMusicCover). Wird vom Music-Store (Sync/Rename) und als Fallback von
 * der UI genutzt, damit ein Rename sofort die neuen Metadaten zeigt.
 * -------------------------------------------------------------------------
 */

import {parseTagValue} from '@/services/music/musicTagWriter'
import {fileSystemService} from '@/services/files/fileSystemService'

function normalizeString(value) {
  return String(value || '').trim()
}

/*
 * HGC-Tags liegen als TXXX-Frame (`HGC-TAGS`, JSON-Array) im ID3v2-Tag.
 * `metadata.native` ist je Tag-Typ eine Liste; TXXX kann mehrfach vorkommen.
 */
function readHgcTags(metadata) {
  const native = Object.values(metadata.native || {}).flat()
  const tags = []
  let found = false

  for (const frame of native) {
    if (frame.id !== 'TXXX') {
      continue
    }

    const entries = Array.isArray(frame.value) ? frame.value : [frame.value]

    for (const entry of entries) {
      const description = String(entry?.description || '').toLowerCase()

      if (description !== 'hgc-tags') {
        continue
      }

      const value = String(entry?.text || '')

      if (value) {
        found = true
        tags.push(...parseTagValue(value))
      }
    }
  }

  return {tags: [...new Set(tags)], found}
}

/*
 * `music-metadata` liefert POPM als `common.rating`-Liste mit 0..1
 * (0/undefined = unbewertet). Wir nehmen den höchsten Wert und runden
 * auf 1–5 Sterne – dieselbe Skala wie das HGC-Rating.
 */
function readFileRating(ratings) {
  if (!Array.isArray(ratings)) {
    return 0
  }

  const normalized = ratings.reduce((max, entry) => {
    const value = Number(entry?.rating)
    return Number.isFinite(value) ? Math.max(max, value) : max
  }, 0)

  return normalized > 0 ? Math.min(5, 1 + Math.round(normalized * 4)) : 0
}

/**
 * Liest die wichtigsten Tags einer Audiodatei.
 *
 * @param {FileSystemFileHandle} fileHandle
 * @returns {Promise<{title: string, artist: string, album: string,
 *   genre: string, year: number|null, rating: number}|null>}
 */
export async function readTrackMetadata(fileHandle) {
  try {
    const file = await fileSystemService.readFile(fileHandle)
    const {parseBlob} = await import('music-metadata')
    const metadata = await parseBlob(file, {
      duration: false,
      skipCovers: true
    })

    const common = metadata.common || {}
    const hgc = readHgcTags(metadata)

    return {
      title: normalizeString(common.title),
      artist: normalizeString(common.artist),
      album: normalizeString(common.album),
      genre: Array.isArray(common.genre)
        ? common.genre.map(normalizeString).filter(Boolean).join(', ')
        : normalizeString(common.genre),
      year: Number.isFinite(common.year) ? common.year : null,
      rating: readFileRating(common.rating),
      tags: hgc.tags,
      hasHgcTags: hgc.found
    }
  } catch (error) {
    console.warn('Musik-Metadaten konnten nicht gelesen werden:', error)
    return null
  }
}
