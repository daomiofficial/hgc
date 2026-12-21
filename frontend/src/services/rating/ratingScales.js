/**
 * -------------------------------------------------------------------------
 * Rating Scales (zentrale Bewertungs-Skalen)
 *
 * HGC-Bewertung ist immer 0–5 (0 = keine Bewertung). Native Datei-Tags
 * werden nur lesend gespiegelt und ausschließlich auf ausdrückliche Aktion
 * geschrieben. Dieses Modul ist rein (kein Datei-/Browser-Zugriff) und
 * mappt alle Phasen-1-Formate auf dieselbe 0–5-Skala:
 * - ID3 POPM: 0/fehlt = unrated, 1/64/128/196/255 = 1–5 Sterne
 * - Vorbis RATING: 0–5 (FMPS_RATING 0–1 nur als Lesefallback)
 * - MP4/M4A/M4B/MOV iTunes-Freeform RATING (0–5) + `rate` (1–100)
 *
 * WebM/Matroska (`Tags`/`SimpleTag` `RATING`) ist ab Phase 2 lesbar und
 * schreibbar, OGG/OGA/OPUS (Vorbis-Comment `RATING`) ab Phase 3.
 * AAC bleibt ein reines HGC-Format (Phase 1).
 * -------------------------------------------------------------------------
 */

export const FILE_RATING_STATUS = {
  ok: 'ok',
  none: 'none',
  unsupported: 'unsupported',
  error: 'error'
}

export const MUSIC_METADATA_VERSION = 3

// Audio-Formate der Phase 1 (Container für native Ratings).
const AUDIO_FORMATS = {
  mp3: 'id3',
  wav: 'id3',
  flac: 'vorbis',
  m4a: 'mp4',
  m4b: 'mp4',
  webm: 'matroska',
  ogg: 'ogg',
  oga: 'ogg',
  opus: 'ogg'
}

// Video-Formate der Phase 2 (MP4/MOV + WebM/Matroska).
const VIDEO_FORMATS = {
  mp4: 'mp4',
  mov: 'mp4',
  webm: 'matroska'
}

// Windows-/foobar-kompatible 5-Sterne-POPM-Skala (0 = unbewertet).
export const POPM_BYTES = [0, 1, 64, 128, 196, 255]

function clampStars(value) {
  const rating = Math.round(Number(value))
  return Number.isFinite(rating) ? Math.min(5, Math.max(0, rating)) : 0
}

export function normalizeHygRating(value) {
  return clampStars(value)
}

export function normalizeFileRatingStatus(value) {
  return Object.prototype.hasOwnProperty.call(FILE_RATING_STATUS, value)
    ? value
    : FILE_RATING_STATUS.none
}

function fileNameFrom(value) {
  if (typeof value === 'string') {
    return value
  }

  if (!value || typeof value !== 'object') {
    return ''
  }

  return String(
    value.fileName ||
    value.localFilePath ||
    value.name ||
    value.path ||
    value.audio?.fileName ||
    value.audio?.path ||
    ''
  )
}

export function getFileExtension(value) {
  const name = fileNameFrom(value)
  const match = /\.([^./\\?#]+)$/.exec(name)

  return match ? match[1].toLowerCase() : ''
}

/**
 * Liefert den Container-Schlüssel (`id3`|`vorbis`|`mp4`) oder `null`.
 * `kind`: 'audio' | 'video' | 'any' (Default).
 */
export function getRatingContainer(value, kind = 'any') {
  const extension = getFileExtension(value)
  const table = kind === 'audio'
    ? AUDIO_FORMATS
    : kind === 'video'
      ? VIDEO_FORMATS
      : {...AUDIO_FORMATS, ...VIDEO_FORMATS}

  return table[extension] || null
}

export function isRatingWriteSupported(value, kind = 'any') {
  return Boolean(getRatingContainer(value, kind))
}

// region POPM (ID3)

export function starsToPopmByte(stars) {
  return POPM_BYTES[clampStars(stars)]
}

export function popmByteToStars(byte) {
  const value = Number(byte)
  if (!Number.isFinite(value) || value <= 0) {
    return 0
  }

  return Math.min(5, Math.max(1, 1 + Math.round(((Math.min(255, value) - 1) / 254) * 4)))
}

// endregion

// region Vorbis Comment

export function starsToVorbisRating(stars) {
  const rating = clampStars(stars)
  return rating > 0 ? String(rating) : ''
}

export function parseVorbisRating(value) {
  const raw = String(value ?? '').trim()
  if (!raw) {
    return 0
  }

  const parsed = Number.parseFloat(raw.replace(',', '.'))
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0
  }

  // Phase-1-Konvention ist 0–5; ältere 0–100-Tags (Winamp/foobar) lesbar halten.
  if (parsed <= 5) {
    return clampStars(parsed)
  }

  if (parsed <= 100) {
    return Math.min(5, Math.max(1, clampStars(parsed / 20)))
  }

  return 5
}

export function parseFmpsRating(value) {
  const raw = String(value ?? '').trim()
  if (!raw) {
    return 0
  }

  const parsed = Number.parseFloat(raw.replace(',', '.'))
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0
  }

  // FMPS_RATING ist 0–1; andere Skalen tolerant mitnehmen.
  if (parsed <= 1) {
    return clampStars(parsed * 5)
  }

  if (parsed <= 5) {
    return clampStars(parsed)
  }

  if (parsed <= 100) {
    return Math.min(5, Math.max(1, clampStars(parsed / 20)))
  }

  return 5
}

// Matroska/WebM (Phase 2): TagName `RATING`, TagString 0–5.
export function starsToMatroskaRating(stars) {
  const rating = clampStars(stars)
  return rating > 0 ? String(rating) : ''
}

export function parseMatroskaRating(value) {
  const raw = String(value ?? '').trim()
  if (!raw) {
    return 0
  }

  const match = raw.replace(',', '.').match(/-?\d+(?:\.\d+)?/)
  if (!match) {
    return 0
  }

  const parsed = Number.parseFloat(match[0])
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0
  }

  if (parsed <= 5) {
    return clampStars(parsed)
  }

  if (parsed <= 100) {
    return Math.min(5, Math.max(1, clampStars(parsed / 20)))
  }

  return 5
}

// endregion

// region MP4 `rate` / Freeform RATING

export function starsToMp4Rate(stars) {
  const rating = clampStars(stars)
  return rating > 0 ? String(rating * 20) : ''
}

export function parseMp4Rate(value) {
  const raw = String(value ?? '').trim()
  if (!raw) {
    return 0
  }

  const parsed = Number.parseFloat(raw.replace(',', '.'))
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0
  }

  // `rate` ist üblicherweise 1–100; manche Player schreiben 1–5 direkt.
  if (parsed <= 5) {
    return clampStars(parsed)
  }

  if (parsed <= 100) {
    return Math.min(5, Math.max(1, clampStars(parsed / 20)))
  }

  return 5
}

export function starsToMp4FreeformRating(stars) {
  const rating = clampStars(stars)
  return rating > 0 ? String(rating) : ''
}

export function parseMp4FreeformRating(value) {
  const raw = String(value ?? '').trim()
  if (!raw) {
    return 0
  }

  const parsed = Number.parseFloat(raw.replace(',', '.'))
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return 0
  }

  // 0,8 = FMPS-artige 0–1-Skala; 1–5 = Sterne; 6–100 = Prozent/20.
  if (parsed <= 1 && !Number.isInteger(parsed)) {
    return clampStars(parsed * 5)
  }

  if (parsed <= 5) {
    return clampStars(parsed)
  }

  if (parsed <= 100) {
    return Math.min(5, Math.max(1, clampStars(parsed / 20)))
  }

  return 5
}

// endregion
