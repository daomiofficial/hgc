import {boot} from 'quasar/wrappers'
import {ensureOnlineLibraryMigration} from '@/services/sources/onlineLibraryMigration'

/*
 * Vor dem Mounten: alte Online-Bestände (hgc-music.onlineTracks/
 * onlinePlaylists und hgc-video-library-YouTube-Einträge) idempotent nach
 * hgc-sources übernehmen. Die Stores lesen danach nur noch Quellen.
 */
export default boot(async () => {
  await ensureOnlineLibraryMigration()
})
