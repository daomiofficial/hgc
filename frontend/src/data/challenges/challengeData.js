/**
 * -------------------------------------------------------------------------
 * Challenge Data
 *
 * Beschreibung:
 * Zentrale Datenstruktur, Normalisierung und Auswertungen für
 * Herausforderungen. Die Persistenz liegt im Store bzw. in Supabase.
 *
 * Challenge-Modell:
 * - metric:      Was wird gemessen? (quantity/count/duration/checkin)
 * - aggregation: Wie wird es zusammengefasst? (sum/max/min/distinct_days)
 * - rule:        Wann ist das Ziel erreicht? (team/each/first/best)
 * - mode:        coop (Default) oder versus
 *
 * Der lokale Altbestand bleibt lesbar und wird als versus/quantity/sum
 * behandelt.
 * -------------------------------------------------------------------------
 */

import {normalizeHexColor} from '@/utils/colorUtils'

export const CHALLENGE_TYPE_QUANTITY = 'quantity'
export const CHALLENGE_TYPE_BEST = 'best'
export const CHALLENGE_TYPE_CHECKIN = 'checkin'

export const CHALLENGE_MODE_COOP = 'coop'
export const CHALLENGE_MODE_VERSUS = 'versus'

export const CHALLENGE_RULE_TEAM_TARGET = 'team_target'
export const CHALLENGE_RULE_EACH_TARGET = 'each_target'
export const CHALLENGE_RULE_FIRST_TARGET = 'first_target'
export const CHALLENGE_RULE_BEST = 'best'
export const CHALLENGE_RULE_MANUAL = 'manual'

export const CHALLENGE_METRIC_QUANTITY = 'quantity'
export const CHALLENGE_METRIC_COUNT = 'count'
export const CHALLENGE_METRIC_DURATION = 'duration'
export const CHALLENGE_METRIC_CHECKIN = 'checkin'

export const CHALLENGE_AGGREGATION_SUM = 'sum'
export const CHALLENGE_AGGREGATION_MAX = 'max'
export const CHALLENGE_AGGREGATION_MIN = 'min'
export const CHALLENGE_AGGREGATION_DISTINCT_DAYS = 'distinct_days'

export const CHALLENGE_STATUS_PENDING = 'pending'
export const CHALLENGE_STATUS_ACTIVE = 'active'
export const CHALLENGE_STATUS_DECLINED = 'declined'
export const CHALLENGE_STATUS_FINISHED = 'finished'

const CHALLENGE_MULTI_PARTICIPANT_COLORS = [
  'positive',
  'negative',
  'primary',
  'deep-orange',
  'teal',
  'purple',
  'amber',
  'cyan'
]

/**
 * Fallback-Farbpalette für Challenge-Bars, wenn ein Teilnehmer keine gültige
 * öffentliche Primärfarbe (`profiles.primary_color`) mitbringt. Bewusst Hex
 * statt Quasar-Farbnamen: unabhängig vom Theme und pro Person unterscheidbar.
 */
export const CHALLENGE_USER_COLORS = [
  '#4f8cff',
  '#e8543f',
  '#22a06b',
  '#b06bff',
  '#e0a100',
  '#00a6a6',
  '#e05fa8',
  '#7a8a99'
]

/**
 * Farbe je Teilnehmer: bevorzugt die eigene öffentliche Primärfarbe des
 * Users (`primaryColor`, aus `profiles.primary_color`). Fehlt sie oder ist
 * sie ungültig, bekommt die Person eine deterministische Fallback-Farbe aus
 * `CHALLENGE_USER_COLORS`, die keine bereits vergebene Farbe (auch keine
 * definierte Primärfarbe eines anderen Teilnehmers) doppelt.
 *
 * @param {Array<Object>} participants Teilnehmer mit `id` und `primaryColor`
 * @returns {Object<string, string>} User-ID → Hex-Farbe
 */
export function getChallengeColorMap(participants) {
  const list = Array.isArray(participants) ? participants : []
  const map = {}
  const used = new Set()
  const pending = []

  for (const participant of list) {
    const id = String(participant?.id ?? '')
    const primary = normalizeHexColor(participant?.primaryColor)

    if (primary) {
      map[id] = primary
      used.add(primary)
    } else {
      pending.push(id)
    }
  }

  for (const id of pending) {
    map[id] = pickFallbackColor(id, used)
  }

  return map
}

/**
 * Sucht eine noch nicht verwendete Fallback-Farbe (Hash-Start, lineares
 * Weiterschieben bei Kollisionen).
 *
 * @param {string} id User-ID
 * @param {Set<string>} used Bereits vergebene Farben
 * @returns {string} Hex-Farbe
 */
function pickFallbackColor(id, used) {
  const start = hashString(id) % CHALLENGE_USER_COLORS.length

  for (let step = 0; step < CHALLENGE_USER_COLORS.length; step += 1) {
    const candidate = CHALLENGE_USER_COLORS[
      (start + step) % CHALLENGE_USER_COLORS.length
    ]

    if (!used.has(candidate)) {
      used.add(candidate)
      return candidate
    }
  }

  // Mehr Teilnehmer als Palettenfarben: Hash-Farbe als letzter Ausweg.
  const fallback = CHALLENGE_USER_COLORS[start]

  used.add(fallback)

  return fallback
}

/**
 * Kleiner, deterministischer String-Hash (djb2-Variante).
 *
 * @param {string} value Text
 * @returns {number} Nicht-negative Ganzzahl
 */
function hashString(value) {
  let hash = 0

  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0
  }

  return Math.abs(hash)
}

/**
 * Fasst chronologisch sortierte Einträge zu Phasen zusammen:
 * Aufeinanderfolgende Einträge derselben Person docken zu einem Block an;
 * wechselt die Person, beginnt eine neue Phase. `start` ist die kumulierte
 * Menge aller früheren Einträge (für die X-Position im Ziel-Fortschritt).
 *
 * @param {Array<Object>} entries Chronologisch sortierte Einträge
 * @returns {Array<{id: string, participantId: string, amount: number, start: number}>}
 */
export function getChallengePhaseBlocks(entries) {
  const list = Array.isArray(entries) ? entries : []
  const blocks = []
  let cursor = 0

  for (const entry of list) {
    const amount = Number(entry?.amount)

    if (!Number.isFinite(amount) || amount <= 0) {
      continue
    }

    const last = blocks[blocks.length - 1]

    if (last && last.participantId === entry.participantId) {
      last.amount += amount
    } else {
      blocks.push({
        id: entry.id,
        participantId: entry.participantId,
        amount,
        start: cursor
      })
    }

    cursor += amount
  }

  return blocks
}

/**
 * Erzeugt eine leere lokale Legacy-Herausforderung mit zwei Teilnehmern.
 *
 * @returns {Object} Neue Herausforderung
 */
export function createEmptyChallenge() {
  return {
    id: crypto.randomUUID(),
    type: CHALLENGE_TYPE_QUANTITY,
    title: '',
    description: '',
    unit: '',
    status: CHALLENGE_STATUS_ACTIVE,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    participants: [
      {
        id: crypto.randomUUID(),
        name: '',
        color: 'positive'
      },
      {
        id: crypto.randomUUID(),
        name: '',
        color: 'negative'
      }
    ],
    entries: []
  }
}

/**
 * Repariert einen gespeicherten lokalen Challenge-Stand.
 *
 * @param {*} raw Roher Challenge-Eintrag
 * @returns {Object|null} Reparierte Challenge oder null
 */
export function normalizeChallenge(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null
  }

  const defaults = createEmptyChallenge()
  const participants = normalizeParticipants(
    raw.participants,
    defaults.participants
  )

  return {
    id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : defaults.id,
    type: CHALLENGE_TYPE_QUANTITY,
    title: typeof raw.title === 'string' ? raw.title : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    unit: typeof raw.unit === 'string' ? raw.unit : '',
    status: raw.status === CHALLENGE_STATUS_FINISHED
      ? CHALLENGE_STATUS_FINISHED
      : CHALLENGE_STATUS_ACTIVE,
    createdAt: Number.isFinite(raw.createdAt)
      ? raw.createdAt
      : defaults.createdAt,
    updatedAt: Number.isFinite(raw.updatedAt)
      ? raw.updatedAt
      : defaults.updatedAt,
    participants,
    entries: normalizeEntries(raw.entries, participants)
  }
}

/**
 * Repariert ein ganzes lokales Challenge-Array.
 *
 * @param {*} saved Roher gespeicherter Stand
 * @returns {Array} Reparierte Challenges
 */
export function normalizeChallenges(saved) {
  if (!Array.isArray(saved)) {
    return []
  }

  return saved.map(normalizeChallenge).filter(challenge => challenge !== null)
}

/**
 * @param {*} rawParticipants Rohe Teilnehmerliste
 * @param {Array} defaults Standard-Teilnehmer
 * @returns {Array} Genau zwei Teilnehmer mit stabiler ID und Farbe
 */
function normalizeParticipants(rawParticipants, defaults) {
  const list = Array.isArray(rawParticipants) ? rawParticipants : []

  return defaults.map((fallback, index) => {
    const raw = list[index]

    if (!raw || typeof raw !== 'object') {
      return {...fallback, name: `Player ${index + 1}`}
    }

    const name = typeof raw.name === 'string' && raw.name.trim().length > 0
      ? raw.name
      : `Player ${index + 1}`

    return {
      id: typeof raw.id === 'string' && raw.id.length > 0
        ? raw.id
        : fallback.id,
      name,
      color: index === 0 ? 'positive' : 'negative'
    }
  })
}

/**
 * Prüft lokale Einträge und entfernt ungültige.
 *
 * @param {*} rawEntries Rohe Einträge
 * @param {Array} participants Teilnehmer der Challenge
 * @returns {Array} Gültige Einträge
 */
function normalizeEntries(rawEntries, participants) {
  if (!Array.isArray(rawEntries)) {
    return []
  }

  const participantIds = new Set(participants.map(participant => participant.id))

  return rawEntries
    .filter(entry => entry && typeof entry === 'object' && !Array.isArray(entry))
    .map(entry => ({
      id: typeof entry.id === 'string' && entry.id.length > 0
        ? entry.id
        : crypto.randomUUID(),
      participantId: participantIds.has(entry.participantId)
        ? entry.participantId
        : null,
      amount: Number(entry.amount),
      note: typeof entry.note === 'string' ? entry.note : '',
      periodKey: typeof entry.periodKey === 'string' ? entry.periodKey : null,
      createdAt: Number.isFinite(entry.createdAt) ? entry.createdAt : Date.now()
    }))
    .filter(entry => {
      return entry.participantId !== null &&
        Number.isFinite(entry.amount) &&
        entry.amount > 0
    })
}

/**
 * Summe aller lokalen Einträge eines Teilnehmers (Legacy).
 *
 * @param {Object} challenge Challenge
 * @param {string} participantId Teilnehmer-ID
 * @returns {number} Summe
 */
export function getParticipantTotal(challenge, participantId) {
  return challenge.entries.reduce((total, entry) => {
    if (entry.participantId !== participantId) {
      return total
    }

    return total + entry.amount
  }, 0)
}

/**
 * Summen beider Teilnehmer in der Reihenfolge der Teilnehmerliste.
 * Wird für den lokalen Altbestand verwendet.
 *
 * @param {Object} challenge Challenge
 * @returns {Array<{participant: Object, total: number}>} Summen
 */
export function getChallengeTotals(challenge) {
  return challenge.participants.map(participant => ({
    participant,
    total: getParticipantTotal(challenge, participant.id)
  }))
}

/**
 * Einträge eines Teilnehmers.
 *
 * @param {Object} challenge Challenge
 * @param {string} participantId Teilnehmer-ID
 * @returns {Array<Object>} Einträge
 */
export function getParticipantEntries(challenge, participantId) {
  return challenge.entries.filter(entry => {
    return entry.participantId === participantId
  })
}

/**
 * Score eines Teilnehmers nach der Aggregation der Challenge.
 *
 * @param {Object} challenge Challenge
 * @param {string} participantId Teilnehmer-ID
 * @returns {number|null} Score oder null (bei min ohne Einträge)
 */
export function getParticipantScore(challenge, participantId) {
  const entries = getParticipantEntries(challenge, participantId)
  const amounts = entries
    .map(entry => Number(entry.amount))
    .filter(amount => Number.isFinite(amount))

  if (amounts.length === 0) {
    return challenge.aggregation === CHALLENGE_AGGREGATION_MIN ? null : 0
  }

  switch (challenge.aggregation) {
    case CHALLENGE_AGGREGATION_MAX:
      return Math.max(...amounts)
    case CHALLENGE_AGGREGATION_MIN:
      return Math.min(...amounts)
    case CHALLENGE_AGGREGATION_DISTINCT_DAYS:
      return new Set(entries.map(entry => {
        return entry.periodKey || getLocalDateKey(entry.createdAt)
      })).size
    case CHALLENGE_AGGREGATION_SUM:
    default:
      return amounts.reduce((sum, amount) => sum + amount, 0)
  }
}

/**
 * Scores beider Teilnehmer in Teilnehmer-Reihenfolge.
 *
 * @param {Object} challenge Challenge
 * @returns {Array<{participant: Object, score: number|null}>} Scores
 */
export function getChallengeScores(challenge) {
  return challenge.participants.map(participant => ({
    participant,
    score: getParticipantScore(challenge, participant.id)
  }))
}

/**
 * Gemeinsamer Team-Score (nur sinnvoll für team_target).
 *
 * @param {Object} challenge Challenge
 * @returns {number} Summe der Teilnehmer-Scores
 */
export function getTeamScore(challenge) {
  return getChallengeScores(challenge).reduce((sum, entry) => {
    return sum + (Number.isFinite(Number(entry.score)) ? Number(entry.score) : 0)
  }, 0)
}

/**
 * Prozentuale Anteile für die Versus-Fortschrittsleiste (Summen).
 *
 * @param {Object} challenge Challenge
 * @returns {number[]} Prozentwerte in Teilnehmer-Reihenfolge
 */
export function getChallengePercentages(challenge) {
  const scores = getChallengeScores(challenge)

  if (scores.length === 0) {
    return []
  }

  const values = scores.map(entry => {
    const numeric = Number(entry.score)

    return Number.isFinite(numeric) ? Math.max(0, numeric) : 0
  })
  const total = values.reduce((sum, value) => sum + value, 0)

  if (total <= 0) {
    return scores.map(() => Math.round(100 / scores.length))
  }

  // Bei zwei Teilnehmern exakt 100 % halten (bestehende Optik).
  if (values.length === 2) {
    const first = Math.round((values[0] / total) * 100)

    return [first, 100 - first]
  }

  return values.map(value => Math.round((value / total) * 100))
}

/**
 * Wer liegt beim Versus-Modus vorne?
 *
 * @param {Object} challenge Challenge
 * @returns {{tie: boolean, participant: Object|null, diff: number,
 *   direction: string, firstTarget?: boolean}} Ergebnis
 */
export function getChallengeLeader(challenge) {
  if (
    challenge.rule === CHALLENGE_RULE_FIRST_TARGET &&
    challenge.targetValue != null
  ) {
    const first = getFirstToTarget(challenge)

    if (first) {
      return first
    }
  }

  const scores = getChallengeScores(challenge)

  if (scores.length < 2) {
    return {tie: true, participant: null, diff: 0, direction: 'higher'}
  }

  const direction = challenge.aggregation === CHALLENGE_AGGREGATION_MIN
    ? 'lower'
    : 'higher'
  const comparable = scores.filter(entry => {
    return entry.score !== null && Number.isFinite(Number(entry.score))
  })

  if (comparable.length === 0) {
    return {tie: true, participant: null, diff: 0, direction}
  }

  if (comparable.length === 1) {
    return {
      tie: false,
      participant: comparable[0].participant,
      diff: Number(comparable[0].score) || 0,
      direction
    }
  }

  const sorted = comparable.slice().sort((a, b) => {
    return direction === 'lower'
      ? Number(a.score) - Number(b.score)
      : Number(b.score) - Number(a.score)
  })
  const best = sorted[0]
  const second = sorted[1]
  const topScore = Number(best.score)
  const tiedAtTop = sorted.filter(entry => {
    return Number(entry.score) === topScore
  })

  if (tiedAtTop.length > 1) {
    return {tie: true, participant: null, diff: 0, direction}
  }

  return {
    tie: false,
    participant: best.participant,
    diff: Math.abs(topScore - Number(second.score)),
    direction
  }
}

/**
 * Wer hat bei first_target zuerst die Zielmenge erreicht?
 *
 * @param {Object} challenge Challenge
 * @returns {Object|null} Ergebnis oder null (noch niemand)
 */
function getFirstToTarget(challenge) {
  const target = Number(challenge.targetValue)

  if (!Number.isFinite(target) || target <= 0) {
    return null
  }

  const reached = challenge.participants.map(participant => {
    const entries = getParticipantEntries(challenge, participant.id)
      .slice()
      .sort((a, b) => a.createdAt - b.createdAt)

    let sum = 0

    for (const entry of entries) {
      sum += Number(entry.amount) || 0

      if (sum >= target) {
        return {
          participant,
          reachedAt: entry.createdAt,
          score: sum
        }
      }
    }

    return {
      participant,
      reachedAt: null,
      score: sum
    }
  })

  const reachedOnes = reached.filter(entry => entry.reachedAt !== null)

  if (reachedOnes.length === 0) {
    return null
  }

  if (reachedOnes.length === 1) {
    return {
      tie: false,
      participant: reachedOnes[0].participant,
      diff: 0,
      direction: 'higher',
      firstTarget: true
    }
  }

  const [earlier, later] = reachedOnes
    .slice()
    .sort((a, b) => a.reachedAt - b.reachedAt)

  if (earlier.reachedAt === later.reachedAt) {
    return {
      tie: true,
      participant: null,
      diff: 0,
      direction: 'higher',
      firstTarget: true
    }
  }

  return {
    tie: false,
    participant: earlier.participant,
    diff: 0,
    direction: 'higher',
    firstTarget: true
  }
}

/**
 * Ist das Ziel für einen Score erreicht?
 *
 * @param {Object} challenge Challenge
 * @param {number|null} score Score
 * @returns {boolean} true = Ziel erreicht
 */
export function isTargetReached(challenge, score) {
  const target = Number(challenge.targetValue)

  if (
    !Number.isFinite(target) ||
    target <= 0 ||
    score === null ||
    !Number.isFinite(Number(score))
  ) {
    return false
  }

  if (
    challenge.metric === CHALLENGE_METRIC_DURATION &&
    challenge.aggregation === CHALLENGE_AGGREGATION_MIN
  ) {
    return Number(score) <= target
  }

  return Number(score) >= target
}

/**
 * Fortschritt in Prozent zum Ziel (0–100).
 *
 * @param {Object} challenge Challenge
 * @param {number|null} score Score
 * @returns {number} Prozent
 */
export function getTargetProgress(challenge, score) {
  const target = Number(challenge.targetValue)

  if (
    !Number.isFinite(target) ||
    target <= 0 ||
    score === null ||
    !Number.isFinite(Number(score))
  ) {
    return 0
  }

  const numeric = Number(score)
  const raw = challenge.metric === CHALLENGE_METRIC_DURATION &&
    challenge.aggregation === CHALLENGE_AGGREGATION_MIN
    ? (target / numeric) * 100
    : (numeric / target) * 100

  return Math.max(0, Math.min(100, Math.round(raw)))
}

/**
 * Formatiert einen Wert inklusive Einheit.
 *
 * @param {number} value Wert
 * @param {string} unit Einheit (z. B. km)
 * @returns {string} Formatierter Wert
 */
export function formatChallengeValue(value, unit) {
  const numeric = Number(value)
  const formatted = Number.isFinite(numeric)
    ? numeric.toLocaleString(undefined, {maximumFractionDigits: 2})
    : '0'

  if (!unit) {
    return formatted
  }

  return unit === '%' ? `${formatted}%` : `${formatted} ${unit}`
}

/**
 * Formatiert Sekunden als mm:ss bzw. h:mm:ss.
 *
 * @param {number} value Sekunden
 * @returns {string} Formatierte Dauer
 */
export function formatChallengeDuration(value) {
  const total = Math.max(0, Math.round(Number(value) || 0))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  const pad = part => String(part).padStart(2, '0')

  if (hours > 0) {
    return `${hours}:${pad(minutes)}:${pad(seconds)}`
  }

  return `${pad(minutes)}:${pad(seconds)}`
}

/**
 * Formatiert einen Score passend zur Challenge-Metrik.
 *
 * @param {number|null} value Score
 * @param {Object} challenge Challenge
 * @returns {string} Formatierter Score
 */
export function formatChallengeScore(value, challenge) {
  if (value === null || value === undefined) {
    return '–'
  }

  const numeric = Number(value)

  if (!Number.isFinite(numeric)) {
    return '–'
  }

  if (challenge.metric === CHALLENGE_METRIC_DURATION) {
    return formatChallengeDuration(numeric)
  }

  return formatChallengeValue(numeric, challenge.unit)
}

/**
 * Formatiert das Ziel passend zur Metrik.
 *
 * @param {Object} challenge Challenge
 * @returns {string} Formatiertes Ziel
 */
export function formatChallengeTarget(challenge) {
  if (challenge.targetValue === null || challenge.targetValue === undefined) {
    return ''
  }

  return formatChallengeScore(Number(challenge.targetValue), challenge)
}

/**
 * Formatiert den Zeitpunkt eines Eintrags.
 *
 * @param {number} timestamp Zeitstempel
 * @returns {string} Datum und Uhrzeit
 */
export function formatChallengeDate(timestamp) {
  return new Date(timestamp).toLocaleString(undefined, {
    dateStyle: 'short',
    timeStyle: 'short'
  })
}

/**
 * Formatiert einen Check-in-Tag (YYYY-MM-DD).
 *
 * @param {string} value Datum
 * @returns {string} Lokales Datum
 */
export function formatChallengeDay(value) {
  if (!value) {
    return ''
  }

  const date = new Date(`${value}T00:00:00`)

  return Number.isNaN(date.getTime())
    ? String(value)
    : date.toLocaleDateString()
}

/**
 * Lokaler Datumsschlüssel YYYY-MM-DD.
 *
 * @param {Date|number|string} [value] Datum
 * @returns {string} Datumsschlüssel
 */
export function getLocalDateKey(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value)

  if (Number.isNaN(date.getTime())) {
    return ''
  }

  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

/**
 * Hat der Teilnehmer heute bereits eingecheckt?
 *
 * @param {Object} challenge Challenge
 * @param {string|null} participantId Teilnehmer-ID
 * @returns {boolean} true = heute erledigt
 */
export function hasCheckedInToday(challenge, participantId) {
  if (!participantId) {
    return false
  }

  const today = getLocalDateKey()

  return challenge.entries.some(entry => {
    return entry.participantId === participantId &&
      (entry.periodKey || getLocalDateKey(entry.createdAt)) === today
  })
}

/**
 * Eindeutige Check-in-Tage eines Teilnehmers.
 *
 * @param {Object} challenge Challenge
 * @param {string} participantId Teilnehmer-ID
 * @returns {string[]} Sortierte Datumsschlüssel
 */
export function getParticipantCheckinDays(challenge, participantId) {
  return [...new Set(
    getParticipantEntries(challenge, participantId).map(entry => {
      return entry.periodKey || getLocalDateKey(entry.createdAt)
    })
  )].sort()
}

/**
 * Ist die Challenge-Deadline überschritten?
 *
 * @param {Object} challenge Challenge
 * @returns {boolean} true = abgelaufen
 */
export function isChallengeExpired(challenge) {
  if (!challenge.endsAt) {
    return false
  }

  const time = Date.parse(challenge.endsAt)

  return Number.isFinite(time) && Date.now() > time
}

/**
 * I18n-Key für den Challenge-Typ.
 *
 * @param {string} type Challenge-Typ
 * @returns {string} I18n-Key
 */
export function getChallengeTypeI18nKey(type) {
  if (type === CHALLENGE_TYPE_BEST) {
    return 'ChallengesPage.types.best'
  }

  if (type === CHALLENGE_TYPE_CHECKIN) {
    return 'ChallengesPage.types.checkin'
  }

  return 'ChallengesPage.types.quantity'
}

/**
 * Wandelt eine Cloud-Challenge in das Anzeige-Modell der ChallengeCard um.
 *
 * @param {Object} cloudChallenge Rohdaten aus challenge_overview
 * @param {string|null} currentUserId Aktueller User
 * @returns {Object} Anzeige-Modell
 */
export function toCloudChallengeView(cloudChallenge, currentUserId) {
  const rawParticipants = (cloudChallenge.participants ?? []).map(
    participant => ({
      id: participant.userId,
      name: participant.displayName,
      role: participant.role,
      acceptedAt: participant.acceptedAt,
      hiddenAt: participant.hiddenAt ?? null,
      primaryColor: participant.primaryColor ?? null
    })
  )

  const sortedParticipants = rawParticipants.slice().sort((a, b) => {
    if (a.role === 'owner' && b.role !== 'owner') {
      return -1
    }

    if (b.role === 'owner' && a.role !== 'owner') {
      return 1
    }

    return String(a.name).localeCompare(String(b.name))
  })

  const palette = sortedParticipants.length > 2
    ? CHALLENGE_MULTI_PARTICIPANT_COLORS
    : ['positive', 'negative']

  const participants = sortedParticipants.map((participant, index) => ({
    ...participant,
    color: palette[index % palette.length]
  }))

  const entries = (cloudChallenge.entries ?? []).map(entry => ({
    id: entry.id,
    participantId: entry.userId,
    amount: Number(entry.amount),
    note: entry.note ?? '',
    periodKey: entry.periodKey ?? null,
    createdAt: parseChallengeDate(entry.createdAt)
  }))

  return {
    id: cloudChallenge.id,
    type: cloudChallenge.type ?? CHALLENGE_TYPE_QUANTITY,
    mode: cloudChallenge.mode ?? CHALLENGE_MODE_VERSUS,
    rule: cloudChallenge.rule ?? CHALLENGE_RULE_BEST,
    metric: cloudChallenge.metric ?? CHALLENGE_METRIC_QUANTITY,
    aggregation: cloudChallenge.aggregation ?? CHALLENGE_AGGREGATION_SUM,
    title: cloudChallenge.title ?? '',
    description: cloudChallenge.description ?? '',
    unit: cloudChallenge.unit ?? '',
    targetValue: cloudChallenge.targetValue === null ||
      cloudChallenge.targetValue === undefined
      ? null
      : Number(cloudChallenge.targetValue),
    timeWindowSeconds: cloudChallenge.timeWindowSeconds === null ||
      cloudChallenge.timeWindowSeconds === undefined
      ? null
      : Number(cloudChallenge.timeWindowSeconds),
    endsAt: cloudChallenge.endsAt ?? null,
    config: cloudChallenge.config ?? {},
    status: cloudChallenge.status ?? CHALLENGE_STATUS_ACTIVE,
    createdAt: parseChallengeDate(cloudChallenge.createdAt),
    updatedAt: parseChallengeDate(cloudChallenge.updatedAt),
    participants,
    entries,
    myRole: cloudChallenge.myRole ?? null,
    currentUserId,
    readonly: false
  }
}

/**
 * Wandelt eine alte lokale Challenge in das Anzeige-Modell um.
 * Sie bleibt schreibgeschützt.
 *
 * @param {Object} localChallenge Lokale Challenge
 * @returns {Object} Anzeige-Modell
 */
export function toLegacyChallengeView(localChallenge) {
  return {
    ...localChallenge,
    mode: CHALLENGE_MODE_VERSUS,
    rule: CHALLENGE_RULE_BEST,
    metric: CHALLENGE_METRIC_QUANTITY,
    aggregation: CHALLENGE_AGGREGATION_SUM,
    targetValue: null,
    timeWindowSeconds: null,
    endsAt: null,
    config: {},
    myRole: null,
    currentUserId: null,
    readonly: true
  }
}

/**
 * Sortiert Challenge-Ansichten stabil nach Erstellzeit (neueste zuerst).
 * Statuswechsel (annehmen, beenden, reopen) verschieben eine Karte nicht.
 *
 * @param {Array<Object>} views Challenge-Ansichten
 * @returns {Array<Object>} Sortierte Kopie
 */
export function sortChallengeViews(views) {
  return [...views].sort((a, b) => {
    const createdDiff = (Number(b.createdAt) || 0) - (Number(a.createdAt) || 0)

    if (createdDiff !== 0) {
      return createdDiff
    }

    return String(a.id).localeCompare(String(b.id))
  })
}

/**
 * @param {string|null} value ISO-Zeitstempel
 * @returns {number} Millisekunden oder 0
 */
function parseChallengeDate(value) {
  if (!value) {
    return 0
  }

  const time = Date.parse(value)

  return Number.isNaN(time) ? 0 : time
}
