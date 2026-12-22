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
import {readFileRating} from '@/services/rating/fileRatingService'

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

/**
 * Liest die wichtigsten Tags einer Audiodatei. Das native Rating wird über
 * den zentralen Rating-Service gelesen (POPM/Vorbis/MP4 inkl. Status);
 * Verzeichnis-/Tag-Fehler brechen den Scan nicht ab.
 *
 * @param {FileSystemFileHandle} fileHandle
 * @param {{scan?: boolean}} [options] `scan: false` erzwingt volle Rating-Validierung
 * @returns {Promise<{title: string, artist: string, album: string,
 *   genre: string, year: number|null, comment: string, rating: number,
 *   fileRatingStatus: string, tags: string[], hasHgcTags: boolean,
 *   parseFailed?: boolean}|null>}
 */
let musicMetadataModule = null

function loadMusicMetadata() {
  if (!musicMetadataModule) {
    musicMetadataModule = import('music-metadata').catch(error => {
      musicMetadataModule = null
      throw error
    })
  }

  return musicMetadataModule
}

function normalizeNativeComment(comments) {
  return (Array.isArray(comments) ? comments : [])
    .map(comment => normalizeString(
      typeof comment === 'string' ? comment : comment?.text
    ))
    .filter(Boolean)
    .join(' · ')
}

function emptyMetadata() {
  return {
    title: '',
    artist: '',
    album: '',
    genre: '',
    year: null,
    comment: '',
    tags: [],
    hasHgcTags: false
  }
}

export async function readTrackMetadata(fileHandle, options = {}) {
  try {
    const file = await fileSystemService.readFile(fileHandle)
    const name = file.name || fileHandle?.name || ''
    // Metadaten-Scan nutzt standardmäßig den schnellen Rating-Lesepfad;
    // explizite Voll-Reads können `{scan: false}` übergeben.
    const scan = options?.scan !== false
    const nativeRating = await readFileRating(file, name, 'audio', {scan})
    let metadata = null

    try {
      const {parseBlob} = await loadMusicMetadata()
      metadata = await parseBlob(file, {
        duration: false,
        skipCovers: true
      })
    } catch (error) {
      console.warn('Musik-Metadaten konnten nicht gelesen werden:', error)
    }

    if (!metadata) {
      return {
        ...emptyMetadata(),
        rating: nativeRating.rating,
        fileRatingStatus: nativeRating.status,
        parseFailed: true
      }
    }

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
      comment: normalizeNativeComment(common.comment),
      rating: nativeRating.rating,
      fileRatingStatus: nativeRating.status,
      tags: hgc.tags,
      hasHgcTags: hgc.found
    }
  } catch (error) {
    console.warn('Musik-Metadaten konnten nicht gelesen werden:', error)
    return null
  }
}
