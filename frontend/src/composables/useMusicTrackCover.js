/**
 * Cover eines beliebigen Musik-Tracks (nicht nur des laufenden Titels).
 *
 * Reihenfolge wie `useMusicCover`: eingebettetes Bild aus den Tags, dann
 * Cover-Datei im Ordner. Liefert eine Object-URL, die beim Wechsel/Unmount
 * wieder freigegeben wird.
 */
import {onUnmounted, ref, watch} from 'vue'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {fileSystemService} from '@/services/files/fileSystemService'

export function useMusicTrackCover(trackSource) {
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

  async function readEmbeddedCover(file) {
    try {
      const {parseBlob} = await import('music-metadata')
      const metadata = await parseBlob(file, {duration: false})
      const picture = metadata.common.picture?.[0]

      if (!picture?.data?.length) {
        return null
      }

      return new Blob([picture.data], {
        type: picture.format || 'image/jpeg'
      })
    } catch {
      return null
    }
  }

  async function resolve(track) {
    revoke()
    coverUrl.value = ''

    if (!track || track.missing) {
      return
    }

    const request = ++requestId

    try {
      const fileHandle = await store.getFileHandleForTrack(track)
      let blob = null

      if (fileHandle) {
        const file = await fileSystemService.readFile(fileHandle)
        blob = await readEmbeddedCover(file)
      }

      if (request !== requestId) {
        return
      }

      if (!blob) {
        blob = await store.getCoverFile(track)
      }

      if (request !== requestId || !blob) {
        return
      }

      objectUrl = URL.createObjectURL(blob)
      coverUrl.value = objectUrl
    } catch (error) {
      console.warn('Track-Cover konnte nicht geladen werden:', error)
    }
  }

  watch(trackSource, track => resolve(track), {immediate: true})

  onUnmounted(() => {
    requestId++
    revoke()
  })

  return {coverUrl}
}
