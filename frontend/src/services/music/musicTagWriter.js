/**
 * -------------------------------------------------------------------------
 * Music Tag Writer (ID3v2 TXXX)
 *
 * Schreibt die HGC-Tags als TXXX-Frame (`HGC-TAGS`, JSON-Array) in eine MP3.
 * Es wird nur der ID3v2-Tag-Bereich neu geschrieben; die Audiodaten bleiben
 * unangetastet, weil die Tag-Größe gleich bleibt (Padding wird verbraucht).
 *
 * Grenzen:
 * - nur ID3v2.3/2.4 (kein ID3v1, kein ID3v2.2)
 * - kein Unsynchronisation-/DLI-Sonderfall
 * - nur wenn der Tag genug Padding hat (oder ein HGC-TAGS-Frame ersetzt wird)
 * - FLAC/OGG/M4A haben kein TXXX (dort bleibt es bei den HGC-Tags)
 * -------------------------------------------------------------------------
 */

import {fileSystemService} from '@/services/files/fileSystemService'

const TAG_DESCRIPTION = 'HGC-TAGS'
const TAG_DESCRIPTION_LOWER = TAG_DESCRIPTION.toLowerCase()

// Ziel-Padding beim Neubau des Tags (Platz für spätere Änderungen).
const TAG_PADDING_BYTES = 1024
// Obergrenze für den RAM-Weg (ganze Datei im Speicher). Größere Dateien
// werden nicht umgebaut – die Tags bleiben dann in HGC.
const MAX_REWRITE_BYTES = 150 * 1024 * 1024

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

function intToSyncSafe(value) {
  return new Uint8Array([
    (value >> 21) & 0x7f,
    (value >> 14) & 0x7f,
    (value >> 7) & 0x7f,
    value & 0x7f
  ])
}

function uint32ToBytes(value) {
  return new Uint8Array([
    (value >> 24) & 0xff,
    (value >> 16) & 0xff,
    (value >> 8) & 0xff,
    value & 0xff
  ])
}

function decodeString(bytes, encoding) {
  if (!bytes.length) {
    return ''
  }

  try {
    if (encoding === 0) {
      return new TextDecoder('iso-8859-1').decode(bytes)
    }

    if (encoding === 3) {
      return new TextDecoder('utf-8').decode(bytes)
    }

    if (encoding === 1) {
      if (bytes[0] === 0xff && bytes[1] === 0xfe) {
        return new TextDecoder('utf-16le').decode(bytes.subarray(2))
      }

      if (bytes[0] === 0xfe && bytes[1] === 0xff) {
        return new TextDecoder('utf-16be').decode(bytes.subarray(2))
      }

      return new TextDecoder('utf-16le').decode(bytes)
    }

    if (encoding === 2) {
      return new TextDecoder('utf-16be').decode(bytes)
    }
  } catch {
    return ''
  }

  return ''
}

/**
 * Parst den ID3v2-Tag-Rahmen (nicht die Audiodaten).
 *
 * @param {Uint8Array} bytes
 * @returns {{major: number, tagSize: number, tagEnd: number,
 *   framesStart: number, paddingStart: number,
 *   frames: Array<{id: string, raw: Uint8Array, dataStart: number,
 *     dataEnd: number, size: number}>}|null}
 */
export function parseId3Structure(bytes) {
  if (bytes.length < 10 ||
    bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
    return null
  }

  const major = bytes[3]
  const flags = bytes[5]

  if ((major !== 3 && major !== 4) || (flags && 0x80)) {
    return null
  }

  const tagSize = syncSafeToInt(bytes, 6)
  const tagEnd = Math.min(bytes.length, 10 + tagSize)
  let framesStart = 10

  if (flags && 0x40) {
    if (framesStart + 4 > tagEnd) {
      return null
    }

    framesStart += major === 4
      ? syncSafeToInt(bytes, framesStart)
      : uint32BE(bytes, framesStart) + 4
  }

  const frames = []
  let offset = framesStart

  while (offset + 10 <= tagEnd) {
    if (bytes[offset] === 0) {
      break
    }

    const id = String.fromCharCode(
      bytes[offset],
      bytes[offset + 1],
      bytes[offset + 2],
      bytes[offset + 3]
    )

    if (!/^[A-Z0-9]{4}$/.test(id)) {
      return null
    }

    const size = major === 4
      ? syncSafeToInt(bytes, offset + 4)
      : uint32BE(bytes, offset + 4)
    const dataStart = offset + 10
    const dataEnd = dataStart + size

    if (dataEnd > tagEnd) {
      return null
    }

    frames.push({
      id,
      raw: bytes.subarray(offset, dataEnd),
      dataStart,
      dataEnd,
      size
    })

    offset = dataEnd
  }

  return {
    major,
    tagSize,
    tagEnd,
    framesStart,
    paddingStart: offset,
    frames
  }
}

function splitTxxx(data) {
  if (!data.length) {
    return null
  }

  const encoding = data[0]
  const body = data.subarray(1)
  let separator = -1

  if (encoding === 1 || encoding === 2) {
    for (let index = 0; index + 1 < body.length; index += 2) {
      if (body[index] === 0 && body[index + 1] === 0) {
        separator = index
        break
      }
    }
  } else {
    separator = body.indexOf(0)
  }

  if (separator < 0) {
    return null
  }

  const terminatorLength = encoding === 1 || encoding === 2 ? 2 : 1

  return {
    description: decodeString(body.subarray(0, separator), encoding).trim(),
    value: decodeString(
      body.subarray(separator + terminatorLength),
      encoding
    ).trim()
  }
}

/**
 * Liest die HGC-Tags aus einem ID3v2-Tag.
 *
 * @param {Uint8Array} bytes
 * @returns {string[]|null} null = kein HGC-TAGS-Frame
 */
export function parseHgcTags(bytes) {
  const parsed = parseId3Structure(bytes)

  if (!parsed) {
    return null
  }

  for (const frame of parsed.frames) {
    if (frame.id !== 'TXXX') {
      continue
    }

    const value = splitTxxx(
      bytes.subarray(frame.dataStart, frame.dataEnd)
    )

    if (value?.description.toLowerCase() === TAG_DESCRIPTION_LOWER) {
      return parseTagValue(value.value)
    }
  }

  return null
}

/**
 * JSON-Array ist der neue Weg; alte/kommagetrennte Werte bleiben lesbar.
 *
 * @param {string} value
 * @returns {string[]}
 */
export function parseTagValue(value) {
  try {
    const parsed = JSON.parse(value)

    if (Array.isArray(parsed)) {
      return [...new Set(
        parsed.map(item => String(item).trim()).filter(Boolean)
      )]
    }
  } catch {
    // Fallback: getrennte Liste.
  }

  return [...new Set(
    String(value)
    .split(/[,;]+/)
    .map(item => item.trim())
    .filter(Boolean)
  )]
}

function encodeUtf8(text) {
  return new TextEncoder().encode(text)
}

function encodeUtf16(text) {
  const bytes = new Uint8Array(2 + text.length * 2)

  bytes[0] = 0xff
  bytes[1] = 0xfe

  for (let index = 0; index < text.length; index++) {
    const code = text.charCodeAt(index)

    bytes[2 + index * 2] = code & 0xff
    bytes[3 + index * 2] = code >> 8
  }

  return bytes
}

function buildTxxxFrame(value, major) {
  const encoding = major === 4 ? 3 : 1
  const description = major === 4
    ? encodeUtf8(TAG_DESCRIPTION)
    : encodeUtf16(TAG_DESCRIPTION)
  const text = major === 4
    ? encodeUtf8(value)
    : encodeUtf16(value)
  const terminator = major === 4 ? [0] : [0, 0]
  const data = new Uint8Array(
    1 + description.length + terminator.length + text.length
  )

  data[0] = encoding
  data.set(description, 1)
  data.set(terminator, 1 + description.length)
  data.set(text, 1 + description.length + terminator.length)

  const sizeBytes = major === 4
    ? intToSyncSafe(data.length)
    : uint32ToBytes(data.length)
  const frame = new Uint8Array(10 + data.length)

  frame.set([0x54, 0x58, 0x58, 0x58], 0) // TXXX
  frame.set(sizeBytes, 4)
  frame.set(data, 10)

  return frame
}

function buildTextFrame(frameId, value, major) {
  const text = String(value ?? '').trim()

  if (!text) {
    return null
  }

  const encoding = major === 4 ? 3 : 1
  const encoded = major === 4 ? encodeUtf8(text) : encodeUtf16(text)
  const data = new Uint8Array(1 + encoded.length)

  data[0] = encoding
  data.set(encoded, 1)

  const sizeBytes = major === 4
    ? intToSyncSafe(data.length)
    : uint32ToBytes(data.length)
  const frame = new Uint8Array(10 + data.length)

  frame.set([...frameId].map(char => char.charCodeAt(0)), 0)
  frame.set(sizeBytes, 4)
  frame.set(data, 10)

  return frame
}

function readFrameText(bytes, frame) {
  const data = bytes.subarray(frame.dataStart, frame.dataEnd)

  if (!data.length) {
    return ''
  }

  return decodeString(data.subarray(1), data[0]).trim()
}

function isHgcTxxxFrame(bytes, frame) {
  if (frame.id !== 'TXXX') {
    return false
  }

  const value = splitTxxx(bytes.subarray(frame.dataStart, frame.dataEnd))

  return value?.description.toLowerCase() === TAG_DESCRIPTION_LOWER
}

function concatBytes(parts) {
  const total = parts.reduce((sum, part) => sum + part.length, 0)
  const result = new Uint8Array(total)
  let offset = 0

  for (const part of parts) {
    result.set(part, offset)
    offset += part.length
  }

  return result
}

/**
 * Prüft, ob die Datei HGC-Tags enthält.
 *
 * @param {File} file
 * @returns {Promise<{ok: boolean, tags?: string[], reason?: string}>}
 */
export async function inspectTrackTags(file) {
  if (!file || file.size < 10) {
    return {ok: false, reason: 'no-id3'}
  }

  const head = new Uint8Array(await file.slice(0, 10).arrayBuffer())

  if (head[0] !== 0x49 || head[1] !== 0x44 || head[2] !== 0x33) {
    return {ok: false, reason: 'no-id3'}
  }

  const tagEnd = Math.min(file.size, 10 + syncSafeToInt(head, 6))
  const bytes = new Uint8Array(await file.slice(0, tagEnd).arrayBuffer())
  const tags = parseHgcTags(bytes)

  return tags
    ? {ok: true, tags}
    : {ok: false, reason: 'no-tags'}
}

/**
 * Prüft den freien Platz im vorhandenen ID3v2-Tag (Padding + ersetzbarer
 * HGC-TAGS-Frame). Nur zur Anzeige im Dialog – ändert nichts.
 *
 * @param {File} file
 * @returns {Promise<{ok: boolean, reason?: string, major?: number,
 *   freeBytes?: number, hasHgc?: boolean}>}
 */
export async function inspectTrackTagSpace(file) {
  if (!file || file.size < 10) {
    return {ok: false, reason: 'no-id3'}
  }

  const head = new Uint8Array(await file.slice(0, 10).arrayBuffer())

  if (head[0] !== 0x49 || head[1] !== 0x44 || head[2] !== 0x33) {
    return {ok: false, reason: 'no-id3'}
  }

  const tagEnd = Math.min(file.size, 10 + syncSafeToInt(head, 6))
  const bytes = new Uint8Array(await file.slice(0, tagEnd).arrayBuffer())
  const parsed = parseId3Structure(bytes)

  if (!parsed) {
    return {ok: false, reason: 'unsupported'}
  }

  const hgcFrame = parsed.frames.find(frame => isHgcTxxxFrame(bytes, frame))
  const freeBytes = Math.max(
    0,
    parsed.tagEnd - parsed.paddingStart + (hgcFrame ? hgcFrame.raw.length : 0)
  )

  return {
    ok: true,
    major: parsed.major,
    freeBytes,
    hasHgc: Boolean(hgcFrame)
  }
}

/**
 * Liest die Datei nach dem Schreiben erneut und prüft Tag + Audio-Anfang.
 *
 * @param {FileSystemFileHandle} fileHandle
 * @param {{tags?: string[], title?: string|null, artist?: string|null}} expected
 * @param {{expectedTagSize?: number, expectedAudioStart?: Uint8Array,
 *   expectedFileSize?: number}} [options]
 * @returns {Promise<boolean>}
 */
async function verifyTags(fileHandle, expected, options = {}) {
  const tags = expected.tags || []
  try {
    const file = await fileSystemService.readFile(fileHandle)

    if (!file || file.size < 10) {
      return false
    }

    if (typeof options.expectedFileSize === 'number' &&
      file.size !== options.expectedFileSize) {
      return false
    }

    const head = new Uint8Array(await file.slice(0, 10).arrayBuffer())

    if (head[0] !== 0x49 || head[1] !== 0x44 || head[2] !== 0x33) {
      return false
    }

    const tagSize = syncSafeToInt(head, 6)

    if (typeof options.expectedTagSize === 'number' &&
      tagSize !== options.expectedTagSize) {
      return false
    }

    const tagEnd = Math.min(file.size, 10 + tagSize)
    const bytes = new Uint8Array(await file.slice(0, tagEnd).arrayBuffer())
    const parsedTags = parseHgcTags(bytes)

    if (!tags.length) {
      // Leere Liste = Frame entfernt; ein leerer Frame wäre ebenfalls okay.
      if (parsedTags?.length) {
        return false
      }
    } else {
      if (!parsedTags || parsedTags.length !== tags.length) {
        return false
      }

      if (tags.some((tag, index) => tag !== parsedTags[index])) {
        return false
      }
    }

    const parsed = parseId3Structure(bytes)

    if (!parsed) {
      return false
    }

    const matchesText = (frameId, value) => {
      if (value === null || value === undefined) {
        return true
      }

      const frame = parsed.frames.find(item => item.id === frameId)
      const text = frame ? readFrameText(bytes, frame) : ''

      return text === String(value).trim()
    }

    if (!matchesText('TIT2', expected.title) ||
      !matchesText('TPE1', expected.artist)) {
      return false
    }

    if (expected.genres !== null && expected.genres !== undefined) {
      const genreFrame = parsed.frames.find(item => item.id === 'TCON')
      const actual = (genreFrame ? readFrameText(bytes, genreFrame) : '')
        .split(String.fromCharCode(0))
        .flatMap(part => part.split(','))
        .map(item => item.trim())
        .filter(Boolean)
      const wanted = expected.genres
        .map(item => String(item).trim())
        .filter(Boolean)

      if (actual.length !== wanted.length ||
        wanted.some((item, index) => item !== actual[index])) {
        return false
      }
    }

    const audioStart = options.expectedAudioStart

    if (audioStart?.length) {
      const after = new Uint8Array(
        await file.slice(tagEnd, tagEnd + audioStart.length).arrayBuffer()
      )

      if (after.length !== audioStart.length) {
        return false
      }

      if (audioStart.some((byte, index) => byte !== after[index])) {
        return false
      }
    }

    return true
  } catch {
    return false
  }
}

/**
 * Schreibt Metadaten in die MP3: HGC-Tags (TXXX), Titel (TIT2), Interpret
 * (TPE1).
 *
 * - `title`/`artist` = `null` → Frame bleibt unverändert; `''` → Frame wird
 *   entfernt; Text → Frame wird ersetzt.
 * - Passt alles in den vorhandenen Tag: nur Frames + Padding neu verteilen.
 * - Wächst der Tag: Neubau im RAM mit Ziel-Padding, danach Read-Back-Check.
 *
 * @param {FileSystemFileHandle} fileHandle
 * @param {{tags?: string[], title?: string|null, artist?: string|null}} data
 * @returns {Promise<{ok: boolean, reason?: string, mode?: 'patch'|'rebuild'}>}
 */
export async function writeTrackMetadata(fileHandle, data = {}) {
  const tags = Array.isArray(data.tags) ? data.tags : []
  const genres = data.genres === undefined ? null : (data.genres || [])
  const title = data.title === undefined ? null : data.title
  const artist = data.artist === undefined ? null : data.artist

  const file = await fileSystemService.readFile(fileHandle)

  if (!file || file.size < 10) {
    return {ok: false, reason: 'no-id3'}
  }

  const head = new Uint8Array(await file.slice(0, 10).arrayBuffer())

  if (head[0] !== 0x49 || head[1] !== 0x44 || head[2] !== 0x33) {
    return {ok: false, reason: 'no-id3'}
  }

  const tagEnd = Math.min(file.size, 10 + syncSafeToInt(head, 6))
  const bytes = new Uint8Array(await file.slice(0, tagEnd).arrayBuffer())
  const parsed = parseId3Structure(bytes)

  if (!parsed) {
    return {ok: false, reason: 'unsupported'}
  }

  // ID3v2.3/2.4 haben 4-Byte-Frame-IDs; v2.2 passt nicht zum Aufbau.
  if (parsed.major !== 3 && parsed.major !== 4) {
    return {ok: false, reason: 'unsupported'}
  }

  const newFrames = []

  // Leere Liste entfernt den Frame ganz, statt `[]` zu schreiben.
  if (tags.length) {
    newFrames.push(buildTxxxFrame(JSON.stringify(tags), parsed.major))
  }

  if (title !== null) {
    const frame = buildTextFrame('TIT2', title, parsed.major)

    if (frame) {
      newFrames.push(frame)
    }
  }

  if (artist !== null) {
    const frame = buildTextFrame('TPE1', artist, parsed.major)

    if (frame) {
      newFrames.push(frame)
    }
  }

  // Genre: chips → ein TCON-Frame (v2.4 null-getrennt, sonst Komma).
  if (genres !== null) {
    const list = genres.map(item => String(item).trim()).filter(Boolean)
    const value = parsed.major === 4 ? list.join('\u0000') : list.join(', ')
    const frame = buildTextFrame('TCON', value, parsed.major)

    if (frame) {
      newFrames.push(frame)
    }
  }

  const otherFrames = parsed.frames
  .filter(frame => !isHgcTxxxFrame(bytes, frame))
  .filter(frame => !(title !== null && frame.id === 'TIT2'))
  .filter(frame => !(artist !== null && frame.id === 'TPE1'))
  .filter(frame => !(genres !== null && frame.id === 'TCON'))
  .map(frame => frame.raw)
  const extendedHeader = bytes.subarray(10, parsed.framesStart)
  const frameBytes = concatBytes([...otherFrames, ...newFrames])
  const needed = extendedHeader.length + frameBytes.length
  const expected = {tags, genres, title, artist}

  // Fall 1: Platz reicht – Tag-Bereich bleibt gleich groß, Audio unberührt.
  if (needed <= parsed.tagSize) {
    const output = new Uint8Array(10 + parsed.tagSize)

    output.set(bytes.subarray(0, 10), 0)
    output.set(extendedHeader, 10)
    output.set(frameBytes, 10 + extendedHeader.length)

    // Tag-Bereich komplett schreiben; Audiodaten bleiben (keepExistingData).
    await fileSystemService.writeWhole(fileHandle, output)

    const verified = await verifyTags(fileHandle, expected, {
      expectedTagSize: parsed.tagSize
    })

    return verified
      ? {ok: true, mode: 'patch'}
      : {ok: false, reason: 'verify-failed'}
  }

  // Fall 2: Tag wächst – Neubau im RAM, nur bis zur definierten Obergrenze.
  if (file.size > MAX_REWRITE_BYTES) {
    return {ok: false, reason: 'too-large'}
  }

  /*
   * Audio-Bytes unverändert dahinter; Flags bereinigen: Unsynchronisation
   * (0x80) und Footer (0x10) werden nicht geschrieben.
   */
  const audio = new Uint8Array(await file.slice(parsed.tagEnd).arrayBuffer())
  const tagSize = needed + TAG_PADDING_BYTES
  const newTag = new Uint8Array(10 + tagSize)

  newTag.set(bytes.subarray(0, 5), 0)
  newTag[5] = (bytes[5] ?? 0) & 0x6f
  newTag.set(intToSyncSafe(tagSize), 6)
  newTag.set(extendedHeader, 10)
  newTag.set(frameBytes, 10 + extendedHeader.length)

  await fileSystemService.writeWhole(
    fileHandle,
    concatBytes([newTag, audio]),
    {keepExistingData: false}
  )

  const verified = await verifyTags(fileHandle, expected, {
    expectedTagSize: tagSize,
    expectedAudioStart: audio.subarray(0, 16),
    expectedFileSize: 10 + tagSize + audio.length
  })

  return verified
    ? {ok: true, mode: 'rebuild'}
    : {ok: false, reason: 'verify-failed'}
}

/**
 * Kompatibilitäts-Wrapper: schreibt nur die HGC-Tags.
 *
 * @param {FileSystemFileHandle} fileHandle
 * @param {string[]} tags
 */
export async function writeTrackTags(fileHandle, tags) {
  return writeTrackMetadata(fileHandle, {tags})
}
