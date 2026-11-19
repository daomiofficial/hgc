/**
 * -------------------------------------------------------------------------
 * Skilltree-Identität
 *
 * Eindeutige IDs und Anzeigenamen für Skilltrees. Ausgelagert, damit
 * Anlegen, Import und der Manager dieselbe Regel nutzen.
 * -------------------------------------------------------------------------
 */

/**
 * Erzeugt aus einem Titel eine freie, gut lesbare ID.
 *
 * @param {string} title
 * @param {Iterable<string>} existingIds
 * @returns {string}
 */
export function createSkillTreeId(title, existingIds = []) {
  const known = new Set(existingIds)
  const base = String(title ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'skilltree'

  let id = base
  let suffix = 2

  while (known.has(id)) {
    id = `${base}-${suffix}`
    suffix++
  }

  return id
}

/**
 * Eindeutiger Anzeigename: Zwei Trees mit gleichem Titel wären im Select
 * und im Menü nicht unterscheidbar.
 *
 * @param {string} baseTitle
 * @param {Iterable<string>} existingTitles
 * @param {string} [suffix]
 * @returns {string}
 */
export function createUniqueSkillTreeTitle(
  baseTitle,
  existingTitles = [],
  suffix = ''
) {
  const titles = new Set(existingTitles)
  const base = suffix ? `${baseTitle} ${suffix}` : baseTitle

  if (!titles.has(base)) {
    return base
  }

  let index = 2
  let candidate = `${base} (${index})`

  while (titles.has(candidate)) {
    index++
    candidate = `${base} (${index})`
  }

  return candidate
}
