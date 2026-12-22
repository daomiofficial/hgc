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
 * `options.scan` (Default false) aktiviert den schnellen Scan-Pfad der
 * Writer (OGG/Opus nur Header bis Comment/OpusTags, Matroska/WebM über
 * Top-Level/SeekHead ohne Cluster-Inhalte); ohne Flag bleibt die volle
 * Validierung aktiv.
 */
export async function readFileRating(file, fileName = '', kind = 'any', options = {}) {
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

    const scan = Boolean(options && options.scan)
    const result = await withTimeout(
      writer.readRating(file, {
        container: containerArg(container, name),
        scan
      }),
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
 * kurz und liest nur die benötigten Container-Bereiche). `options` wird an
 * `readFileRating` weitergereicht (z. B. `{scan: true}`).
 */
export async function readHandleFileRating(handle, fileName = '', kind = 'any', options = {}) {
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

    return await readFileRating(file, name || file.name, kind, options)
  } catch {
    return {rating: 0, status: FILE_RATING_STATUS.error}
  }
}

function normalizeWriteError(error) {
  const reason = error?.reason

  if (reason === 'NotAllowedError' || reason === 'SecurityError') {
    return 'permission'
  }

  if (reason) {
    return reason
  }

  const name = error?.name
  if (name === 'NotAllowedError' || name === 'SecurityError') {
    return 'permission'
  }

  const code = error?.code
  if (name === 'NotFoundError') {
    return 'missing'
  }

  if (code === 18 || code === 19) {
    return 'permission'
  }

  if (code === 'permission' || code === 'missing' || code === 'timeout') {
    return code
  }

  return 'write-failed'
}

// Serielle Schreib-Queue pro Datei: Auto-, Batch-, Dialog- und Video-Store-
// Writes auf derselben Datei laufen nie parallel. Fehler blockieren nicht.
const writeQueues = new Map()

function enqueueFileWrite(key, task) {
  const previous = writeQueues.get(key) || Promise.resolve()
  const run = previous.catch(() => {}).then(task)
  const tail = run.then(() => {}, () => {})

  writeQueues.set(key, tail)

  const cleanup = () => {
    if (writeQueues.get(key) === tail) {
      writeQueues.delete(key)
    }
  }

  tail.then(cleanup, cleanup)

  // Ergebnis läuft über den Caller-Promise; run selbst nie unbeobachtet lassen.
  run.catch(() => {})

  return run
}

/**
 * Führt einen Schreibvorgang samt Lock aus. Der Aufrufer kann per Timeout
 * vorzeitig `{ok:false, reason:'timeout'}` erhalten; der Datei-Lock bleibt
 * aber bestehen, bis der Writer-Promise tatsächlich settled ist.
 */
async function performFileWrite(handle, stars, {
  name,
  container,
  kind,
  resolveCaller,
  timeoutMs
}) {
  let callerSettled = false
  let timer = null

  function finish(result) {
    if (!callerSettled) {
      callerSettled = true
      resolveCaller(result)
    }

    return result
  }

  try {
    // Berechtigung zuerst prüfen – ohne Recht wird die Datei nicht gelesen.
    const permitted = await withTimeout(
      fileSystemService.ensurePermission(handle),
      PERMISSION_TIMEOUT_MS,
      false
    )

    if (!permitted) {
      return finish({ok: false, reason: 'permission'})
    }

    let file

    try {
      file = await withTimeout(
        fileSystemService.readFile(handle),
        HANDLE_READ_TIMEOUT_MS,
        null
      )
    } catch (error) {
      return finish({ok: false, reason: normalizeWriteError(error)})
    }

    if (!file) {
      return finish({ok: false, reason: 'timeout'})
    }

    if (Number.isFinite(file.size) && file.size > MAX_FILE_BYTES) {
      return finish({ok: false, reason: 'too-large'})
    }

    const writer = await loadWriter(container)
    if (!writer) {
      return finish({ok: false, reason: 'unsupported'})
    }

    const timeoutSentinel = Symbol('write-timeout')
    const writerSettled = Promise.resolve()
      .then(() => writer.writeRating(handle, {
        rating: stars,
        container: containerArg(container, name)
      }))
      .then(
        result => ({result}),
        error => ({error})
      )
    const timeoutPromise = new Promise(resolve => {
      timer = setTimeout(() => resolve(timeoutSentinel), timeoutMs)
    })
    const first = await Promise.race([writerSettled, timeoutPromise])

    if (first === timeoutSentinel) {
      // Aufrufer informieren, Lock aber bis zum echten Writer-Ende halten.
      finish({ok: false, reason: 'timeout'})
      await writerSettled
      return {ok: false, reason: 'timeout'}
    }

    clearTimeout(timer)
    timer = null

    if (first.error) {
      return finish({ok: false, reason: normalizeWriteError(first.error)})
    }

    const result = first.result
    if (!result?.ok) {
      return finish({ok: false, reason: normalizeWriteError(result)})
    }

    const readBack = await readHandleFileRating(handle, name, kind)

    if (readBack.status === FILE_RATING_STATUS.error) {
      return finish({ok: false, reason: 'verify-failed'})
    }

    if (stars === 0) {
      // FMPS_RATING bleibt beim Schreiben bewusst unangetastet; ein daraus
      // resultierender Lesefallback ist kein Schreibfehler.
      const fallbackOnly = /^FMPS/i.test(String(readBack.source || ''))
      if (readBack.rating !== 0 && !fallbackOnly) {
        return finish({ok: false, reason: 'verify-failed'})
      }
    } else if (readBack.rating !== stars) {
      return finish({ok: false, reason: 'verify-failed'})
    }

    return finish({
      ok: true,
      rating: readBack.rating,
      status: readBack.status,
      removed: stars === 0
    })
  } catch (error) {
    return finish({ok: false, reason: normalizeWriteError(error)})
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Schreibt das Rating (0–5, 0 entfernt den nativen Tag) auf ausdrückliche
 * Aktion. Prüft Format/Berechtigung, schreibt lazy geladenen Writer und
 * verifiziert das Ergebnis per Re-Read. Schreibvorgänge auf derselben Datei
 * werden über `queueKey` (oder `kind` + Dateiname) serialisiert.
 *
 * @returns {Promise<{ok: boolean, rating?: number, status?: string,
 *   removed?: boolean, reason?: string}>}
 */
export function writeFileRating(handle, rating, {
  fileName = '',
  kind = 'any',
  queueKey = '',
  writeTimeoutMs = WRITE_TIMEOUT_MS
} = {}) {
  const name = String(fileName || handle?.name || '').trim()
  const container = getRatingContainer(name, kind)

  if (!container) {
    return Promise.resolve({ok: false, reason: 'unsupported'})
  }

  if (!handle) {
    return Promise.resolve({ok: false, reason: 'missing'})
  }

  const stars = normalizeHygRating(rating)
  const keySeed = String(queueKey || name || handle?.name || '').trim()
  const key = `${kind}:${keySeed}`
  const timeoutMs = Number.isFinite(writeTimeoutMs) && writeTimeoutMs > 0
    ? writeTimeoutMs
    : WRITE_TIMEOUT_MS

  let resolveCaller
  const callerPromise = new Promise(resolve => {
    resolveCaller = resolve
  })

  enqueueFileWrite(key, () => performFileWrite(handle, stars, {
    name,
    container,
    kind,
    resolveCaller,
    timeoutMs
  }))

  return callerPromise
}

export {
  FILE_RATING_STATUS,
  getFileExtension,
  getRatingContainer,
  isRatingWriteSupported,
  normalizeFileRatingStatus,
  normalizeHygRating
}
