/**
 * -------------------------------------------------------------------------
 * File Rating Service (Phase 1: A/MVP + Phase 2: WebM/Matroska + Phase 3: Ogg)
 *
 * Zentrale Fassade für native Datei-Bewertungen (nur lesen im Scan,
 * Schreiben ausschließlich auf ausdrückliche Nutzer-Aktion):
 * - MP3/WAV: ID3 POPM
 * - FLAC: Vorbis `RATING` (Lesefallback `FMPS_RATING`)
 * - MP4/M4A/M4B/MOV: iTunes-Freeform `RATING` + `rate`
 * - WebM/Matroska: Tags/SimpleTag `RATING` (0–5)
 * - OGG/OGA/OPUS: Vorbis-Comment `RATING` (0–5)
 * - AAC u. a.: nicht unterstützt (HGC-only)
 *
 * Writer werden lazy geladen. Jeder Lese-/Schreibvorgang ist mit Timeout
 * und Größen-Guard abgesichert; Schreiben wird per Re-Read verifiziert.
 * -------------------------------------------------------------------------
 */

import {fileSystemService} from '@/services/files/fileSystemService'
import {withTimeout} from '@/utils/localFileSystem'
import {
  FILE_RATING_STATUS,
  getFileExtension,
  getRatingContainer,
  isRatingWriteSupported,
  normalizeFileRatingStatus,
  normalizeHygRating
} from '@/services/rating/ratingScales'

const READ_TIMEOUT_MS = 12000
const HANDLE_READ_TIMEOUT_MS = 20000
const WRITE_TIMEOUT_MS = 120000
const PERMISSION_TIMEOUT_MS = 30000
const MAX_FILE_BYTES = 8 * 1024 * 1024 * 1024

const writerLoaders = {
  id3: () => import('@/services/rating/writers/id3RatingWriter.js'),
  vorbis: () => import('@/services/rating/writers/flacRatingWriter.js'),
  mp4: () => import('@/services/rating/writers/mp4RatingWriter.js'),
  matroska: () => import('@/services/rating/writers/matroskaRatingWriter.js'),
  ogg: () => import('@/services/rating/writers/oggRatingWriter.js')
}

async function loadWriter(container) {
  const loader = writerLoaders[container]
  if (!loader) {
    return null
  }

  return loader()
}

function containerArg(container, name) {
  if (container === 'id3' && getFileExtension(name) === 'wav') {
    return 'wav'
  }

  return container
}

function normalizeReadResult(result) {
  if (!result || typeof result !== 'object') {
    return {rating: 0, status: FILE_RATING_STATUS.error}
  }

  const status = normalizeFileRatingStatus(result.status)

  if (status === FILE_RATING_STATUS.unsupported) {
    return {rating: 0, status}
  }

  return {
    rating: normalizeHygRating(result.rating),
    status,
    source: typeof result.source === 'string' ? result.source : null
  }
}

/**
 * Liest das native Datei-Rating aus einem `File`/`Blob` (nur lesend).
 * Wirft nie; Fehler werden als `{rating: 0, status: 'error'}` gemeldet.
 */
export async function readFileRating(file, fileName = '', kind = 'any') {
  const name = String(fileName || file?.name || '').trim()
  const container = getRatingContainer(name, kind)

  if (!container) {
    return {rating: 0, status: FILE_RATING_STATUS.unsupported}
  }

  if (!file || typeof file.slice !== 'function') {
    return {rating: 0, status: FILE_RATING_STATUS.error}
  }

  if (Number.isFinite(file.size) && file.size > MAX_FILE_BYTES) {
    return {rating: 0, status: FILE_RATING_STATUS.error}
  }

  try {
    const writer = await loadWriter(container)
    if (!writer) {
      return {rating: 0, status: FILE_RATING_STATUS.unsupported}
    }

    const result = await withTimeout(
      writer.readRating(file, {container: containerArg(container, name)}),
      READ_TIMEOUT_MS,
      {rating: 0, status: FILE_RATING_STATUS.error}
    )

    return normalizeReadResult(result)
  } catch {
    return {rating: 0, status: FILE_RATING_STATUS.error}
  }
}

/**
 * Wie `readFileRating`, aber über ein FileSystemFileHandle (lädt die Datei
 * kurz und liest nur die benötigten Container-Bereiche).
 */
export async function readHandleFileRating(handle, fileName = '', kind = 'any') {
  const name = String(fileName || handle?.name || '').trim()
  const container = getRatingContainer(name, kind)

  if (!container) {
    return {rating: 0, status: FILE_RATING_STATUS.unsupported}
  }

  if (!handle) {
    return {rating: 0, status: FILE_RATING_STATUS.error}
  }

  try {
    const file = await withTimeout(
      fileSystemService.readFile(handle),
      HANDLE_READ_TIMEOUT_MS,
      null
    )

    if (!file) {
      return {rating: 0, status: FILE_RATING_STATUS.error}
    }

    return await readFileRating(file, name || file.name, kind)
  } catch {
    return {rating: 0, status: FILE_RATING_STATUS.error}
  }
}

function normalizeWriteError(error) {
  if (error?.reason) {
    return error.reason
  }

  const code = error?.code
  if (code === 'permission' || code === 'missing' || code === 'timeout') {
    return code
  }

  return 'write-failed'
}

/**
 * Schreibt das Rating (0–5, 0 entfernt den nativen Tag) auf ausdrückliche
 * Aktion. Prüft Format/Berechtigung, schreibt lazy geladenen Writer und
 * verifiziert das Ergebnis per Re-Read.
 *
 * @returns {Promise<{ok: boolean, rating?: number, status?: string,
 *   removed?: boolean, reason?: string}>}
 */
export async function writeFileRating(handle, rating, {fileName = '', kind = 'any'} = {}) {
  const name = String(fileName || handle?.name || '').trim()
  const container = getRatingContainer(name, kind)

  if (!container) {
    return {ok: false, reason: 'unsupported'}
  }

  if (!handle) {
    return {ok: false, reason: 'missing'}
  }

  const stars = normalizeHygRating(rating)

  try {
    const file = await withTimeout(
      fileSystemService.readFile(handle),
      HANDLE_READ_TIMEOUT_MS,
      null
    )

    if (!file) {
      return {ok: false, reason: 'timeout'}
    }

    if (Number.isFinite(file.size) && file.size > MAX_FILE_BYTES) {
      return {ok: false, reason: 'too-large'}
    }

    const permitted = await withTimeout(
      fileSystemService.ensurePermission(handle),
      PERMISSION_TIMEOUT_MS,
      false
    )

    if (!permitted) {
      return {ok: false, reason: 'permission'}
    }

    const writer = await loadWriter(container)
    if (!writer) {
      return {ok: false, reason: 'unsupported'}
    }

    const result = await withTimeout(
      writer.writeRating(handle, {
        rating: stars,
        container: containerArg(container, name)
      }),
      WRITE_TIMEOUT_MS,
      {ok: false, reason: 'timeout'}
    )

    if (!result?.ok) {
      return {ok: false, reason: normalizeWriteError(result)}
    }

    const readBack = await readHandleFileRating(handle, name, kind)

    if (readBack.status === FILE_RATING_STATUS.error) {
      return {ok: false, reason: 'verify-failed'}
    }

    if (stars === 0) {
      // FMPS_RATING bleibt beim Schreiben bewusst unangetastet; ein daraus
      // resultierender Lesefallback ist kein Schreibfehler.
      const fallbackOnly = /^FMPS/i.test(String(readBack.source || ''))
      if (readBack.rating !== 0 && !fallbackOnly) {
        return {ok: false, reason: 'verify-failed'}
      }
    } else if (readBack.rating !== stars) {
      return {ok: false, reason: 'verify-failed'}
    }

    return {
      ok: true,
      rating: readBack.rating,
      status: readBack.status,
      removed: stars === 0
    }
  } catch (error) {
    return {ok: false, reason: normalizeWriteError(error)}
  }
}

export {
  FILE_RATING_STATUS,
  getFileExtension,
  getRatingContainer,
  isRatingWriteSupported,
  normalizeFileRatingStatus,
  normalizeHygRating
}
