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

const TAG_DESCRIPTION = 'HGC-TAGS'
const TAG_DESCRIPTION_LOWER = TAG_DESCRIPTION.toLowerCase()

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

  if ((major !== 3 && major !== 4) || (flags & 0x80)) {
    return null
  }

  const tagSize = syncSafeToInt(bytes, 6)
  const tagEnd = Math.min(bytes.length, 10 + tagSize)
  let framesStart = 10

  if (flags & 0x40) {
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
 * Schreibt die HGC-Tags in den vorhandenen ID3v2-Tag. Der Tag behält seine
 * Größe; nur Frames + Padding werden neu verteilt.
 *
 * @param {FileSystemFileHandle} fileHandle
 * @param {string[]} tags
 * @returns {Promise<{ok: boolean, reason?: string}>}
 */
export async function writeTrackTags(fileHandle, tags) {
  const file = await fileHandle.getFile()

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

  const newFrame = buildTxxxFrame(
    JSON.stringify(tags),
    parsed.major
  )
  const otherFrames = parsed.frames
  .filter(frame => !isHgcTxxxFrame(bytes, frame))
  .map(frame => frame.raw)
  const extendedHeader = bytes.subarray(10, parsed.framesStart)
  const frameBytes = concatBytes([...otherFrames, newFrame])

  if (extendedHeader.length + frameBytes.length > parsed.tagSize) {
    return {ok: false, reason: 'no-space'}
  }

  const output = new Uint8Array(10 + parsed.tagSize)

  output.set(bytes.subarray(0, 10), 0)
  output.set(extendedHeader, 10)
  output.set(frameBytes, 10 + extendedHeader.length)

  const writable = await fileHandle.createWritable({keepExistingData: true})

  try {
    await writable.write(output)
    await writable.close()
  } catch (error) {
    try {
      await writable.abort()
    } catch {
      // Aufräumen; der ursprüngliche Fehler zählt.
    }

    throw error
  }

  return {ok: true}
}
