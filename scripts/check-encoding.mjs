#!/usr/bin/env node
/**
 * -------------------------------------------------------------------------
 * Encoding-Check
 *
 * Findet Dateien, die kein gültiges UTF-8 sind oder doppelt kodierten
 * UTF-8-Text enthalten (Mojibake): wurde als UTF-8 gespeichert, obwohl
 * der Inhalt vorher als Windows-1252 gelesen wurde. Typische Spuren sind
 * Umlaute mit vorgestelltem C3-Zeichen und Gedankenstriche/Emoji als
 * Drei-Zeichen-Folgen.
 *
 * Hintergrund: Ein Editor (IntelliJ/Windows) hat eine Datei mit falschem
 * Zeichensatz gespeichert; der Build läuft weiter, aber die Oberfläche
 * zeigt Kauderwelsch (Umlaute und Emoji erscheinen als Zeichenfolgen).
 *
 * Nutzung:
 *   node scripts/check-encoding.mjs           # Repo-Root automatisch
 *   node scripts/check-encoding.mjs --root .  # anderes Wurzelverzeichnis
 *
 * Läuft im Pre-commit-Hook und im `prebuild` (auch auf Cloudflare).
 * Notausgang: `git commit --no-verify`
 * -------------------------------------------------------------------------
 */

import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath} from 'node:url'

const HERE = path.dirname(fileURLToPath(import.meta.url))
const argv = process.argv.slice(2)
const rootArg = argv.indexOf('--root')
const root = rootArg >= 0 && argv[rootArg + 1]
  ? path.resolve(argv[rootArg + 1])
  : path.resolve(HERE, '..')

const skipDirs = new Set(['node_modules', 'dist', '.git', '.idea', '.quasar'])
const textFile = /\.(vue|js|mjs|cjs|ts|json|scss|css|md|html|txt|yml|yaml|sh)$/i
const specialFiles = /(^|[\\/])(pre-commit|pre-push|commit-msg)$/i

// Nur echte Mojibake-Sequenzen, damit normale Umlaute (ä, ö, ü) und
// Sonderzeichen (×, ✨) nicht fälschlich gemeldet werden.
const mojibake = [
  /\u00C3[\u0080-\u00BF]/,
  /\u00C2[\u0080-\u00BF]/,
  /\u00E2\u20AC[\u0080-\u00BF\u2013-\u203A]/,
  /\u00E2[\u0153\u02DC\u2122]/,
  /\u00EF\u00BF\u00BD/,
  /\uFFFD/
]

const hits = []

function walk (dir, depth = 0) {
  if (depth > 10) return
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      if (skipDirs.has(entry.name)) continue
      walk(full, depth + 1)
      continue
    }
    if (!textFile.test(entry.name) && !specialFiles.test(full)) continue
    if (entry.name === 'package-lock.json') continue

    const buffer = fs.readFileSync(full)
    let text

    try {
      text = new TextDecoder('utf-8', {fatal: true}).decode(buffer)
    } catch {
      hits.push({
        file: path.relative(root, full).split(path.sep).join('/'),
        line: 0,
        text: 'Datei ist kein gültiges UTF-8 (z. B. als Windows-1252/UTF-16 gespeichert)'
      })
      continue
    }

    const lines = text.split(/\r?\n/)
    lines.forEach((line, index) => {
      if (mojibake.some(pattern => pattern.test(line))) {
        hits.push({
          file: path.relative(root, full).split(path.sep).join('/'),
          line: index + 1,
          text: line.trim().slice(0, 120)
        })
      }
    })
  }
}

walk(root)

if (hits.length === 0) {
  console.log('  ✔ Encoding-Check: alle Dateien sind gültiges UTF-8 ohne Mojibake.')
  process.exit(0)
}

console.error(`\n  ✖ Encoding-Check: ${hits.length} Problem(e) mit Zeichensatz/Mojibake:\n`)
for (const hit of hits.slice(0, 40)) {
  console.error(`    ${hit.file}${hit.line ? `:${hit.line}` : ''}`)
  console.error(`      ${hit.text}`)
}
if (hits.length > 40) console.error(`    … und ${hits.length - 40} weitere`)
console.error('')
console.error('  Datei in UTF-8 neu speichern und die betroffenen Zeichen manuell')
console.error('  korrigieren (kein Zeilenende-Problem, sondern der Zeichensatz).')
console.error('')
process.exit(1)
