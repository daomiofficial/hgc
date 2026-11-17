/**
 * -------------------------------------------------------------------------
 * Share Service
 *
 * Beschreibung:
 * Einzige Client-Schnittstelle für das zentrale Share-System.
 *
 * Aufgaben:
 * - Kind-Registry anwenden (Sanitize, Validierung, 256-KB-Limit)
 * - eingeloggte Shares (dauerhaft) und Gast-Shares (30 Tage) anlegen
 * - Gast-Links lokal inkl. Manage-Token verwalten
 * - Vorschau lesen, Importe zählen, Links widerrufen/löschen
 * - Legacy-Workout-Links (`/share/<id>.json`) weiterhin lesen
 *
 * Zielarchitektur und Datenmodell: `./README - Share.md`.
 * Supabase-RPCs: `supabase/migrations/20261117_share_links.sql`.
 * -------------------------------------------------------------------------
 */

import {supabase} from '@/services/supabase'
import {toFriendlyMessage} from '@/services/supabaseErrors'
import {storageService} from '@/services/storage/storageService'
import {STORAGE_KEYS} from '@/services/storage/storageKeys'
import {logError, logWarn} from '@/services/logging/appLogger'
import {
  getShareKind,
  SHARE_PAYLOAD_LIMIT_BYTES
} from '@/data/share/shareKinds'
import {
  createGuestShareLink as apiCreateGuestShareLink,
  createShareLink as apiCreateShareLink,
  deleteShareLink as apiDeleteShareLink,
  getSharedLink as apiGetSharedLink,
  listMyShareLinks as apiListMyShareLinks,
  revokeShareLink as apiRevokeShareLink,
  ShareError,
  trackShareImport as apiTrackShareImport
} from './shareApi'

export {ShareError, SHARE_PAYLOAD_LIMIT_BYTES}

export const GUEST_SHARE_LIFETIME_DAYS = 30

// region HELPERS

/**
 * UTF-8-Größe des Snapshots – identisch zur serverseitigen Prüfung.
 *
 * @param {*} value
 * @returns {number}
 */
export function measurePayloadBytes(value) {
  try {
    return new TextEncoder().encode(JSON.stringify(value)).length
  } catch {
    return Infinity
  }
}

/**
 * Baut die öffentliche Share-URL.
 * `QCLI_PUBLIC_SHARE_BASE_URL` überschreibt den aktuellen Origin, damit
 * dauerhafte Links nicht an Preview-/Pages-URLs hängen.
 *
 * @param {string} slug
 * @returns {string}
 */
export function buildShareUrl(slug) {
  const configured = String(
    import.meta.env.QCLI_PUBLIC_SHARE_BASE_URL ??
    import.meta.env.VITE_PUBLIC_SHARE_BASE_URL ??
    ''
  ).trim()
  const base = configured || window.location.origin

  return `${base.replace(/\/+$/, '')}/share/${encodeURIComponent(slug)}`
}

/**
 * Prüft, ob eine Session vorhanden ist.
 *
 * @returns {Promise<boolean>}
 */
export async function hasSession() {
  try {
    const {data} = await supabase.auth.getSession()

    return Boolean(data?.session?.user)
  } catch {
    return false
  }
}

/**
 * Kopiert Text in die Zwischenablage, mit Fallback für ältere Browser.
 *
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text)

    return true
  } catch {
    try {
      const area = document.createElement('textarea')

      area.value = text
      area.setAttribute('readonly', '')
      area.style.position = 'fixed'
      area.style.opacity = '0'
      document.body.appendChild(area)
      area.select()

      const copied = document.execCommand('copy')

      area.remove()

      return copied
    } catch (error) {
      console.warn('[share] Kopieren fehlgeschlagen:', error)

      return false
    }
  }
}

// endregion HELPERS


// region PREPARE

/**
 * Wendet die Kind-Registry an und prüft das harte Payload-Limit.
 *
 * @param {{kind: string, payload: Object, title?: string, description?: string}} input
 * @returns {{entry: Object, kind: string, payload: Object, title: string,
 *   description: string, payloadVersion: number, bytes: number}}
 */
export function prepareShareContent(input) {
  const entry = getShareKind(input?.kind)

  if (!entry) {
    throw new ShareError(
      'share_kind_invalid',
      'Dieser Inhaltstyp kann nicht geteilt werden.'
    )
  }

  const sanitized = entry.sanitize(input.payload ?? {})
  const problem = entry.validate(sanitized)

  if (problem) {
    throw new ShareError('share_payload_invalid', problem)
  }

  const title = String(
    input.title ?? entry.title(sanitized) ?? ''
  ).trim().slice(0, 120)

  if (!title) {
    throw new ShareError(
      'share_title_invalid',
      'Der Titel muss 1 bis 120 Zeichen lang sein.'
    )
  }

  const description = String(
    input.description ?? entry.description(sanitized) ?? ''
  ).trim().slice(0, 500)

  const bytes = measurePayloadBytes(sanitized)

  if (bytes > SHARE_PAYLOAD_LIMIT_BYTES) {
    throw new ShareError(
      'share_payload_too_large',
      'Dieser Inhalt ist zu groß für einen Share-Link (max. 256 KB).',
      {bytes, limit: SHARE_PAYLOAD_LIMIT_BYTES}
    )
  }

  return {
    entry,
    kind: input.kind,
    payload: sanitized,
    title,
    description,
    payloadVersion: entry.payloadVersion ?? 1,
    bytes
  }
}

// endregion PREPARE


// region CREATE

/**
 * Erstellt einen Share-Link. Eingeloggt dauerhaft, sonst als Gast-Link
 * mit 30 Tagen Laufzeit und lokal gespeichertem Manage-Token.
 *
 * @param {{kind: string, payload: Object, title?: string, description?: string}} input
 * @returns {Promise<{slug: string, url: string, guest: boolean,
 *   expiresAt: string|null, manageToken?: string, title: string, kind: string}>}
 */
export async function shareContent(input) {
  let prepared

  try {
    prepared = prepareShareContent(input)
  } catch (error) {
    if (error?.code === 'share_payload_too_large') {
      logWarn('share', 'share_payload_too_large', {
        kind: input?.kind,
        bytes: error.bytes,
        limit: SHARE_PAYLOAD_LIMIT_BYTES
      })
    }

    throw error
  }

  const authenticated = await hasSession()

  try {
    if (authenticated) {
      const result = await apiCreateShareLink({
        kind: prepared.kind,
        payload: prepared.payload,
        title: prepared.title,
        description: prepared.description,
        payloadVersion: prepared.payloadVersion
      })

      return {
        slug: result.slug,
        url: buildShareUrl(result.slug),
        guest: false,
        kind: prepared.kind,
        title: prepared.title,
        expiresAt: null
      }
    }

    const result = await apiCreateGuestShareLink({
      kind: prepared.kind,
      payload: prepared.payload,
      title: prepared.title,
      description: prepared.description,
      payloadVersion: prepared.payloadVersion
    })

    const share = {
      slug: result.slug,
      url: buildShareUrl(result.slug),
      guest: true,
      kind: prepared.kind,
      title: prepared.title,
      expiresAt: result.expiresAt ?? null,
      manageToken: result.manageToken
    }

    await rememberGuestShare({
      slug: share.slug,
      kind: share.kind,
      title: share.title,
      manageToken: share.manageToken,
      expiresAt: share.expiresAt,
      createdAt: result.createdAt ?? new Date().toISOString()
    }).catch(error => {
      // Der Link existiert bereits. Ein lokaler Speicherfehler darf den
      // Erstellungs-Flow nicht abbrechen; er kostet nur den Widerruf
      // auf diesem Gerät.
      logWarn('share', 'share_guest_store_failed', {
        code: error?.name ?? 'storage_failed'
      })
    })

    return share
  } catch (error) {
    const normalized = error instanceof ShareError
      ? error
      : new ShareError(
        'share_create_failed',
        toFriendlyMessage(error),
        {cause: error}
      )

    logError('share', 'share_create_failed', {
      kind: prepared.kind,
      code: normalized.code
    })

    throw normalized
  }
}

// endregion CREATE


// region READ / IMPORT

/**
 * Liest die öffentliche Vorschau eines Links.
 *
 * @param {string} slug
 * @returns {Promise<Object>}
 */
export async function getShareLink(slug) {
  const clean = String(slug ?? '').trim()

  if (!/^[A-Za-z0-9]{6,32}$/.test(clean)) {
    throw new ShareError(
      'share_not_found',
      'Dieser Link existiert nicht (mehr).'
    )
  }

  const data = await apiGetSharedLink(clean)

  return {
    ...data,
    url: buildShareUrl(data.slug)
  }
}

/**
 * Importiert einen geteilten Inhalt als Kopie und protokolliert Fehler
 * zentral, ohne den Nutzertext zu verändern.
 *
 * @param {string} kind
 * @param {Object} payload
 * @returns {Promise<Object>}
 */
export async function importSharedContent(kind, payload) {
  const entry = getShareKind(kind)

  if (!entry) {
    throw new ShareError(
      'share_kind_invalid',
      'Dieser Inhaltstyp kann nicht importiert werden.'
    )
  }

  try {
    return await entry.importPayload(payload)
  } catch (error) {
    logError('share', 'share_import_failed', {
      kind,
      code: error?.code ?? 'import_failed',
      message: String(error?.message ?? '').slice(0, 200)
    })

    throw error
  }
}

/**
 * Import-Zähler erhöhen. Fehler dürfen den Import nie blockieren.
 *
 * @param {string} slug
 * @returns {Promise<void>}
 */
export async function trackShareImport(slug) {
  try {
    await apiTrackShareImport(slug)
  } catch (error) {
    console.warn('[share] Import-Zähler konnte nicht erhöht werden:', error)
  }
}

/**
 * Legacy-Workout aus einer statischen JSON-Datei lesen.
 * Bleibt für alte `/share/<id>`-Links erhalten.
 *
 * @param {string} id
 * @returns {Promise<Object>}
 */
export async function getSharedWorkout(id) {
  const response = await fetch(`/share/${id}.json`)

  if (!response.ok) {
    throw new Error(`Shared workout not found: ${id}`)
  }

  return await response.json()
}

// endregion READ / IMPORT


// region MANAGE

/**
 * Widerruft einen Link. Bei Gast-Links wird der lokal gespeicherte
 * Manage-Token automatisch mitgeschickt.
 *
 * @param {string} slug
 * @returns {Promise<Object>}
 */
export async function revokeShareLink(slug) {
  const guest = await findGuestShare(slug)

  try {
    const result = await apiRevokeShareLink(slug, guest?.manageToken ?? null)

    if (guest) {
      await updateGuestShare(slug, {
        revokedAt: result?.revokedAt ?? new Date().toISOString()
      })
    }

    return result
  } catch (error) {
    logError('share', 'share_revoke_failed', {
      slug,
      guest: Boolean(guest),
      code: error?.code ?? 'revoke_failed'
    })

    throw error
  }
}

/**
 * Löscht einen eigenen Link endgültig.
 *
 * @param {string} slug
 * @returns {Promise<Object>}
 */
export async function deleteShareLink(slug) {
  const result = await apiDeleteShareLink(slug)

  await forgetGuestShare(slug)

  return result
}

/**
 * Eigene serverseitige Links (nur eingeloggt).
 *
 * @returns {Promise<Array>}
 */
export async function listMyShareLinks() {
  return apiListMyShareLinks()
}

// endregion MANAGE


// region GUEST STORAGE

async function readGuestShares() {
  const stored = await storageService.load(STORAGE_KEYS.shareLinks)

  return Array.isArray(stored) ? stored : []
}

async function writeGuestShares(shares) {
  await storageService.save(STORAGE_KEYS.shareLinks, shares)
}

/**
 * Lokale Gast-Links, neueste zuerst.
 *
 * @returns {Promise<Array>}
 */
export async function listGuestShares() {
  const shares = await readGuestShares()

  return shares
    .filter(entry => entry && entry.slug)
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))
}

/**
 * Einzelnen lokalen Gast-Link lesen.
 *
 * @param {string} slug
 * @returns {Promise<Object|null>}
 */
export async function findGuestShare(slug) {
  const shares = await readGuestShares()

  return shares.find(entry => entry.slug === slug) ?? null
}

/**
 * Gast-Link lokal merken (inkl. Manage-Token).
 *
 * @param {Object} entry
 * @returns {Promise<void>}
 */
export async function rememberGuestShare(entry) {
  const shares = await readGuestShares()
  const withoutDuplicate = shares.filter(item => item.slug !== entry.slug)

  withoutDuplicate.push({...entry})

  await writeGuestShares(withoutDuplicate)
}

/**
 * Lokalen Gast-Link aktualisieren.
 *
 * @param {string} slug
 * @param {Object} patch
 * @returns {Promise<void>}
 */
export async function updateGuestShare(slug, patch) {
  const shares = await readGuestShares()
  const next = shares.map(entry =>
    entry.slug === slug ? {...entry, ...patch} : entry
  )

  await writeGuestShares(next)
}

/**
 * Lokalen Eintrag entfernen (z. B. nach endgültigem Löschen).
 *
 * @param {string} slug
 * @returns {Promise<void>}
 */
export async function forgetGuestShare(slug) {
  const shares = await readGuestShares()
  const next = shares.filter(entry => entry.slug !== slug)

  await writeGuestShares(next)
}

// endregion GUEST STORAGE


// region NATIVE SHARE

/**
 * Öffnet den nativen Share-Dialog, sonst wird der Link kopiert.
 *
 * @param {{title?: string, text?: string, url: string}} input
 * @returns {Promise<'native'|'copied'|'cancelled'|'failed'>}
 */
export async function shareLink(input) {
  if (navigator.share) {
    try {
      await navigator.share({
        title: input.title,
        text: input.text,
        url: input.url
      })

      return 'native'
    } catch (error) {
      if (error?.name === 'AbortError') {
        return 'cancelled'
      }
    }
  }

  return (await copyToClipboard(input.url)) ? 'copied' : 'failed'
}

// endregion NATIVE SHARE
