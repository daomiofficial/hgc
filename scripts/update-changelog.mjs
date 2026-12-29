/**
 * -------------------------------------------------------------------------
 * Changelog aus der Git-Historie erzeugen
 *
 * CHANGELOG.md enthält die letzten 15 Commits, CHANGELOG-ARCHIVE.md alle
 * älteren – jeweils mit Commit-Hash, Datum, Commit-Nachricht und optionaler
 * Kurz-Erklärung in speziellen Markern (für die Ausklapp-Box im Frontend).
 *
 * Erklärungen werden beim Neuaufbau über den Commit-Hash aus den bisherigen
 * Dateien übernommen. Aufruf: automatisch vor dev/build oder manuell:
 *   node scripts/update-changelog.mjs
 * -------------------------------------------------------------------------
 */

import {execFileSync} from 'node:child_process'
import {existsSync, readFileSync, writeFileSync} from 'node:fs'
import {dirname, resolve} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '..')
const changelogPath = resolve(root, 'CHANGELOG.md')
const archivePath = resolve(root, 'CHANGELOG-ARCHIVE.md')
const RECENT_COMMIT_LIMIT = 15

const COMMIT_MARKER = /^<!--\s*hgc-commit:([0-9a-f]{7,40})\s*-->$/
const EXPLAIN_START = '<!-- hgc-explain:start -->'
const EXPLAIN_END = '<!-- hgc-explain:end -->'

export function extractExplanations(text) {
  const explanations = new Map()
  const lines = String(text ?? '').split(/\r?\n/)
  let hash = ''
  let inExplain = false
  let buffer = []

  for (const line of lines) {
    const trimmed = line.trim()
    const marker = COMMIT_MARKER.exec(trimmed)

    if (marker) {
      hash = marker[1]
      inExplain = false
      buffer = []
      continue
    }

    if (trimmed === EXPLAIN_START) {
      inExplain = true
      buffer = []
      continue
    }

    if (trimmed === EXPLAIN_END) {
      if (hash) {
        const explanation = buffer.join('\n').trim()

        if (explanation) {
          explanations.set(hash, explanation)
        }
      }

      inExplain = false
      buffer = []
      continue
    }

    if (inExplain) {
      buffer.push(line)
    }
  }

  return explanations
}

function readGitCommits() {
  const raw = execFileSync(
    'git',
    [
      'log',
      '--format=%H%x1f%h%x1f%ad%x1f%s',
      '--date=format:%d.%m.%Y'
    ],
    {cwd: root, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024}
  )

  return raw
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => {
      const [hash, short, date, message] = line.split('\x1f')

      return {
        hash: hash?.trim() ?? '',
        short: short?.trim() ?? hash?.slice(0, 7) ?? '',
        date: date?.trim() ?? '',
        message: message?.trim() ?? ''
      }
    })
    .filter(commit => commit.hash && commit.message)
}

function renderCommitBlock(commit, explanation) {
  const lines = [
    `<!-- hgc-commit:${commit.hash} -->`,
    `### ${commit.version} · ${commit.date}`,
    commit.message
  ]

  if (explanation) {
    lines.push('', EXPLAIN_START, explanation, EXPLAIN_END)
  }

  return lines.join('\n')
}

function renderList(title, commits, explanations) {
  const blocks = commits.map(commit =>
    renderCommitBlock(commit, explanations.get(commit.hash) ?? '')
  )

  return blocks.length ? `${title}\n\n${blocks.join('\n\n')}\n` : `${title}\n`
}

function writeIfChanged(path, content) {
  const previous = existsSync(path) ? readFileSync(path, 'utf8') : ''

  if (previous !== content) {
    writeFileSync(path, content, 'utf8')
  }
}

function readPackageVersionsByCommit() {
  const versions = new Map()
  let hashes = []

  try {
    hashes = execFileSync(
      'git',
      ['log', '--format=%H', '--', 'frontend/package.json'],
      {cwd: root, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024}
    ).split(/\r?\n/).map(line => line.trim()).filter(Boolean)
  } catch {
    return versions
  }

  for (const hash of hashes) {
    try {
      const pkg = JSON.parse(execFileSync(
        'git',
        ['show', `${hash}:frontend/package.json`],
        {cwd: root, encoding: 'utf8', maxBuffer: 1024 * 1024}
      ))

      if (pkg?.version) {
        versions.set(hash, String(pkg.version))
      }
    } catch {
      // Einzelner Commit ohne lesbare package.json ignorieren.
    }
  }

  return versions
}

function main() {
  const explanations = new Map()

  for (const file of [changelogPath, archivePath]) {
    if (existsSync(file)) {
      for (const [hash, explanation] of extractExplanations(readFileSync(file, 'utf8'))) {
        explanations.set(hash, explanation)
      }
    }
  }

  let commits

  try {
    commits = readGitCommits()
  } catch (error) {
    console.warn(`[changelog] Git-Historie nicht lesbar: ${error.message}`)
    return
  }

  let currentVersion = '0.0.0'
  let totalCommits = commits.length

  try {
    const pkg = JSON.parse(readFileSync(resolve(root, 'frontend/package.json'), 'utf8'))
    currentVersion = String(pkg?.version || currentVersion)
    totalCommits = Number(execFileSync(
      'git',
      ['rev-list', '--count', 'HEAD'],
      {cwd: root, encoding: 'utf8'}
    ).trim()) || commits.length
  } catch {
    // Fallback: Version 0.0.0 + Commit-Index als Build-Nummer.
  }

  const packageVersions = readPackageVersionsByCommit()
  let runningVersion = currentVersion
  const versionedCommits = commits.map((commit, index) => {
    if (packageVersions.has(commit.hash)) {
      runningVersion = packageVersions.get(commit.hash)
    }

    return {
      ...commit,
      version: `V${runningVersion}.${Math.max(1, totalCommits - index)}`
    }
  })

  const recent = versionedCommits.slice(0, RECENT_COMMIT_LIMIT)
  const older = versionedCommits.slice(RECENT_COMMIT_LIMIT)

  const changelog = [
    '# Changelog',
    '',
    'Die letzten 15 Commits – jeweils mit Commit-Nachricht und optionaler Kurz-Erklärung (im Frontend aufklappbar).',
    '',
    renderList('## Letzte 15 Commits', recent, explanations)
  ].join('\n')

  const archive = [
    '# Changelog-Archiv',
    '',
    'Ältere Commits außerhalb der letzten 15 – gleiche Struktur wie `CHANGELOG.md`.',
    '',
    renderList('## Ältere Commits', older, explanations)
  ].join('\n')

  writeIfChanged(changelogPath, changelog)
  writeIfChanged(archivePath, archive)

  console.log(
    `[changelog] ${recent.length} aktuelle + ${older.length} archivierte Commits`
  )
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main()
}
