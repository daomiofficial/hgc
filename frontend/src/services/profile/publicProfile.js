/**
 * -------------------------------------------------------------------------
 * Öffentliches Profil (Name + Avatar + Primärfarbe)
 *
 * Beschreibung:
 * Package 1: Der lokale Charakterprofil-Name und `profiles.display_name`
 * sind derselbe öffentliche Anzeigename. Das lokale Profil ist der
 * Editor; diese Helfer gleichen beide Seiten ab. Die App-Primärfarbe
 * (`hgc-config`) wird zusätzlich als öffentliche Profilfarbe abgeglichen
 * (Cloud-Farbe gewinnt, fehlende Farbe wird hochgeladen).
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
import {useStoreConfig} from '@/stores/storeConfig'
import {normalizeHexColor} from '@/utils/colorUtils'
import {
  getMyProfile,
  publishProfileAvatar,
  publishProfilePrimaryColor,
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
export async function pushPublicProfile({name, avatar, primaryColor}) {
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

  try {
    const storeConfig = useStoreConfig()
    await storeConfig.ready
    const publicPrimaryColor = normalizeHexColor(
      primaryColor ?? storeConfig.activeColorPrimary
    )

    if (publicPrimaryColor) {
      await publishProfilePrimaryColor(publicPrimaryColor)
    }
  } catch (error) {
    console.warn('Primärfarbe konnte nicht veröffentlicht werden:', error)
  }

  return true
}

/**
 * Veröffentlicht ausschließlich die Primärfarbe (z. B. nach Änderung in den
 * Einstellungen). Ohne Session oder gültige Hex-Farbe passiert nichts.
 *
 * @param {string} primaryColor Lokale Primärfarbe
 * @returns {Promise<boolean>} true, wenn veröffentlicht wurde
 */
export async function pushPublicPrimaryColor(primaryColor) {
  const session = await getSessionInfo()

  if (!session) {
    return false
  }

  const color = normalizeHexColor(primaryColor)

  if (!color) {
    return false
  }

  await publishProfilePrimaryColor(color)

  return true
}

/**
 * Gleicht die öffentliche Primärfarbe ab: Eine gesetzte Cloud-Farbe wird
 * lokal übernommen; fehlt sie, wird die lokale Farbe hochgeladen. Damit
 * sehen Freunde dieselbe Farbe wie der Nutzer selbst.
 *
 * @param {{cloudProfile?: Object}} [options] Bereits geladenes Profil
 * @returns {Promise<string>} Wirksame Hex-Farbe oder ''
 */
export async function syncPublicPrimaryColor({cloudProfile = null} = {}) {
  const session = await getSessionInfo()

  if (!session) {
    return ''
  }

  const cloud = cloudProfile ?? await getMyProfile()

  if (!cloud) {
    return ''
  }

  const storeConfig = useStoreConfig()

  await storeConfig.ready

  const localColor = normalizeHexColor(storeConfig.activeColorPrimary)
  const cloudColor = normalizeHexColor(cloud.primary_color)

  if (cloudColor) {
    if (cloudColor !== localColor) {
      storeConfig.settings.colorPrimaryLight = cloudColor
      storeConfig.applyColors()
      await storeConfig.saveStore()
    }

    return cloudColor
  }

  if (localColor) {
    await publishProfilePrimaryColor(localColor)
    return localColor
  }

  return ''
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

    await syncPrimaryColorSafely(cloud)

    return cloudName && cloudName !== localName ? cloudName : null
  }

  // Platzhalter: lokaler Profilname ist die Quelle.
  if (localName && !isPlaceholderName(localName)) {
    await saveMyProfile(localName)
  }

  if (publicAvatar) {
    await publishProfileAvatar(publicAvatar)
  }

  await syncPrimaryColorSafely(cloud)

  return null
}

/**
 * Farbsync darf den Name-/Avatar-Abgleich nie abbrechen.
 *
 * @param {Object} cloud Cloud-Profil
 */
async function syncPrimaryColorSafely(cloud) {
  try {
    await syncPublicPrimaryColor({cloudProfile: cloud})
  } catch (error) {
    console.warn('Primärfarbe konnte nicht abgeglichen werden:', error)
  }
}
