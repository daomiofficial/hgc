/**
 * Automatisches Schreiben von Bewertungen in lokale Dateien (Opt-in).
 *
 * Greift nur, wenn `hgc-config.autoWriteRatingToFile` aktiv ist, die Datei
 * lokal vorhanden und das Format schreibfähig ist. Online- und nicht
 * unterstützte Formate werden still übersprungen; Schreibfehler erscheinen
 * als Toast. Schreibvorgänge pro Datei werden serialisiert, damit schnelle
 * Stern-Klicks die Datei nicht parallel überschreiben.
 */

import {Notify} from 'quasar'

import {i18n} from '@/boot/i18n'
import {useStoreConfig} from '@/stores/storeConfig'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {
  isRatingWriteSupported,
  writeFileRating
} from '@/services/rating/fileRatingService'

const writeChains = new Map()
const TOAST_COOLDOWN_MS = 8000
const lastToastAt = new Map()

const REASON_KEYS = {
  missing: 'writeMissing',
  permission: 'writePermission',
  'too-large': 'writeTooLarge',
  timeout: 'writeTimeout',
  'verify-failed': 'writeVerifyFailed',
  malformed: 'writeMalformed',
  unsupported: 'writeUnsupported'
}

function notifyWriteFailure(reason, key = '') {
  // Wiederholte Fehler (z. B. fehlende Berechtigung bei schnellen Klicks)
  // nicht als Toast-Serie anzeigen; Status am Eintrag bleibt erhalten.
  const toastKey = `${key}:${reason}`
  const now = Date.now()
  const last = lastToastAt.get(toastKey) || 0

  if (now - last < TOAST_COOLDOWN_MS) {
    return
  }

  lastToastAt.set(toastKey, now)

  const messageKey = REASON_KEYS[reason] || 'writeFailed'

  Notify.create({
    type: 'warning',
    message: i18n.global.t(`fileRating.${messageKey}`)
  })
}

function enqueueWrite(key, task) {
  const previous = writeChains.get(key) || Promise.resolve()
  const run = previous.catch(() => {}).then(task)
  const tracked = run.finally(() => {
    if (writeChains.get(key) === tracked) {
      writeChains.delete(key)
    }
  })

  writeChains.set(key, tracked)

  return tracked
}

export function useAutoRatingFileWrite() {
  const configStore = useStoreConfig()
  const musicStore = useStoreMusicLibrary()
  const videoStore = useStoreVideoLibrary()

  function isEnabled() {
    return configStore.settings.autoWriteRatingToFile === true
  }

  async function writeAudioRating(track, rating) {
    const path = String(track?.path || '')
    let handle

    try {
      handle = await musicStore.getFileHandleForTrack(track)
    } catch {
      handle = null
    }

    const result = handle
      ? await writeFileRating(handle, rating, {
        fileName: track?.fileName || path.split('/').pop() || '',
        kind: 'audio',
        queueKey: path
      })
      : {ok: false, reason: 'missing'}

    if (result.ok) {
      musicStore.setTrackFileRating(
        track.id,
        rating,
        result.removed ? 'none' : (result.status || 'ok')
      )
      return true
    }

    musicStore.setTrackFileRatingStatus(
      track.id,
      result.reason === 'unsupported' ? 'unsupported' : 'error'
    )

    if (result.reason !== 'unsupported') {
      notifyWriteFailure(result.reason, `audio:${path}`)
    }

    return false
  }

  async function writeVideoRating(video, rating) {
    const path = String(video?.localFilePath || '')
    const result = await videoStore.writeVideoFileRating(video.id, rating)

    if (!result.ok && result.reason !== 'unsupported') {
      notifyWriteFailure(result.reason, `video:${path}`)
    }

    return Boolean(result.ok)
  }

  function autoWriteAudioRating(track, rating) {
    if (!isEnabled()) {
      return Promise.resolve(false)
    }

    const path = String(track?.path || '')

    if (!path || track?.missing || !isRatingWriteSupported(path, 'audio')) {
      return Promise.resolve(false)
    }

    return enqueueWrite(`audio:${path}`, () => writeAudioRating(track, rating))
  }

  function autoWriteVideoRating(video, rating) {
    if (!isEnabled()) {
      return Promise.resolve(false)
    }

    const path = String(video?.localFilePath || '')

    if (!path || !isRatingWriteSupported(path, 'video')) {
      return Promise.resolve(false)
    }

    return enqueueWrite(`video:${path}`, () => writeVideoRating(video, rating))
  }

  return {
    autoWriteAudioRating,
    autoWriteVideoRating
  }
}
