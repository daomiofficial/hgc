/**
 * -------------------------------------------------------------------------
 * Skill ⇄ Quellen
 *
 * Verbindet Quellen-Blöcke im Skill-Inhalt (`content`) mit dem Quellen-Store.
 *
 * Regeln (bewusst zentral, damit alle Wege gleich aufräumen):
 * - Ein Quellen-Block speichert `sourceId`; `url`/`name` bleiben nur als
 *   Fallback, falls die Quelle im Quellen-Tool gelöscht wird.
 * - Der Skill hängt seine Kennung als Tag `skill:<nodeId>` an die Quelle.
 *   Der Tag ist die Zustimmung: nimmt der Nutzer ihn im Quellen-Tool weg,
 *   gilt die Quelle als allgemein und wird vom Skill nie gelöscht.
 * - Automatisch gelöscht wird nur, wenn der Tag noch da ist, keine weitere
 *   Referenz/Tag mehr übrig ist und die Quelle aus einem Skill entstand
 *   (`origin: 'skill'`). Manuell angelegte Quellen bleiben immer.
 * - Aufgeräumt wird ausschließlich bei expliziten Aktionen (Speichern,
 *   Löschen, Import) – nie beim App-Start. Sonst würden zwei Geräte
 *   gegeneinander aufräumen (Stores synchronisieren getrennt).
 * -------------------------------------------------------------------------
 */

import {
  normalizeSourceUrl,
  useStoreSources
} from '@/stores/sources/storeSources'

export const SKILL_TAG_PREFIX = 'skill:'

export function skillSourceTag(skillId) {
  return skillId ? `${SKILL_TAG_PREFIX}${skillId}` : ''
}

export function isSkillTag(tag) {
  return typeof tag === 'string' && tag.startsWith(SKILL_TAG_PREFIX)
}

export function skillIdFromTag(tag) {
  return isSkillTag(tag) ? tag.slice(SKILL_TAG_PREFIX.length) : ''
}

export function isSourceBlock(block) {
  return block?.type === 'source'
}

export function sourceBlocksOf(content) {
  return (Array.isArray(content) ? content : []).filter(isSourceBlock)
}

function hostLabel(url) {
  try {
    return new URL(normalizeSourceUrl(url)).hostname.replace(/^www\./, '')
  } catch {
    return 'Quelle'
  }
}

function ensureSkillTag(store, sourceId, tag) {
  const source = store.getSource(sourceId)

  if (!source) {
    return null
  }

  const tags = Array.isArray(source.tags) ? source.tags : []

  if (!tags.includes(tag)) {
    store.updateSource({
      ...source,
      tags: [...tags, tag]
    })
  }

  return store.getSource(sourceId)
}

/**
 * Findet oder erzeugt die Quelle zu einer URL.
 * - `origin: 'skill'` (Default): entstand aus einer freien Skill-Eingabe und
 *   darf mit dem letzten Skill wieder verschwinden.
 * - `origin: 'manual'`: stammt aus dem festen Quellen-Katalog und bleibt
 *   immer bestehen – dort wird nie etwas gelöscht.
 */
export function resolveSkillSource({
  url,
  name,
  description = '',
  subLinks = [],
  origin = 'skill'
} = {}) {
  const store = useStoreSources()
  const normalizedUrl = normalizeSourceUrl(url)

  if (!normalizedUrl) {
    return null
  }

  const existing = store.findSourceByUrl(normalizedUrl)

  if (existing) {
    return existing
  }

  return store.addSource({
    name: String(name || '').trim() || hostLabel(normalizedUrl),
    url: normalizedUrl,
    description: String(description || '').trim(),
    subLinks: Array.isArray(subLinks) ? subLinks : [],
    origin: origin === 'manual' ? 'manual' : 'skill'
  })
}

/**
 * Löst die Verknüpfung eines Skills zu einer Quelle. Gibt zurück, ob die
 * Quelle dabei gelöscht wurde.
 */
export function releaseSkillSource(skillId, sourceId) {
  const store = useStoreSources()
  const source = store.getSource(sourceId)

  if (!source) {
    return false
  }

  const tag = skillSourceTag(skillId)
  const tags = Array.isArray(source.tags) ? source.tags : []

  // Tag wurde im Quellen-Tool entfernt ⇒ allgemeine Quelle, nichts tun.
  if (!tag || !tags.includes(tag)) {
    return false
  }

  const nextTags = tags.filter(item => item !== tag)

  if (nextTags.length === 0 && source.origin === 'skill') {
    store.deleteSource(sourceId)
    return true
  }

  store.updateSource({
    ...source,
    tags: nextTags
  })

  return false
}

/**
 * Nach dem Speichern des Inhalts-Dialogs:
 * - neue Blöcke (URL/Name) werden zu Quellen und bekommen den Skill-Tag,
 * - bestehende Verknüpfungen werden bestätigt,
 * - entfernte Blöcke lösen ihre Verknüpfung (inkl. Aufräumen).
 *
 * Mutiert `content` (setzt `sourceId`, normalisiert `url`/`name`).
 */
export function syncSkillSources({
  skillId,
  content = [],
  previousContent = []
} = {}) {
  const store = useStoreSources()
  const tag = skillSourceTag(skillId)
  const nextIds = new Set()

  for (const block of content) {
    if (!isSourceBlock(block)) {
      continue
    }

    let source = block.sourceId ? store.getSource(block.sourceId) : null

    if (!source) {
      source = resolveSkillSource({
        url: block.draftUrl || block.url,
        name: block.draftName || block.name,
        description: block.draftDescription,
        subLinks: block.draftSubLinks,
        // Übernommene Katalog-Quellen sind feste Bibliothekseinträge.
        origin: block.draftOrigin === 'recommended' ? 'manual' : 'skill'
      })
    }

    if (!source) {
      block.sourceId = ''
      continue
    }

    block.sourceId = source.id
    // Fallback für den Fall, dass die Quelle später gelöscht wird.
    block.url = source.url
    block.name = source.name
    delete block.draftUrl
    delete block.draftName
    delete block.draftDescription
    delete block.draftSubLinks
    delete block.draftOrigin
    delete block.draftQuery

    nextIds.add(source.id)
    ensureSkillTag(store, source.id, tag)
  }

  for (const block of sourceBlocksOf(previousContent)) {
    if (!block.sourceId || nextIds.has(block.sourceId)) {
      continue
    }

    releaseSkillSource(skillId, block.sourceId)
  }

  return content
}

/**
 * Löst alle Quellen eines Skills (Skill gelöscht, Skill → Header, Tree weg).
 * Gibt die Anzahl der dabei gelöschten Quellen zurück.
 */
export function releaseSkillSources({skillId, content = []} = {}) {
  const seen = new Set()
  let deleted = 0

  for (const block of sourceBlocksOf(content)) {
    if (!block.sourceId || seen.has(block.sourceId)) {
      continue
    }

    seen.add(block.sourceId)

    if (releaseSkillSource(skillId, block.sourceId)) {
      deleted++
    }
  }

  return deleted
}

/**
 * Import (JSON): Quellen-Blöcke über ihre URL auflösen. Eine unbekannte
 * `sourceId` aus einer fremden Installation wird dabei ersetzt.
 */
export function adoptImportedSkillSources({skillId, content = []} = {}) {
  const store = useStoreSources()
  const tag = skillSourceTag(skillId)
  const result = []

  for (const block of Array.isArray(content) ? content : []) {
    if (!isSourceBlock(block)) {
      result.push(block)
      continue
    }

    let source = block.sourceId ? store.getSource(block.sourceId) : null

    if (!source) {
      source = resolveSkillSource({
        url: block.url || block.draftUrl,
        name: block.name || block.draftName,
        description: block.draftDescription,
        subLinks: block.draftSubLinks
      })
    }

    // Ohne URL und ohne lokale Quelle ist der Block wertlos.
    if (!source) {
      continue
    }

    ensureSkillTag(store, source.id, tag)

    result.push({
      ...block,
      sourceId: source.id,
      url: source.url,
      name: source.name
    })
  }

  return result
}

/**
 * Zählt, wie viele Quellen beim Löschen eines Trees mit verschwinden.
 * Basis für den Hinweis im Löschdialog – es wird nichts verändert.
 */
export function countTreeSourceDeletions(nodes = []) {
  const store = useStoreSources()
  const skillTags = new Set(
    (Array.isArray(nodes) ? nodes : []).map(node => skillSourceTag(node?.id))
  )
  const sourceIds = new Set()

  for (const node of Array.isArray(nodes) ? nodes : []) {
    for (const block of sourceBlocksOf(node?.data?.content)) {
      if (block.sourceId) {
        sourceIds.add(block.sourceId)
      }
    }
  }

  let count = 0

  for (const sourceId of sourceIds) {
    const source = store.getSource(sourceId)

    if (!source || source.origin !== 'skill') {
      continue
    }

    const tags = Array.isArray(source.tags) ? source.tags : []

    // Bleibt bestehen, sobald irgendeine Referenz außerhalb dieses Trees da ist.
    if (tags.some(tag => !skillTags.has(tag))) {
      continue
    }

    count++
  }

  return count
}
