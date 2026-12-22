/**
 * -------------------------------------------------------------------------
 * Skilltree Title Variants
 *
 * Additive Titel-Alternativen für Nodes:
 * - `data.title` bleibt der kanonische Main-Title.
 * - `data.titleVariants` hält die übrigen Titel (Reihenfolge = Cycle-Reihenfolge).
 *
 * Regeln: trimmen, leere Titel verwerfen, case-insensitive Duplikate
 * entfernen, maximal 10 Titel je Node, je Titel max. 120 Zeichen.
 * -------------------------------------------------------------------------
 */

export const MAX_TITLE_COUNT = 10
export const TITLE_MAX_LENGTH = 120

/**
 * Normalisiert einen einzelnen Titel: trimmen und auf die Maximallänge kürzen.
 *
 * @param {*} value
 * @returns {string}
 */
export function normalizeTitleText(value) {
  return String(value ?? '')
    .trim()
    .slice(0, TITLE_MAX_LENGTH)
    .trim()
}

/**
 * Normalisiert eine Titel-Liste: leere Titel raus, Duplikate
 * (case-insensitive) raus, Limit beachten. Ist die Liste leer, greift
 * optional der Fallback (z. B. der bisherige Main-Title).
 *
 * @param {*} values
 * @param {{fallback?: string, limit?: number}} [options]
 * @returns {string[]}
 */
export function normalizeTitleList(values, options = {}) {
  const limit = Number.isFinite(Number(options.limit))
    ? Math.max(1, Math.trunc(Number(options.limit)))
    : MAX_TITLE_COUNT
  const seen = new Set()
  const result = []

  for (const raw of Array.isArray(values) ? values : []) {
    const text = normalizeTitleText(raw)

    if (!text) {
      continue
    }

    const key = text.toLowerCase()

    if (seen.has(key)) {
      continue
    }

    seen.add(key)
    result.push(text)

    if (result.length >= limit) {
      break
    }
  }

  if (result.length === 0) {
    const fallback = normalizeTitleText(options.fallback)

    if (fallback) {
      result.push(fallback)
    }
  }

  return result
}

/**
 * Titel-Liste eines Nodes: Main-Title zuerst, danach die Varianten.
 *
 * @param {Object|null|undefined} data
 * @returns {string[]}
 */
export function titleListOf(data) {
  if (!data || typeof data !== 'object') {
    return []
  }

  const variants = Array.isArray(data.titleVariants)
    ? data.titleVariants
    : []

  return normalizeTitleList([data.title, ...variants])
}

/**
 * Gibt eine Kopie der Node-Daten mit neuer Titel-Liste zurück.
 * Top-Item wird `data.title`; der Rest landet in `data.titleVariants`
 * (Feld entfällt, wenn keine Varianten übrig sind).
 *
 * @param {Object|null|undefined} data
 * @param {string[]} titles
 * @returns {Object}
 */
export function applyTitleList(data, titles) {
  const source = data && typeof data === 'object' ? data : {}
  const list = normalizeTitleList(titles, {fallback: source.title})
  const title = list[0] ?? String(source.title ?? '')
  const variants = list.slice(1)
  const next = {...source, title}

  if (variants.length > 0) {
    next.titleVariants = variants
  } else {
    delete next.titleVariants
  }

  return next
}

/**
 * Bereinigt gespeicherte `titleVariants` (Altbestand/kaputte Daten).
 * Nodes ohne `titleVariants` bleiben unverändert.
 *
 * @param {Object|null|undefined} data
 * @returns {Object|null|undefined}
 */
export function normalizeNodeTitleData(data) {
  if (!data || typeof data !== 'object') {
    return data
  }

  if (!Array.isArray(data.titleVariants)) {
    return data
  }

  const list = titleListOf(data)

  if (list.length === 0 && !normalizeTitleText(data.title)) {
    return data
  }

  const title = list[0] ?? String(data.title ?? '')
  const variants = list.slice(1)
  const sameTitle = title === data.title
  const sameVariants = variants.length === data.titleVariants.length &&
    variants.every((value, index) => value === data.titleVariants[index])

  if (sameTitle && sameVariants && variants.length > 0) {
    return data
  }

  const next = {...data, title}

  if (variants.length > 0) {
    next.titleVariants = variants
  } else {
    delete next.titleVariants
  }

  return next
}

/**
 * Normalisiert `titleVariants` über eine Node-Liste. Unveränderte Nodes
 * behalten ihre Objekt-Identität (wichtig für Vue-Reaktivität/Checks).
 *
 * @param {Array} nodes
 * @returns {Array}
 */
export function normalizeNodeTitleVariants(nodes) {
  let changed = false
  const nextNodes = (Array.isArray(nodes) ? nodes : []).map(node => {
    if (!node?.data) {
      return node
    }

    const nextData = normalizeNodeTitleData(node.data)

    if (nextData === node.data) {
      return node
    }

    changed = true
    return {...node, data: nextData}
  })

  return changed ? nextNodes : nodes
}
