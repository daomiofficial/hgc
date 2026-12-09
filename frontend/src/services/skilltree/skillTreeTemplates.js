/**
 * Skilltree-Templates: eingebaute Presets + nutzereigene Vorlagen.
 *
 * Eingebaute Presets liegen in `data/skilltree/templates.js`. Eigene
 * Vorlagen entstehen aus einem gespeicherten Tree (`customTemplates` in den
 * Skilltree-Settings) und werden beim Anlegen mit neuen IDs geklont.
 */

import {
  DEFAULT_MASTERY_MAX,
  SKILL_TREE_TEMPLATE_OPTIONS,
  buildSkillTreeTemplate
} from '@/data/skilltree/templates'
import {cloneJson, remapGraphIds} from '@/services/skilltree/cloneTreeGraph'
import {useSkillTreeSettingsStore} from '@/stores/skilltree/settings-store'
import {useSkillTreeStore} from '@/stores/skilltree/skilltree-store'

const USER_TEMPLATE_PREFIX = 'user:'

function isUserTemplateId(templateId) {
  return String(templateId ?? '').startsWith(USER_TEMPLATE_PREFIX)
}

function baseIdOf(templateId) {
  return String(templateId ?? '').slice(USER_TEMPLATE_PREFIX.length)
}

/** Fortschritt zurücksetzen: Vorlagen starten immer bei null. */
function templateNode(node) {
  const copy = cloneJson(node)

  if (copy?.type === 'skill') {
    copy.data = {
      ...(copy.data ?? {}),
      mastery: 0,
      xp: 0,
      state: 'available'
    }
  }

  return copy
}

/** Gleiche Namen im Picker vermeiden: „Plan“, „Plan (2)“, … */
function uniqueTemplateTitle(title, templates, excludeId = null) {
  const used = new Set(
    Object.entries(templates ?? {})
      .filter(([id]) => id !== excludeId)
      .map(([, template]) => String(template?.title ?? ''))
  )

  if (!used.has(title)) {
    return title
  }

  let index = 2

  while (used.has(`${title} (${index})`)) {
    index += 1
  }

  return `${title} (${index})`
}

/** Eigene Vorlagen als Liste (neueste zuerst) für die Verwaltung. */
export function listUserTemplates() {
  const settings = useSkillTreeSettingsStore()

  return Object.values(settings.customTemplates ?? {})
    .filter(template => Array.isArray(template?.nodes) && template.nodes.length > 0)
    .sort((left, right) => Number(right.createdAt ?? 0) - Number(left.createdAt ?? 0))
    .map(template => ({
      id: String(template.id),
      title: String(template.title ?? 'Eigene Vorlage'),
      createdAt: Number(template.createdAt) || 0,
      nodeCount: template.nodes.length,
      edgeCount: Array.isArray(template.edges) ? template.edges.length : 0,
      version: Number(template.version) || 1
    }))
}

export function listSkillTreeTemplateOptions() {
  const settings = useSkillTreeSettingsStore()

  const userTemplates = Object.values(settings.customTemplates ?? {})
    .filter(template => Array.isArray(template?.nodes) && template.nodes.length > 0)
    .sort((left, right) => Number(right.createdAt ?? 0) - Number(left.createdAt ?? 0))
    .map(template => ({
      value: `${USER_TEMPLATE_PREFIX}${template.id}`,
      label: String(template.title ?? 'Eigene Vorlage'),
      description: 'Eigene Vorlage',
      icon: 'mdi-account-star-outline',
      category: 'user'
    }))

  return [...SKILL_TREE_TEMPLATE_OPTIONS, ...userTemplates]
}

/**
 * Liefert Nodes/Edges für eine Vorlagen-ID – eingebaut oder eigene.
 * IDs werden immer auf `treeId` gemappt.
 *
 * @param {string} templateId
 * @param {{treeId: string, title: string}} context
 * @returns {{templateId: string, masteryMax: number, nodes: Array, edges: Array}}
 */
export function buildTemplateGraph(templateId, context) {
  const settings = useSkillTreeSettingsStore()

  if (!isUserTemplateId(templateId)) {
    return buildSkillTreeTemplate(templateId, context)
  }

  const template = settings.customTemplates?.[baseIdOf(templateId)]

  if (!template || !Array.isArray(template.nodes) || template.nodes.length === 0) {
    return buildSkillTreeTemplate('default', context)
  }

  const {nodes, edges} = remapGraphIds(
    {nodes: template.nodes, edges: template.edges},
    context.treeId
  )

  return {
    templateId,
    templateVersion: Number(template.version) || 1,
    treeMode: template.treeMode,
    nodeShape: template.nodeShape,
    universeNodeBackground: template.universeNodeBackground,
    masteryMax: Number(template.masteryMax) || DEFAULT_MASTERY_MAX,
    nodes,
    edges
  }
}

/**
 * Speichert einen bestehenden Tree als eigene Vorlage.
 *
 * @param {string} treeId
 * @param {string} rawTitle Anzeigename der Vorlage
 * @returns {Promise<{id: string, title: string}|null>}
 */
export async function saveTreeAsUserTemplate(treeId, rawTitle) {
  const title = String(rawTitle ?? '').trim()

  if (!treeId || !title) {
    return null
  }

  const skillTreeStore = useSkillTreeStore()
  const settings = useSkillTreeSettingsStore()
  const record = await skillTreeStore.loadTree(treeId)

  if (!record || !Array.isArray(record.nodes) || record.nodes.length === 0) {
    return null
  }

  // Eingebettete Sub-Tree-Kopien referenzieren einen anderen Tree.
  // In einer Vorlage würden sie den Ursprungs-Tree mitziehen → weglassen.
  const embeddedIds = new Set(
    record.nodes
      .filter(node => node?.data?.embeddedTreeId)
      .map(node => node.id)
  )
  const templateNodes = record.nodes
    .filter(node => !embeddedIds.has(node.id))
    .map(templateNode)

  if (templateNodes.length === 0) {
    return null
  }

  const id = `ut-${Date.now().toString(36)}`
  const templateTitle = uniqueTemplateTitle(
    title,
    settings.customTemplates
  )
  const appearance = settings.treeAppearance?.[treeId] ?? {}

  settings.customTemplates = {
    ...(settings.customTemplates ?? {}),
    [id]: {
      id,
      title: templateTitle,
      createdAt: Date.now(),
      version: 1,
      treeMode: appearance.treeMode,
      nodeShape: appearance.nodeShape,
      universeNodeBackground: appearance.universeNodeBackground,
      masteryMax: Number(record.masteryMax) || DEFAULT_MASTERY_MAX,
      nodes: templateNodes,
      edges: (record.edges ?? []).filter(
        edge => !embeddedIds.has(edge?.source) && !embeddedIds.has(edge?.target)
      )
    }
  }

  void settings.saveStore?.()

  return {id, title: templateTitle}
}

/** Löscht eine eigene Vorlage. Eingebaute Presets sind nicht betroffen. */
export function deleteUserTemplate(templateId) {
  const settings = useSkillTreeSettingsStore()
  const id = baseIdOf(templateId)
  const next = {...(settings.customTemplates ?? {})}

  if (!next[id]) {
    return false
  }

  delete next[id]
  settings.customTemplates = next
  void settings.saveStore?.()

  return true
}

/** Benennt eine eigene Vorlage um (eindeutiger Name, ohne sich selbst). */
export function renameUserTemplate(templateId, rawTitle) {
  const settings = useSkillTreeSettingsStore()
  const id = baseIdOf(templateId)
  const template = settings.customTemplates?.[id]
  const title = String(rawTitle ?? '').trim()

  if (!template || !title) {
    return null
  }

  const nextTitle = uniqueTemplateTitle(
    title,
    settings.customTemplates,
    id
  )

  settings.customTemplates = {
    ...settings.customTemplates,
    [id]: {...template, title: nextTitle}
  }

  void settings.saveStore?.()

  return {id, title: nextTitle}
}

function slugifyTitle(title) {
  return String(title ?? 'vorlage')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'vorlage'
}

/**
 * Exportiert eine eigene Vorlage als JSON-Dateiinhalt (für Download).
 * Späterer Community-Upload kann denselben Payload nutzen.
 */
export function buildUserTemplateExport(templateId) {
  const settings = useSkillTreeSettingsStore()
  const id = baseIdOf(templateId)
  const template = settings.customTemplates?.[id]

  if (!template) {
    return null
  }

  const payload = {
    format: 'hgc-skilltree-template',
    formatVersion: 1,
    title: String(template.title ?? 'Vorlage'),
    templateVersion: Number(template.version) || 1,
    treeMode: template.treeMode ?? 'default',
    nodeShape: template.nodeShape ?? 'default',
    universeNodeBackground: template.universeNodeBackground ?? 'blur-4',
    masteryMax: Number(template.masteryMax) || DEFAULT_MASTERY_MAX,
    nodes: cloneJson(template.nodes ?? []),
    edges: cloneJson(template.edges ?? [])
  }

  return {
    filename: `${slugifyTitle(template.title)}.hgc-template.json`,
    content: JSON.stringify(payload, null, 2)
  }
}

/**
 * Importiert eine zuvor exportierte Vorlage (JSON-Text).
 * @throws {Error} bei ungültigem JSON oder fehlenden Nodes
 */
export function importUserTemplate(rawText) {
  let data

  try {
    data = JSON.parse(String(rawText ?? ''))
  } catch {
    throw new Error('Datei ist kein gültiges JSON.')
  }

  if (!data || typeof data !== 'object' || !Array.isArray(data.nodes)) {
    throw new Error('Vorlage enthält keine Nodes.')
  }

  // Eingebettete Sub-Tree-Kopien würden fremde Trees referenzieren.
  const embeddedIds = new Set(
    data.nodes
      .filter(node => node?.data?.embeddedTreeId)
      .map(node => node.id)
  )
  const nodes = data.nodes
    .filter(node => !embeddedIds.has(node.id))
    .map(templateNode)

  if (nodes.length === 0) {
    throw new Error('Vorlage enthält keine nutzbaren Nodes.')
  }

  const settings = useSkillTreeSettingsStore()
  const id = `ut-${Date.now().toString(36)}`
  const title = uniqueTemplateTitle(
    String(data.title ?? 'Importierte Vorlage').trim() || 'Importierte Vorlage',
    settings.customTemplates
  )

  settings.customTemplates = {
    ...(settings.customTemplates ?? {}),
    [id]: {
      id,
      title,
      createdAt: Date.now(),
      version: 1,
      treeMode: data.treeMode,
      nodeShape: data.nodeShape,
      universeNodeBackground: data.universeNodeBackground,
      masteryMax: Number(data.masteryMax) || DEFAULT_MASTERY_MAX,
      nodes,
      edges: (data.edges ?? []).filter(
        edge => !embeddedIds.has(edge?.source) && !embeddedIds.has(edge?.target)
      )
    }
  }

  void settings.saveStore?.()

  return {id, title, templateId: `${USER_TEMPLATE_PREFIX}${id}`}
}
