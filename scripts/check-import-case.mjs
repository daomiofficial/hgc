#!/usr/bin/env node
/**
 * -------------------------------------------------------------------------
 * Import-Case-Check
 *
 * Prüft alle `@/…`-Imports gegen den echten Git-Baum und das Dateisystem.
 * Hintergrund: Windows ist case-insensitiv, Linux (Cloudflare) nicht. Ein
 * Import auf `@/data/rlg/x` läuft lokal, bricht aber im Build, wenn der
 * Ordner `@/data/RLG` heißt.
 *
 * Geprüft wird:
 *   1. Schreibweise gegen den Git-Baum (case-sensitiv)  → Fehler
 *   2. Schreibweise gegen das Dateisystem               → Fehler
 *   3. Ziel existiert, ist aber nicht getrackt          → Warnung (CI-Bruch)
 *
 * Nutzung:
 *   node scripts/check-import-case.mjs           # Repo-Root automatisch
 *   node scripts/check-import-case.mjs --strict  # Warnungen als Fehler
 *   node scripts/check-import-case.mjs --root .  # anderes Wurzelverzeichnis
 *
 * Läuft im Pre-commit-Hook und im `prebuild` (auch auf Cloudflare).
 * Notausgang: `git commit --no-verify`
 * -------------------------------------------------------------------------
 */

import {execFileSync} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const strict = argv.includes('--strict')
const rootArg = argv.indexOf('--root')
const root = rootArg >= 0 && argv[rootArg + 1]
  ? path.resolve(argv[rootArg + 1])
  : path.resolve(HERE, '..')

const srcRoot = path.join(root, 'frontend', 'src')
if (!fs.existsSync(srcRoot)) {
  console.error(`\n  ✖ Import-Check: ${srcRoot} nicht gefunden.\n`)
  process.exit(2)
}

const toPosix = value => value.split(path.sep).join('/')

function walk (dir, out = [], extensions = null) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) walk(full, out, extensions)
    else if (!extensions || extensions.test(entry.name)) out.push(full)
  }
  return out
}

const scanFiles = walk(srcRoot, [], /\.(js|mjs|vue)$/)
const files = scanFiles
const diskSet = new Set(walk(srcRoot).map(file => toPosix(path.relative(srcRoot, file))))
const lowerDisk = new Map()
for (const file of diskSet) {
  const key = file.toLowerCase()
  if (!lowerDisk.has(key)) lowerDisk.set(key, [])
  lowerDisk.get(key).push(file)
}

let trackedSet = null
try {
  const out = execFileSync('git', ['ls-files', '--', 'frontend/src'], {
    cwd: root,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore']
  })
  trackedSet = new Set(
    out.split(/\r?\n/)
      .filter(Boolean)
      .map(file => file.replace(/^frontend\/src\//, ''))
  )
} catch {
  // Kein Git (z. B. Testfixture) → nur Dateisystem-Prüfung.
  trackedSet = null
}

const lowerTracked = new Map()
if (trackedSet) {
  for (const file of trackedSet) {
    const key = file.toLowerCase()
    if (!lowerTracked.has(key)) lowerTracked.set(key, [])
    lowerTracked.get(key).push(file)
  }
}

const specRe = /(?:from\s*|import\s*\(\s*)['"]@\/([^'"]+)['"]/g
const errors = new Map()
const warnings = new Map()

function add (map, key, real, from) {
  if (!map.has(key)) map.set(key, {real, from: []})
  map.get(key).from.push(from)
}

for (const abs of files) {
  const rel = 'src/' + toPosix(path.relative(srcRoot, abs))
  const source = fs.readFileSync(abs, 'utf8')
  let match
  while ((match = specRe.exec(source))) {
    const spec = match[1].split(/[?#]/)[0].replace(/\/{2,}/g, '/').replace(/^\/+/, '').replace(/\/$/, '')
    const base = spec
    const candidates = [
      base,
      base + '.js',
      base + '.vue',
      base + '.mjs',
      base + '.json',
      base + '/index.js',
      base + '/index.vue'
    ]

    const diskHit = candidates.find(candidate => diskSet.has(candidate))
    if (diskHit) {
      const trackedHit = trackedSet
        ? candidates.find(candidate => trackedSet.has(candidate))
        : diskHit
      if (!trackedHit) {
        add(warnings, spec, 'src/' + diskHit, rel)
      }
      continue
    }

    const trackedCase = candidates.flatMap(candidate => lowerTracked.get(candidate.toLowerCase()) ?? [])
    const diskCase = candidates.flatMap(candidate => lowerDisk.get(candidate.toLowerCase()) ?? [])
    const real = trackedCase.length ? trackedCase : diskCase
    if (real.length) {
      add(errors, spec, 'src/' + real[0], rel)
    } else {
      add(errors, spec, null, rel)
    }
  }
}

function print (map, icon, headline) {
  if (map.size === 0) return
  console.error(`\n  ${icon} ${headline}`)
  for (const [spec, entry] of map) {
    const target = entry.real ? `  →  ${entry.real}` : '  →  nicht gefunden'
    console.error(`    @/${spec}${target}`)
    for (const from of entry.from.slice(0, 4)) console.error(`      in ${from}`)
    if (entry.from.length > 4) console.error(`      … und ${entry.from.length - 4} weitere`)
  }
}

if (errors.size) {
  print(errors, '✖', 'Import-Schreibweise weicht vom Git-Baum ab (Linux/Cloudflare bricht):')
  console.error('')
  console.error('  Pfad auf die echte Schreibweise korrigieren (kein Rename ohne Auftrag).')
}
if (warnings.size) {
  print(warnings, '⚠', 'Importziel existiert, ist aber nicht im Git-Index (bricht den CI-Build):')
}
if (errors.size) console.error('')
if (warnings.size) console.error('')

if (errors.size || (strict && warnings.size)) process.exit(1)
if (!errors.size && !warnings.size) {
  console.log('  ✔ Import-Check: alle @/-Pfade passen.')
}
process.exit(0)
