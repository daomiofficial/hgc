/**
 * Gemeinsame Playlist-Pflege für Wiedergabelisten-Einträge (Audio-Player-
 * Queue-Menü und Music-Page-Zeilenmenü): lokale Track-Erkennung, Hinzufügen
 * zu bestehenden manuellen Playlists (zuletzt gepflegte oben), neue Playlist
 * per Prompt und das Bibliotheks-Ziel („In Bibliothek öffnen“).
 */

import {computed} from 'vue'
import {Notify, useQuasar} from 'quasar'
import {useI18n} from 'vue-i18n'

import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'

const MUSIC_LIBRARY_PATH = '/music-library'

export function useMusicPlaylistActions() {
  const $q = useQuasar()
  const {t} = useI18n()
  const musicStore = useStoreMusicLibrary()

  const localTracksById = computed(() => new Map(
    musicStore.tracks.map(track => [track.id, track])
  ))

  const localTracksByPath = computed(() => new Map(
    musicStore.tracks
      .filter(track => track?.path)
      .map(track => [track.path, track])
  ))

  const recentPlaylists = computed(
    () => musicStore.manualPlaylistsRecent || musicStore.manualPlaylists
  )

  function localTrack(track) {
    if (!track) {
      return null
    }

    return (track.id && localTracksById.value.get(track.id)) ||
      (track.path && localTracksByPath.value.get(track.path)) ||
      null
  }

  function playlistContainsTrack(playlist, local) {
    if (!playlist || !local) {
      return false
    }

    if (playlist.type === 'manual') {
      return (playlist.trackIds || []).includes(local.id)
    }

    return musicStore.getPlaylistTracks(playlist)
      .some(track => track.id === local.id)
  }

  function findSourcePlaylist(track, {origin = '', label = ''} = {}) {
    const local = localTrack(track)

    if (!local || origin !== 'playlists' || !label) {
      return null
    }

    return (musicStore.playlists || []).find(playlist => (
      playlist.name === label &&
      playlistContainsTrack(playlist, local)
    )) || null
  }

  function addTrackToPlaylist(track, playlist) {
    const local = localTrack(track)

    if (!local || !playlist) {
      return false
    }

    musicStore.addTracksToPlaylist(playlist.id, [local.id])
    Notify.create({
      type: 'positive',
      message: t('musicLibrary.addedToPlaylist', {name: playlist.name})
    })

    return true
  }

  function addTrackToNewPlaylist(track) {
    const local = localTrack(track)

    if (!local) {
      return
    }

    $q.dialog({
      title: t('musicLibrary.newPlaylistPrompt'),
      prompt: {
        model: '',
        type: 'text'
      },
      cancel: true,
      persistent: true,
      ok: {
        label: t('global.label.ok'),
        color: 'primary',
        flat: true
      }
    }).onOk(name => {
      const trimmed = String(name || '').trim()

      if (!trimmed) {
        return
      }

      const playlist = musicStore.createPlaylist({
        name: trimmed,
        type: 'manual',
        trackIds: [local.id]
      })

      Notify.create({
        type: 'positive',
        message: t('musicLibrary.addedToPlaylist', {name: playlist.name})
      })
    })
  }

  function libraryLocationForTrack(track, {origin = '', label = ''} = {}) {
    const local = localTrack(track)
    const playlist = findSourcePlaylist(track, {origin, label})
    const rawId = track?.id || track?.sourceId || track?.youtubeId
    const refId = local?.id || (
      String(rawId || '').startsWith('file:') ? '' : rawId
    )

    if (playlist) {
      return {
        path: MUSIC_LIBRARY_PATH,
        query: {tab: 'playlists', playlist: playlist.id}
      }
    }

    if (refId) {
      return {
        path: MUSIC_LIBRARY_PATH,
        query: {tab: 'tracks', track: refId}
      }
    }

    return MUSIC_LIBRARY_PATH
  }

  return {
    recentPlaylists,
    localTrack,
    addTrackToPlaylist,
    addTrackToNewPlaylist,
    libraryLocationForTrack
  }
}
