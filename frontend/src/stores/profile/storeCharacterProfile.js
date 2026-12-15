/**
 * -------------------------------------------------------------------------
 * Character Profile Store
 *
 * Beschreibung:
 * Verwaltet das Charakter-Profil (Demo 0.1): Profilkopf, eigene Werte und
 * die konfigurierbaren Anzeigefelder.
 *
 * Gespeichert wird ausschließlich über storageService. Die echten
 * Statistiken (Quests, Training, Skills) werden NICHT hier dupliziert,
 * sondern live aus den jeweiligen Stores gelesen.
 * -------------------------------------------------------------------------
 */

import {defineStore} from 'pinia'
import {ref} from 'vue'

import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {storageService} from '@/services/storage/storageService'
import {
  PROFILE_ATTRIBUTE_COLORS,
  PROFILE_FIELD_TYPE_IDS
} from '@/data/profile/profileFieldTypes'
import {
  normalizeCharacterPointStats
} from '@/data/profile/characterPoints'

export const AVATAR_SCALE_MIN = 1
export const AVATAR_SCALE_MAX = 4
export const DEFAULT_AVATAR_FIT = Object.freeze({x: 0, y: 0, scale: 1})

const DEFAULT_PROFILE = {
  name: 'Neuer Charakter',
  title: 'Growth Seeker',
  motto: 'Wachstum ist ein Weg, kein Ziel.',
  avatar: '',
  avatarFit: {...DEFAULT_AVATAR_FIT},
  // Bevorzugtes Wort für Seiten-/Menütitel: 'character' (Charakter/Character,
  // Default) oder 'profile' (Profil/Profile).
  labelWord: 'character',
  createdAt: Date.now()
}

const DEFAULT_ATTRIBUTES = [
  {id: 'focus', name: 'Fokus', value: 35, color: 'primary'},
  {id: 'strength', name: 'Kraft', value: 30, color: 'deep-orange'},
  {id: 'endurance', name: 'Ausdauer', value: 25, color: 'teal'},
  {id: 'discipline', name: 'Disziplin', value: 40, color: 'amber'},
  {id: 'balance', name: 'Balance', value: 30, color: 'indigo'}
]

function clampValue(value, fallback = 0) {
  const number = Number(value)

  if (!Number.isFinite(number)) {
    return fallback
  }

  return Math.min(100, Math.max(0, Math.round(number)))
}

function clampNumber(value, min, max, fallback = min) {
  const number = Number(value)

  if (!Number.isFinite(number)) {
    return fallback
  }

  // Erst klemmen, dann runden: Die Grenze selbst kann durch
  // ((scale - 1) / 2) * 100 krumme Float-Werte haben (z.B. 7.99999999).
  return Math.round(Math.min(max, Math.max(min, number)) * 100) / 100
}

/**
 * Normalisiert den Bildausschnitt des Profilbilds.
 *
 * x/y sind Prozent-Offsets der Bildfläche, scale ist der Zoom. Der maximal
 * erlaubte Offset hängt direkt vom Zoom ab: Bei scale = 1 ist kein Versatz
 * möglich, sonst würden Ränder im runden Avatar sichtbar.
 *
 * @param {{x?: number, y?: number, scale?: number}} fit
 * @returns {{x: number, y: number, scale: number}}
 */
export function normalizeAvatarFit(fit) {
  const source = fit && typeof fit === 'object' ? fit : {}
  const scale = clampNumber(
    source.scale,
    AVATAR_SCALE_MIN,
    AVATAR_SCALE_MAX,
    AVATAR_SCALE_MIN
  )
  const maxOffset = ((scale - 1) / 2) * 100

  return {
    x: clampNumber(source.x, -maxOffset, maxOffset, 0),
    y: clampNumber(source.y, -maxOffset, maxOffset, 0),
    scale
  }
}

function normalizeProfile(profile) {
  const source = profile && typeof profile === 'object' ? profile : {}

  return {
    name: String(source.name ?? DEFAULT_PROFILE.name).trim()
      || DEFAULT_PROFILE.name,
    title: String(source.title ?? '').trim(),
    motto: String(source.motto ?? '').trim(),
    avatar: typeof source.avatar === 'string' ? source.avatar : '',
    avatarFit: normalizeAvatarFit(source.avatarFit),
    labelWord: source.labelWord === 'profile' ? 'profile' : 'character',
    createdAt: Number.isFinite(source.createdAt)
      ? source.createdAt
      : Date.now()
  }
}

function normalizeAttribute(attribute) {
  const source = attribute && typeof attribute === 'object'
    ? attribute
    : {}

  const color = PROFILE_ATTRIBUTE_COLORS.includes(source.color)
    ? source.color
    : PROFILE_ATTRIBUTE_COLORS[0]

  return {
    id: typeof source.id === 'string' && source.id
      ? source.id
      : crypto.randomUUID(),
    name: String(source.name ?? '').trim() || 'Neuer Wert',
    value: clampValue(source.value),
    color
  }
}

function normalizeAttributes(attributes) {
  if (!Array.isArray(attributes)) {
    return DEFAULT_ATTRIBUTES.map(normalizeAttribute)
  }

  return attributes.map(normalizeAttribute)
}

function normalizeFields(fields) {
  if (!Array.isArray(fields)) {
    return []
  }

  return fields
    .filter(field => field && PROFILE_FIELD_TYPE_IDS.includes(field.type))
    .map(field => {
      const normalized = {
        id: typeof field.id === 'string' && field.id
          ? field.id
          : crypto.randomUUID(),
        type: field.type
      }

      if (field.type === 'points') {
        normalized.points = normalizeCharacterPointStats(field.points)
      }

      return normalized
    })
}

export const useCharacterProfileStore = defineStore(
  'characterProfile',
  () => {

    // region STATE

    const profile = ref(normalizeProfile(DEFAULT_PROFILE))
    const attributes = ref(DEFAULT_ATTRIBUTES.map(normalizeAttribute))
    const fields = ref([])

    // endregion STATE


    // region FUNCTIONS

    async function loadStore() {
      const stored = await storageService.load(
        STORAGE_KEYS.characterProfile
      )

      if (!stored || typeof stored !== 'object') {
        return
      }

      profile.value = normalizeProfile(stored.profile)
      attributes.value = normalizeAttributes(stored.attributes)
      fields.value = normalizeFields(stored.fields)
    }

    async function saveStore() {
      await storageService.save(
        STORAGE_KEYS.characterProfile,
        {
          profile: profile.value,
          attributes: attributes.value,
          fields: fields.value
        }
      )
    }

    function resetStore() {
      profile.value = normalizeProfile(DEFAULT_PROFILE)
      attributes.value = DEFAULT_ATTRIBUTES.map(normalizeAttribute)
      fields.value = []

      saveStore()
    }

    // endregion FUNCTIONS


    // region PROFILE

    async function updateProfile(patch) {
      profile.value = normalizeProfile({
        ...profile.value,
        ...(patch ?? {}),
        createdAt: profile.value.createdAt
      })

      // Bewusst awaiten: Der Dialog soll erst schließen, wenn der neue
      // Stand wirklich im Storage liegt (und Fehler sichtbar werden).
      await saveStore()
    }

    // endregion PROFILE


    // region ATTRIBUTES

    function setAttributes(nextAttributes) {
      attributes.value = normalizeAttributes(nextAttributes)

      saveStore()
    }

    // endregion ATTRIBUTES


    // region FIELDS

    function addField(type) {
      if (!PROFILE_FIELD_TYPE_IDS.includes(type)) {
        return null
      }

      const field = {
        id: crypto.randomUUID(),
        type
      }

      if (type === 'points') {
        field.points = []
      }

      fields.value = [...fields.value, field]

      saveStore()

      return field
    }

    function updateFieldType(id, type) {
      if (!PROFILE_FIELD_TYPE_IDS.includes(type)) {
        return
      }

      fields.value = fields.value.map(field =>
        field.id === id
          ? {...field, type}
          : field
      )

      saveStore()
    }

    /**
     * Speichert die ausgewählten Eigenschaften eines Charakterpunkte-
     * Feldes (Reihenfolge = Anzeige-Reihenfolge).
     */
    function updateFieldPoints(id, points) {
      const normalized = normalizeCharacterPointStats(points)

      fields.value = fields.value.map(field =>
        field.id === id
          ? {...field, points: normalized}
          : field
      )

      saveStore()
    }

    function removeField(id) {
      fields.value = fields.value.filter(field => field.id !== id)

      saveStore()
    }

    // endregion FIELDS


    // region INITIALIZATION

    loadStore()

    // endregion INITIALIZATION


    // region PUBLIC API

    return {
      profile,
      attributes,
      fields,

      loadStore,
      saveStore,
      resetStore,

      updateProfile,
      setAttributes,

      addField,
      updateFieldType,
      updateFieldPoints,
      removeField
    }

    // endregion PUBLIC API
  }
)
