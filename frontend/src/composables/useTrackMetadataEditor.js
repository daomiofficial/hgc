/**
 * -------------------------------------------------------------------------
 * Gemeinsamer Editor für Track-Metadaten (Bibliothek + /music)
 *
 * Ein Dialog (`MusicEntryDialog`) und ein Speicherpfad für alle Einstiege:
 * Store-Werte aktualisieren, danach – wenn möglich – POPM/TIT2/TPE1/TXXX
 * über `applyTrackFileMetadata()` in die lokale Datei schreiben.
 * -------------------------------------------------------------------------
 */

import {computed, ref} from 'vue'
import {Notify} from 'quasar'

import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useLocalFileAccessStore} from '@/stores/localFiles/localFileAccessStore'
import {fileSystemService} from '@/services/files/fileSystemService'
import {inspectTrackTagSpace} from '@/services/music/musicTagWriter'
import {applyTrackFileMetadata} from '@/services/music/applyTrackFileMetadata'
import {readTrackMetadata} from '@/services/music/musicMetadata'
import {
  FILE_RATING_STATUS,
  MUSIC_METADATA_VERSION,
  isRatingWriteSupported,
  normalizeFileRatingStatus
} from '@/services/rating/ratingScales'

export function useTrackMetadataEditor() {
  const store = useStoreMusicLibrary()
  const localFiles = useLocalFileAccessStore()

  const open = ref(false)
  const target = ref(null)
  const tagSpace = ref(null)
  const writeCapable = ref(false)
  const mp3WriteCapable = ref(false)
  const writeUnavailableReason = ref('')
  const refreshingTrackId = ref(null)

  const tagOptions = computed(() => store.allTags)
  const genreOptions = computed(() => store.allGenres)

  function isMp3Track(track) {
    return String(track?.fileName || track?.path || '')
      .toLowerCase()
      .endsWith('.mp3')
  }

  /**
   * Öffnet den Editor; ermittelt Schreibfähigkeit und freien ID3-Platz.
   *
   * @param {object} track
   */
  async function openEditor(track) {
    target.value = track
    tagSpace.value = null
    writeCapable.value = false
    mp3WriteCapable.value = false
    writeUnavailableReason.value = ''
    open.value = true

    const fileName = track?.fileName || track?.path || ''
    const formatSupported = isRatingWriteSupported(fileName, 'audio')

    if (!fileSystemService.canWrite() || !track?.audio) {
      writeUnavailableReason.value = 'desktop-only'
      return
    }

    if (!formatSupported && !isMp3Track(track)) {
      writeUnavailableReason.value = 'unsupported'
      return
    }

    let handle = null

    try {
      handle = await store.getFileHandleForTrack(track)
    } catch {
      // Handle bleibt null → unten als fehlender Zugriff gemeldet.
    }

    if (target.value !== track) {
      return
    }

    if (!handle) {
      writeUnavailableReason.value = 'no-handle'
      return
    }

    if (isMp3Track(track)) {
      mp3WriteCapable.value = true

      try {
        const file = await fileSystemService.readFile(handle)
        if (file) {
          tagSpace.value = await inspectTrackTagSpace(file)
        }
      } catch (error) {
        console.warn('Freier ID3-Platz nicht lesbar:', error)
      }
    }

    if (formatSupported) {
      writeCapable.value = true
    } else {
      writeUnavailableReason.value = 'unsupported'
    }
  }

  async function resolveMusicDirectory(path) {
    const root = localFiles.musicHandle

    if (!root) {
      throw new Error('Musikordner nicht verbunden.')
    }

    const folder = String(path || '')
    .split('/')
    .slice(0, -1)
    .join('/')

    return fileSystemService.resolveDirectory(root, folder)
  }

  function fileStepReason(reason) {
    const messages = {
      'no-popm': 'Kein POPM-Feld in der Datei.',
      'no-id3': 'Kein ID3-Tag gefunden.',
      'no-space': 'Kein Platz im ID3-Tag.',
      'too-large': 'Datei ist zu groß für die Tag-Änderung.',
      'verify-failed': 'Prüfung nach dem Schreiben fehlgeschlagen.',
      unsupported: 'Datei-Format wird nicht unterstützt.',
      malformed: 'Datei konnte nicht gelesen werden.',
      permission: 'Schreibberechtigung für die Datei fehlt.',
      missing: 'Lokale Datei nicht gefunden.',
      'no-local': 'Kein lokaler Dateipfad vorhanden.',
      timeout: 'Zeitüberschreitung beim Schreiben der Datei.',
      'write-failed': 'Schreiben fehlgeschlagen.',
      aborted: 'Vorgang abgebrochen.'
    }

    return messages[reason] || 'Datei konnte nicht geändert werden.'
  }

  // Ergebnis der Datei-Schritte als kurze Statuszeile (✓/✗ + Grund).
  function describeFileSteps(steps) {
    if (!steps) {
      return ''
    }

    const labels = {
      rating: 'Bewertung',
      tags: 'Tags/Text',
      rename: 'Dateiname'
    }
    const parts = []

    for (const [key, label] of Object.entries(labels)) {
      const step = steps[key]

      if (!step || step.skipped) {
        continue
      }

      parts.push(step.ok
        ? `${label} ✓`
        : `${label} ✗ (${fileStepReason(step.reason)})`)
    }

    return parts.join(' · ')
  }

  /** Datei nach einem Write frisch einlesen; Spinner läuft am Track. */
  async function refreshFromDisk(track) {
    if (!track) {
      return null
    }

    refreshingTrackId.value = track.id

    try {
      if (typeof store.refreshTrackFromFile === 'function') {
        return await store.refreshTrackFromFile(track.id)
      }

      const handle = await store.getFileHandleForTrack(track)

      if (!handle) {
        return null
      }

      const metadata = await readTrackMetadata(handle, {scan: false})

      if (!metadata) {
        return null
      }

      const ratingStatus = normalizeFileRatingStatus(metadata.fileRatingStatus)
      const ratingFailed = ratingStatus === FILE_RATING_STATUS.error

      if (!metadata.parseFailed) {
        if (metadata.title) {
          track.title = metadata.title
        }

        track.artist = metadata.artist
        track.album = metadata.album
        track.genre = metadata.genre
        track.year = metadata.year
      }

      if (!ratingFailed) {
        track.fileRating = metadata.rating
        track.fileRatingStatus = ratingStatus
      } else {
        track.fileRatingStatus = FILE_RATING_STATUS.error
      }

      if (!metadata.parseFailed && !ratingFailed) {
        track.metaVersion = MUSIC_METADATA_VERSION
      }

      store.saveStore?.()

      return track
    } finally {
      if (refreshingTrackId.value === track.id) {
        refreshingTrackId.value = null
      }
    }
  }

  /**
   * Speichert den Dialog-Stand: Store zuerst, dann optional die Datei.
   *
   * @param {object} payload Aus `MusicEntryDialog`
   * @returns {Promise<'saved'|'no-source'|'missing'|'error'>}
   */
  async function save(payload, {close = true} = {}) {
    const track = target.value

    if (!track) {
      return 'error'
    }

    if (typeof store.updateTrackMetadata !== 'function') {
      Notify.create({
        type: 'warning',
        message: 'App wurde aktualisiert – bitte Seite neu laden.'
      })

      return 'error'
    }

    let result

    try {
      // Objekt statt ID: veraltete Kopien werden über Pfad/Video-ID gefunden.
      result = await store.updateTrackMetadata(track, {
        title: payload.title,
        artist: payload.artist,
        genre: payload.genre,
        comment: payload.comment,
        youtubeUrl: payload.youtubeUrl
      })
    } catch (error) {
      console.error('[Music] Eintrag speichern fehlgeschlagen:', error)
      result = 'error'
    }

    const messages = {
      'no-source': 'Öffne einen Online-Eintrag nicht ohne YouTube-URL.',
      missing: 'Eintrag nicht in der Bibliothek gefunden.',
      error: 'Eintrag konnte nicht gespeichert werden.'
    }

    if (result !== 'saved') {
      Notify.create({
        type: 'negative',
        message: messages[result] || messages.error
      })

      return result
    }

    store.setTrackRating(track.id, payload.rating)
    store.setTrackTags(track.id, payload.tags)

    const failures = []
    let fileSteps = null
    const touchesFile = Boolean(
      payload.writeRating || payload.writeTags || payload.rename
    )

    // Alle Datei-Änderungen laufen über den zentralen Service – nur wenn
    // der Nutzer „In Datei schreiben“ (oder Tags/Rename) ausdrücklich wählt.
    if (writeCapable.value && touchesFile) {
      try {
        const handle = await store.getFileHandleForTrack(track)

        if (handle) {
          const directory = await resolveMusicDirectory(track.path)
            .catch(() => null)

          const {steps} = await applyTrackFileMetadata({
            handle,
            directory,
            fileName: payload.fileName,
            queueKey: track.path,
            rating: payload.rating,
            tags: payload.tags,
            genres: payload.genres,
            title: payload.title,
            artist: payload.artist,
            writeRating: payload.writeRating,
            writeTags: payload.writeTags,
            rename: payload.rename
          })

          fileSteps = steps

          if (steps.rating?.ok) {
            store.setTrackFileRating(
              track.id,
              payload.rating,
              steps.rating.removed ? 'none' : (steps.rating.status || 'ok')
            )
          } else if (steps.rating && steps.rating.ok === false) {
            store.setTrackFileRatingStatus?.(
              track.id,
              steps.rating.reason === 'unsupported' ? 'unsupported' : 'error'
            )
          }

          if (steps.rename?.ok) {
            store.renameTrackFile(track.id, payload.fileName)
          }

          for (const key of ['rating', 'tags', 'rename']) {
            const step = steps[key]

            if (step && step.ok === false) {
              failures.push(fileStepReason(step.reason))
            }
          }

          const touchedFile = Boolean(
            steps.rating?.ok || steps.tags?.ok || steps.rename?.ok
          )

          if (touchedFile) {
            await refreshFromDisk(track).catch(error => {
              console.warn('Metadaten nach dem Speichern nicht lesbar:', error)
            })

            // Ohne Tag-Write bleibt der Store-Wunsch bestehen, sonst würde der
            // Refresh die alten Datei-Tags zurückholen.
            if (!steps.tags?.ok) {
              store.setTrackTags(track.id, payload.tags)
            }
          }
        }
      } catch (error) {
        console.error('[Music] Datei-Metadaten fehlgeschlagen:', error)
        failures.push(error?.message || 'Datei konnte nicht geändert werden.')
      }
    }

    const details = describeFileSteps(fileSteps)

    if (failures.length) {
      Notify.create({
        type: 'warning',
        timeout: 9000,
        message: details
          ? `Gespeichert – Datei teilweise: ${details}`
          : `Gespeichert, aber: ${[...new Set(failures)].join(' · ')}`
      })
    } else if (details) {
      Notify.create({
        type: 'positive',
        message: `Gespeichert – Datei: ${details}`
      })
    } else {
      Notify.create({
        type: 'positive',
        message: 'Eintrag gespeichert.'
      })
    }

    if (close) {
      open.value = false
    }

    return 'saved'
  }

  return {
    open,
    target,
    tagSpace,
    writeCapable,
    mp3WriteCapable,
    writeUnavailableReason,
    refreshingTrackId,
    tagOptions,
    genreOptions,
    openEditor,
    save,
    refreshFromDisk
  }
}
