import {computed} from 'vue'

import {useStoreConfig} from '@/stores/storeConfig'
import {
  getMusicArtist,
  getMusicThirdLine,
  getMusicTitle,
  normalizeMusicArtistSource,
  normalizeMusicThirdLineSource,
  normalizeMusicTitleSource
} from '@/utils/musicUtils'

/**
 * Liefert die gewählten Quellen für Titel/Interpret und Formatter.
 * Die Einstellungen liegen gerätespezifisch in `hgc-config`.
 */
export function useMusicDisplay() {
  const storeConfig = useStoreConfig()

  const titleSource = computed({
    get: () => normalizeMusicTitleSource(
      storeConfig.settings.musicTitleSource
    ),
    set: source => {
      storeConfig.settings.musicTitleSource =
        normalizeMusicTitleSource(source)
    }
  })

  const artistSource = computed({
    get: () => normalizeMusicArtistSource(
      storeConfig.settings.musicArtistSource
    ),
    set: source => {
      storeConfig.settings.musicArtistSource =
        normalizeMusicArtistSource(source)
    }
  })

  const thirdLineSource = computed({
    get: () => normalizeMusicThirdLineSource(
      storeConfig.settings.musicThirdLineSource
    ),
    set: source => {
      storeConfig.settings.musicThirdLineSource =
        normalizeMusicThirdLineSource(source)
    }
  })

  const fileNameWithExtension = computed({
    get: () => storeConfig.settings.musicFileNameWithExtension === true,
    set: value => {
      storeConfig.settings.musicFileNameWithExtension = Boolean(value)
    }
  })

  const titleUsesFileName = computed(() => (
    titleSource.value !== 'title'
  ))

  const artistHidden = computed(() => (
    artistSource.value === 'none'
  ))

  function setTitleSource(source) {
    storeConfig.settings.musicTitleSource =
      normalizeMusicTitleSource(source)
  }

  function setArtistSource(source) {
    storeConfig.settings.musicArtistSource =
      normalizeMusicArtistSource(source)
  }

  function trackTitle(track) {
    return getMusicTitle(track, titleSource.value, fileNameWithExtension.value)
  }

  function trackArtist(track) {
    return getMusicArtist(track, artistSource.value)
  }

  function trackMetaLine(track) {
    const album = String(track?.album ?? '').trim()

    if (artistHidden.value) {
      return album
    }

    const artist = trackArtist(track)
    const title = trackTitle(track)
    const showArtist = artist && artist !== title
    const parts = [
      showArtist ? artist : '',
      album
    ].filter(Boolean)

    if (parts.length > 0) {
      return parts.join(' · ')
    }

    // Kein „-“ im Dateinamen und identische Teile: nicht den Titel
    // als Interpret wiederholen.
    if (artist && artist === title) {
      return ''
    }

    return track?.path || ''
  }

  function trackThirdLine(track) {
    return getMusicThirdLine(
      track,
      thirdLineSource.value,
      fileNameWithExtension.value
    )
  }

  return {
    titleSource,
    artistSource,
    thirdLineSource,
    fileNameWithExtension,
    titleUsesFileName,
    artistHidden,
    setTitleSource,
    setArtistSource,
    trackTitle,
    trackArtist,
    trackMetaLine,
    trackThirdLine
  }
}
