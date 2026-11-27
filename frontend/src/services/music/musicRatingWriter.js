/**
 * -------------------------------------------------------------------------
 * Music Rating Writer
 *
 * Schreibt die HGC-Bewertung als POPM-Rating in eine MP3. Bewusst klein:
 * Es wird nur der ID3v2-Tag gelesen, der POPM-Frame gesucht und genau ein
 * Byte (das Rating) an seiner Position ersetzt. Cover, Titel und alle
 * anderen Frames bleiben unangetastet; es gibt keinen Tag-Neuaufbau.
 *
 * Grenzen:
 * - nur ID3v2.3/2.4 (kein ID3v1, kein ID3v2.2)
 * - kein Unsynchronisation-/DLI-Sonderfall (dann Abbruch)
 * - nur vorhandene POPM-Frames; fehlt einer, wird nichts geschrieben
 * - FLAC/OGG/M4A haben kein POPM
 * -------------------------------------------------------------------------
 */

// Windows-/foobar-kompatible 5-Sterne-Skala (0 = unbewertet).
const POPM_BYTES = [0, 1, 64, 128, 196, 255]

function syncSafeToInt(bytes, offset) {
  return (
    ((bytes[offset] & 0x7f) << 21) |
    ((bytes[offset + 1] & 0x7f) << 14) |
    ((bytes[offset + 2] & 0x7f) << 7) |
    (bytes[offset + 3] & 0x7f)
  ) >>> 0
}

function uint32BE(bytes, offset) {
  return (
    (bytes[offset] << 24) |
    (bytes[offset + 1] << 16) |
    (bytes[offset + 2] << 8) |
    bytes[offset + 3]
  ) >>> 0
}

/**
 * Sterne (0–5) → POPM-Byte.
 *
 * @param {number} stars
 * @returns {number}
 */
export function starsToPopmByte(stars) {
  const value = Math.round(Number(stars))
  const clamped = Number.isFinite(value)
    ? Math.min(5, Math.max(0, value))
    : 0

  return POPM_BYTES[clamped]
}

/**
 * Sucht den POPM-Frame in einem ID3v2-Tag.
 *
 * @param {Uint8Array} bytes Tag inkl. 10-Byte-Header
 * @returns {{ok: true, ratingOffset: number, ratingByte: number}
 *   | {ok: false, reason: 'no-id3'|'no-popm'|'unsupported'|'malformed'}}
 */
export function parsePopmRating(bytes) {
  if (bytes.length < 10) {
    return {ok: false, reason: 'no-id3'}
  }

  if (bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
    return {ok: false, reason: 'no-id3'}
  }

  const major = bytes[3]
  const flags = bytes[5]

  if ((major !== 3 && major !== 4) || (flags & 0x80)) {
    return {ok: false, reason: 'unsupported'}
  }

  const tagEnd = Math.min(bytes.length, 10 + syncSafeToInt(bytes, 6))
  let offset = 10

  // Erweiterter Header: v2.3 zählt seine Größe nicht mit, v2.4 schon.
  if (flags & 0x40) {
    if (offset + 4 > tagEnd) {
      return {ok: false, reason: 'malformed'}
    }

    offset += major === 4
      ? syncSafeToInt(bytes, offset)
      : uint32BE(bytes, offset) + 4
  }

  while (offset + 10 <= tagEnd) {
    const id = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    )

    // Padding: ab hier folgen keine Frames mehr.
    if (bytes[offset] === 0) {
      break
    }

    const size = major === 4
      ? syncSafeToInt(bytes, offset + 4)
      : uint32BE(bytes, offset + 4)
    const frameFlags = bytes[offset + 9]
    let dataStart = offset + 10
    const dataEnd = dataStart + size

    if (size <= 0 || dataEnd > tagEnd) {
      break
    }

    if (id === 'POPM') {
      // Unsynchronisation/DLI verschieben den Rating-Offset – nicht raten.
      if (major === 4 && (frameFlags & 0x02)) {
        return {ok: false, reason: 'unsupported'}
      }

      // Gruppierung/Kompression/Verschlüsselung ändern das Datenlayout.
      const unsafeFlags = major === 4 ? 0x4c : 0xe0

      if (frameFlags & unsafeFlags) {
        return {ok: false, reason: 'unsupported'}
      }

      if (major === 4 && (frameFlags & 0x01)) {
        dataStart += 4
      }

      let cursor = dataStart

      while (cursor < dataEnd && bytes[cursor] !== 0) {
        cursor += 1
      }

      const ratingOffset = cursor + 1

      if (ratingOffset >= dataEnd) {
        return {ok: false, reason: 'malformed'}
      }

      return {
        ok: true,
        ratingOffset,
        ratingByte: bytes[ratingOffset]
      }
    }

    offset = dataEnd
  }

  return {ok: false, reason: 'no-popm'}
}

/**
 * Liest nur den ID3v2-Tag (nicht die Audiodaten) und sucht POPM.
 *
 * @param {File} file
 * @returns {Promise<{ok: boolean, reason?: string, ratingOffset?: number,
 *   ratingByte?: number}>}
 */
export async function inspectTrackRating(file) {
  if (!file || file.size < 10) {
    return {ok: false, reason: 'no-id3'}
  }

  const head = new Uint8Array(await file.slice(0, 10).arrayBuffer())

  if (head[0] !== 0x49 || head[1] !== 0x44 || head[2] !== 0x33) {
    return {ok: false, reason: 'no-id3'}
  }

  const tagEnd = Math.min(file.size, 10 + syncSafeToInt(head, 6))
  const bytes = new Uint8Array(await file.slice(0, tagEnd).arrayBuffer())

  return parsePopmRating(bytes)
}

/**
 * Ersetzt genau das Rating-Byte. `keepExistingData` verhindert, dass der
 * Rest der Datei neu geschrieben werden muss; der Browser committet beim
 * `close()` atomar über eine Temp-Datei.
 *
 * @param {FileSystemFileHandle} fileHandle
 * @param {number} ratingOffset
 * @param {number} stars 0–5
 * @returns {Promise<number>} geschriebenes Byte
 */
export async function writePopmRating(fileHandle, ratingOffset, stars) {
  const byte = starsToPopmByte(stars)
  const writable = await fileHandle.createWritable({keepExistingData: true})

  try {
    await writable.write({
      type: 'write',
      position: ratingOffset,
      data: new Uint8Array([byte])
    })
    await writable.close()
  } catch (error) {
    try {
      await writable.abort()
    } catch {
      // Abort ist nur Aufräumen – der ursprüngliche Fehler zählt.
    }

    throw error
  }

  return byte
}
