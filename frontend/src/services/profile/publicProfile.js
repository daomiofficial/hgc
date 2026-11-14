/**
 * -------------------------------------------------------------------------
 * Öffentliches Profil (Name + Avatar)
 *
 * Beschreibung:
 * Package 1: Der lokale Charakterprofil-Name und `profiles.display_name`
 * sind derselbe öffentliche Anzeigename. Das lokale Profil ist der
 * Editor; diese Helfer gleichen beide Seiten ab.
 *
 * Regeln:
 * - Bewusst gesetzter Cloud-Name (`display_name_set_by_user`) gewinnt
 *   beim passiven Laden und wird lokal übernommen.
 * - Ist der Cloud-Name noch der E-Mail-Platzhalter, gewinnt der lokale
 *   Profilname und wird hochgeschrieben.
 * - Beim aktiven Speichern des Profils wird immer der lokale Stand
 *   veröffentlicht.
 * -------------------------------------------------------------------------
 */

import {getSessionInfo} from '@/services/auth/session'
import {
  getMyProfile,
  publishProfileAvatar,
  saveMyProfile
} from '@/services/challenges/friendService'

const MAX_PUBLIC_NAME_LENGTH = 40

// Default-Namen des Charakterprofils sind keine echten öffentlichen Namen.
const PLACEHOLDER_NAMES = new Set(['Neuer Charakter', 'New Character'])

export function isPlaceholderName(value) {
  const name = String(value || '').trim()

  return !name || PLACEHOLDER_NAMES.has(name)
}

function normalizeName(value) {
  return String(value || '').trim().slice(0, MAX_PUBLIC_NAME_LENGTH)
}

function normalizeAvatar(value) {
  return String(value || '').trim()
}

/**
 * Veröffentlicht den lokalen Stand (aktives Speichern).
 * Ohne angemeldete Sitzung passiert nichts.
 *
 * @param {{name: string, avatar: string}} profile Lokales Profil
 * @returns {Promise<boolean>} true, wenn veröffentlicht wurde
 */
export async function pushPublicProfile({name, avatar}) {
  const session = await getSessionInfo()

  if (!session) {
    return false
  }

  const publicName = normalizeName(name)
  const publicAvatar = normalizeAvatar(avatar)

  if (publicName && !isPlaceholderName(publicName)) {
    await saveMyProfile(publicName)
  }

  // Auch leer: Avatar entfernen soll das Cloud-Bild löschen.
  await publishProfileAvatar(publicAvatar)

  return true
}

/**
 * Passiver Abgleich beim Laden (Profilseite/Freundesliste).
 *
 * @param {{name: string, avatar: string, cloudProfile?: Object}} input
 * @returns {Promise<string|null>} Name, der lokal übernommen werden soll
 */
export async function syncPublicProfile({name, avatar, cloudProfile = null}) {
  const session = await getSessionInfo()

  if (!session) {
    return null
  }

  const cloud = cloudProfile ?? await getMyProfile()

  if (!cloud) {
    return null
  }

  const localName = normalizeName(name)
  const cloudName = normalizeName(cloud.display_name)
  const publicAvatar = normalizeAvatar(avatar)
  const explicitlySet = cloud.display_name_set_by_user === true

  if (explicitlySet) {
    if (publicAvatar) {
      await publishProfileAvatar(publicAvatar)
    }

    return cloudName && cloudName !== localName ? cloudName : null
  }

  // Platzhalter: lokaler Profilname ist die Quelle.
  if (localName && !isPlaceholderName(localName)) {
    await saveMyProfile(localName)
  }

  if (publicAvatar) {
    await publishProfileAvatar(publicAvatar)
  }

  return null
}
