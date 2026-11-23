/**
 * -------------------------------------------------------------------------
 * Chat-Anhänge (Demo)
 *
 * Beschreibung:
 * Anhänge werden als kompakter Metadaten-Block mit der Nachricht
 * versendet. Der Block liegt im bereits E2EE-verschlüsselten Text, damit
 * die Gegenseite ihn ohne neue Datenbank-Spalte sieht.
 *
 * - Skilltree und Workout sind feste Demo-Karten (echte Verknüpfung folgt).
 * - Challenge-Anhänge tragen eine echte Server-ID (`challengeId`); die
 *   Challenge selbst wird beim Senden der Nachricht angelegt.
 * -------------------------------------------------------------------------
 */

export const CHAT_ATTACHMENT_PREFIX = '[[hgc-chat-attachment:v1]]'

export const CHAT_ATTACHMENT_TYPES = {
  skilltree: {
    label: 'Skilltree',
    icon: 'mdi-sitemap-outline',
    defaultTitle: 'Skilltree'
  },
  workout: {
    label: 'Workout',
    icon: 'mdi-dumbbell',
    defaultTitle: 'Workout'
  },
  challenge: {
    label: 'Challenge',
    icon: 'mdi-sword-cross',
    defaultTitle: 'Herausforderung'
  }
}

export const CHAT_ATTACHMENT_DEMOS = {
  skilltree: {
    type: 'skilltree',
    title: 'Breathwork-Tree',
    subtitle: 'Demo-Skilltree · 12 Skills'
  },
  workout: {
    type: 'workout',
    title: 'Morgen-Mobility',
    subtitle: 'Demo-Workout · 6 Übungen'
  }
}

const MAX_TITLE_LENGTH = 80
const MAX_SUBTITLE_LENGTH = 120
const CHALLENGE_ID_PATTERN = /^[0-9a-fA-F-]{16,64}$/

export function chatAttachmentMeta(type) {
  return CHAT_ATTACHMENT_TYPES[type] ?? null
}

/**
 * Nur echte Challenge-IDs (UUID) übernehmen – alles andere wird verworfen,
 * damit manipulierte Nachrichten keinen beliebigen String ins Routing geben.
 *
 * @param {*} value Rohwert
 * @returns {string} gültige ID oder ''
 */
function normalizeChallengeId(value) {
  const id = String(value ?? '').trim()

  return CHALLENGE_ID_PATTERN.test(id) ? id : ''
}

/**
 * Validiert und begrenzt Anhang-Metadaten aus Nachricht oder Store.
 *
 * @param {Object} value Rohwert
 * @returns {Object|null} normalisierter Anhang
 */
export function normalizeChatAttachment(value) {
  if (!value || typeof value !== 'object') {
    return null
  }

  const meta = chatAttachmentMeta(value.type)

  if (!meta) {
    return null
  }

  const title = String(value.title ?? meta.defaultTitle)
    .trim()
    .slice(0, MAX_TITLE_LENGTH)
  const subtitle = String(value.subtitle ?? '')
    .trim()
    .slice(0, MAX_SUBTITLE_LENGTH)

  return {
    type: value.type,
    title: title || meta.defaultTitle,
    subtitle,
    ...(value.type === 'challenge'
      ? {challengeId: normalizeChallengeId(value.challengeId)}
      : {})
  }
}

/**
 * Baut den zu verschlüsselnden Nachrichtentext.
 *
 * @param {string} text Sichtbarer Text
 * @param {Object|null} attachment Anhang
 * @returns {string} Klartext für die Verschlüsselung
 */
export function encodeChatPayload(text, attachment) {
  const normalized = normalizeChatAttachment(attachment)

  if (!normalized) {
    return String(text ?? '')
  }

  return CHAT_ATTACHMENT_PREFIX + JSON.stringify({
    text: String(text ?? ''),
    attachment: normalized
  })
}

/**
 * Zerlegt eine entschlüsselte Nachricht in Text und Anhang.
 *
 * @param {string} value Entschlüsselter Nachrichtentext
 * @returns {{text: string, attachment: Object|null}}
 */
export function parseChatPayload(value) {
  const raw = String(value ?? '')

  if (!raw.startsWith(CHAT_ATTACHMENT_PREFIX)) {
    return {text: raw, attachment: null}
  }

  try {
    const payload = JSON.parse(
      raw.slice(CHAT_ATTACHMENT_PREFIX.length)
    )
    const attachment = normalizeChatAttachment(payload?.attachment)

    if (!attachment) {
      return {text: raw, attachment: null}
    }

    return {
      text: String(payload?.text ?? ''),
      attachment
    }
  } catch {
    return {text: raw, attachment: null}
  }
}

/**
 * Overhead eines Anhangs im Nachrichtenlimit (leerer Text).
 *
 * @param {Object|null} attachment Anhang
 * @returns {number} Zeichen
 */
export function chatPayloadOverhead(attachment) {
  return encodeChatPayload('', attachment).length
}

/**
 * Kürzt den sichtbaren Text so, dass der komplette Payload ins Limit passt.
 * JSON-Escaping kann den Text verlängern; deshalb wird nachjustiert.
 *
 * @param {string} text Sichtbarer Text
 * @param {Object|null} attachment Anhang
 * @param {number} maxLength Gesamtlimit
 * @returns {string} passender Payload oder ''
 */
export function fitChatPayload(text, attachment, maxLength) {
  const limit = Number(maxLength) || 2000
  const normalized = normalizeChatAttachment(attachment)

  if (!normalized) {
    return String(text ?? '').slice(0, limit)
  }

  let value = String(text ?? '').slice(0, limit)
  let encoded = encodeChatPayload(value, normalized)

  while (encoded.length > limit && value.length > 0) {
    value = value.slice(
      0,
      value.length - Math.max(1, encoded.length - limit)
    )
    encoded = encodeChatPayload(value, normalized)
  }

  return encoded.length <= limit ? encoded : ''
}
