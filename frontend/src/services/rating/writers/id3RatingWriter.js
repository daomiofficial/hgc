/**
 * -------------------------------------------------------------------------
 * ID3 Rating Writer (MP3 + WAV)
 *
 * Liest und schreibt POPM (Rating-Byte) in ID3v2.3/2.4-Tags. Vorhandene
 * Frames bleiben unverändert; nur POPM-Frames werden ersetzt/entfernt.
 * 0 Sterne entfernt POPM komplett. Bei MP3 liegt der Tag am Dateianfang,
 * bei WAV als `id3 `-Chunk in RIFF. Größenänderungen werden atomar per
 * Segment-Rewrite geschrieben, Audiodaten bleiben unangetastet.
 * -------------------------------------------------------------------------
 */

import {fileSystemService} from '@/services/files/fileSystemService'
import {
  popmByteToStars,
  starsToPopmByte
} from '@/services/rating/ratingScales'

const MAX_TAG_BYTES = 64 * 1024 * 1024
const MAX_WAV_CHUNKS = 100000
const TAG_PADDING_BYTES = 512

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
    (value >>> 24) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 8) & 0xff,
    value & 0xff
  ])
}

function leUint32ToBytes(value) {
  return new Uint8Array([
    value & 0xff,
    (value >>> 8) & 0xff,
    (value >>> 16) & 0xff,
    (value >>> 24) & 0xff
  ])
}

function concatBytes(parts) {
  const total = parts.reduce((sum, part) => sum + (part?.length || 0), 0)
  const result = new Uint8Array(total)
  let offset = 0

  for (const part of parts) {
    if (part?.length) {
      result.set(part, offset)
      offset += part.length
    }
  }

  return result
}

function bytesEqual(a, b) {
  if (!a || !b || a.length !== b.length) {
    return false
  }

  for (let index = 0; index < a.length; index += 1) {
    if (a[index] !== b[index]) {
      return false
    }
  }

  return true
}

function isId3Magic(bytes) {
  return bytes.length >= 3 &&
    bytes[0] === 0x49 &&
    bytes[1] === 0x44 &&
    bytes[2] === 0x33
}

/**
 * Parst einen ID3v2.3/2.4-Tag (Bytes ab dem ID3-Header).
 */
export function parseId3Tag(bytes) {
  if (!bytes || bytes.length < 10 || !isId3Magic(bytes)) {
    return {ok: false, reason: 'no-id3'}
  }

  const major = bytes[3]
  const flags = bytes[5]

  if (major !== 3 && major !== 4) {
    return {ok: false, reason: 'unsupported'}
  }

  if (flags && 0x80) {
    return {ok: false, reason: 'unsupported'}
  }

  if (major === 4 && (flags && 0x10)) {
    return {ok: false, reason: 'unsupported'}
  }

  const tagSize = syncSafeToInt(bytes, 6)
  if (tagSize < 0 || tagSize > MAX_TAG_BYTES) {
    return {ok: false, reason: 'malformed'}
  }

  const tagEnd = Math.min(bytes.length, 10 + tagSize)
  let framesStart = 10

  if (flags && 0x40) {
    if (framesStart + 4 > tagEnd) {
      return {ok: false, reason: 'malformed'}
    }

    const extSize = major === 4
      ? syncSafeToInt(bytes, framesStart)
      : uint32BE(bytes, framesStart) + 4

    if (extSize < 4 || framesStart + extSize > tagEnd) {
      return {ok: false, reason: 'malformed'}
    }

    framesStart += extSize
  }

  const extendedHeader = bytes.subarray(10, framesStart)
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
      return {ok: false, reason: 'malformed'}
    }

    const size = major === 4
      ? syncSafeToInt(bytes, offset + 4)
      : uint32BE(bytes, offset + 4)
    const dataStart = offset + 10
    const dataEnd = dataStart + size

    if (size <= 0 || dataEnd > tagEnd) {
      return {ok: false, reason: 'malformed'}
    }

    frames.push({
      id,
      raw: bytes.subarray(offset, dataEnd),
      dataStart,
      dataEnd,
      flags: bytes[offset + 9] || 0,
      size
    })

    offset = dataEnd
  }

  return {
    ok: true,
    major,
    flags,
    tagSize,
    tagEnd,
    framesStart,
    extendedHeader,
    frames
  }
}

function popmFrameIsUnsafe(frame, major) {
  const unsafeFlags = major === 4 ? 0x4c : 0xe0
  return Boolean(frame.flags & unsafeFlags)
}

function readPopmFrames(parsed, bytes) {
  const entries = []
  let malformed = false

  for (const frame of parsed.frames) {
    if (frame.id !== 'POPM') {
      continue
    }

    if (popmFrameIsUnsafe(frame, parsed.major)) {
      continue
    }

    const data = bytes.subarray(frame.dataStart, frame.dataEnd)
    let separator = -1

    for (let index = 0; index < data.length; index += 1) {
      if (data[index] === 0) {
        separator = index
        break
      }
    }

    if (separator < 0 || separator + 1 >= data.length) {
      malformed = true
      continue
    }

    entries.push({
      ratingByte: data[separator + 1],
      email: data.subarray(0, separator)
    })
  }

  return {entries, malformed}
}

function detectId3Rating(parsed, bytes) {
  const {entries, malformed} = readPopmFrames(parsed, bytes)

  if (!entries.length) {
    return {
      rating: 0,
      hasPopm: false,
      malformed,
      email: new Uint8Array(0)
    }
  }

  const ratingByte = entries.reduce(
    (max, entry) => Math.max(max, entry.ratingByte),
    0
  )

  return {
    rating: popmByteToStars(ratingByte),
    hasPopm: true,
    malformed: false,
    email: entries[0].email
  }
}

function buildPopmFrame(stars, major, emailBytes) {
  const byte = starsToPopmByte(stars)
  const email = emailBytes?.length ? emailBytes : new Uint8Array(0)
  const data = new Uint8Array(email.length + 2)

  data.set(email, 0)
  data[email.length] = 0
  data[email.length + 1] = byte

  const sizeBytes = major === 4
    ? intToSyncSafe(data.length)
    : uint32ToBytes(data.length)
  const frame = new Uint8Array(10 + data.length)

  frame.set([0x50, 0x4f, 0x50, 0x4d], 0) // POPM
  frame.set(sizeBytes, 4)
  frame[8] = 0
  frame[9] = 0
  frame.set(data, 10)

  return frame
}

function buildId3Tag({major, flags, extendedHeader, frameRaws, tagSize}) {
  const ext = extendedHeader || new Uint8Array(0)
  const frames = concatBytes(frameRaws)
  const needed = ext.length + frames.length

  if (tagSize < needed) {
    return null
  }

  const total = 10 + tagSize
  const output = new Uint8Array(total)
  const header = output.subarray(0, 10)

  header[0] = 0x49
  header[1] = 0x44
  header[2] = 0x33
  header[3] = major
  header[4] = 0
  header[5] = flags & 0x60
  header.set(intToSyncSafe(tagSize), 6)
  output.set(ext, 10)
  output.set(frames, 10 + ext.length)

  return output
}

function buildTagForFrames(parsed, stars, targetTagSize = null) {
  const otherRaws = parsed.frames
    .filter(frame => frame.id !== 'POPM')
    .map(frame => frame.raw)
  const email = parsed.popmEmail || new Uint8Array(0)
  const frameRaws = [...otherRaws]

  if (stars > 0) {
    frameRaws.push(buildPopmFrame(stars, parsed.major, email))
  }

  const extLength = parsed.extendedHeader?.length || 0
  const framesLength = frameRaws.reduce((sum, raw) => sum + raw.length, 0)
  const needed = extLength + framesLength
  const tagSize = targetTagSize !== null && targetTagSize >= needed
    ? targetTagSize
    : needed + TAG_PADDING_BYTES

  return buildId3Tag({
    major: parsed.major,
    flags: parsed.flags,
    extendedHeader: parsed.extendedHeader,
    frameRaws,
    tagSize
  })
}

function emptyParsedTag() {
  return {
    ok: true,
    major: 3,
    flags: 0,
    tagSize: 0,
    tagEnd: 0,
    framesStart: 10,
    extendedHeader: new Uint8Array(0),
    frames: [],
    popmEmail: new Uint8Array(0)
  }
}

async function readBytes(file, start, end) {
  return new Uint8Array(await file.slice(start, end).arrayBuffer())
}

async function readMp3Tag(file) {
  if (!file || file.size < 10) {
    return {exists: false, parsed: null, bytes: null, tagEnd: 0}
  }

  const head = await readBytes(file, 0, 10)
  if (!isId3Magic(head)) {
    return {exists: false, parsed: null, bytes: null, tagEnd: 0}
  }

  const tagSize = syncSafeToInt(head, 6)
  if (tagSize > MAX_TAG_BYTES) {
    return {exists: true, error: 'too-large'}
  }

  const tagEnd = Math.min(file.size, 10 + tagSize)
  const bytes = await readBytes(file, 0, tagEnd)
  const parsed = parseId3Tag(bytes)

  if (!parsed.ok) {
    return {exists: true, error: parsed.reason}
  }

  return {exists: true, parsed, bytes, tagEnd: 10 + tagSize}
}

async function readWavInfo(file) {
  if (!file || file.size < 12) {
    return {ok: false, reason: 'no-id3'}
  }

  const head = await readBytes(file, 0, 12)
  const riff = String.fromCharCode(head[0], head[1], head[2], head[3])
  const wave = String.fromCharCode(head[8], head[9], head[10], head[11])

  if (riff !== 'RIFF' || wave !== 'WAVE') {
    return {ok: false, reason: 'malformed'}
  }

  const view = new DataView(head.buffer, head.byteOffset, head.byteLength)
  const riffSize = view.getUint32(4, true)
  const chunks = []
  let offset = 12
  let guard = 0

  while (offset + 8 <= file.size) {
    if (guard >= MAX_WAV_CHUNKS) {
      // Chunk-Limit erreicht: nicht still abbrechen, sonst könnte der Writer
      // später blind einen zweiten `id3 `-Chunk anhängen.
      return {ok: false, reason: 'malformed'}
    }

    guard += 1
    const header = await readBytes(file, offset, offset + 8)
    const id = String.fromCharCode(header[0], header[1], header[2], header[3])
    const chunkView = new DataView(header.buffer, header.byteOffset, 8)
    const size = chunkView.getUint32(4, true)
    const dataStart = offset + 8
    const dataEnd = dataStart + size

    if (dataEnd > file.size) {
      return {ok: false, reason: 'malformed'}
    }

    chunks.push({id, offset, size, dataStart, dataEnd})
    offset = dataEnd + (size & 1)
  }

  return {ok: true, riffSize, chunks}
}

function findId3Chunk(chunks) {
  return chunks.find(chunk => chunk.id.trim().toLowerCase() === 'id3') || null
}

/**
 * Liest das POPM-Rating (MP3/WAV). Wirft nicht; Fehler werden als Status
 * `error` gemeldet, damit Scans weiterlaufen.
 */
export async function readRating(file, {container = 'id3'} = {}) {
  try {
    if (container === 'wav') {
      const info = await readWavInfo(file)
      if (!info.ok) {
        return {rating: 0, status: 'error', reason: info.reason}
      }

      const chunk = findId3Chunk(info.chunks)
      if (!chunk) {
        return {rating: 0, status: 'none'}
      }

      if (chunk.size > MAX_TAG_BYTES) {
        return {rating: 0, status: 'error', reason: 'too-large'}
      }

      const bytes = await readBytes(file, chunk.dataStart, chunk.dataEnd)
      const parsed = parseId3Tag(bytes)

      if (!parsed.ok) {
        return {rating: 0, status: 'error', reason: parsed.reason}
      }

      const detected = detectId3Rating(parsed, bytes)
      if (detected.malformed && !detected.hasPopm) {
        return {rating: 0, status: 'error', reason: 'malformed'}
      }

      return {
        rating: detected.rating,
        status: detected.rating > 0 ? 'ok' : 'none',
        source: detected.rating > 0 ? 'POPM' : null
      }
    }

    const tag = await readMp3Tag(file)
    if (tag.error) {
      return {rating: 0, status: 'error', reason: tag.error}
    }

    if (!tag.parsed) {
      return {rating: 0, status: 'none'}
    }

    const detected = detectId3Rating(tag.parsed, tag.bytes)
    if (detected.malformed && !detected.hasPopm) {
      return {rating: 0, status: 'error', reason: 'malformed'}
    }

    return {
      rating: detected.rating,
      status: detected.rating > 0 ? 'ok' : 'none',
      source: detected.rating > 0 ? 'POPM' : null
    }
  } catch (error) {
    return {rating: 0, status: 'error', reason: error?.message || 'read-failed'}
  }
}

function withPopmEmail(parsed, bytes) {
  const detected = detectId3Rating(parsed, bytes)
  return {...parsed, popmEmail: detected.email}
}

async function verifySampleBytes(handle, offset, expected) {
  const file = await fileSystemService.readFile(handle)
  if (!expected?.length) {
    return true
  }

  if (offset < 0 || offset + expected.length > file.size) {
    return false
  }

  const actual = await readBytes(file, offset, offset + expected.length)
  return bytesEqual(actual, expected)
}

async function writeMp3(handle, file, stars) {
  const tag = await readMp3Tag(file)

  if (tag.error) {
    return {ok: false, reason: tag.reason || tag.error}
  }

  if (!tag.exists) {
    if (stars === 0) {
      return {ok: true, noop: true}
    }

    const parsed = emptyParsedTag()
    const newTag = buildTagForFrames(parsed, stars)

    if (!newTag) {
      return {ok: false, reason: 'malformed'}
    }

    const sampleLength = Math.min(16, file.size)
    const sample = sampleLength > 0
      ? await readBytes(file, 0, sampleLength)
      : new Uint8Array(0)

    await fileSystemService.rewriteFile(handle, [
      {data: newTag},
      {sourceStart: 0, sourceEnd: file.size}
    ])

    if (!(await verifySampleBytes(handle, newTag.length, sample))) {
      return {ok: false, reason: 'verify-failed'}
    }

    return {ok: true}
  }

  const parsed = withPopmEmail(tag.parsed, tag.bytes)
  const detected = detectId3Rating(tag.parsed, tag.bytes)

  if (stars === 0 && !detected.hasPopm) {
    return {ok: true, noop: true}
  }

  const needed = parsed.extendedHeader.length +
    parsed.frames
      .filter(frame => frame.id !== 'POPM')
      .reduce((sum, frame) => sum + frame.raw.length, 0) +
    (stars > 0 ? buildPopmFrame(stars, parsed.major, parsed.popmEmail).length : 0)
  const fitsExistingTag = needed <= parsed.tagSize
  const newTag = buildTagForFrames(
    parsed,
    stars,
    fitsExistingTag ? parsed.tagSize : null
  )

  if (!newTag) {
    return {ok: false, reason: 'malformed'}
  }

  if (fitsExistingTag) {
    const sampleLength = Math.min(16, Math.max(0, file.size - tag.tagEnd))
    const sample = sampleLength > 0
      ? await readBytes(file, tag.tagEnd, tag.tagEnd + sampleLength)
      : new Uint8Array(0)

    await fileSystemService.writeInPlace(handle, {
      position: 0,
      data: newTag
    })

    if (!(await verifySampleBytes(handle, tag.tagEnd, sample))) {
      return {ok: false, reason: 'verify-failed'}
    }

    return {ok: true}
  }

  const sampleLength = Math.min(16, Math.max(0, file.size - tag.tagEnd))
  const sample = sampleLength > 0
    ? await readBytes(file, tag.tagEnd, tag.tagEnd + sampleLength)
    : new Uint8Array(0)

  await fileSystemService.rewriteFile(handle, [
    {data: newTag},
    {sourceStart: tag.tagEnd, sourceEnd: file.size}
  ])

  if (!(await verifySampleBytes(handle, newTag.length, sample))) {
    return {ok: false, reason: 'verify-failed'}
  }

  return {ok: true}
}

async function writeWav(handle, file, stars) {
  const info = await readWavInfo(file)
  if (!info.ok) {
    return {ok: false, reason: info.reason}
  }

  const chunk = findId3Chunk(info.chunks)

  if (chunk) {
    if (chunk.size > MAX_TAG_BYTES) {
      return {ok: false, reason: 'too-large'}
    }

    const tagBytes = await readBytes(file, chunk.dataStart, chunk.dataEnd)
    const parsedRaw = parseId3Tag(tagBytes)
    if (!parsedRaw.ok) {
      return {ok: false, reason: parsedRaw.reason}
    }

    const parsed = withPopmEmail(parsedRaw, tagBytes)
    const detected = detectId3Rating(parsedRaw, tagBytes)

    if (stars === 0 && !detected.hasPopm) {
      return {ok: true, noop: true}
    }

    const needed = parsed.extendedHeader.length +
      parsed.frames
        .filter(frame => frame.id !== 'POPM')
        .reduce((sum, frame) => sum + frame.raw.length, 0) +
      (stars > 0
        ? buildPopmFrame(stars, parsed.major, parsed.popmEmail).length
        : 0)
    const fitsChunk = chunk.size >= 10 && needed <= chunk.size - 10

    if (fitsChunk) {
      // Chunk-Größe bleibt: ID3-Tag mit gleicher Gesamtlänge (Null-Padding).
      const targetPayload = chunk.size - 10
      const newTag = buildTagForFrames(parsed, stars, targetPayload)

      if (!newTag) {
        return {ok: false, reason: 'malformed'}
      }

      await fileSystemService.writeInPlace(handle, {
        position: chunk.dataStart,
        data: newTag
      })

      return {ok: true}
    }

    const newTag = buildTagForFrames(parsed, stars, null)
    if (!newTag) {
      return {ok: false, reason: 'malformed'}
    }

    const oldChunkTotal = 8 + chunk.size + (chunk.size & 1)
    const newChunkTotal = 8 + newTag.length + (newTag.length & 1)
    const chunkEnd = chunk.dataStart + chunk.size + (chunk.size & 1)
    const newChunk = concatBytes([
      new Uint8Array([0x69, 0x64, 0x33, 0x20]), // "id3 "
      leUint32ToBytes(newTag.length),
      newTag,
      new Uint8Array(newTag.length & 1)
    ])
    const newFileSize = file.size - oldChunkTotal + newChunkTotal
    const newRiffSize = newFileSize - 8

    if (newRiffSize < 0 || newRiffSize > 0xffffffff) {
      return {ok: false, reason: 'too-large'}
    }

    const sampleLength = Math.min(16, Math.max(0, file.size - chunkEnd))
    const sample = sampleLength > 0
      ? await readBytes(file, chunkEnd, chunkEnd + sampleLength)
      : new Uint8Array(0)

    const segments = [
      {sourceStart: 0, sourceEnd: 4},
      {data: leUint32ToBytes(newRiffSize)},
      {sourceStart: 8, sourceEnd: chunk.offset},
      {data: newChunk},
      {sourceStart: chunkEnd, sourceEnd: file.size}
    ]

    await fileSystemService.rewriteFile(handle, segments)

    const newSampleOffset = chunkEnd + (newChunkTotal - oldChunkTotal)
    if (!(await verifySampleBytes(handle, newSampleOffset, sample))) {
      return {ok: false, reason: 'verify-failed'}
    }

    return {ok: true}
  }

  if (stars === 0) {
    return {ok: true, noop: true}
  }

  const parsed = emptyParsedTag()
  const newTag = buildTagForFrames(parsed, stars)
  if (!newTag) {
    return {ok: false, reason: 'malformed'}
  }

  const newChunk = concatBytes([
    new Uint8Array([0x49, 0x44, 0x33, 0x20]), // "ID3 "
    leUint32ToBytes(newTag.length),
    newTag,
    new Uint8Array(newTag.length & 1)
  ])
  const newFileSize = file.size + newChunk.length
  const newRiffSize = newFileSize - 8

  if (newRiffSize < 0 || newRiffSize > 0xffffffff) {
    return {ok: false, reason: 'too-large'}
  }

  const sampleLength = Math.min(16, Math.max(0, file.size - 12))
  const sample = sampleLength > 0
    ? await readBytes(file, 12, 12 + sampleLength)
    : new Uint8Array(0)

  await fileSystemService.rewriteFile(handle, [
    {sourceStart: 0, sourceEnd: 4},
    {data: leUint32ToBytes(newRiffSize)},
    {sourceStart: 8, sourceEnd: file.size},
    {data: newChunk}
  ])

  if (!(await verifySampleBytes(handle, 12, sample))) {
    return {ok: false, reason: 'verify-failed'}
  }

  return {ok: true}
}

/**
 * Schreibt das Rating (0 entfernt POPM). Der Aufrufer prüft Berechtigung
 * und verifiziert per Re-Read.
 */
export async function writeRating(handle, {rating = 0, container = 'id3'} = {}) {
  const stars = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)))
  const file = await fileSystemService.readFile(handle)

  if (!file) {
    return {ok: false, reason: 'missing'}
  }

  return container === 'wav'
    ? writeWav(handle, file, stars)
    : writeMp3(handle, file, stars)
}
