/**
 * -------------------------------------------------------------------------
 * Ogg Rating Writer (Phase 3: OGG/OGA/OPUS)
 *
 * Liest/schreibt `RATING=1..5` im Vorbis-Comment-Header von Ogg-Vorbis- und
 * Ogg-Opus-Streams (Vendor + andere Comments bleiben erhalten, `FMPS_RATING`
 * wird nur gelesen und nie verändert). Eigener kleiner Ogg-Container-Parser/
 * Writer (keine neue Abhängigkeit):
 * - Seitenstruktur, Lacing, CRC32 (Ogg-Polynom 0x04C11DB7) inkl. Prüfung
 * - nur ein Single-Stream (ein Serial, ein BOS); verkettete/multiplexte
 *   Streams, unbekannte Codecs oder beschädigte/abgeschnittene Dateien
 *   werden als `unsupported`/`error` gemeldet, ohne zu schreiben
 * - Header-Pakete (Vorbis: Identification/Comment/Setup, Opus: OpusHead/
 *   OpusTags) bleiben bytegenau erhalten; beim Fehlen des Comment-Headers
 *   wird er beim Schreiben neu eingefügt
 * - Seitenlayout der Header-Region bleibt möglichst erhalten. Ändert sich
 *   die Seitenanzahl, werden Folgeseiten-Sequenznummern + CRCs neu gesetzt;
 *   ansonsten bleiben Audiodaten-/Folgeseiten byteidentisch.
 * -------------------------------------------------------------------------
 */

import {fileSystemService} from '@/services/files/fileSystemService'
import {
  parseFmpsRating,
  parseVorbisRating,
  starsToVorbisRating
} from '@/services/rating/ratingScales'

const MAX_HEADER_BYTES = 64 * 1024 * 1024
const MAX_HEADER_PAGES = 2048
const MAX_TOTAL_PAGES = 2000000
const MAX_COMMENTS = 200000
// Beim Hintergrund-Scan werden Seiten-CRCs bis zu dieser Größe vollständig
// geprüft (große Dateien nur strukturell + Header-CRC, um I/O zu sparen).
const READ_CRC_VERIFY_LIMIT = 4 * 1024 * 1024

const textDecoder = new TextDecoder('utf-8')
const textEncoder = new TextEncoder()
const OPUS_HEAD_MAGIC = textEncoder.encode('OpusHead')
const OPUS_TAGS_MAGIC = textEncoder.encode('OpusTags')
const VORBIS_ID_MAGIC = textEncoder.encode('\x01vorbis')
const VORBIS_COMMENT_MAGIC = textEncoder.encode('\x03vorbis')
const VORBIS_SETUP_MAGIC = textEncoder.encode('\x05vorbis')

function fail(reason) {
  const error = new Error(reason)
  error.reason = reason
  throw error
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

// region Ogg CRC32 (Poly 0x04C11DB7, init 0, nicht reflektiert)

const CRC_TABLE = (() => {
  const table = new Uint32Array(256)

  for (let index = 0; index < 256; index += 1) {
    let register = (index << 24) >>> 0

    for (let bit = 0; bit < 8; bit += 1) {
      register = register & 0x80000000
        ? (((register << 1) ^ 0x04c11db7) >>> 0)
        : ((register << 1) >>> 0)
    }

    table[index] = register
  }

  return table
})()

function oggCrc(bytes) {
  let crc = 0

  for (let index = 0; index < bytes.length; index += 1) {
    crc = (((crc << 8) >>> 0) ^ CRC_TABLE[((crc >>> 24) & 0xff) ^ bytes[index]]) >>> 0
  }

  return crc >>> 0
}

// endregion

// region Seiten lesen/schreiben

function hasMagic(bytes, offset, magic) {
  if (bytes.length < offset + magic.length) {
    return false
  }

  for (let index = 0; index < magic.length; index += 1) {
    if (bytes[offset + index] !== magic[index]) {
      return false
    }
  }

  return true
}

function writeUint32LE(bytes, offset, value) {
  bytes[offset] = value & 0xff
  bytes[offset + 1] = (value >>> 8) & 0xff
  bytes[offset + 2] = (value >>> 16) & 0xff
  bytes[offset + 3] = (value >>> 24) & 0xff
}

function readUint32LE(bytes, offset) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  return view.getUint32(offset, true)
}

function readUint64LE(bytes, offset) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  return view.getBigUint64(offset, true)
}

function parseOggRawHeader(raw) {
  if (!raw || raw.length < 27) {
    fail('malformed')
  }

  if (
    raw[0] !== 0x4f || raw[1] !== 0x67 ||
    raw[2] !== 0x67 || raw[3] !== 0x53
  ) {
    fail('malformed')
  }

  if (raw[4] !== 0) {
    fail('unsupported')
  }

  const segCount = raw[26]
  const headerSize = 27 + segCount

  if (raw.length < headerSize) {
    fail('malformed')
  }

  const lacing = raw.subarray(27, headerSize)
  let payloadSize = 0

  for (let index = 0; index < segCount; index += 1) {
    payloadSize += lacing[index]
  }

  return {
    headerType: raw[5],
    granule: readUint64LE(raw, 6),
    serial: readUint32LE(raw, 14),
    sequence: readUint32LE(raw, 18),
    crc: readUint32LE(raw, 22),
    segCount,
    headerSize,
    payloadSize,
    pageSize: headerSize + payloadSize,
    lacing,
    payloadOffset: headerSize,
    payload: raw.subarray(headerSize, headerSize + payloadSize)
  }
}

function buildOggPage({headerType, granule, serial, sequence, segments}) {
  if (!segments.length || segments.length > 255) {
    fail('too-large')
  }

  let payloadSize = 0
  for (const segment of segments) {
    payloadSize += segment.bytes.length
  }

  const headerSize = 27 + segments.length
  const bytes = new Uint8Array(headerSize + payloadSize)
  const view = new DataView(bytes.buffer)

  bytes[0] = 0x4f
  bytes[1] = 0x67
  bytes[2] = 0x67
  bytes[3] = 0x53
  bytes[4] = 0
  bytes[5] = headerType
  view.setBigUint64(6, BigInt(granule), true)
  view.setUint32(14, serial >>> 0, true)
  view.setUint32(18, sequence >>> 0, true)
  view.setUint32(22, 0, true)
  bytes[26] = segments.length

  let cursor = headerSize

  for (let index = 0; index < segments.length; index += 1) {
    const segment = segments[index]
    bytes[27 + index] = segment.bytes.length
    bytes.set(segment.bytes, cursor)
    cursor += segment.bytes.length
  }

  view.setUint32(22, oggCrc(bytes), true)

  return bytes
}

async function readPageMeta(file, offset) {
  if (offset + 27 > file.size) {
    fail('malformed')
  }

  const header = new Uint8Array(
    await file.slice(offset, offset + 27).arrayBuffer()
  )

  if (
    header[0] !== 0x4f || header[1] !== 0x67 ||
    header[2] !== 0x67 || header[3] !== 0x53
  ) {
    fail('malformed')
  }

  if (header[4] !== 0) {
    fail('unsupported')
  }

  const segCount = header[26]

  if (offset + 27 + segCount > file.size) {
    fail('malformed')
  }

  const lacing = segCount > 0
    ? new Uint8Array(await file.slice(offset + 27, offset + 27 + segCount).arrayBuffer())
    : new Uint8Array(0)

  let payloadSize = 0
  for (let index = 0; index < segCount; index += 1) {
    payloadSize += lacing[index]
  }

  const pageEnd = offset + 27 + segCount + payloadSize

  if (pageEnd > file.size) {
    fail('malformed')
  }

  if (payloadSize > 255 * 255) {
    fail('malformed')
  }

  return {
    offset,
    pageEnd,
    pageSize: pageEnd - offset,
    headerType: header[5],
    granule: readUint64LE(header, 6),
    serial: readUint32LE(header, 14),
    sequence: readUint32LE(header, 18),
    crc: readUint32LE(header, 22),
    segCount,
    headerSize: 27 + segCount,
    payloadSize,
    lacing
  }
}

async function readFullPage(file, offset) {
  const meta = await readPageMeta(file, offset)
  const raw = new Uint8Array(
    await file.slice(offset, meta.pageEnd).arrayBuffer()
  )
  const parsed = parseOggRawHeader(raw)

  if (parsed.pageSize !== meta.pageSize) {
    fail('malformed')
  }

  return {meta, raw, parsed}
}

function validatePageCrc(raw, parsed) {
  const copy = new Uint8Array(raw)
  writeUint32LE(copy, 22, 0)

  if (oggCrc(copy) !== parsed.crc) {
    fail('malformed')
  }
}

async function validateAllPages(file, {verifyCrc = false} = {}) {
  if (!file || file.size < 27) {
    fail('malformed')
  }

  let offset = 0
  let pageIndex = 0
  let serial = null
  let firstSequence = null
  let sawEos = false

  while (offset < file.size) {
    if (pageIndex >= MAX_TOTAL_PAGES) {
      fail('too-large')
    }

    if (sawEos) {
      // Weitere Seiten nach EOS: gültiger BOS = verketteter Stream,
      // sonst beschädigte Restdaten.
      const tail = new Uint8Array(
        await file.slice(offset, Math.min(file.size, offset + 6)).arrayBuffer()
      )

      if (
        tail.length >= 6 &&
        tail[0] === 0x4f && tail[1] === 0x67 &&
        tail[2] === 0x67 && tail[3] === 0x53 &&
        (tail[5] & 0x02)
      ) {
        fail('unsupported')
      }

      fail('malformed')
    }

    const meta = await readPageMeta(file, offset)

    if (verifyCrc) {
      const raw = new Uint8Array(
        await file.slice(offset, meta.pageEnd).arrayBuffer()
      )
      const copy = new Uint8Array(raw)
      writeUint32LE(copy, 22, 0)

      if (oggCrc(copy) !== meta.crc) {
        fail('malformed')
      }
    }

    const continued = Boolean(meta.headerType & 0x01)
    const bos = Boolean(meta.headerType & 0x02)
    const eos = Boolean(meta.headerType & 0x04)

    if (pageIndex === 0) {
      if (!bos || continued) {
        fail('malformed')
      }

      serial = meta.serial
      firstSequence = meta.sequence
    } else {
      if (bos || meta.serial !== serial) {
        // Neuer BOS oder anderer Serial = verkettet/multiplex.
        fail('unsupported')
      }

      if (meta.sequence !== ((firstSequence + pageIndex) >>> 0)) {
        fail('malformed')
      }
    }

    if (eos) {
      sawEos = true
    }

    offset = meta.pageEnd
    pageIndex += 1
  }

  if (pageIndex === 0 || offset !== file.size) {
    fail('malformed')
  }

  return {
    pageCount: pageIndex,
    serial,
    firstSequence,
    lastEos: sawEos
  }
}

// endregion

// region Header-Pakete + Comment-Format

function packetStartsWith(packet, magic) {
  return hasMagic(packet, 0, magic)
}

function decodeComments(packet, codec) {
  const prefix = codec === 'vorbis'
    ? VORBIS_COMMENT_MAGIC
    : OPUS_TAGS_MAGIC
  const prefixLen = prefix.length

  if (!packetStartsWith(packet, prefix)) {
    fail('malformed')
  }

  if (packet.length < prefixLen + 8) {
    fail('malformed')
  }

  const view = new DataView(packet.buffer, packet.byteOffset, packet.byteLength)
  let position = prefixLen
  const vendorLength = view.getUint32(position, true)
  position += 4

  if (position + vendorLength + 4 > packet.length) {
    fail('malformed')
  }

  const vendor = packet.subarray(position, position + vendorLength)
  position += vendorLength
  const count = view.getUint32(position, true)
  position += 4

  if (count > MAX_COMMENTS) {
    fail('too-large')
  }

  const comments = []

  for (let index = 0; index < count; index += 1) {
    if (position + 4 > packet.length) {
      fail('malformed')
    }

    const length = view.getUint32(position, true)
    position += 4

    if (position + length > packet.length) {
      fail('malformed')
    }

    const raw = packet.subarray(position, position + length)
    position += length
    comments.push({raw, text: textDecoder.decode(raw)})
  }

  const trailing = packet.subarray(position)

  if (codec === 'vorbis' && trailing.length < 1) {
    fail('malformed')
  }

  return {vendor, comments, trailing}
}

function analyzeCommentList(parsed) {
  let rating = 0
  let hasRating = false
  let fmpsRating = 0

  for (const comment of parsed.comments) {
    const separator = comment.text.indexOf('=')

    if (separator < 0) {
      continue
    }

    const key = comment.text.slice(0, separator).trim().toUpperCase()
    const value = comment.text.slice(separator + 1).trim()

    if (key === 'RATING') {
      hasRating = true
      rating = Math.max(rating, parseVorbisRating(value))
    } else if (key === 'FMPS_RATING') {
      fmpsRating = Math.max(fmpsRating, parseFmpsRating(value))
    }
  }

  const usedFallback = !hasRating && fmpsRating > 0

  if (!hasRating) {
    rating = fmpsRating
  }

  return {
    rating,
    hasRating,
    usedFallback,
    source: rating > 0
      ? (usedFallback ? 'FMPS_RATING' : 'RATING')
      : null
  }
}

function buildCommentPacket({codec, vendor, comments, trailing, stars}) {
  const prefix = codec === 'vorbis'
    ? VORBIS_COMMENT_MAGIC
    : OPUS_TAGS_MAGIC
  const kept = []

  for (const comment of comments) {
    const separator = comment.text.indexOf('=')
    const key = separator >= 0
      ? comment.text.slice(0, separator).trim().toUpperCase()
      : ''

    if (key === 'RATING') {
      continue
    }

    kept.push(comment.raw)
  }

  if (stars > 0) {
    kept.push(
      textEncoder.encode(`RATING=${starsToVorbisRating(stars)}`)
    )
  }

  const effectiveTrailing = trailing && trailing.length
    ? trailing
    : (codec === 'vorbis' ? new Uint8Array([0x01]) : new Uint8Array(0))

  const parts = [prefix]
  const appendLength = (length) => {
    const bytes = new Uint8Array(4)
    new DataView(bytes.buffer).setUint32(0, length, true)
    parts.push(bytes)
  }

  appendLength(vendor.length)
  parts.push(vendor)
  appendLength(kept.length)

  for (const comment of kept) {
    appendLength(comment.length)
    parts.push(comment)
  }

  parts.push(effectiveTrailing)

  const result = concatBytes(parts)

  if (result.length > 0xffffffff) {
    fail('too-large')
  }

  return result
}

function newCommentPacket(codec, stars) {
  return buildCommentPacket({
    codec,
    vendor: textEncoder.encode('HGC'),
    comments: [],
    trailing: codec === 'vorbis' ? new Uint8Array([0x01]) : new Uint8Array(0),
    stars
  })
}

function packetSegments(packet, packetIndex) {
  const segments = []
  let offset = 0
  let segmentIndex = 0

  if (!packet.length) {
    segments.push({
      bytes: new Uint8Array(0),
      lacing: 0,
      packetIndex,
      segmentIndex: 0
    })
    return segments
  }

  while (offset + 255 <= packet.length) {
    segments.push({
      bytes: packet.subarray(offset, offset + 255),
      lacing: 255,
      packetIndex,
      segmentIndex
    })
    offset += 255
    segmentIndex += 1
  }

  const remaining = packet.length - offset
  segments.push({
    bytes: packet.subarray(offset),
    lacing: remaining,
    packetIndex,
    segmentIndex
  })

  return segments
}

function buildHeaderPages({
  packets,
  originalHeaderPages,
  firstSequence,
  serial,
  preserveEos
}) {
  const packetSegmentLists = packets.map((packet, index) => (
    packetSegments(packet, index)
  ))
  const idSegments = packetSegmentLists[0]

  if (!idSegments || idSegments.length > 255) {
    fail('too-large')
  }

  const rest = packetSegmentLists.slice(1).flat()
  const originalPageCount = originalHeaderPages.length
  const restCapacityPages = Math.max(0, originalPageCount - 1)
  const groups = [idSegments]

  if (
    rest.length &&
    restCapacityPages >= 1 &&
    rest.length >= restCapacityPages &&
    rest.length <= 255 * restCapacityPages
  ) {
    const base = Math.floor(rest.length / restCapacityPages)
    const extra = rest.length % restCapacityPages
    let cursor = 0

    for (let pageIndex = 0; pageIndex < restCapacityPages; pageIndex += 1) {
      const count = base + (pageIndex < extra ? 1 : 0)
      groups.push(rest.slice(cursor, cursor + count))
      cursor += count
    }
  } else {
    for (let cursor = 0; cursor < rest.length; cursor += 255) {
      groups.push(rest.slice(cursor, cursor + 255))
    }
  }

  const pageCount = groups.length
  const pages = groups.map((segments, pageIndex) => {
    const firstSegment = segments[0]
    const continued = firstSegment.segmentIndex > 0
    const hasPacketCompletion = segments.some(segment => segment.lacing < 255)
    const headerType = (continued ? 0x01 : 0) |
      (pageIndex === 0 ? 0x02 : 0) |
      (pageIndex === pageCount - 1 && preserveEos ? 0x04 : 0)

    return buildOggPage({
      headerType,
      granule: hasPacketCompletion ? 0n : 0xffffffffffffffffn,
      serial,
      sequence: (firstSequence + pageIndex) >>> 0,
      segments
    })
  })

  return {
    pageCount,
    headerBytes: concatBytes(pages)
  }
}

async function readHeaderRegion(file, {stopAtComment = false} = {}) {
  const headerPages = []
  const packets = []
  let partialChunks = []
  let totalBytes = 0
  let offset = 0
  let codec = null
  let commentIndex = -1
  let setupIndex = -1
  let missingComment = false
  let headerDone = false
  let streamSerial = null
  let streamFirstSequence = null

  while (offset < file.size && !headerDone) {
    if (headerPages.length >= MAX_HEADER_PAGES) {
      fail('too-large')
    }

    const snapshot = (
      codec === 'opus' &&
      packets.length === 1 &&
      partialChunks.length === 0 &&
      headerPages.length >= 1
    )
      ? {
        pageCount: headerPages.length,
        packets: [...packets]
      }
      : null

    const {meta, raw, parsed} = await readFullPage(file, offset)
    const continued = Boolean(parsed.headerType & 0x01)
    const bos = Boolean(parsed.headerType & 0x02)
    const expectedContinued = partialChunks.length > 0

    if (continued !== expectedContinued) {
      fail('malformed')
    }

    // Leichte Header-Stream-Prüfung, damit auch der Scan-Schnellpfad
    // verkettete/multiplexe oder sequenzbeschädigte Header erkennt.
    if (!headerPages.length) {
      if (!bos || continued) {
        fail('malformed')
      }

      streamSerial = parsed.serial
      streamFirstSequence = parsed.sequence
    } else {
      if (bos || parsed.serial !== streamSerial) {
        fail('unsupported')
      }

      if (parsed.sequence !== ((streamFirstSequence + headerPages.length) >>> 0)) {
        fail('malformed')
      }
    }

    totalBytes += parsed.pageSize
    if (totalBytes > MAX_HEADER_BYTES) {
      fail('too-large')
    }

    // Lacing in Pakete zerlegen.
    let payloadCursor = parsed.payloadOffset
    const lacing = parsed.lacing

    for (let segmentIndex = 0; segmentIndex < lacing.length; segmentIndex += 1) {
      const lace = lacing[segmentIndex]
      const chunk = raw.subarray(payloadCursor, payloadCursor + lace)
      payloadCursor += lace
      partialChunks.push(chunk)

      if (lace < 255) {
        const complete = concatBytes(partialChunks)
        packets.push(complete)
        partialChunks = []
      }
    }

    headerPages.push({meta, raw, parsed})

    if (!codec && packets.length >= 1) {
      const first = packets[0]

      if (packetStartsWith(first, VORBIS_ID_MAGIC)) {
        codec = 'vorbis'
      } else if (packetStartsWith(first, OPUS_HEAD_MAGIC)) {
        codec = 'opus'
      } else {
        fail('unsupported')
      }
    }

    if (codec === 'vorbis') {
      if (packets.length >= 2) {
        const second = packets[1]

        if (packetStartsWith(second, VORBIS_COMMENT_MAGIC)) {
          commentIndex = 1

          if (stopAtComment) {
            // Scan-Schnellpfad: Comment-Paket reicht; Setup/Folgeseiten
            // werden nicht mehr gelesen. Falls Setup auf derselben Seite
            // liegt, bleibt die bisherige Strukturprüfung erhalten.
            if (packets.length >= 3) {
              if (!packetStartsWith(packets[2], VORBIS_SETUP_MAGIC)) {
                fail('malformed')
              }

              if (packets.length > 3 || partialChunks.length > 0) {
                fail('unsupported')
              }
            }

            headerDone = true
          } else if (packets.length >= 3) {
            if (!packetStartsWith(packets[2], VORBIS_SETUP_MAGIC)) {
              fail('malformed')
            }

            setupIndex = 2
            headerDone = true
          }
        } else if (packetStartsWith(second, VORBIS_SETUP_MAGIC)) {
          missingComment = true
          setupIndex = 1
          headerDone = true
        } else {
          fail('malformed')
        }
      }
    } else if (codec === 'opus') {
      if (packets.length >= 2) {
        if (!packetStartsWith(packets[1], OPUS_TAGS_MAGIC)) {
          if (snapshot) {
            headerPages.splice(snapshot.pageCount)
            packets.length = 0
            packets.push(...snapshot.packets)
            missingComment = true
            headerDone = true
            break
          }

          // Header und Fremdpaket auf derselben Seite: nicht sicher trennbar.
          fail('unsupported')
        }

        commentIndex = 1
        headerDone = true
      } else if (packets.length === 1 && partialChunks.length > 0) {
        const partial = concatBytes(partialChunks)
        const probeLength = Math.min(partial.length, OPUS_TAGS_MAGIC.length)
        let matchesPrefix = true

        for (let index = 0; index < probeLength; index += 1) {
          if (partial[index] !== OPUS_TAGS_MAGIC[index]) {
            matchesPrefix = false
            break
          }
        }

        if (!matchesPrefix) {
          if (snapshot) {
            headerPages.splice(snapshot.pageCount)
            packets.length = 0
            packets.push(...snapshot.packets)
            missingComment = true
            headerDone = true
            break
          }

          fail('unsupported')
        }
      }
    }

    if (headerDone) {
      const earlyCommentStop = (
        stopAtComment &&
        codec === 'vorbis' &&
        !missingComment &&
        packets.length >= 2 &&
        packetStartsWith(packets[1], VORBIS_COMMENT_MAGIC)
      )

      if (!earlyCommentStop) {
        const expectedPackets = codec === 'vorbis'
          ? (missingComment ? 2 : 3)
          : (missingComment ? 1 : 2)

        if (packets.length !== expectedPackets || partialChunks.length > 0) {
          // Header-Seite enthält zusätzliche Daten (z. B. Audioanteil) –
          // nicht sicher umschreibbar.
          fail('unsupported')
        }
      }

      break
    }

    offset = meta.pageEnd
  }

  if (!headerDone || !headerPages.length) {
    fail('malformed')
  }

  for (const page of headerPages) {
    validatePageCrc(page.raw, page.parsed)
  }

  const headerEnd = headerPages[headerPages.length - 1].meta.pageEnd

  return {
    codec,
    headerPages,
    packets,
    commentIndex,
    setupIndex,
    missingComment,
    headerEnd,
    firstSequence: headerPages[0].meta.sequence,
    serial: headerPages[0].meta.serial,
    lastHeaderHadEos: Boolean(
      headerPages[headerPages.length - 1].parsed.headerType & 0x04
    )
  }
}

// endregion

async function readByteSample(file, offset, length) {
  if (length <= 0 || offset < 0 || offset >= file.size) {
    return new Uint8Array(0)
  }

  return new Uint8Array(
    await file.slice(offset, Math.min(file.size, offset + length)).arrayBuffer()
  )
}

async function verifySampleBytes(handle, offset, expected) {
  const file = await fileSystemService.readFile(handle)

  if (!expected?.length) {
    return true
  }

  if (offset < 0 || offset + expected.length > file.size) {
    return false
  }

  const actual = await readByteSample(file, offset, expected.length)
  return bytesEqual(actual, expected)
}

async function loadExistingComment(region) {
  if (region.missingComment) {
    return {exists: false, parsed: null}
  }

  const packet = region.packets[region.commentIndex]
  const parsed = decodeComments(packet, region.codec)

  return {exists: true, parsed, packet}
}

/**
 * Liest das Ogg-Rating (Vorbis-Comment `RATING`, Fallback `FMPS_RATING`).
 * `scan: true` liest nur die Header-Seiten bis zum Comment-/OpusTags-Paket
 * (keine vollständige Seiten-/CRC-Prüfung des Audio-Rests); Default bleibt
 * die vollständige Validierung.
 */
export async function readRating(file, {scan = false} = {}) {
  try {
    if (!scan) {
      await validateAllPages(file, {
        verifyCrc: file.size <= READ_CRC_VERIFY_LIMIT
      })
    }

    const region = await readHeaderRegion(file, {stopAtComment: scan})

    if (region.missingComment) {
      return {rating: 0, status: 'none', source: null}
    }

    const comment = await loadExistingComment(region)
    const analysis = analyzeCommentList(comment.parsed)

    return {
      rating: analysis.rating,
      status: analysis.rating > 0 ? 'ok' : 'none',
      source: analysis.source
    }
  } catch (error) {
    if (error?.reason === 'unsupported') {
      return {rating: 0, status: 'unsupported', source: null}
    }

    return {
      rating: 0,
      status: 'error',
      source: null,
      reason: error?.reason || error?.message || 'read-failed'
    }
  }
}

async function buildRenumberedTailSegments(file, startOffset, delta) {
  const segments = []
  let offset = startOffset
  let guard = 0
  let firstPageSample = null

  while (offset < file.size) {
    guard += 1
    if (guard > MAX_TOTAL_PAGES) {
      fail('too-large')
    }

    const meta = await readPageMeta(file, offset)
    const raw = new Uint8Array(
      await file.slice(offset, offset + meta.pageSize).arrayBuffer()
    )
    const parsed = parseOggRawHeader(raw)
    const newSequence = ((parsed.sequence + delta) >>> 0)
    const patched = new Uint8Array(8)

    writeUint32LE(patched, 0, newSequence)
    writeUint32LE(raw, 18, newSequence)
    writeUint32LE(raw, 22, 0)
    const crc = oggCrc(raw)
    writeUint32LE(patched, 4, crc)

    if (!firstPageSample && meta.payloadSize > 0) {
      const sampleOffset = offset + meta.headerSize
      const sampleLength = Math.min(16, meta.payloadSize)
      firstPageSample = {
        oldOffset: sampleOffset,
        bytes: raw.subarray(
          meta.headerSize,
          meta.headerSize + sampleLength
        )
      }
    }

    segments.push({
      sourceStart: offset,
      sourceEnd: offset + 18
    })
    segments.push({data: patched})
    segments.push({
      sourceStart: offset + 26,
      sourceEnd: offset + meta.pageSize
    })

    offset += meta.pageSize
  }

  return {segments, sample: firstPageSample}
}

/**
 * Schreibt RATING in den Vorbis-Comment-Header (0 entfernt RATING; andere
 * Comments/Vendor/Setup/Audio bleiben unangetastet). Verifikation durch
 * den zentralen Service per Re-Read.
 */
export async function writeRating(handle, {rating = 0} = {}) {
  const stars = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)))

  try {
    const file = await fileSystemService.readFile(handle)

    if (!file) {
      return {ok: false, reason: 'missing'}
    }

    await validateAllPages(file, {verifyCrc: true})
    const region = await readHeaderRegion(file)
    const existing = await loadExistingComment(region)
    const analysis = existing.exists
      ? analyzeCommentList(existing.parsed)
      : {hasRating: false}

    if (stars === 0 && !analysis.hasRating && !region.missingComment) {
      return {ok: true, noop: true}
    }

    if (stars === 0 && region.missingComment) {
      return {ok: true, noop: true}
    }

    let newComment

    if (existing.exists) {
      newComment = buildCommentPacket({
        codec: region.codec,
        vendor: existing.parsed.vendor,
        comments: existing.parsed.comments,
        trailing: existing.parsed.trailing,
        stars
      })

      if (bytesEqual(newComment, existing.packet)) {
        return {ok: true, noop: true}
      }
    } else {
      newComment = newCommentPacket(region.codec, stars)
    }

    const originalPackets = region.packets
    const newPackets = []

    if (region.codec === 'vorbis') {
      newPackets.push(originalPackets[0])

      if (region.missingComment) {
        newPackets.push(newComment)
        newPackets.push(originalPackets[1])
      } else {
        newPackets.push(newComment)
        newPackets.push(originalPackets[2])
      }
    } else {
      newPackets.push(originalPackets[0])
      newPackets.push(newComment)
    }

    const preserveEos = region.lastHeaderHadEos
    const built = buildHeaderPages({
      packets: newPackets,
      originalHeaderPages: region.headerPages,
      firstSequence: region.firstSequence,
      serial: region.serial,
      preserveEos
    })

    const oldHeaderPageCount = region.headerPages.length
    const deltaPages = built.pageCount - oldHeaderPageCount
    const oldHeaderEnd = region.headerEnd
    const newHeaderBytes = built.headerBytes
    const oldHeaderBytesLength = oldHeaderEnd

    if (deltaPages === 0) {
      if (newHeaderBytes.length === oldHeaderBytesLength) {
        await fileSystemService.writeInPlace(handle, {
          position: 0,
          data: newHeaderBytes
        })
      } else {
        await fileSystemService.rewriteFile(handle, [
          {data: newHeaderBytes},
          {sourceStart: oldHeaderEnd, sourceEnd: file.size}
        ])
      }

      const tailSample = await readByteSample(
        file,
        oldHeaderEnd,
        Math.min(16, Math.max(0, file.size - oldHeaderEnd))
      )

      if (!(await verifySampleBytes(handle, newHeaderBytes.length, tailSample))) {
        return {ok: false, reason: 'verify-failed'}
      }

      return {ok: true}
    }

    // Seitenanzahl der Header-Region ändert sich: Folgeseiten-Sequenznummern
    // und CRCs neu schreiben (Rest der Seite bleibt byteidentisch).
    const tail = await buildRenumberedTailSegments(file, oldHeaderEnd, deltaPages)
    const segments = [{data: newHeaderBytes}, ...tail.segments]

    await fileSystemService.rewriteFile(handle, segments)

    if (tail.sample) {
      const newSampleOffset = newHeaderBytes.length +
        (tail.sample.oldOffset - oldHeaderEnd)

      if (!(await verifySampleBytes(handle, newSampleOffset, tail.sample.bytes))) {
        return {ok: false, reason: 'verify-failed'}
      }
    }

    return {ok: true}
  } catch (error) {
    if (error?.reason) {
      return {ok: false, reason: error.reason}
    }

    if (error?.code === 'timeout' || error?.code === 'permission' || error?.code === 'missing') {
      return {ok: false, reason: error.code}
    }

    return {ok: false, reason: 'write-failed'}
  }
}
