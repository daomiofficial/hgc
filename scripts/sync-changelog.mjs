/**
 * -------------------------------------------------------------------------
 * Changelog in das Frontend spiegeln
 *
 * `CHANGELOG.md` und `CHANGELOG-ARCHIVE.md` liegen im Repo-Root, also
 * außerhalb des Vite-Roots. Statt mit `server.fs.allow` zu tricksen, werden
 * die Dateien vor dev/build hierher kopiert und im Frontend per `?raw`
 * importiert.
 *
 * Aufruf: automatisch über `predev` / `prebuild` in `frontend/package.json`
 * (oder manuell: `node scripts/sync-changelog.mjs`).
 * -------------------------------------------------------------------------
 */

import {readFileSync, writeFileSync} from 'node:fs'
import {dirname, resolve} from 'node:path'
import {fileURLToPath} from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const targets = [
  ['CHANGELOG.md', 'changelog.md'],
  ['CHANGELOG-ARCHIVE.md', 'changelog-archive.md']
]

for (const [sourceName, targetName] of targets) {
  const source = resolve(here, '..', sourceName)
  const target = resolve(here, '..', 'frontend', 'src', 'data', targetName)

  try {
    writeFileSync(target, readFileSync(source, 'utf8'), 'utf8')
    console.log(`[changelog] ${sourceName} → frontend/src/data/${targetName}`)
  } catch (error) {
    // Kein harter Fehler: die App zeigt dann den eingebauten Fallback-Text.
    console.warn(`[changelog] Sync ${sourceName} fehlgeschlagen:`, error.message)
  }
}
