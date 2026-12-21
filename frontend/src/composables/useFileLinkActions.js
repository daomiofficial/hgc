/**
 * Gemeinsame Aktionen für File-Link-Assets außerhalb ihrer eigenen Bibliothek:
 * Audio im Musik-Player starten, Video im Mini-Player öffnen, Quelle/URL öffnen.
 * Der Klick auf den aktiven Tab (gleiche Bibliothek) bleibt beim jeweiligen
 * Listeneintrag, damit dessen eigene Queue/Player-Logik erhalten bleibt.
 */

import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useVideoMiniPlayer} from '@/composables/useVideoMiniPlayer'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useStoreSources} from '@/stores/sources/storeSources'
import {isLocalSource} from '@/utils/sources/sourceModel'
import {
  extractYouTubeId,
  extractYouTubeStartTime,
  normalizeYouTubeStartTime,
  withYouTubeStartTime,
  youtubeWatchUrl
} from '@/utils/youtube'

function openExternalUrl(url) {
  if (!url) {
    return false
  }

  window.open(url, '_blank', 'noopener,noreferrer')
  return true
}

function sourceToVideo(source) {
  const youtubeId = extractYouTubeId(source?.externalId) ||
    extractYouTubeId(source?.url)

  if (!youtubeId) {
    return null
  }

  const startTime = normalizeYouTubeStartTime(source?.libraryMeta?.startTime) ||
    extractYouTubeStartTime(source?.url)
  const rawUrl = source.url || youtubeWatchUrl(youtubeId, startTime)

  return {
    id: source.id,
    name: source.name || source.url || `YouTube ${youtubeId}`,
    youtubeId,
    url: withYouTubeStartTime(rawUrl, startTime),
    startTime
  }
}

export function useFileLinkActions() {
  const musicStore = useStoreMusicLibrary()
  const sourcesStore = useStoreSources()
  const {playQueue, focusPlayer} = useMusicPlayer()
  const {openMiniPlayer} = useVideoMiniPlayer()

  function playAudioAsset(asset) {
    if (!asset?.id) {
      return false
    }

    const track = musicStore.tracks.find(item => item.id === asset.id) ??
      asset

    if (!track) {
      return false
    }

    playQueue(
      [track],
      0,
      track.title || track.fileName || 'File Link',
      'tracks'
    )
    focusPlayer()
    return true
  }

  function openVideoAsset(asset) {
    if (!asset) {
      return false
    }

    return openMiniPlayer(asset, {autoplay: true})
  }

  function openSourceAsset(asset) {
    if (!asset) {
      return false
    }

    const source = sourcesStore.getSource?.(asset.id) ?? asset

    if (!source) {
      return false
    }

    sourcesStore.markSourceUsed?.(source.id)

    if (isLocalSource(source)) {
      return true
    }

    const video = sourceToVideo(source)

    if (video && openMiniPlayer(video, {autoplay: true})) {
      return true
    }

    return openExternalUrl(source.url)
  }

  /**
   * Öffnet ein aufgelöstes File-Link-Asset (`{store, ref, asset, available}`)
   * im passenden Player oder externen Ziel.
   */
  function openFileLinkAsset(entry) {
    if (!entry?.available || !entry.ref || !entry.asset) {
      return false
    }

    if (entry.store === 'audio' || entry.ref.store === 'audio') {
      return playAudioAsset(entry.asset)
    }

    if (entry.store === 'video' || entry.ref.store === 'video') {
      return openVideoAsset(entry.asset)
    }

    if (entry.store === 'source' || entry.ref.store === 'source') {
      return openSourceAsset(entry.asset)
    }

    return false
  }

  return {
    openFileLinkAsset,
    playAudioAsset,
    openVideoAsset,
    openSourceAsset
  }
}
