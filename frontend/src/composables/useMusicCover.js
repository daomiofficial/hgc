import {onUnmounted, ref, watch} from 'vue'
import {useMusicPlayer} from '@/composables/useMusicPlayer'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {fileSystemService} from '@/services/files/fileSystemService'

/*
 * Cover-Reihenfolge:
 * 1. eingebettetes Cover aus den Tags der Audiodatei (ID3/FLAC/MP4/Vorbis)
 * 2. Cover-Datei im Track-Ordner (cover.jpg, folder.jpg, …)
 * 3. kein Bild → MusicCover zeigt das Musik-Symbol
 */
export function useMusicCover() {
  const {currentTrack} = useMusicPlayer()
  const store = useStoreMusicLibrary()

  const coverUrl = ref('')

  let objectUrl = ''
  let requestId = 0

  function revoke() {
    if (!objectUrl) {
      return
    }

    URL.revokeObjectURL(objectUrl)
    objectUrl = ''
  }

  async function resolveTrackFile(track) {
    if (track.file) {
      return track.file
    }

    const fileHandle = await store.getFileHandleForTrack(track)

    if (!fileHandle) {
      return null
    }

    try {
      return await fileSystemService.readFile(fileHandle)
    } catch (loadError) {
      console.error('Musikdatei konnte nicht gelesen werden:', loadError)
      return null
    }
  }

  async function readEmbeddedCover(file) {
    try {
      // Lazy: der Metadata-Parser landet in einem eigenen Chunk und wird
      // erst geladen, wenn wirklich ein Cover gesucht wird.
      const {parseBlob} = await import('music-metadata')
      const metadata = await parseBlob(file, {duration: false})
      const picture = metadata.common.picture?.[0]

      if (!picture?.data?.length) {
        return null
      }

      return new Blob([picture.data], {
        type: picture.format || 'image/jpeg'
      })
    } catch (error) {
      console.warn('Eingebettetes Cover konnte nicht gelesen werden:', error)
      return null
    }
  }

  function applyCover(blob) {
    objectUrl = URL.createObjectURL(blob)
    coverUrl.value = objectUrl
  }

  async function resolveCover(track) {
    revoke()
    coverUrl.value = ''

    if (!track) {
      return
    }

    const request = ++requestId

    try {
      const file = await resolveTrackFile(track)

      if (request !== requestId) {
        return
      }

      if (file) {
        const embeddedCover = await readEmbeddedCover(file)

        if (request !== requestId) {
          return
        }

        if (embeddedCover) {
          applyCover(embeddedCover)
          return
        }
      }

      // Einzeldatei aus dem Picker liegt nicht zwingend im verbundenen
      // Musikordner – dort kein Ordner-Cover raten.
      if (!track.file) {
        const folderCover = await store.getCoverFile(track)

        if (request !== requestId) {
          return
        }

        if (folderCover) {
          applyCover(folderCover)
        }
      }
    } catch (error) {
      console.error('Cover konnte nicht aufgelöst werden:', error)
    }
  }

  watch(currentTrack, track => {
    resolveCover(track)
  }, {immediate: true})

  onUnmounted(() => {
    requestId++
    revoke()
  })

  return {
    coverUrl
  }
}
