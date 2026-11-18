/**
 * -------------------------------------------------------------------------
 * Changelog in das Frontend spiegeln
 *
 * `CHANGELOG.md` liegt im Repo-Root, also außerhalb des Vite-Roots. Statt
 * mit `server.fs.allow` zu tricksen, wird die Datei vor dev/build hierher
 * kopiert und im Frontend per `?raw` importiert.
 *
 * Aufruf: automatisch über `predev` / `prebuild` in `frontend/package.json`
 * (oder manuell: `node scripts/sync-changelog.mjs`).
 * -------------------------------------------------------------------------
 */

import {readFileSync, writeFileSync} from 'node:fs'
import {dirname, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const source = resolve(here, '..', 'CHANGELOG.md')
const target = resolve(here, '..', 'frontend', 'src', 'data', 'changelog.md')

try {
  writeFileSync(target, readFileSync(source, 'utf8'), 'utf8')
  console.log('[changelog] CHANGELOG.md → frontend/src/data/changelog.md')
} catch (error) {
  // Kein harter Fehler: die App zeigt dann den eingebauten Fallback-Text.
  console.warn('[changelog] Sync fehlgeschlagen:', error.message)
}
