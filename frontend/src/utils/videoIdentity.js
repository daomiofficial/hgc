/**
 * Stabile Video-Identität für Statistik, Dedupe und Tracking.
 *
 * YouTube-Videos werden über ihre youtubeId identifiziert – die
 * Library-`id` kann sich ändern (Seed-Umstellung, Neu-Anlegen,
 * Playlist-UUID). Lokale Videos ohne youtubeId nutzen ihre UUID.
 *
 * Format: `yt:<id>` bzw. `local:<uuid>` – typisiert, damit die
 * beiden Welten nie kollidieren.
 */

import {extractYouTubeId} from '@/utils/youtube'

/**
 * @param {Object|null|undefined} video
 * @returns {string} Key oder '' wenn weder youtubeId noch id vorhanden
 */
export function getVideoKey(video) {
  const rawYoutubeId = String(video?.youtubeId ?? '').trim()
  const youtubeId = extractYouTubeId(rawYoutubeId) || rawYoutubeId

  if (youtubeId) {
    return `yt:${youtubeId.toLowerCase()}`
  }

  const id = String(video?.id ?? '').trim()

  return id ? `local:${id}` : ''
}
