/**
 * Resolver für den "@/"-Alias (siehe alias-loader.mjs).
 *
 * Auflösung:
 *   @/foo/bar  →  <frontend>/src/foo/bar
 *
 * "bar" darf ohne Endung angegeben werden – .js wird ergänzt, wenn
 * die Datei sonst nicht gefunden wird.
 */
import {fileURLToPath, pathToFileURL} from 'node:url'
import {dirname, resolve as resolvePath} from 'node:path'
import {existsSync} from 'node:fs'

const here = dirname(fileURLToPath(import.meta.url))
const srcRoot = resolvePath(here, '..', 'src')

export function resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const target = resolvePath(srcRoot, specifier.slice(2))
    const candidates = [target, `${target}.js`, `${target}/index.js`]
    const found = candidates.find(path => existsSync(path))

    if (found) {
      return {url: pathToFileURL(found).href, shortCircuit: true}
    }
  }

  return nextResolve(specifier, context)
}
