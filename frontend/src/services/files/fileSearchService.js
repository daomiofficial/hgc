/**
 * File-Search-Service (Phase B3-3a)
 *
 * Sucht Assets aus Video-, Audio- und Source-Store, reichert sie mit
 * File-Link-Badges an und kann optional Skill-Texte durchsuchen.
 * Keine persistente Index-Datei: der Index lebt im Speicher und wird bei
 * Bedarf neu aufgebaut.
 */

import {useStoreVideoLibrary} from '@/stores/workout/storeVideoLibrary'
import {useStoreMusicLibrary} from '@/stores/music/storeMusicLibrary'
import {useStoreSources} from '@/stores/sources/storeSources'
import {useStoreFileLinks} from '@/stores/files/storeFileLinks'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'
import {assetFingerprint, assetKeyFor} from '@/utils/files/assetKeys'
import {assetRefKey} from '@/utils/files/fileLinks'

let indexCache = null
let indexSignature = ''
let indexBuiltAt = 0
const INDEX_TTL_MS = 1500

function stripHtml(value) {
  return String(value || '')
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalize(value) {
  return String(value || '').toLocaleLowerCase('de')
}

function tokens(value) {
  return normalize(value).split(/[^\p{L}\p{N}_-]+/u).filter(Boolean)
}

function textMatch(text, queryTokens) {
  const haystack = normalize(text)

  return queryTokens.every(token => haystack.includes(token))
}

function providerOf(entry) {
  if (entry.store === 'video') {
    return entry.asset.youtubeId ? 'youtube' : 'local'
  }

  if (entry.store === 'audio') {
    return (entry.asset.audio?.path || entry.asset.path) ? 'local' : 'youtube'
  }

  if (entry.store === 'source') {
    return entry.asset?.storage === 'local' ? 'local' : 'url'
  }

  return 'local'
}

function assetEntries() {
  const videos = useStoreVideoLibrary().videos ?? []
  const tracks = useStoreMusicLibrary().tracks ?? []
  const sources = useStoreSources().sources ?? []
  const fileLinks = useStoreFileLinks()
  const entries = []

  const push = (store, asset, role) => {
    const assetKey = asset.assetKey || assetKeyFor(store, asset)
    const link = fileLinks.linksForAsset(store, asset.id, assetKey)[0] ?? null

    entries.push({
      kind: 'asset',
      store,
      id: asset.id,
      assetKey,
      role,
      asset,
      title: asset.name || asset.title || asset.fileName || asset.originalTitle || asset.url || asset.localPath || asset.id,
      subtitle: [
        asset.artist,
        asset.category,
        asset.mime,
        asset.localFilePath || asset.localPath || asset.path
      ].filter(Boolean).join(' · '),
      tags: Array.isArray(asset.tags) ? asset.tags : [],
      fileLinkId: link?.id ?? null,
      fileLinkTitle: link?.title ?? '',
      fingerprint: asset.fingerprint || assetFingerprint(asset),
      searchText: [
        asset.name,
        asset.title,
        asset.originalTitle,
        asset.fileName,
        asset.artist,
        asset.category,
        asset.description,
        asset.youtubeId,
        asset.localFilePath,
        asset.localPath,
        asset.path,
        asset.url,
        ...(Array.isArray(asset.tags) ? asset.tags : [])
      ].filter(Boolean).join(' ')
    })
  }

  for (const video of videos) {
    push('video', video, 'video')
  }

  for (const track of tracks) {
    push('audio', track, 'audio')
  }

  for (const source of sources) {
    push('source', source, 'source')
  }

  return entries
}

function contentEntries() {
  const store = useSkillTreeStore()
  const trees = store.savedTrees?.trees ?? {}
  const entries = []

  for (const [treeId, tree] of Object.entries(trees)) {
    for (const node of Array.isArray(tree?.nodes) ? tree.nodes : []) {
      const data = node?.data ?? {}
      const blocks = Array.isArray(data.content) ? data.content : []
      const blockText = blocks.map(block => [
        block?.content,
        block?.text,
        block?.linkTitle,
        block?.linkUrl
      ].filter(Boolean).join(' ')).join(' ')

      const searchText = stripHtml([
        data.title,
        data.description,
        data.personalNote,
        blockText
      ].filter(Boolean).join(' '))

      if (!searchText) {
        continue
      }

      entries.push({
        kind: 'content',
        store: 'skill',
        id: `${treeId}:${node.id}`,
        treeId,
        nodeId: node.id,
        title: data.title || node.id,
        subtitle: tree?.title || treeId,
        tags: Array.isArray(data.tags) ? data.tags : [],
        searchText
      })
    }
  }

  return entries
}

function buildIndex(includeContent = false) {
  const signature = [
    (useStoreVideoLibrary().videos ?? []).length,
    (useStoreMusicLibrary().tracks ?? []).length,
    (useStoreSources().sources ?? []).length,
    (useStoreFileLinks().links ?? []).length,
    includeContent ? Object.keys(useSkillTreeStore().savedTrees?.trees ?? {}).length : 0
  ].join('|')

  if (
    indexCache &&
    indexSignature === signature &&
    Date.now() - indexBuiltAt < INDEX_TTL_MS
  ) {
    return indexCache
  }

  indexCache = {
    assets: assetEntries(),
    content: includeContent ? contentEntries() : []
  }
  indexSignature = signature
  indexBuiltAt = Date.now()

  return indexCache
}

export function invalidateFileSearchIndex() {
  indexCache = null
  indexSignature = ''
}

function passesFilters(entry, filters = {}) {
  if (filters.provider?.length && !filters.provider.includes(providerOf(entry))) {
    return false
  }

  if (filters.linkedOnly && !entry.fileLinkId) {
    return false
  }

  if (filters.unlinkedOnly && entry.fileLinkId) {
    return false
  }

  if (filters.fileLinkId && entry.fileLinkId !== filters.fileLinkId) {
    return false
  }

  if (filters.tags?.length) {
    const entryTags = new Set(entry.tags.map(normalize))

    if (!filters.tags.every(tag => entryTags.has(normalize(tag)))) {
      return false
    }
  }

  if (filters.categories?.length) {
    const category = normalize(entry.asset?.category)

    if (!filters.categories.some(item => normalize(item) === category)) {
      return false
    }
  }

  return true
}

function scoreEntry(entry, queryTokens) {
  if (queryTokens.length === 0) {
    return 1
  }

  const title = normalize(entry.title)
  let score = 0

  for (const token of queryTokens) {
    if (title === token) {
      score += 8
    } else if (title.startsWith(token)) {
      score += 5
    } else if (title.includes(token)) {
      score += 3
    } else if (entry.searchText && textMatch(entry.searchText, [token])) {
      score += 1
    } else {
      return 0
    }
  }

  if (entry.fileLinkId) {
    score += 1
  }

  return score
}

export function searchFiles(query, options = {}) {
  const {
    types = null,
    includeLinks = true,
    includeContent = false,
    filters = {},
    excludeRefs = [],
    limit = 20
  } = options

  const queryTokens = tokens(query)
  const index = buildIndex(includeContent)
  const excluded = new Set(excludeRefs.map(assetRefKey))
  const typeSet = types?.length ? new Set(types) : null
  const results = []

  for (const entry of index.assets) {
    if (typeSet && !typeSet.has(entry.store)) {
      continue
    }

    if (!includeLinks && entry.fileLinkId) {
      continue
    }

    if (excluded.has(entry.assetKey) || excluded.has(`${entry.store}:${entry.id}`)) {
      continue
    }

    if (!passesFilters(entry, filters)) {
      continue
    }

    const score = scoreEntry(entry, queryTokens)

    if (score > 0) {
      results.push({...entry, score})
    }
  }

  if (includeContent && (!typeSet || typeSet.has('skill') || typeSet.has('content'))) {
    for (const entry of index.content) {
      const score = scoreEntry(entry, queryTokens)

      if (score > 0) {
        results.push({...entry, score})
      }
    }
  }

  return results
    .sort((a, b) =>
      b.score - a.score ||
      a.title.localeCompare(b.title, 'de', {sensitivity: 'base'})
    )
    .slice(0, Math.max(1, Number(limit) || 20))
}

export const FILE_SEARCH_DEFAULT_FILTERS = {
  provider: [],
  linkedOnly: false,
  unlinkedOnly: false,
  tags: [],
  categories: []
}
