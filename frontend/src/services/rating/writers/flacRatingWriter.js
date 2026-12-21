/**
 * -------------------------------------------------------------------------
 * FLAC Rating Writer (Vorbis Comment)
 *
 * Liest/schreibt `RATING=1..5` im VORBIS_COMMENT-Block. `FMPS_RATING`
 * (0–1) wird nur als Lesefallback genutzt und beim Schreiben nie
 * angefasst. Andere Kommentare, Vendor-String und alle Metadatenblöcke
 * (inkl. Cover/Seektable) bleiben erhalten; Padding wird zum Größen-
 * ausgleich genutzt, sonst wird der Metadatenblock per Segment-Rewrite
 * ersetzt. Die Audiodaten bleiben unverändert.
 * -------------------------------------------------------------------------
 */

import {fileSystemService} from '@/services/files/fileSystemService'
import {
  parseFmpsRating,
  parseVorbisRating,
  starsToVorbisRating
} from '@/services/rating/ratingScales'

const MAX_METADATA_BYTES = 64 * 1024 * 1024
const MAX_BLOCKS = 1024
const MAX_COMMENTS = 100000
const PADDING_TARGET = 1024
const BLOCK_VORBIS_COMMENT = 4
const BLOCK_PADDING = 1

const textDecoder = new TextDecoder('utf-8')
const textEncoder = new TextEncoder()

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

function blockSizeFromHeader(header) {
  return ((header[1] & 0xff) << 16) | ((header[2] & 0xff) << 8) | (header[3] & 0xff)
}

function blockHeader(type, length, isLast) {
  const header = new Uint8Array(4)
  header[0] = (type & 0x7f) | (isLast ? 0x80 : 0)
  header[1] = (length >>> 16) & 0xff
  header[2] = (length >>> 8) & 0xff
  header[3] = length & 0xff
  return header
}

async function readBytes(file, start, end) {
  return new Uint8Array(await file.slice(start, end).arrayBuffer())
}

/**
 * Liest den kompletten FLAC-Metadatenbereich (nicht die Audiodaten).
 */
async function readFlacMetadata(file) {
  if (!file || file.size < 4) {
    return {ok: false, reason: 'malformed'}
  }

  const magic = await readBytes(file, 0, 4)
  if (
    magic[0] !== 0x66 || magic[1] !== 0x4c ||
    magic[2] !== 0x61 || magic[3] !== 0x43
  ) {
    return {ok: false, reason: 'malformed'}
  }

  let offset = 4
  let blockCount = 0
  let foundLast = false

  while (offset + 4 <= file.size && blockCount < MAX_BLOCKS) {
    blockCount += 1
    const header = await readBytes(file, offset, offset + 4)
    const length = blockSizeFromHeader(header)
    const dataEnd = offset + 4 + length

    if (dataEnd > file.size) {
      return {ok: false, reason: 'malformed'}
    }

    offset = dataEnd

    if (header[0] & 0x80) {
      foundLast = true
      break
    }

    if (offset > MAX_METADATA_BYTES) {
      return {ok: false, reason: 'too-large'}
    }
  }

  if (!foundLast || offset > MAX_METADATA_BYTES) {
    return {ok: false, reason: offset > MAX_METADATA_BYTES ? 'too-large' : 'malformed'}
  }

  const prefix = await readBytes(file, 0, offset)
  const blocks = []
  let cursor = 4

  while (cursor + 4 <= prefix.length) {
    const header = prefix.subarray(cursor, cursor + 4)
    const type = header[0] & 0x7f
    const last = Boolean(header[0] & 0x80)
    const length = blockSizeFromHeader(header)
    const dataStart = cursor + 4
    const dataEnd = dataStart + length

    if (dataEnd > prefix.length) {
      return {ok: false, reason: 'malformed'}
    }

    blocks.push({
      type,
      last,
      length,
      data: prefix.subarray(dataStart, dataEnd)
    })
    cursor = dataEnd

    if (last) {
      break
    }
  }

  return {ok: true, prefix, blocks}
}

function parseVorbisComment(data) {
  if (data.length < 8) {
    return {ok: false, reason: 'malformed'}
  }

  const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
  let position = 0
  const vendorLength = view.getUint32(position, true)
  position += 4

  if (position + vendorLength + 4 > data.length) {
    return {ok: false, reason: 'malformed'}
  }

  const vendor = data.subarray(position, position + vendorLength)
  position += vendorLength
  const count = view.getUint32(position, true)
  position += 4

  if (count > MAX_COMMENTS) {
    return {ok: false, reason: 'malformed'}
  }

  const comments = []

  for (let index = 0; index < count; index += 1) {
    if (position + 4 > data.length) {
      return {ok: false, reason: 'malformed'}
    }

    const length = view.getUint32(position, true)
    position += 4

    if (position + length > data.length) {
      return {ok: false, reason: 'malformed'}
    }

    const raw = data.subarray(position, position + length)
    position += length
    comments.push({raw, text: textDecoder.decode(raw)})
  }

  return {ok: true, vendor, comments}
}

function splitComment(text) {
  const separator = text.indexOf('=')

  if (separator < 0) {
    return {key: '', value: ''}
  }

  return {
    key: text.slice(0, separator).trim().toUpperCase(),
    value: text.slice(separator + 1).trim()
  }
}

function buildVorbisComment({vendor, comments}) {
  const parts = []
  const vendorLength = new Uint8Array(4)
  new DataView(vendorLength.buffer).setUint32(0, vendor.length, true)
  parts.push(vendorLength, vendor)

  const count = new Uint8Array(4)
  new DataView(count.buffer).setUint32(0, comments.length, true)
  parts.push(count)

  for (const comment of comments) {
    const length = new Uint8Array(4)
    new DataView(length.buffer).setUint32(0, comment.raw.length, true)
    parts.push(length, comment.raw)
  }

  return concatBytes(parts)
}

function encodeComment(text) {
  return {raw: textEncoder.encode(text), text}
}

/**
 * Liest das FLAC-Rating (RATING, Fallback FMPS_RATING).
 */
export async function readRating(file) {
  try {
    const metadata = await readFlacMetadata(file)
    if (!metadata.ok) {
      return {rating: 0, status: 'error', reason: metadata.reason}
    }

    const vorbis = metadata.blocks.find(block => block.type === BLOCK_VORBIS_COMMENT)
    if (!vorbis) {
      return {rating: 0, status: 'none'}
    }

    const parsed = parseVorbisComment(vorbis.data)
    if (!parsed.ok) {
      return {rating: 0, status: 'error', reason: parsed.reason}
    }

    let rating = 0
    let hasRating = false
    let fmpsRating = 0

    for (const comment of parsed.comments) {
      const {key, value} = splitComment(comment.text)

      if (key === 'RATING') {
        hasRating = true
        rating = Math.max(rating, parseVorbisRating(value))
      } else if (key === 'FMPS_RATING') {
        fmpsRating = Math.max(fmpsRating, parseFmpsRating(value))
      }
    }

    if (!hasRating) {
      rating = fmpsRating
    }

    const usedFallback = !hasRating && fmpsRating > 0

    return {
      rating,
      status: rating > 0 ? 'ok' : 'none',
      source: rating > 0
        ? (usedFallback ? 'FMPS_RATING' : 'RATING')
        : null
    }
  } catch (error) {
    return {rating: 0, status: 'error', reason: error?.message || 'read-failed'}
  }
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

function encodeBlocks(blocks) {
  const parts = [new Uint8Array([0x66, 0x4c, 0x61, 0x43])]

  blocks.forEach((block, index) => {
    const isLast = index === blocks.length - 1
    parts.push(blockHeader(block.type, block.data.length, isLast))
    parts.push(block.data)
  })

  return concatBytes(parts)
}

/**
 * Schreibt `RATING` (0 entfernt den Eintrag). FMPS_RATING bleibt unberührt.
 */
export async function writeRating(handle, {rating = 0} = {}) {
  const stars = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)))
  const file = await fileSystemService.readFile(handle)

  if (!file) {
    return {ok: false, reason: 'missing'}
  }

  const metadata = await readFlacMetadata(file)
  if (!metadata.ok) {
    return {ok: false, reason: metadata.reason}
  }

  const blocks = metadata.blocks.map(block => ({
    type: block.type,
    data: block.data
  }))
  const vorbisIndex = blocks.findIndex(block => block.type === BLOCK_VORBIS_COMMENT)
  let newVorbisData

  if (vorbisIndex >= 0) {
    const parsed = parseVorbisComment(blocks[vorbisIndex].data)
    if (!parsed.ok) {
      return {ok: false, reason: parsed.reason}
    }

    let hadRating = false
    const comments = []

    for (const comment of parsed.comments) {
      const {key} = splitComment(comment.text)

      if (key === 'RATING') {
        hadRating = true
        continue
      }

      comments.push(comment)
    }

    if (stars === 0 && !hadRating) {
      return {ok: true, noop: true}
    }

    if (stars > 0) {
      comments.push(encodeComment(`RATING=${starsToVorbisRating(stars)}`))
    }

    newVorbisData = buildVorbisComment({
      vendor: parsed.vendor,
      comments
    })

    if (newVorbisData.length > 0xffffff) {
      return {ok: false, reason: 'too-large'}
    }

    blocks[vorbisIndex] = {type: BLOCK_VORBIS_COMMENT, data: newVorbisData}
  } else {
    if (stars === 0) {
      return {ok: true, noop: true}
    }

    const vendor = textEncoder.encode('HGC')
    newVorbisData = buildVorbisComment({
      vendor,
      comments: [encodeComment(`RATING=${starsToVorbisRating(stars)}`)]
    })
    const insertAt = blocks.length > 0 && blocks[0].type === 0 ? 1 : 0

    blocks.splice(insertAt, 0, {
      type: BLOCK_VORBIS_COMMENT,
      data: newVorbisData
    })
  }

  const oldPrefix = metadata.prefix
  const oldVorbisTotal = vorbisIndex >= 0
    ? metadata.blocks[vorbisIndex].data.length + 4
    : 0
  const delta = (newVorbisData.length + 4) - oldVorbisTotal

  // Padding ausgleichen, damit der Audio-Offset möglichst gleich bleibt.
  const paddingIndex = blocks.findIndex(block => block.type === BLOCK_PADDING)
  let adjustedBlocks = blocks

  if (paddingIndex >= 0) {
    const oldPaddingLength = blocks[paddingIndex].data.length
    const newPaddingLength = oldPaddingLength - delta

    if (newPaddingLength >= 0 && newPaddingLength <= 0xffffff) {
      adjustedBlocks = blocks.map((block, index) => (
        index === paddingIndex
          ? {type: BLOCK_PADDING, data: new Uint8Array(newPaddingLength)}
          : block
      ))
    } else {
      // Padding reicht nicht: alle Padding-Blöcke entfernen, Gesamtgröße ändert sich.
      adjustedBlocks = blocks.filter(block => block.type !== BLOCK_PADDING)
    }
  } else if (delta < 0 && -delta >= 4) {
    // Schrumpfen mit neuem Padding-Block exakt ausgleichen.
    adjustedBlocks = [
      ...blocks,
      {type: BLOCK_PADDING, data: new Uint8Array(-delta - 4)}
    ]
  } else if (delta > 0) {
    // Kein Padding vorhanden: für spätere Writes etwas Platz anlegen.
    adjustedBlocks = [
      ...blocks,
      {type: BLOCK_PADDING, data: new Uint8Array(PADDING_TARGET)}
    ]
  }

  const newPrefix = encodeBlocks(adjustedBlocks)

  if (
    adjustedBlocks.some(block => (
      block.data.length > 0xffffff
    ))
  ) {
    return {ok: false, reason: 'too-large'}
  }

  if (newPrefix.length === oldPrefix.length) {
    const sampleLength = Math.min(16, Math.max(0, file.size - oldPrefix.length))
    const sample = sampleLength > 0
      ? await readBytes(file, oldPrefix.length, oldPrefix.length + sampleLength)
      : new Uint8Array(0)

    await fileSystemService.writeInPlace(handle, {
      position: 0,
      data: newPrefix
    })

    if (!(await verifySampleBytes(handle, oldPrefix.length, sample))) {
      return {ok: false, reason: 'verify-failed'}
    }

    return {ok: true}
  }

  const sampleLength = Math.min(16, Math.max(0, file.size - oldPrefix.length))
  const sample = sampleLength > 0
    ? await readBytes(file, oldPrefix.length, oldPrefix.length + sampleLength)
    : new Uint8Array(0)

  await fileSystemService.rewriteFile(handle, [
    {data: newPrefix},
    {sourceStart: oldPrefix.length, sourceEnd: file.size}
  ])

  if (!(await verifySampleBytes(handle, newPrefix.length, sample))) {
    return {ok: false, reason: 'verify-failed'}
  }

  return {ok: true}
}
