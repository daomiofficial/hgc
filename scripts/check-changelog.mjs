/**
 * -------------------------------------------------------------------------
 * Changelog-Check (pre-commit)
 *
 * Prüft das Format der Commit-Liste, wenn CHANGELOG.md gestaged ist.
 * Die Liste selbst entsteht aus den Commit-Nachrichten
 * (scripts/update-changelog.mjs) – ein manueller Eintrag pro Commit ist
 * daher nicht mehr nötig.
 *
 * Installation (einmalig pro Clone):
 *   git config core.hooksPath .githooks
 * -------------------------------------------------------------------------
 */

import {execSync} from 'node:child_process'

import {
  CHANGELOG_MAX_COMMITS,
  validateChangelogFile
} from './check-changelog-format.mjs'

function git (command, options = {}) {
  return execSync(`git ${command}`, {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
    ...options
  }).trim()
}

// Merge-Commits entstehen automatisch – dort nichts erzwingen.
try {
  git('rev-parse --verify MERGE_HEAD')
  process.exit(0)
} catch {
  // kein Merge
}

const staged = git('diff --cached --name-only --diff-filter=ACMR')
  .split('\n')
  .map(line => line.trim())
  .filter(Boolean)

if (!staged.includes('CHANGELOG.md')) {
  process.exit(0)
}

const errors = validateChangelogFile(undefined, {
  maxCommits: CHANGELOG_MAX_COMMITS
})

if (errors.length === 0) {
  process.exit(0)
}

console.error('')
console.error('  ✖ Commit abgebrochen: CHANGELOG.md entspricht nicht dem Format.')
console.error('')
errors.slice(0, 20).forEach(error => console.error(`    - ${error}`))
if (errors.length > 20) {
  console.error(`    … und ${errors.length - 20} weitere`)
}
console.error('')
console.error(
  '  Regeln: max. 15 Commit-Blöcke in CHANGELOG.md, Erklärung max. 5 Zeilen ' +
  '(scripts/update-changelog.mjs pflegt die Liste).'
)
console.error('')

process.exit(1)
