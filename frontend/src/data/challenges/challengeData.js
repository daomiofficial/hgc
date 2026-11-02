/**
 * -------------------------------------------------------------------------
 * Challenge Data
 *
 * Beschreibung:
 * Zentrale Datenstruktur, Normalisierung und kleine Auswertungen für
 * Herausforderungen. Die eigentliche Persistenz liegt im Store.
 *
 * Das MVP kennt bewusst nur einen Challenge-Typ: das Mengen-Duell.
 * Weitere Typen (Streak, Check-in, ...) können später über dieselbe
 * Struktur ergänzt werden.
 * -------------------------------------------------------------------------
 */

export const CHALLENGE_TYPE_QUANTITY = 'quantity'

export const CHALLENGE_STATUS_PENDING = 'pending'
export const CHALLENGE_STATUS_ACTIVE = 'active'
export const CHALLENGE_STATUS_DECLINED = 'declined'
export const CHALLENGE_STATUS_FINISHED = 'finished'

const CHALLENGE_STATUS_ORDER = {
  [CHALLENGE_STATUS_PENDING]: 0,
  [CHALLENGE_STATUS_ACTIVE]: 1,
  [CHALLENGE_STATUS_DECLINED]: 2,
  [CHALLENGE_STATUS_FINISHED]: 3
}

/**
 * Erzeugt eine leere Herausforderung mit zwei Teilnehmern.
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
 * Repariert einen gespeicherten/gesyncten Challenge-Stand.
 * Fehlende Felder werden ergänzt, kaputte Einträge aussortiert.
 *
 * @param {*} raw Roher Challenge-Eintrag
 * @returns {Object|null} Reparierte Challenge oder null
 */
export function normalizeChallenge(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return null
  }

  const defaults = createEmptyChallenge()
  const participants = normalizeParticipants(raw.participants, defaults.participants)

  return {
    id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : defaults.id,
    type: CHALLENGE_TYPE_QUANTITY,
    title: typeof raw.title === 'string' ? raw.title : '',
    description: typeof raw.description === 'string' ? raw.description : '',
    unit: typeof raw.unit === 'string' ? raw.unit : '',
    status: raw.status === CHALLENGE_STATUS_FINISHED
      ? CHALLENGE_STATUS_FINISHED
      : CHALLENGE_STATUS_ACTIVE,
    createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : defaults.createdAt,
    updatedAt: Number.isFinite(raw.updatedAt) ? raw.updatedAt : defaults.updatedAt,
    participants,
    entries: normalizeEntries(raw.entries, participants)
  }
}

/**
 * Repariert ein ganzes Challenge-Array.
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
      id: typeof raw.id === 'string' && raw.id.length > 0 ? raw.id : fallback.id,
      name,
      color: index === 0 ? 'positive' : 'negative'
    }
  })
}

/**
 * Prüft Einträge und entfernt solche, die keinem Teilnehmer zugeordnet
 * werden können oder keinen gültigen Wert haben.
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
      createdAt: Number.isFinite(entry.createdAt) ? entry.createdAt : Date.now()
    }))
    .filter(entry => {
      return entry.participantId !== null &&
        Number.isFinite(entry.amount) &&
        entry.amount > 0
    })
}

/**
 * Summe aller Einträge eines Teilnehmers.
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
 * Prozentuale Anteile für die Fortschrittsleiste. Bei 0:0 wird 50/50
 * angezeigt, damit der Balken nicht leer wirkt. Die Summe ist immer 100.
 *
 * @param {Object} challenge Challenge
 * @returns {number[]} Prozentwerte in Teilnehmer-Reihenfolge
 */
export function getChallengePercentages(challenge) {
  const totals = getChallengeTotals(challenge)
  const grandTotal = totals.reduce((sum, entry) => sum + entry.total, 0)

  if (totals.length === 0) {
    return []
  }

  if (grandTotal <= 0) {
    return totals.map(() => Math.round(100 / totals.length))
  }

  const first = Math.round((totals[0].total / grandTotal) * 100)

  return [first, 100 - first]
}

/**
 * Wer liegt aktuell vorne?
 *
 * @param {Object} challenge Challenge
 * @returns {{tie: boolean, participant: Object|null, diff: number}} Ergebnis
 */
export function getChallengeLeader(challenge) {
  const totals = getChallengeTotals(challenge)
  const diff = Math.abs(totals[0].total - totals[1].total)

  if (diff === 0) {
    return {tie: true, participant: null, diff: 0}
  }

  return {
    tie: false,
    participant: totals[0].total > totals[1].total
      ? totals[0].participant
      : totals[1].participant,
    diff
  }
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
 * Wandelt eine Cloud-Challenge (Supabase) in das Anzeige-Modell der
 * ChallengeCard um. Das Modell ist kompatibel zum lokalen MVP, damit
 * dieselbe Karte beide Quellen darstellen kann.
 *
 * @param {Object} cloudChallenge Rohdaten aus challenge_overview
 * @param {string|null} currentUserId Aktueller User
 * @returns {Object} Anzeige-Modell
 */
export function toCloudChallengeView(cloudChallenge, currentUserId) {
  const participants = (cloudChallenge.participants ?? []).map(
    (participant, index) => ({
      id: participant.userId,
      name: participant.displayName,
      color: index === 0 ? 'positive' : 'negative',
      role: participant.role,
      acceptedAt: participant.acceptedAt
    })
  )

  const entries = (cloudChallenge.entries ?? []).map(entry => ({
    id: entry.id,
    participantId: entry.userId,
    amount: Number(entry.amount),
    note: entry.note ?? '',
    createdAt: parseChallengeDate(entry.createdAt)
  }))

  return {
    id: cloudChallenge.id,
    type: cloudChallenge.type ?? CHALLENGE_TYPE_QUANTITY,
    title: cloudChallenge.title ?? '',
    description: cloudChallenge.description ?? '',
    unit: cloudChallenge.unit ?? '',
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
 * Sie bleibt schreibgeschützt, damit der Altbestand sichtbar bleibt.
 *
 * @param {Object} localChallenge Lokale Challenge
 * @returns {Object} Anzeige-Modell
 */
export function toLegacyChallengeView(localChallenge) {
  return {
    ...localChallenge,
    myRole: null,
    currentUserId: null,
    readonly: true
  }
}

/**
 * Sortiert Challenge-Ansichten: offene Einladungen zuerst (eingehende
 * vor ausgehenden), dann aktive, abgelehnte und beendete.
 *
 * @param {Array<Object>} views Challenge-Ansichten
 * @returns {Array<Object>} Sortierte Kopie
 */
export function sortChallengeViews(views) {
  return [...views].sort((a, b) => {
    const statusA = CHALLENGE_STATUS_ORDER[a.status] ?? 9
    const statusB = CHALLENGE_STATUS_ORDER[b.status] ?? 9

    if (statusA !== statusB) {
      return statusA - statusB
    }

    if (a.status === CHALLENGE_STATUS_PENDING &&
        a.myRole !== b.myRole) {
      return a.myRole === 'opponent' ? -1 : 1
    }

    return b.updatedAt - a.updatedAt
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
