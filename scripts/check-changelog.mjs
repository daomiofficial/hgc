/**
 * -------------------------------------------------------------------------
 * Changelog-Check (pre-commit)
 *
 * Verhindert Commits mit Code-/Feature-Änderungen, bei denen CHANGELOG.md
 * nicht mit angepasst wurde. Reine Doku-/Tooling-Commits sind ausgenommen.
 *
 * Installation (einmalig pro Clone):
 *   git config core.hooksPath .githooks
 *
 * Notausgang: `git commit --no-verify`
 * -------------------------------------------------------------------------
 */

import {execSync} from 'node:child_process'

const DOC_ONLY = [
  /^CHANGELOG\.md$/,
  /^AI-README\.md$/,
  /^SECURITY\.md$/,
  /^TODO\.md$/,
  /^README\.md$/,
  /^USER-MAP\.md$/,
  /^AI-SYSTEM-MAP\.md$/,
  /^AGENTS\.md$/,
  /^\.githooks\//,
  /^scripts\//
]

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

const relevant = staged.filter(file => !DOC_ONLY.some(rule => rule.test(file)))

if (relevant.length === 0) {
  process.exit(0)
}

if (staged.includes('CHANGELOG.md')) {
  process.exit(0)
}

console.error('')
console.error('  ✖ Commit abgebrochen: CHANGELOG.md fehlt.')
console.error('')
console.error('  Betroffene Dateien ohne Changelog-Eintrag:')
relevant.slice(0, 8).forEach(file => console.error(`    - ${file}`))
if (relevant.length > 8) {
  console.error(`    … und ${relevant.length - 8} weitere`)
}
console.error('')
console.error('  Trage eine kurze Zeile unter „Unreleased" ein (Hinzugefügt/Geändert/Behoben/Entfernt).')
console.error('  Nur Doku- oder Tooling-Commits: git commit --no-verify')
console.error('')

process.exit(1)
