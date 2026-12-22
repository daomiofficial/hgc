/**
 * Batch-Nachtrag für fehlende Datei-Bewertungen (Opt-in-Button in den
 * Musik-/Video-Settings).
 *
 * Konzept: Nur lokale, unterstützte Dateien mit HGC-Rating > 0, deren natives
 * Datei-Rating fehlt (`fileRating === 0`), werden geschrieben. Abweichende
 * Datei-Ratings werden nur gemeldet (Konfliktdialog/-service folgt später),
 * Online-/nicht unterstützte Einträge werden übersprungen. Die Writes laufen
 * sequenziell und nutzen denselben Service wie der Auto-Write.
 */

import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {
  isRatingWriteSupported,
  writeFileRating
} from '@/services/rating/fileRatingService'

const SKIPPED_REASONS = new Set([
  'unsupported',
  'missing',
  'no-local',
  'no-handle'
])

function clampRating(value) {
  return Math.min(5, Math.max(0, Math.round(Number(value) || 0)))
}

function audioPath(track) {
  return String(track?.path || track?.audio?.path || '')
}

function videoPath(video) {
  return String(video?.localFilePath || '')
}

function displayName(item, path) {
  return String(
    item?.name ||
    item?.title ||
    item?.fileName ||
    path.split('/').pop() ||
    path
  )
}

export function useBatchRatingFileWrite() {
  const musicStore = useStoreMusicLibrary()
  const videoStore = useStoreVideoLibrary()

  /**
   * Sammelt alle bewerteten lokalen Einträge und teilt sie in fehlende
   * (schreibbar) und abweichende (nur Anzeige) Datei-Ratings.
   */
  function analyzeTargets(kind) {
    const isAudio = kind === 'audio'
    const entries = isAudio ? musicStore.tracks : videoStore.videos
    const missing = []
    const differing = []

    for (const item of entries || []) {
      const rating = clampRating(item?.rating)

      if (rating <= 0) {
        continue
      }

      if (isAudio && item?.missing) {
        continue
      }

      const path = isAudio ? audioPath(item) : videoPath(item)

      if (!path) {
        continue
      }

      if (!isRatingWriteSupported(path, isAudio ? 'audio' : 'video')) {
        continue
      }

      const fileRating = clampRating(item?.fileRating)

      if (fileRating === rating) {
        continue
      }

      const entry = {
        id: item.id,
        item,
        path,
        rating,
        fileRating,
        name: displayName(item, path)
      }

      if (fileRating > 0) {
        differing.push(entry)
      } else {
        missing.push(entry)
      }
    }

    return {missing, differing}
  }

  async function writeAudioEntry(entry) {
    let handle = null

    try {
      handle = await musicStore.getFileHandleForTrack(entry.item)
    } catch {
      // Kein Handle: zählt als übersprungen/fehlend.
    }

    if (!handle) {
      return {ok: false, reason: 'missing'}
    }

    const result = await writeFileRating(handle, entry.rating, {
      fileName: entry.item?.fileName || entry.name,
      kind: 'audio',
      queueKey: entry.path
    })

    if (result.ok) {
      musicStore.setTrackFileRating(
        entry.id,
        entry.rating,
        result.removed ? 'none' : (result.status || 'ok')
      )
    } else {
      musicStore.setTrackFileRatingStatus(
        entry.id,
        result.reason === 'unsupported' ? 'unsupported' : 'error'
      )
    }

    return result
  }

  async function writeVideoEntry(entry) {
    try {
      return await videoStore.writeVideoFileRating(entry.id, entry.rating)
    } catch (error) {
      console.error('[RatingBatch] Video-Rating fehlgeschlagen:', error)
      return {ok: false, reason: 'error'}
    }
  }

  /**
   * Schreibt die fehlenden Ratings nacheinander; Fehler brechen den Lauf
   * nicht ab. `onProgress` bekommt den aktuellen Stand für das Overlay.
   */
  async function runBatch(kind, entries, onProgress, options = {}) {
    const list = Array.isArray(entries) ? entries : []
    const isCancelled = typeof options.isCancelled === 'function'
      ? options.isCancelled
      : null
    const stats = {
      total: list.length,
      done: 0,
      written: 0,
      skipped: 0,
      failed: 0,
      cancelled: false
    }

    for (const entry of list) {
      if (isCancelled?.()) {
        stats.cancelled = true
        break
      }

      let result

      try {
        result = kind === 'audio'
          ? await writeAudioEntry(entry)
          : await writeVideoEntry(entry)
      } catch (error) {
        console.error('[RatingBatch] Schreiben fehlgeschlagen:', error)
        result = {ok: false, reason: 'error'}
      }

      if (result?.ok) {
        stats.written += 1
      } else if (SKIPPED_REASONS.has(result?.reason)) {
        stats.skipped += 1
      } else {
        stats.failed += 1
      }

      stats.done += 1

      if (typeof onProgress === 'function') {
        onProgress({...stats, name: entry.name})
      }
    }

    return stats
  }

  return {
    analyzeTargets,
    runBatch
  }
}
