/**
 * -------------------------------------------------------------------------
 * Share Kind Registry
 *
 * Beschreibung:
 * Zentrale Registry für alle teilbaren Inhaltstypen. Jeder Eintrag kennt
 * Sanitize, Validierung, Vorschautexte und den Import in den lokalen Store.
 *
 * Phase 1: `skilltree` und `workout`.
 * Weitere Kinds (skill, video, challenge, questline, invitation) folgen.
 *
 * Konzept: `@/services/share/README - Share.md`
 * -------------------------------------------------------------------------
 */

import {formatDuration, parseDuration} from '@/utils/timeUtils'
import {
  importSkilltreeShare
} from '@/services/skilltree/skilltreeShare'
import {
  importWorkoutShare
} from '@/services/workout/workoutShare'

/**
 * Harte Obergrenze für den JSON-Snapshot (256 KB UTF-8).
 * Überschreitung wird abgelehnt, nie still gekürzt.
 */
export const SHARE_PAYLOAD_LIMIT_BYTES = 262144

const SKILLTREE_PERSONAL_FIELDS = [
  'mastery',
  'xp',
  'state',
  'personalNote',
  'personalNoteOrigin',
  'pointStat'
]

const TRACKING_PERIODS = ['session', 'daily', 'weekly']

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function toText(value, maxLength) {
  return String(value ?? '').trim().slice(0, maxLength)
}

// region SKILLTREE

/**
 * Entfernt persönliche Fortschritts- und Notizfelder.
 *
 * @param {Object} payload
 * @returns {Object}
 */
export function sanitizeSkilltreePayload(payload) {
  const nodes = (Array.isArray(payload?.nodes) ? payload.nodes : [])
    .filter(isObject)
    .map(node => {
      const data = {...(node.data ?? {})}

      for (const field of SKILLTREE_PERSONAL_FIELDS) {
        delete data[field]
      }

      delete data.focusTier
      delete data.focusUpdatedAt

      return {
        id: String(node.id ?? ''),
        type: ['skill', 'class', 'header', 'externalLink', 'text', 'content', 'teleport']
          .includes(node.type)
          ? node.type
          : 'skill',
        position: {
          x: Number(node.position?.x) || 0,
          y: Number(node.position?.y) || 0
        },
        data
      }
    })
    .filter(node => node.id)

  const nodeIds = new Set(nodes.map(node => node.id))
  const edges = (Array.isArray(payload?.edges) ? payload.edges : [])
    .filter(isObject)
    .filter(edge =>
      nodeIds.has(String(edge.source)) &&
      nodeIds.has(String(edge.target))
    )
    .map(edge => ({
      id: String(edge.id ?? ''),
      type: edge.type ?? 'skill',
      source: String(edge.source),
      target: String(edge.target),
      data: isObject(edge.data) ? {...edge.data} : {}
    }))

  return {
    title: toText(payload?.title, 120),
    version: Number(payload?.version) || 1,
    nodes,
    edges
  }
}

function validateSkilltreePayload(payload) {
  if (!payload.title) {
    return 'Der Skilltree hat keinen Titel.'
  }

  if (payload.nodes.length === 0) {
    return 'Der Skilltree enthält keine Skills.'
  }

  return null
}

function skilltreeSummary(payload) {
  const skills = payload.nodes.filter(node => node.type !== 'header').length

  return [
    `${skills} ${skills === 1 ? 'Skill' : 'Skills'}`,
    `${payload.edges.length} ${payload.edges.length === 1 ? 'Verbindung' : 'Verbindungen'}`
  ]
}

function skilltreePreviewItems(payload) {
  return payload.nodes
    .filter(node => node.type !== 'header')
    .slice(0, 12)
    .map(node => ({
      icon: node.data?.icon || '✨',
      title: node.data?.title || 'Ohne Titel',
      caption: node.data?.rarity ?? ''
    }))
}

// endregion SKILLTREE


// region WORKOUT

/**
 * Entfernt lokale IDs und klemmt die Template-Metadaten.
 *
 * @param {Object} payload
 * @returns {Object}
 */
export function sanitizeWorkoutPayload(payload) {
  const playlist = (Array.isArray(payload?.playlist) ? payload.playlist : [])
    .filter(isObject)
    .map(video => {
      const entry = {...video}

      delete entry.id

      return entry
    })

  return {
    name: toText(payload?.name ?? payload?.title, 120),
    description: toText(payload?.description, 1000),
    trackingPeriod: TRACKING_PERIODS.includes(payload?.trackingPeriod)
      ? payload.trackingPeriod
      : 'session',
    playlist
  }
}

function validateWorkoutPayload(payload) {
  if (!payload.name) {
    return 'Das Workout hat keinen Namen.'
  }

  if (payload.playlist.length === 0) {
    return 'Das Workout enthält keine Videos.'
  }

  return null
}

function workoutSummary(payload) {
  const seconds = payload.playlist.reduce(
    (total, video) => total + parseDuration(video.duration),
    0
  )

  return [
    `${payload.playlist.length} ${payload.playlist.length === 1 ? 'Video' : 'Videos'}`,
    seconds > 0 ? formatDuration(seconds) : 'ohne Dauer'
  ]
}

function workoutPreviewItems(payload) {
  return payload.playlist.slice(0, 12).map(video => ({
    icon: 'mdi-play-circle-outline',
    title: video.name || 'Ohne Titel',
    caption: formatDuration(parseDuration(video.duration))
  }))
}

// endregion WORKOUT


export const SHARE_KINDS = {
  skilltree: {
    id: 'skilltree',
    label: 'Skilltree',
    emoji: '🌳',
    icon: 'mdi-sitemap-outline',
    payloadVersion: 1,
    requiresAuth: false,
    sanitize: sanitizeSkilltreePayload,
    validate: validateSkilltreePayload,
    title: payload => payload.title,
    description: payload => skilltreeSummary(payload).join(' · '),
    summary: skilltreeSummary,
    previewItems: skilltreePreviewItems,
    importLabel: 'Als Kopie importieren',
    importPayload: importSkilltreeShare
  },

  workout: {
    id: 'workout',
    label: 'Workout',
    emoji: '🏋️',
    icon: 'mdi-dumbbell',
    payloadVersion: 1,
    requiresAuth: false,
    sanitize: sanitizeWorkoutPayload,
    validate: validateWorkoutPayload,
    title: payload => payload.name,
    description: payload => workoutSummary(payload).join(' · '),
    summary: workoutSummary,
    previewItems: workoutPreviewItems,
    importLabel: 'Als Vorlage importieren',
    importPayload: importWorkoutShare
  }
}

/**
 * Liefert den Registry-Eintrag zu einem Kind.
 *
 * @param {string} kind
 * @returns {Object|null}
 */
export function getShareKind(kind) {
  return SHARE_KINDS[kind] ?? null
}
