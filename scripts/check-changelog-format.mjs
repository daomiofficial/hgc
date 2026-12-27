/**
 * -------------------------------------------------------------------------
 * Changelog-Format-Check
 *
 * Prüft die Commit-Liste in CHANGELOG.md (und optional im Archiv):
 * - max. 15 Commit-Blöcke in CHANGELOG.md
 * - Marker `<!-- hgc-commit:<hash> -->`, Überschrift `### <short> · DD.MM.YYYY`
 * - nicht-leere Commit-Nachricht
 * - optionale Erklärung zwischen `hgc-explain:start`/`end`, max. 5 Zeilen
 *
 * Aufruf: `node scripts/check-changelog-format.mjs`
 * -------------------------------------------------------------------------
 */

import {existsSync, readFileSync} from 'node:fs'
import {dirname, resolve} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const CHANGELOG_PATH = resolve(here, '..', 'CHANGELOG.md')
const ARCHIVE_PATH = resolve(here, '..', 'CHANGELOG-ARCHIVE.md')

export const CHANGELOG_MAX_COMMITS = 15
export const CHANGELOG_MAX_EXPLAIN_LINES = 5

const COMMIT_MARKER = /^<!--\s*hgc-commit:([0-9a-f]{7,40})\s*-->$/
const HEADING_PATTERN = /^### ([0-9a-f]{7,40}) · (\d{2}\.\d{2}\.\d{4})$/
const EXPLAIN_START = '<!-- hgc-explain:start -->'
const EXPLAIN_END = '<!-- hgc-explain:end -->'

export function validateChangelogText(text, options = {}) {
  const maxCommits = Number.isFinite(Number(options.maxCommits))
    ? Number(options.maxCommits)
    : CHANGELOG_MAX_COMMITS
  const errors = []
  const lines = String(text ?? '').split(/\r?\n/)
  const seenHashes = new Set()
  let current = null
  let commitCount = 0

  const finishBlock = () => {
    if (!current) {
      return
    }

    if (current.expectHeading) {
      errors.push(
        `Zeile ${current.line}: Überschrift ### <short> · DD.MM.YYYY fehlt.`
      )
    }

    if (current.inExplain) {
      errors.push(
        `Zeile ${current.line}: Erklärung ohne <!-- hgc-explain:end -->.`
      )
    }

    if (!current.hasMessage) {
      errors.push(
        `Zeile ${current.line}: Commit-Nachricht fehlt.`
      )
    }

    if (current.explainClosed) {
      const count = current.explainLines

      if (count < 1) {
        errors.push(
          `Zeile ${current.line}: leere Erklärung (mindestens 1 Zeile).`
        )
      }

      if (count > CHANGELOG_MAX_EXPLAIN_LINES) {
        errors.push(
          `Zeile ${current.line}: Erklärung hat ${count} Zeilen ` +
          `(max. ${CHANGELOG_MAX_EXPLAIN_LINES}).`
        )
      }
    }
  }

  lines.forEach((rawLine, index) => {
    const lineNumber = index + 1
    const trimmed = rawLine.trim()

    if (trimmed.startsWith('<!-- hgc-commit:')) {
      finishBlock()

      const marker = COMMIT_MARKER.exec(trimmed)

      if (!marker) {
        errors.push(
          `Zeile ${lineNumber}: ungültiger Commit-Marker ` +
          '(<!-- hgc-commit:<hash> -->).'
        )
        current = null
        return
      }

      const hash = marker[1]

      if (seenHashes.has(hash)) {
        errors.push(`Zeile ${lineNumber}: doppelter Commit ${hash.slice(0, 7)}.`)
      }

      seenHashes.add(hash)
      commitCount++

      if (maxCommits > 0 && commitCount > maxCommits) {
        errors.push(
          `Zeile ${lineNumber}: mehr als ${maxCommits} Commits im Changelog ` +
          '(älteste ins Archiv verschieben).'
        )
      }

      current = {
        line: lineNumber,
        hash,
        expectHeading: true,
        hasMessage: false,
        inExplain: false,
        explainClosed: false,
        explainLines: 0
      }
      return
    }

    if (!current) {
      return
    }

    if (current.inExplain) {
      if (trimmed === EXPLAIN_END) {
        current.inExplain = false
        current.explainClosed = true
        return
      }

      if (trimmed) {
        current.explainLines++
      }

      return
    }

    if (trimmed === EXPLAIN_START) {
      current.inExplain = true
      return
    }

    if (trimmed === EXPLAIN_END) {
      errors.push(`Zeile ${lineNumber}: unerwartetes <!-- hgc-explain:end -->.`)
      return
    }

    if (current.expectHeading) {
      const heading = HEADING_PATTERN.exec(trimmed)

      if (!heading) {
        errors.push(
          `Zeile ${lineNumber}: Überschrift ### <short> · DD.MM.YYYY erwartet.`
        )
        return
      }

      if (!current.hash.startsWith(heading[1])) {
        errors.push(
          `Zeile ${lineNumber}: Kurz-Hash ${heading[1]} passt nicht zum Marker.`
        )
      }

      current.expectHeading = false
      return
    }

    if (trimmed.startsWith('## ')) {
      finishBlock()
      current = null
      return
    }

    if (trimmed) {
      current.hasMessage = true
    }
  })

  finishBlock()

  return errors
}

export function validateChangelogFile(path = CHANGELOG_PATH, options = {}) {
  let text = ''

  try {
    text = readFileSync(path, 'utf8')
  } catch (error) {
    return [`${path} konnte nicht gelesen werden: ${error.message}`]
  }

  return validateChangelogText(text, options)
}

function runCli() {
  const errors = [
    ...validateChangelogFile(CHANGELOG_PATH, {
      maxCommits: CHANGELOG_MAX_COMMITS
    })
  ]

  if (existsSync(ARCHIVE_PATH)) {
    errors.push(
      ...validateChangelogFile(ARCHIVE_PATH, {maxCommits: 0})
        .map(error => `Archiv: ${error}`)
    )
  }

  if (errors.length === 0) {
    console.log('CHANGELOG OK')
    return
  }

  console.error('')
  console.error('  ✖ CHANGELOG entspricht nicht dem Format:')
  console.error('')

  errors.slice(0, 20).forEach(error => {
    console.error(`    - ${error}`)
  })

  if (errors.length > 20) {
    console.error(`    … und ${errors.length - 20} weitere`)
  }

  console.error('')
  console.error(
    '  Regeln: max. 15 Commit-Blöcke in CHANGELOG.md, Erklärung max. 5 Zeilen ' +
    '(update-changelog.mjs pflegt die Liste).'
  )
  console.error('')

  process.exit(1)
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  runCli()
}
