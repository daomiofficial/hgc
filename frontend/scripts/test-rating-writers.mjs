/**
 * HGC Rating Writer-Tiefentests (synthetische Fixtures, In-Memory-FSA).
 * Aufruf: node frontend/scripts/test-rating-writers.mjs
 */

import {register} from 'node:module'
import {createHash} from 'node:crypto'

register('./alias-resolver.mjs', import.meta.url)

const enc = new TextEncoder()
const dec = new TextDecoder()

function assert(condition, message) {
  if (!condition) {
    throw new Error(message)
  }
}

function section(label) {
  console.log(`\n== ${label}`)
}

function ok(label) {
  console.log(`  ok   ${label}`)
}

function cat(...parts) {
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

function str(value) {
  return enc.encode(value)
}

function u16le(value) {
  return new Uint8Array([value & 255, (value >>> 8) & 255])
}

function u32le(value) {
  return new Uint8Array([
    value & 255,
    (value >>> 8) & 255,
    (value >>> 16) & 255,
    (value >>> 24) & 255
  ])
}

function u32be(value) {
  return new Uint8Array([
    (value >>> 24) & 255,
    (value >>> 16) & 255,
    (value >>> 8) & 255,
    value & 255
  ])
}

function u64be(value) {
  const result = new Uint8Array(8)
  let remaining = BigInt(value)

  for (let index = 7; index >= 0; index -= 1) {
    result[index] = Number(remaining & 0xffn)
    remaining >>= 8n
  }

  return result
}

function u64le(value) {
  const result = new Uint8Array(8)
  let remaining = BigInt(value)

  for (let index = 0; index < 8; index += 1) {
    result[index] = Number(remaining & 0xffn)
    remaining >>= 8n
  }

  return result
}

function syncSafe(value) {
  return new Uint8Array([
    (value >> 21) & 127,
    (value >> 14) & 127,
    (value >> 7) & 127,
    value & 127
  ])
}

function pattern(length, seed = 1) {
  const bytes = new Uint8Array(length)

  for (let index = 0; index < length; index += 1) {
    bytes[index] = (index * 31 + seed * 17) & 255
  }

  return bytes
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

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

class MemoryHandle {
  constructor(name, bytes) {
    this.name = name
    this.kind = 'file'
    this.bytes = new Uint8Array(bytes)
  }

  async getFile() {
    return new File([this.bytes], this.name)
  }

  async queryPermission() {
    return 'granted'
  }

  async requestPermission() {
    return 'granted'
  }

  async createWritable(options = {}) {
    const handle = this
    const keep = Boolean(options.keepExistingData)
    let buffer = keep ? new Uint8Array(handle.bytes) : new Uint8Array(0)
    let cursor = 0
    let closed = false

    return {
      async write(change) {
        if (closed) {
          throw new Error('closed')
        }

        let payload = change
        let position

        if (
          change &&
          typeof change === 'object' &&
          !(change instanceof Uint8Array) &&
          !(change instanceof ArrayBuffer) &&
          'type' in change
        ) {
          payload = change.data
          position = change.position
        }

        let bytes

        if (payload instanceof Uint8Array) {
          bytes = payload
        } else if (payload instanceof ArrayBuffer) {
          bytes = new Uint8Array(payload)
        } else if (typeof payload === 'string') {
          bytes = str(payload)
        } else if (payload && typeof payload.arrayBuffer === 'function') {
          bytes = new Uint8Array(await payload.arrayBuffer())
        } else {
          throw new Error('bad write payload')
        }

        if (position === undefined) {
          position = cursor
        }

        const newLength = Math.max(buffer.length, position + bytes.length)

        if (newLength > buffer.length) {
          const next = new Uint8Array(newLength)
          next.set(buffer)
          buffer = next
        }

        buffer.set(bytes, position)
        cursor = position + bytes.length
      },
      async close() {
        handle.bytes = buffer
        closed = true
      },
      async abort() {
        closed = true
      }
    }
  }
}

function countingFile(bytes, name = 'counted.bin') {
  const stats = {bytesRead: 0, slices: 0}
  const file = {
    name,
    size: bytes.length,
    stats,
    slice(start = 0, end = bytes.length) {
      const from = Math.max(0, Number(start) || 0)
      const to = Math.min(bytes.length, Number(end ?? bytes.length))
      const data = from < to ? bytes.slice(from, to) : new Uint8Array(0)

      return {
        async arrayBuffer() {
          stats.slices += 1
          stats.bytesRead += data.length
          return data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength)
        }
      }
    }
  }

  return file
}

// region ID3 / MP3 / WAV

function id3Frame(id, data, major = 3) {
  const size = major === 4 ? syncSafe(data.length) : u32be(data.length)
  return cat(str(id), size, new Uint8Array([0, 0]), data)
}

function makeId3Tag(frames, major = 3, padding = 64) {
  const payload = cat(...frames, new Uint8Array(padding))
  return cat(str('ID3'), new Uint8Array([major, 0, 0]), syncSafe(payload.length), payload)
}

function makePopm(byte, major = 3, email = '') {
  return id3Frame('POPM', cat(str(email), new Uint8Array([0, byte])), major)
}

function makeTit2(title, major = 3) {
  return id3Frame('TIT2', cat(new Uint8Array([0]), str(title)), major)
}

function mp3Frames(count = 3) {
  const frame = new Uint8Array(417)
  frame.set([0xff, 0xfb, 0x90, 0x00], 0)
  const frames = []

  for (let index = 0; index < count; index += 1) {
    frames.push(frame)
  }

  return cat(...frames)
}

function audioRegionSample(bytes, offset, length) {
  return bytes.slice(offset, offset + length)
}

function makeWavChunk(id, data) {
  const pad = data.length & 1
  return cat(str(id), u32le(data.length), data, new Uint8Array(pad))
}

function makeWav({id3Tag = null, dataBytes = null} = {}) {
  const data = dataBytes || pattern(2048, 7)
  const fmt = cat(
    u16le(1),
    u16le(1),
    u32le(44100),
    u32le(88200),
    u16le(2),
    u16le(16)
  )
  const chunks = [makeWavChunk('fmt ', fmt), makeWavChunk('data', data)]

  if (id3Tag) {
    chunks.push(makeWavChunk('ID3 ', id3Tag))
  }

  const body = cat(...chunks)
  const riffSize = 4 + body.length
  return {bytes: cat(str('RIFF'), u32le(riffSize), str('WAVE'), body), data}
}

function wavDataChunkRange(bytes) {
  let offset = 12

  while (offset + 8 <= bytes.length) {
    const id = dec.decode(bytes.subarray(offset, offset + 4))
    const view = new DataView(bytes.buffer, bytes.byteOffset + offset, 8)
    const size = view.getUint32(4, true)

    if (id === 'data') {
      return {start: offset + 8, end: offset + 8 + size}
    }

    offset += 8 + size + (size & 1)
  }

  return null
}

// endregion

// region FLAC

function flacBlock(type, data, isLast) {
  const length = data.length
  const header = new Uint8Array([
    (type & 0x7f) | (isLast ? 0x80 : 0),
    (length >>> 16) & 0xff,
    (length >>> 8) & 0xff,
    length & 0xff
  ])
  return cat(header, data)
}

function flacStreamInfo() {
  const info = new Uint8Array(34)
  info[0] = 0x10
  info[1] = 0x00
  info[2] = 0x10
  info[3] = 0x00
  const packed = (45n << 44n) | (1n << 41n) | (15n << 36n) | 44100n
  for (let index = 0; index < 8; index += 1) {
    info[10 + index] = Number((packed >> BigInt((7 - index) * 8)) & 0xffn)
  }
  return info
}

function flacVorbisComment(comments, vendor = 'testvendor') {
  const vendorBytes = str(vendor)
  return cat(
    u32le(vendorBytes.length),
    vendorBytes,
    u32le(comments.length),
    ...comments.map(comment => {
      const bytes = str(comment)
      return cat(u32le(bytes.length), bytes)
    })
  )
}

function makeFlac({comments = ['TITLE=FlacTitle', 'ARTIST=FlacArtist'], padding = 256, audio = null} = {}) {
  const audioBytes = audio || pattern(4096, 11)
  const blocks = [
    flacBlock(0, flacStreamInfo(), false),
    flacBlock(4, flacVorbisComment(comments), false)
  ]

  if (padding > 0) {
    blocks.push(flacBlock(1, new Uint8Array(padding), false))
  }

  // letzter Block trägt das Last-Flag
  const lastIndex = blocks.length - 1
  const last = blocks[lastIndex]
  last[0] |= 0x80

  const metadata = cat(str('fLaC'), ...blocks)
  return {bytes: cat(metadata, audioBytes), metadataLength: metadata.length, audio: audioBytes}
}

function flacCommentTexts(bytes) {
  let offset = 4

  while (offset + 4 <= bytes.length) {
    const type = bytes[offset] & 0x7f
    const last = Boolean(bytes[offset] & 0x80)
    const length = (bytes[offset + 1] << 16) | (bytes[offset + 2] << 8) | bytes[offset + 3]
    const start = offset + 4

    if (type === 4) {
      const data = bytes.subarray(start, start + length)
      const view = new DataView(data.buffer, data.byteOffset, data.byteLength)
      let pos = 0
      const vendorLength = view.getUint32(pos, true)
      pos += 4 + vendorLength
      const count = view.getUint32(pos, true)
      pos += 4
      const comments = []

      for (let index = 0; index < count; index += 1) {
        const len = view.getUint32(pos, true)
        pos += 4
        comments.push(dec.decode(data.subarray(pos, pos + len)))
        pos += len
      }

      return comments
    }

    offset = start + length
    if (last) {
      break
    }
  }

  return []
}

// endregion

// region OGG

const crcTable = (() => {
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
    crc = (((crc << 8) >>> 0) ^ crcTable[((crc >>> 24) & 0xff) ^ bytes[index]]) >>> 0
  }

  return crc >>> 0
}

function toSegments(packets) {
  const out = []

  packets.forEach((packet, packetIndex) => {
    let offset = 0
    let segmentIndex = 0

    if (!packet.length) {
      out.push({bytes: new Uint8Array(0), packetIndex, segmentIndex: 0})
      return
    }

    while (offset + 255 <= packet.length) {
      out.push({bytes: packet.subarray(offset, offset + 255), packetIndex, segmentIndex})
      offset += 255
      segmentIndex += 1
    }

    out.push({bytes: packet.subarray(offset), packetIndex, segmentIndex})
  })

  return out
}

function makeOggPage({serial, sequence, headerType, granule, segments}) {
  const headerSize = 27 + segments.length
  let payloadSize = 0

  for (const segment of segments) {
    payloadSize += segment.bytes.length
  }

  const bytes = new Uint8Array(headerSize + payloadSize)
  bytes.set(str('OggS'), 0)
  bytes[4] = 0
  bytes[5] = headerType
  bytes.set(u64le(granule), 6)
  bytes.set(u32le(serial), 14)
  bytes.set(u32le(sequence), 18)
  bytes.set(u32le(0), 22)
  bytes[26] = segments.length

  let cursor = headerSize

  for (let index = 0; index < segments.length; index += 1) {
    bytes[27 + index] = segments[index].bytes.length
    bytes.set(segments[index].bytes, cursor)
    cursor += segments[index].bytes.length
  }

  bytes.set(u32le(oggCrc(bytes)), 22)
  return bytes
}

function buildOggStream({
  serial = 0x11223344,
  headerGroups,
  audioPackets = [],
  audioPacketChunks = null,
  eos = true
}) {
  const pages = []
  let sequence = 0

  headerGroups.forEach((group, index) => {
    const continued = group[0].segmentIndex > 0
    const completed = group.some(segment => segment.bytes.length < 255)
    const headerType = (continued ? 1 : 0) |
      (index === 0 ? 2 : 0) |
      (index === headerGroups.length - 1 && audioPackets.length === 0 && eos ? 4 : 0)
    pages.push(makeOggPage({
      serial,
      sequence: sequence++,
      headerType,
      granule: completed ? 0n : 0xffffffffffffffffn,
      segments: group
    }))
  })

  let groups = []

  if (Array.isArray(audioPacketChunks) && audioPacketChunks.length) {
    const all = toSegments(audioPackets)
    let position = 0

    for (const count of audioPacketChunks) {
      groups.push(all.slice(position, position + count))
      position += count
    }

    if (position < all.length) {
      groups.push(all.slice(position))
    }
  } else {
    for (let index = 0; index < audioPackets.length; index += 2) {
      groups.push(toSegments(audioPackets.slice(index, index + 2)))
    }
  }

  groups.forEach((group, index) => {
    if (!group.length) {
      return
    }

    const continued = group[0].segmentIndex > 0
    const last = index === groups.length - 1
    const headerType = (continued ? 1 : 0) | (last && eos ? 4 : 0)
    pages.push(makeOggPage({
      serial,
      sequence: sequence++,
      headerType,
      granule: BigInt((index + 1) * 1000),
      segments: group
    }))
  })

  return cat(...pages)
}

function vorbisIdPacket() {
  const packet = new Uint8Array(30)
  packet.set(str('\x01vorbis'), 0)
  packet[11] = 2
  packet.set(u32le(44100), 12)
  packet[28] = 0xb8
  packet[29] = 1
  return packet
}

function vorbisSetupPacket(length = 20) {
  const packet = pattern(length, 5)
  packet.set(str('\x05vorbis'), 0)
  return packet
}

function opusHeadPacket() {
  return cat(
    str('OpusHead'),
    new Uint8Array([1, 2]),
    new Uint8Array([0x38, 0x01]),
    u32le(48000),
    new Uint8Array([0, 0]),
    new Uint8Array([0])
  )
}

function buildCommentPacket({codec, vendor = 'testvendor', comments = [], padToLength = null}) {
  const prefix = codec === 'vorbis' ? '\x03vorbis' : 'OpusTags'
  const trailing = codec === 'vorbis' ? new Uint8Array([1]) : new Uint8Array(0)
  let vendorBytes = str(vendor)
  const fixedLength = str(prefix).length + 4 + 4 + trailing.length +
    comments.reduce((sum, comment) => sum + 4 + str(comment).length, 0)

  if (padToLength !== null) {
    const needed = padToLength - fixedLength
    assert(needed >= 0, 'padToLength too small')
    vendorBytes = new Uint8Array(needed).fill(0x76)
  }

  return cat(
    str(prefix),
    u32le(vendorBytes.length),
    vendorBytes,
    u32le(comments.length),
    ...comments.map(comment => {
      const bytes = str(comment)
      return cat(u32le(bytes.length), bytes)
    }),
    trailing
  )
}

function makeVorbisFile({
  comments = ['TITLE=OggTitle', 'ARTIST=OggArtist'],
  rating = 4,
  style = 'combined',
  audioPackets = null,
  setupPacket = vorbisSetupPacket(20),
  serial = 0x11223344,
  commentPacket = null
}) {
  const allComments = rating === null ? [...comments] : [...comments, `RATING=${rating}`]
  const comment = commentPacket || buildCommentPacket({codec: 'vorbis', comments: allComments})
  const idSegments = toSegments([vorbisIdPacket()])
  const commentSegments = toSegments([comment])
  const setupSegments = toSegments([setupPacket])
  let headerGroups

  if (style === 'separate') {
    headerGroups = [idSegments, commentSegments, setupSegments]
  } else if (style === 'multipage') {
    headerGroups = [idSegments, commentSegments.slice(0, 200), commentSegments.slice(200), setupSegments]
  } else {
    headerGroups = [idSegments, [...commentSegments, ...setupSegments]]
  }

  return buildOggStream({
    serial,
    headerGroups,
    audioPackets: audioPackets || makeAudioPackets()
  })
}

function makeOpusFile({
  comments = ['TITLE=OpusTitle', 'ARTIST=OpusArtist'],
  rating = 5,
  audioPackets = null,
  missingTags = false,
  serial = 0x55667788
}) {
  const idSegments = toSegments([opusHeadPacket()])
  const allComments = rating === null ? [...comments] : [...comments, `RATING=${rating}`]
  const tags = buildCommentPacket({codec: 'opus', comments: allComments})
  const headerGroups = missingTags
    ? [idSegments]
    : [idSegments, toSegments([tags])]

  return buildOggStream({
    serial,
    headerGroups,
    audioPackets: audioPackets || makeAudioPackets()
  })
}

function makeAudioPackets(count = 40, size = 20000) {
  const packets = []

  for (let index = 0; index < count; index += 1) {
    packets.push(pattern(size, index + 1))
  }

  return packets
}

function parseOgg(bytes, label = 'ogg') {
  const pages = []
  const packets = []
  let partial = []
  let offset = 0
  let expectedSequence = 0
  let serial = null

  while (offset < bytes.length) {
    assert(offset + 27 <= bytes.length, `${label}: truncated page header`)
    assert(
      bytes[offset] === 0x4f && bytes[offset + 1] === 0x67 &&
      bytes[offset + 2] === 0x67 && bytes[offset + 3] === 0x53,
      `${label}: bad capture pattern at ${offset}`
    )
    assert(bytes[offset + 4] === 0, `${label}: bad version`)

    const headerType = bytes[offset + 5]
    const pageSerial = new DataView(bytes.buffer, bytes.byteOffset + offset, 27).getUint32(14, true)
    const sequence = new DataView(bytes.buffer, bytes.byteOffset + offset, 27).getUint32(18, true)
    const storedCrc = new DataView(bytes.buffer, bytes.byteOffset + offset, 27).getUint32(22, true)
    const segCount = bytes[offset + 26]
    assert(offset + 27 + segCount <= bytes.length, `${label}: truncated lacing`)
    const lacing = bytes.slice(offset + 27, offset + 27 + segCount)
    let payloadSize = 0

    for (const lace of lacing) {
      payloadSize += lace
    }

    const pageEnd = offset + 27 + segCount + payloadSize
    assert(pageEnd <= bytes.length, `${label}: truncated page ${pages.length}`)
    const raw = bytes.slice(offset, pageEnd)
    const crcCopy = new Uint8Array(raw)
    crcCopy.set(u32le(0), 22)
    const calc = oggCrc(crcCopy)
    assert(calc === storedCrc, `${label}: bad crc on page ${pages.length}`)
    assert(sequence === expectedSequence, `${label}: bad sequence on page ${pages.length}`)

    if (serial === null) {
      serial = pageSerial
      assert(Boolean(headerType & 2), `${label}: first page not BOS`)
    } else {
      assert(!(headerType & 2), `${label}: BOS on later page`)
      assert(pageSerial === serial, `${label}: serial changed on page ${pages.length}`)
    }

    const payload = raw.subarray(27 + segCount)
    let cursor = 0

    for (const lace of lacing) {
      const chunk = payload.subarray(cursor, cursor + lace)
      cursor += lace
      partial.push(chunk)

      if (lace < 255) {
        packets.push(cat(...partial))
        partial = []
      }
    }

    pages.push({
      headerType,
      serial,
      sequence,
      crc: storedCrc,
      lacing,
      payload,
      offset,
      pageEnd,
      raw
    })
    offset = pageEnd
    expectedSequence += 1
  }

  assert(offset === bytes.length, `${label}: trailing bytes`)
  return {pages, packets}
}

function oggCommentTexts(packet, codec) {
  const prefixLength = codec === 'vorbis' ? 7 : 8
  const view = new DataView(packet.buffer, packet.byteOffset, packet.byteLength)
  let position = prefixLength
  const vendorLength = view.getUint32(position, true)
  position += 4

  let vendor = ''
  if (codec === 'vorbis') {
    vendor = dec.decode(packet.subarray(position, position + vendorLength))
  }
  position += vendorLength
  const count = view.getUint32(position, true)
  position += 4
  const comments = []

  for (let index = 0; index < count; index += 1) {
    const length = view.getUint32(position, true)
    position += 4
    comments.push(dec.decode(packet.subarray(position, position + length)))
    position += length
  }

  return {vendor, comments}
}

// endregion

// region MP4

function mp4Box(type, payloadParts) {
  const payload = cat(...(Array.isArray(payloadParts) ? payloadParts : [payloadParts]))
  const size = 8 + payload.length
  const typeBytes = new Uint8Array(4)

  for (let index = 0; index < 4; index += 1) {
    typeBytes[index] = type.charCodeAt(index) & 0xff
  }

  return cat(u32be(size), typeBytes, payload)
}

function mp4DataBox(text) {
  return mp4Box('data', [u32be(1), u32be(0), str(text)])
}

function mp4TextItem(type, text) {
  return mp4Box(type, [mp4DataBox(text)])
}

function mp4Hdlr() {
  const payload = new Uint8Array(24)
  payload.set(str('mdir'), 8)
  return mp4Box('hdlr', payload)
}

function mp4Mvhd() {
  const payload = new Uint8Array(100)
  const view = new DataView(payload.buffer)
  view.setUint32(12, 1000, false)
  view.setUint32(16, 1000, false)
  view.setUint32(20, 0x00010000, false)
  view.setUint16(24, 0x0100, false)
  view.setUint32(96, 2, false)
  return mp4Box('mvhd', payload)
}

function buildMp4Moov({chunkOffsets, useCo64 = false, fragmented = false, withTitle = true}) {
  const entryBytes = chunkOffsets.map(offset => useCo64 ? u64be(offset) : u32be(offset))
  const chunkBox = mp4Box(
    useCo64 ? 'co64' : 'stco',
    [u32be(0), u32be(chunkOffsets.length), ...entryBytes]
  )
  const stbl = mp4Box('stbl', [chunkBox])
  const minf = mp4Box('minf', [stbl])
  const mdia = mp4Box('mdia', [minf])
  const trak = mp4Box('trak', [mdia])
  const children = [mp4Mvhd(), trak]

  if (fragmented) {
    children.push(mp4Box('mvex', [mp4Box('trex', [u32be(0), u32be(1), u32be(1), u32be(0), u32be(0), u32be(0)])]))
  }

  if (withTitle) {
    const ilst = mp4Box('ilst', [mp4TextItem(String.fromCharCode(0xa9) + 'nam', 'Mp4Title')])
    const meta = mp4Box('meta', [new Uint8Array(4), mp4Hdlr(), ilst])
    children.push(mp4Box('udta', [meta]))
  }

  return mp4Box('moov', children)
}

function makeMp4({
  useCo64 = false,
  fragmented = false,
  sidxOnly = false,
  withTitle = true,
  sampleData = null
} = {}) {
  const samples = sampleData || pattern(2048, 13)
  const ftyp = mp4Box('ftyp', [str('M4A '), u32be(0), str('M4A '), str('mp42'), str('isom')])
  const placeholderOffsets = [0, 1024]
  const moovPlaceholder = buildMp4Moov({
    chunkOffsets: placeholderOffsets,
    useCo64,
    fragmented,
    withTitle
  })
  const mdatHeaderLength = 8
  const mdatStart = ftyp.length + moovPlaceholder.length
  const payloadStart = mdatStart + mdatHeaderLength
  const actualOffsets = [payloadStart, payloadStart + 1024]
  const moov = buildMp4Moov({
    chunkOffsets: actualOffsets,
    useCo64,
    fragmented,
    withTitle
  })
  assert(moov.length === moovPlaceholder.length, 'mp4 moov length changed')
  const mdat = mp4Box('mdat', [samples])
  const moof = fragmented
    ? mp4Box('moof', [mp4Box('mfhd', [u32be(0), u32be(1)])])
    : new Uint8Array(0)
  const sidx = sidxOnly
    ? mp4Box('sidx', [u32be(0), u32be(1), u32be(1000), u32be(0), u32be(0), u32be(0)])
    : new Uint8Array(0)
  const order = sidxOnly
    ? [ftyp, sidx, moov, mdat]
    : fragmented
      ? [ftyp, moov, moof, mdat]
      : [ftyp, moov, mdat]

  return {
    bytes: cat(...order),
    samples,
    mdatPayloadStart: payloadStart,
    form: useCo64 ? 'co64' : 'stco'
  }
}

function parseMp4Top(bytes) {
  const boxes = []
  let offset = 0

  while (offset + 8 <= bytes.length) {
    const view = new DataView(bytes.buffer, bytes.byteOffset + offset, bytes.byteLength - offset)
    let size = view.getUint32(0, false)
    const type = dec.decode(bytes.subarray(offset + 4, offset + 8))
    let headerSize = 8

    if (size === 1) {
      const big = view.getBigUint64(8, false)
      size = Number(big)
      headerSize = 16
    } else if (size === 0) {
      size = bytes.length - offset
    }

    assert(size >= headerSize && offset + size <= bytes.length, `mp4 bad box ${type}`)
    boxes.push({type, start: offset, end: offset + size, headerSize})
    offset += size
  }

  assert(offset === bytes.length, 'mp4 trailing bytes')
  return boxes
}

function findMp4Boxes(bytes, start, end, wanted, output = []) {
  const containerTypes = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl'])
  let offset = start

  while (offset + 8 <= end) {
    const view = new DataView(bytes.buffer, bytes.byteOffset + offset, end - offset)
    const size = view.getUint32(0, false)
    assert(size >= 8 && offset + size <= end, 'mp4 nested box invalid')
    const type = dec.decode(bytes.subarray(offset + 4, offset + 8))
    const box = {type, start: offset, end: offset + size, payloadStart: offset + 8}

    if (wanted.includes(type)) {
      output.push(box)
    }

    if (containerTypes.has(type)) {
      findMp4Boxes(bytes, offset + 8, offset + size, wanted, output)
    }

    offset += size
  }

  return output
}

function mp4ChunkOffsets(bytes) {
  const result = {type: null, offsets: []}
  const boxes = findMp4Boxes(bytes, 0, bytes.length, ['stco', 'co64'])

  for (const box of boxes) {
    const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
    const count = view.getUint32(box.payloadStart + 4, false)
    const entrySize = box.type === 'co64' ? 8 : 4
    assert(box.payloadStart + 8 + count * entrySize <= box.end, `mp4 bad ${box.type}`)
    result.type = box.type

    for (let index = 0; index < count; index += 1) {
      const position = box.payloadStart + 8 + index * entrySize
      result.offsets.push(box.type === 'co64'
        ? Number(view.getBigUint64(position, false))
        : view.getUint32(position, false))
    }
  }

  return result
}

// endregion

// region Matroska

function ebmlIdBytes(id) {
  let width = id < 0x100 ? 1 : id < 0x10000 ? 2 : id < 0x1000000 ? 3 : 4
  const bytes = new Uint8Array(width)
  let remaining = id

  for (let index = width - 1; index >= 0; index -= 1) {
    bytes[index] = remaining & 0xff
    remaining = Math.floor(remaining / 256)
  }

  return bytes
}

function ebmlSizeBytes(value, width = null) {
  const target = BigInt(value)
  let sizeWidth = width

  if (sizeWidth === null) {
    sizeWidth = 1
    while (sizeWidth <= 8 && target >= ((1n << BigInt(7 * sizeWidth)) - 1n)) {
      sizeWidth += 1
    }
  }

  const bytes = new Uint8Array(sizeWidth)
  let remaining = target

  for (let index = sizeWidth - 1; index >= 0; index -= 1) {
    bytes[index] = Number(remaining & 255n)
    remaining >>= 8n
  }

  bytes[0] |= 1 << (8 - sizeWidth)
  return bytes
}

function ebmlUnknownSize(width = 8) {
  const bytes = new Uint8Array(width)
  bytes.fill(0xff)
  bytes[0] = 1 << (8 - width)
  return bytes
}

function ebmlEl(id, parts, sizeWidth = null) {
  const payload = parts instanceof Uint8Array ? parts : cat(...parts)
  return cat(ebmlIdBytes(id), ebmlSizeBytes(payload.length, sizeWidth), payload)
}

function ebmlUint(value, width = 4) {
  const bytes = new Uint8Array(width)
  let remaining = BigInt(value)

  for (let index = width - 1; index >= 0; index -= 1) {
    bytes[index] = Number(remaining & 255n)
    remaining >>= 8n
  }

  return bytes
}

function ebmlText(id, text) {
  return ebmlEl(id, str(text))
}

function mkSimpleTag(name, value) {
  return ebmlEl(0x67c8, [ebmlText(0x45a3, name), ebmlText(0x4487, value)])
}

function mkTag(simpleTags, trackUid = null) {
  return ebmlEl(0x7373, [
    ebmlEl(0x63c0, trackUid === null ? new Uint8Array(0) : ebmlEl(0x63c5, ebmlUint(trackUid, 8))),
    ...simpleTags.map(item => item instanceof Uint8Array ? item : mkSimpleTag(item[0], item[1]))
  ])
}

function mkTags(...tags) {
  return ebmlEl(0x1254c367, tags)
}

function mkTracks(...uids) {
  return ebmlEl(0x1654ae6b, uids.map(uid => ebmlEl(0xae, [
    ebmlEl(0x73c5, ebmlUint(uid, 8)),
    ebmlEl(0x83, new Uint8Array([1]))
  ])))
}

function mkInfo() {
  return ebmlEl(0x1549a966, [ebmlText(0x4d80, 'test')])
}

function mkCluster(payload, known = true) {
  if (known) {
    return ebmlEl(0x1f43b675, payload)
  }

  return cat(ebmlIdBytes(0x1f43b675), ebmlUnknownSize(8), payload)
}

function mkClusterPayload(size = 512 * 1024, marker = 'CLUSTER-MARKER') {
  return cat(
    ebmlEl(0xe7, ebmlUint(0, 1)),
    ebmlEl(0xa3, cat(str(marker), pattern(Math.max(0, size - marker.length), 3)))
  )
}

function mkCues(clusterPosition) {
  return ebmlEl(0x1c53bb6b, [
    ebmlEl(0xbb, [
      ebmlEl(0xb7, [ebmlEl(0x97, ebmlUint(clusterPosition, 4))])
    ])
  ])
}

function mkSeekHead(entries) {
  return ebmlEl(0x114d9b74, entries.map(([id, position]) => ebmlEl(0x4dbb, [
    ebmlEl(0x53ab, ebmlIdBytes(id)),
    ebmlEl(0x53ac, ebmlUint(position, 4))
  ])))
}

function mkEbmlHeader() {
  return ebmlEl(0x1a45dfa3, [
    ebmlEl(0x4286, new Uint8Array([1])),
    ebmlEl(0x42f7, new Uint8Array([1])),
    ebmlEl(0x42f2, new Uint8Array([4])),
    ebmlEl(0x42f3, new Uint8Array([8])),
    ebmlText(0x4282, 'webm'),
    ebmlEl(0x4287, new Uint8Array([4])),
    ebmlEl(0x4285, new Uint8Array([2]))
  ])
}

function makeWebm({
  rating = 3,
  placement = 'after',
  useSeekHead = true,
  clusterUnknown = false,
  clusterPayloadSize = 512 * 1024,
  segmentUnknown = false,
  tracks = true,
  extraUnknownInfo = false
} = {}) {
  const idMap = {
    info: 0x1549a966,
    tracks: 0x1654ae6b,
    cluster: 0x1f43b675,
    tags: 0x1254c367,
    cues: 0x1c53bb6b
  }
  const elements = {
    info: extraUnknownInfo
      ? cat(ebmlIdBytes(idMap.info), ebmlUnknownSize(8), str('info'))
      : mkInfo(),
    tracks: tracks ? mkTracks(1) : new Uint8Array(0),
    tags: rating === null
      ? new Uint8Array(0)
      : mkTags(mkTag([['RATING', String(rating)]])),
    cluster: mkCluster(mkClusterPayload(clusterPayloadSize), !clusterUnknown),
    cues: new Uint8Array(0)
  }
  const layout = ['info']
  if (tracks) layout.push('tracks')
  if (rating !== null && placement === 'before') layout.push('tags')
  layout.push('cluster')
  if (rating !== null && placement === 'after') layout.push('tags')
  layout.push('cues')

  let seekBytes = new Uint8Array(0)
  let positions = {}

  if (useSeekHead) {
    const seekKeys = [...layout.filter(key => key !== 'cues' && key !== 'info'), 'cues']
    const placeholder = mkSeekHead(seekKeys.map(key => [idMap[key], 0]))
    let rel = placeholder.length
    positions = {}

    for (const key of layout) {
      positions[key] = rel
      rel += elements[key].length
    }

    elements.cues = mkCues(positions.cluster)
    const seekEntries = seekKeys.map(key => [idMap[key], positions[key]])
    seekBytes = mkSeekHead(seekEntries)
    assert(seekBytes.length === placeholder.length, 'seekhead length changed')
  } else {
    let rel = 0

    for (const key of layout) {
      positions[key] = rel
      rel += elements[key].length
    }

    elements.cues = mkCues(positions.cluster)
  }

  const payload = cat(
    ...(useSeekHead ? [seekBytes] : []),
    ...layout.map(key => elements[key])
  )
  const segment = segmentUnknown
    ? cat(ebmlIdBytes(0x18538067), ebmlUnknownSize(8), payload)
    : ebmlEl(0x18538067, payload, 8)

  return {
    bytes: cat(mkEbmlHeader(), segment),
    positions,
    layout,
    idMap,
    elements
  }
}

function parseEbmlElements(bytes, start = 0, end = bytes.length) {
  const elements = []
  let offset = start

  while (offset < end) {
    const first = bytes[offset]
    assert(first, 'ebml zero id')
    let idWidth = 1
    let idMask = 0x80
    while (idWidth <= 4 && !(first & idMask)) {
      idMask >>= 1
      idWidth += 1
    }
    assert(idWidth <= 4 && offset + idWidth <= end, 'ebml bad id')
    let id = 0
    for (let index = 0; index < idWidth; index += 1) {
      id = id * 256 + bytes[offset + index]
    }

    const sizeStart = offset + idWidth
    let sizeFirst = bytes[sizeStart]
    assert(sizeFirst, 'ebml zero size')
    let sizeWidth = 1
    let sizeMask = 0x80
    while (sizeWidth <= 8 && !(sizeFirst & sizeMask)) {
      sizeMask >>= 1
      sizeWidth += 1
    }
    assert(sizeWidth <= 8 && sizeStart + sizeWidth <= end, 'ebml bad size')
    let sizeValue = BigInt(sizeFirst & (sizeMask - 1))
    for (let index = 1; index < sizeWidth; index += 1) {
      sizeValue = (sizeValue << 8n) | BigInt(bytes[sizeStart + index])
    }
    const unknown = sizeValue === ((1n << BigInt(7 * sizeWidth)) - 1n)
    const dataStart = sizeStart + sizeWidth
    const dataEnd = unknown ? end : dataStart + Number(sizeValue)
    assert(dataEnd <= end, 'ebml element overrun')
    elements.push({id, start: offset, dataStart, end: dataEnd, unknown})
    offset = dataEnd
  }

  return elements
}

function readEbmlUint(bytes, element) {
  let value = 0n
  for (let index = element.dataStart; index < element.end; index += 1) {
    value = (value << 8n) | BigInt(bytes[index])
  }
  return Number(value)
}

function checkWebmStructure(bytes, label) {
  const top = parseEbmlElements(bytes)
  const segment = top.find(element => element.id === 0x18538067)
  assert(segment, `${label}: segment missing`)
  const children = parseEbmlElements(bytes, segment.dataStart, segment.end)
  const starts = new Map(children.map(child => [
    child.start - segment.dataStart,
    {id: child.id, element: child}
  ]))

  const seek = children.find(child => child.id === 0x114d9b74)
  if (seek) {
    for (const entry of parseEbmlElements(bytes, seek.dataStart, seek.end)) {
      if (entry.id !== 0x4dbb) {
        continue
      }

      let seekId = null
      let position = null
      for (const child of parseEbmlElements(bytes, entry.dataStart, entry.end)) {
        if (child.id === 0x53ab) {
          let id = 0
          for (let index = child.dataStart; index < child.end; index += 1) {
            id = id * 256 + bytes[index]
          }
          seekId = id
        } else if (child.id === 0x53ac) {
          position = readEbmlUint(bytes, child)
        }
      }

      assert(seekId !== null && position !== null, `${label}: incomplete seek entry`)
      const target = starts.get(position)
      assert(target && target.id === seekId, `${label}: seek target mismatch at ${position}`)
    }
  }

  const cues = children.find(child => child.id === 0x1c53bb6b)
  const cluster = children.find(child => child.id === 0x1f43b675)
  if (cues && cluster) {
    const positions = []
    const walk = elements => {
      for (const element of elements) {
        if (element.id === 0x97) {
          positions.push(readEbmlUint(bytes, element))
        } else if ([0x1c53bb6b, 0xbb, 0xb7].includes(element.id)) {
          walk(parseEbmlElements(bytes, element.dataStart, element.end))
        }
      }
    }
    walk(parseEbmlElements(bytes, cues.dataStart, cues.end))
    assert(
      positions.includes(cluster.start - segment.dataStart),
      `${label}: cue cluster position mismatch`
    )
  }

  return {segment, children}
}

function webmFraction(bytes, element) {
  return bytes.slice(element.start, element.end)
}

function webmFindElement(bytes, id) {
  const top = parseEbmlElements(bytes)
  const segment = top.find(element => element.id === 0x18538067)
  const children = parseEbmlElements(bytes, segment.dataStart, segment.end)
  return children.find(child => child.id === id) || null
}

// endregion

// region Sync/Write helpers

function requireOk(result, label) {
  assert(result && result.ok, `${label}: write failed ${JSON.stringify(result)}`)
}

function requireRating(result, rating, label) {
  assert(
    result && result.rating === rating,
    `${label}: expected rating ${rating}, got ${JSON.stringify(result)}`
  )
}

async function ownRead(svc, handle, fileName, kind, options) {
  return options
    ? svc.readHandleFileRating(handle, fileName, kind, options)
    : svc.readHandleFileRating(handle, fileName, kind)
}

// endregion

async function main() {
  const scales = await import('../src/services/rating/ratingScales.js')
  const svc = await import('../src/services/rating/fileRatingService.js')
  const musicMetadata = await import('../src/services/music/musicMetadata.js')
  const {parseBlob} = await import('music-metadata')

  // ---------------------------------------------------------------------
  section('1. MP3/ID3 Writer')
  // ---------------------------------------------------------------------
  const mp3Id = makeId3Tag([makeTit2('Mp3Title'), makePopm(64)], 3, 96)
  const mp3Audio = mp3Frames(3)
  const mp3Handle = new MemoryHandle('song.mp3', cat(mp3Id, mp3Audio))
  requireRating(await ownRead(svc, mp3Handle, 'song.mp3', 'audio'), 2, 'mp3 initial')
  const mp3AudioHash = sha256(mp3Audio)
  requireOk(await svc.writeFileRating(mp3Handle, 5, {fileName: 'song.mp3'}), 'mp3 write 5')
  requireRating(await ownRead(svc, mp3Handle, 'song.mp3', 'audio'), 5, 'mp3 read 5')
  requireRating(
    await ownRead(svc, mp3Handle, 'song.mp3', 'audio', {scan: true}),
    5,
    'mp3 scan read 5'
  )
  const mp3After = mp3Handle.bytes
  // ID3v2-Größe ist syncsafe:
  const parsedMp3TagSize = ((mp3After[6] & 0x7f) << 21) |
    ((mp3After[7] & 0x7f) << 14) | ((mp3After[8] & 0x7f) << 7) | (mp3After[9] & 0x7f)
  assert(parsedMp3TagSize > 0, 'mp3 tag size')
  assert(sha256(audioRegionSample(mp3After, 10 + parsedMp3TagSize, mp3Audio.length)) === mp3AudioHash, 'mp3 audio region changed')
  const mp3Meta = await parseBlob(new File([mp3Handle.bytes], 'song.mp3'), {
    duration: false,
    skipCovers: true
  })
  assert(mp3Meta.common.title === 'Mp3Title', 'mp3 music-metadata title lost')
  ok('MP3 update 5: Audio-Hash unverändert, music-metadata liest Titel')
  requireOk(await svc.writeFileRating(mp3Handle, 0, {fileName: 'song.mp3'}), 'mp3 unrate')
  requireRating(await ownRead(svc, mp3Handle, 'song.mp3', 'audio'), 0, 'mp3 read unrated')
  assert((await ownRead(svc, mp3Handle, 'song.mp3', 'audio')).status === 'none', 'mp3 unrated status')
  const mp3UnratedSize = ((mp3Handle.bytes[6] & 0x7f) << 21) |
    ((mp3Handle.bytes[7] & 0x7f) << 14) | ((mp3Handle.bytes[8] & 0x7f) << 7) | (mp3Handle.bytes[9] & 0x7f)
  assert(
    sha256(audioRegionSample(mp3Handle.bytes, 10 + mp3UnratedSize, mp3Audio.length)) === mp3AudioHash,
    'mp3 audio changed after unrate'
  )
  ok('MP3 unrate: Audio-Region byteidentisch')

  // MP3 ohne Tag: neuer ID3-Tag vor Audio
  const bareMp3 = new MemoryHandle('bare.mp3', mp3Audio)
  requireOk(await svc.writeFileRating(bareMp3, 4, {fileName: 'bare.mp3'}), 'mp3 bare write')
  assert(bareMp3.bytes.slice(0, 3).every((v, i) => v === str('ID3')[i]), 'mp3 bare no ID3 added')
  const bareTagSize = ((bareMp3.bytes[6] & 0x7f) << 21) |
    ((bareMp3.bytes[7] & 0x7f) << 14) | ((bareMp3.bytes[8] & 0x7f) << 7) | (bareMp3.bytes[9] & 0x7f)
  assert(
    sha256(audioRegionSample(bareMp3.bytes, 10 + bareTagSize, mp3Audio.length)) === mp3AudioHash,
    'mp3 bare audio moved/changed'
  )
  ok('MP3 ohne Tag: Tag vorangestellt, Audio unverändert')

  // ---------------------------------------------------------------------
  section('2. WAV/ID3 Writer + Chunk-Guard')
  // ---------------------------------------------------------------------
  const wavId3 = makeId3Tag([makeTit2('WavTitle'), makePopm(128)], 3, 80)
  const wav = makeWav({id3Tag: wavId3})
  const wavHandle = new MemoryHandle('song.wav', wav.bytes)
  requireRating(await ownRead(svc, wavHandle, 'song.wav', 'audio'), 3, 'wav initial')
  const wavDataRange = wavDataChunkRange(wav.bytes)
  const wavDataHash = sha256(wav.bytes.slice(wavDataRange.start, wavDataRange.end))
  requireOk(await svc.writeFileRating(wavHandle, 5, {fileName: 'song.wav'}), 'wav write 5')
  requireRating(await ownRead(svc, wavHandle, 'song.wav', 'audio'), 5, 'wav read 5')
  const wavDataRangeAfter = wavDataChunkRange(wavHandle.bytes)
  assert(
    wavDataRangeAfter.start === wavDataRange.start &&
    wavDataRangeAfter.end === wavDataRange.end,
    'wav data chunk moved'
  )
  assert(
    sha256(wavHandle.bytes.slice(wavDataRangeAfter.start, wavDataRangeAfter.end)) === wavDataHash,
    'wav data changed'
  )
  const wavMeta = await parseBlob(new File([wavHandle.bytes], 'song.wav'), {
    duration: false,
    skipCovers: true
  })
  assert(wavMeta.format.container === 'WAVE', 'wav music-metadata container')
  ok('WAV update 5: data-Chunk-Hash unverändert, music-metadata liest WAVE')
  requireOk(await svc.writeFileRating(wavHandle, 0, {fileName: 'song.wav'}), 'wav unrate')
  requireRating(await ownRead(svc, wavHandle, 'song.wav', 'audio'), 0, 'wav unrated')
  const wavRangeUnrated = wavDataChunkRange(wavHandle.bytes)
  assert(
    sha256(wavHandle.bytes.slice(wavRangeUnrated.start, wavRangeUnrated.end)) === wavDataHash,
    'wav data changed after unrate'
  )
  ok('WAV unrate: data-Chunk unverändert')

  // WAV ohne ID3-Chunk: anhängen + RIFF-Größe aktualisieren
  const bareWav = makeWav()
  const bareWavHandle = new MemoryHandle('bare.wav', bareWav.bytes)
  requireOk(await svc.writeFileRating(bareWavHandle, 4, {fileName: 'bare.wav'}), 'wav bare write')
  requireRating(await ownRead(svc, bareWavHandle, 'bare.wav', 'audio'), 4, 'wav bare read')
  const bareWavRange = wavDataChunkRange(bareWavHandle.bytes)
  assert(
    sha256(bareWavHandle.bytes.slice(bareWavRange.start, bareWavRange.end)) === sha256(bareWav.data),
    'wav bare data changed'
  )
  ok('WAV ohne Tag: id3-Chunk angehängt, data unverändert')

  // WAV-Guard: >100000 Chunks → Fehler, keine Mutation
  const chunkLimit = 100001
  const guardChunks = new Uint8Array(chunkLimit * 8)
  const junkHeader = [0x4a, 0x55, 0x4e, 0x4b, 0, 0, 0, 0]
  for (let index = 0; index < chunkLimit; index += 1) {
    guardChunks.set(junkHeader, index * 8)
  }
  const guardWavBytes = cat(str('RIFF'), u32le(4 + guardChunks.length), str('WAVE'), guardChunks)
  const guardWavHandle = new MemoryHandle('guard.wav', guardWavBytes)
  const guardBefore = new Uint8Array(guardWavHandle.bytes)
  const guardRead = await ownRead(svc, guardWavHandle, 'guard.wav', 'audio')
  assert(guardRead.status === 'error', `wav guard read should error: ${JSON.stringify(guardRead)}`)
  const guardWrite = await svc.writeFileRating(guardWavHandle, 4, {fileName: 'guard.wav'})
  assert(!guardWrite.ok, 'wav guard write must fail')
  assert(
    ['malformed', 'too-large'].includes(guardWrite.reason),
    `wav guard write reason: ${JSON.stringify(guardWrite)}`
  )
  assert(bytesEqual(guardBefore, guardWavHandle.bytes), 'wav guard write mutated file')
  ok('WAV Chunk-Guard (>100k): Lesefehler + kein Write, Bytes unverändert')

  // ---------------------------------------------------------------------
  section('3. FLAC Writer')
  // ---------------------------------------------------------------------
  const flac = makeFlac({comments: ['TITLE=FlacTitle', 'ARTIST=FlacArtist', 'RATING=1'], padding: 256})
  const flacHandle = new MemoryHandle('song.flac', flac.bytes)
  requireRating(await ownRead(svc, flacHandle, 'song.flac', 'audio'), 1, 'flac initial')
  const flacAudioHash = sha256(flac.audio)
  requireOk(await svc.writeFileRating(flacHandle, 4, {fileName: 'song.flac'}), 'flac write 4')
  requireRating(await ownRead(svc, flacHandle, 'song.flac', 'audio'), 4, 'flac read 4')
  const flacMetadataAfter = flacHandle.bytes.length - flac.audio.length
  assert(
    sha256(flacHandle.bytes.slice(flacMetadataAfter)) === flacAudioHash,
    'flac audio region changed'
  )
  const flacComments = flacCommentTexts(flacHandle.bytes)
  assert(flacComments.includes('RATING=4') && flacComments.includes('TITLE=FlacTitle'), 'flac comments lost')
  const flacMeta = await parseBlob(new File([flacHandle.bytes], 'song.flac'), {
    duration: false,
    skipCovers: true
  })
  assert(flacMeta.common.title === 'FlacTitle', 'flac music-metadata title lost')
  ok('FLAC update 4: Audio-Hash unverändert, Kommentare erhalten, music-metadata ok')
  requireOk(await svc.writeFileRating(flacHandle, 0, {fileName: 'song.flac'}), 'flac unrate')
  requireRating(await ownRead(svc, flacHandle, 'song.flac', 'audio'), 0, 'flac unrated')
  assert(
    sha256(flacHandle.bytes.slice(flacHandle.bytes.length - flac.audio.length)) === flacAudioHash,
    'flac audio changed after unrate'
  )
  assert(!flacCommentTexts(flacHandle.bytes).some(c => c.startsWith('RATING=')), 'flac rating not removed')
  ok('FLAC unrate: Audio unverändert, RATING entfernt')

  // ---------------------------------------------------------------------
  section('4. OGG/Opus Writer + Scan-Schnellpfad')
  // ---------------------------------------------------------------------
  const oggVorbisBytes = makeVorbisFile({
    comments: ['TITLE=OggTitle', 'ARTIST=OggArtist'],
    rating: 4
  })
  const oggVorbisParsed = parseOgg(oggVorbisBytes, 'vorbis fixture')
  const oggVorbisHandle = new MemoryHandle('song.ogg', oggVorbisBytes)
  requireRating(await ownRead(svc, oggVorbisHandle, 'song.ogg', 'audio'), 4, 'ogg initial')
  requireRating(
    await ownRead(svc, oggVorbisHandle, 'song.ogg', 'audio', {scan: true}),
    4,
    'ogg scan initial'
  )
  const vorbisAudioPacketsBefore = oggVorbisParsed.packets.slice(3).map(packet => sha256(packet))
  const oggAudioPagesHashBefore = sha256(oggVorbisBytes.slice(oggVorbisParsed.pages[1].pageEnd))
  requireOk(await svc.writeFileRating(oggVorbisHandle, 5, {fileName: 'song.ogg'}), 'ogg write 5')
  requireRating(await ownRead(svc, oggVorbisHandle, 'song.ogg', 'audio'), 5, 'ogg read 5')
  const oggAfterWrite = parseOgg(oggVorbisHandle.bytes, 'vorbis after')
  assert(
    oggAfterWrite.pages.length === oggVorbisParsed.pages.length,
    'vorbis page count changed unexpectedly'
  )
  assert(
    sha256(oggVorbisHandle.bytes.slice(oggAfterWrite.pages[1].pageEnd)) === oggAudioPagesHashBefore,
    'vorbis audio pages changed (same page count)'
  )
  const vorbisCommentsAfter = oggCommentTexts(oggAfterWrite.packets[1], 'vorbis')
  assert(
    vorbisCommentsAfter.comments.includes('TITLE=OggTitle') &&
    vorbisCommentsAfter.comments.includes('RATING=5'),
    'vorbis comments wrong after write'
  )
  const oggMeta = await parseBlob(new File([oggVorbisHandle.bytes], 'song.ogg'), {
    duration: false,
    skipCovers: true
  })
  assert(oggMeta.common.title === 'OggTitle', 'ogg music-metadata title lost')
  ok('OGG Vorbis update 5: Audio-Seiten-Hash/CRC/Sequenz ok, music-metadata ok')
  requireOk(await svc.writeFileRating(oggVorbisHandle, 0, {fileName: 'song.ogg'}), 'ogg unrate')
  requireRating(await ownRead(svc, oggVorbisHandle, 'song.ogg', 'audio'), 0, 'ogg unrated')
  const oggAfterUnrate = parseOgg(oggVorbisHandle.bytes, 'vorbis unrate')
  assert(
    oggAfterUnrate.packets.slice(3).map(packet => sha256(packet)).every(
      (hash, index) => hash === vorbisAudioPacketsBefore[index]
    ),
    'vorbis audio packets changed after unrate'
  )
  ok('OGG Vorbis unrate: Audio-Pakete unverändert, RATING entfernt, CRC/Sequenz ok')

  // OGG page-count change (Header page 255 Segmente + RATING vergrößert Comment)
  const comment250 = buildCommentPacket({
    codec: 'vorbis',
    comments: ['TITLE=Song'],
    padToLength: 250
  })
  const setup254 = vorbisSetupPacket(253 * 255 + 10)
  assert(toSegments([comment250]).length === 1 && toSegments([setup254]).length === 254, 'ogg 255 fixture')
  const vorbisPageChangeBytes = makeVorbisFile({
    comments: [],
    rating: null,
    commentPacket: comment250,
    setupPacket: setup254
  })
  const pageChangeParsed = parseOgg(vorbisPageChangeBytes, 'vorbis page-change before')
  const pageChangeHandle = new MemoryHandle('pagechange.ogg', vorbisPageChangeBytes)
  const pageChangeAudioBefore = pageChangeParsed.packets.slice(3).map(packet => packet.slice())
  requireOk(await svc.writeFileRating(pageChangeHandle, 4, {fileName: 'pagechange.ogg'}), 'ogg page-change write')
  requireRating(await ownRead(svc, pageChangeHandle, 'pagechange.ogg', 'audio'), 4, 'ogg page-change read')
  const pageChangeAfter = parseOgg(pageChangeHandle.bytes, 'vorbis page-change after')
  assert(
    pageChangeAfter.pages.length === pageChangeParsed.pages.length + 1,
    `ogg page change expected +1 page, got ${pageChangeAfter.pages.length} vs ${pageChangeParsed.pages.length}`
  )
  assert(
    pageChangeAfter.packets.slice(3).every(
      (packet, index) => bytesEqual(packet, pageChangeAudioBefore[index])
    ),
    'ogg page-change audio packets changed'
  )
  ok('OGG Seitenzahl-Änderung: Tail-Sequenznummern/CRCs neu, Audio-Pakete identisch')

  // Opus Write + Scan
  const opusBytes = makeOpusFile({comments: ['TITLE=OpusTitle', 'ARTIST=OpusArtist'], rating: 5})
  const opusBeforeParsed = parseOgg(opusBytes, 'opus before')
  const opusHandle = new MemoryHandle('track.opus', opusBytes)
  requireRating(await ownRead(svc, opusHandle, 'track.opus', 'audio'), 5, 'opus initial')
  requireRating(await ownRead(svc, opusHandle, 'track.opus', 'audio', {scan: true}), 5, 'opus scan initial')
  const opusAudioHashBefore = sha256(cat(...opusBeforeParsed.packets.slice(2)))
  requireOk(await svc.writeFileRating(opusHandle, 3, {fileName: 'track.opus'}), 'opus write 3')
  requireRating(await ownRead(svc, opusHandle, 'track.opus', 'audio'), 3, 'opus read 3')
  const opusAfterParsed = parseOgg(opusHandle.bytes, 'opus after')
  assert(opusAfterParsed.pages.length === opusBeforeParsed.pages.length, 'opus page count changed')
  assert(
    sha256(cat(...opusAfterParsed.packets.slice(2))) === opusAudioHashBefore,
    'opus audio changed'
  )
  const opusMeta = await parseBlob(new File([opusHandle.bytes], 'track.opus'), {
    duration: false,
    skipCovers: true
  })
  assert(opusMeta.common.title === 'OpusTitle', 'opus music-metadata title lost')
  ok('Opus update 3: Audio-Hash/CRC/Sequenz ok, music-metadata ok')
  requireOk(await svc.writeFileRating(opusHandle, 0, {fileName: 'track.opus'}), 'opus unrate')
  requireRating(await ownRead(svc, opusHandle, 'track.opus', 'audio'), 0, 'opus unrated')
  ok('Opus unrate: RATING entfernt, Struktur/CRC/Sequenz ok')

  // OGG/Opus Scan: liest nur Header, nicht die kompletten Dateien
  const bigVorbisBytes = makeVorbisFile({
    comments: ['TITLE=BigOgg', 'RATING=4'],
    rating: null,
    style: 'separate',
    audioPackets: makeAudioPackets(40, 20000)
  })
  assert(bigVorbisBytes.length > 600000, 'ogg big fixture too small')
  const fullCounting = countingFile(bigVorbisBytes, 'big.ogg')
  const scanCounting = countingFile(bigVorbisBytes, 'big.ogg')
  const fullVorbis = await svc.readFileRating(fullCounting, 'big.ogg', 'audio')
  const scanVorbis = await svc.readFileRating(scanCounting, 'big.ogg', 'audio', {scan: true})
  requireRating(fullVorbis, 4, 'ogg big full')
  requireRating(scanVorbis, 4, 'ogg big scan')
  assert(fullVorbis.status === scanVorbis.status && fullVorbis.source === scanVorbis.source, 'ogg big status/source mismatch')
  assert(scanCounting.stats.bytesRead < 2048, `ogg scan read too much: ${scanCounting.stats.bytesRead}`)
  assert(
    scanCounting.stats.bytesRead < fullCounting.stats.bytesRead,
    `ogg scan (${scanCounting.stats.bytesRead}) not smaller than full (${fullCounting.stats.bytesRead})`
  )
  ok(`OGG Scan liest ${scanCounting.stats.bytesRead} B statt ${fullCounting.stats.bytesRead} B (${bigVorbisBytes.length} B Datei)`)

  const bigOpusBytes = makeOpusFile({
    comments: ['TITLE=BigOpus', 'RATING=5'],
    rating: null,
    audioPackets: makeAudioPackets(40, 20000)
  })
  const opusFullCounting = countingFile(bigOpusBytes, 'big.opus')
  const opusScanCounting = countingFile(bigOpusBytes, 'big.opus')
  requireRating(await svc.readFileRating(opusFullCounting, 'big.opus', 'audio'), 5, 'opus big full')
  requireRating(
    await svc.readFileRating(opusScanCounting, 'big.opus', 'audio', {scan: true}),
    5,
    'opus big scan'
  )
  assert(opusScanCounting.stats.bytesRead < 2048, `opus scan read too much: ${opusScanCounting.stats.bytesRead}`)
  assert(opusScanCounting.stats.bytesRead < opusFullCounting.stats.bytesRead, 'opus scan not smaller than full')
  ok(`Opus Scan liest ${opusScanCounting.stats.bytesRead} B statt ${opusFullCounting.stats.bytesRead} B`)

  // readTrackMetadata nutzt den Scan-Pfad (Default) und liefert gleiches Rating
  const bigVorbisHandle = new MemoryHandle('big.ogg', bigVorbisBytes)
  const trackMeta = await musicMetadata.readTrackMetadata(bigVorbisHandle)
  assert(trackMeta && trackMeta.rating === 4 && trackMeta.fileRatingStatus === 'ok', 'readTrackMetadata ogg rating')
  ok('readTrackMetadata Default-Scan liefert Rating 4')
  const trackMetaFull = await musicMetadata.readTrackMetadata(bigVorbisHandle, {scan: false})
  assert(trackMetaFull && trackMetaFull.rating === 4, 'readTrackMetadata full rating')
  ok('readTrackMetadata {scan:false} liefert Rating 4')

  // OGG Fehlerfälle im Scan
  const corruptOggCrc = new Uint8Array(oggVorbisBytes)
  corruptOggCrc[22] ^= 0xff
  const corruptScan = await svc.readFileRating(countingFile(corruptOggCrc, 'bad.ogg'), 'bad.ogg', 'audio', {scan: true})
  assert(corruptScan.status === 'error', `ogg corrupt header scan: ${JSON.stringify(corruptScan)}`)
  const truncatedScan = await svc.readFileRating(
    new Blob([oggVorbisBytes.slice(0, 40)]),
    'trunc.ogg',
    'audio',
    {scan: true}
  )
  assert(truncatedScan.status === 'error', `ogg truncated header scan: ${JSON.stringify(truncatedScan)}`)
  ok('OGG Scan-Fehlerfälle: CRC/Truncation → error')

  // ---------------------------------------------------------------------
  section('5. MP4 Writer + Offset-Patch + Fragment-Guard')
  // ---------------------------------------------------------------------
  for (const useCo64 of [false, true]) {
    const label = useCo64 ? 'co64' : 'stco'
    const mp4 = makeMp4({useCo64})
    const mp4Handle = new MemoryHandle(`song-${label}.m4a`, mp4.bytes)
    const ftypBoxBefore = parseMp4Top(mp4.bytes).find(box => box.type === 'ftyp')
    const ftypBefore = sha256(mp4.bytes.slice(ftypBoxBefore.start, ftypBoxBefore.end))
    const samplesHash = sha256(mp4.samples)
    const offsetsBefore = mp4ChunkOffsets(mp4.bytes)
    assert(offsetsBefore.type === label && offsetsBefore.offsets.length === 2, `mp4 ${label} fixture offsets`)
    requireOk(await svc.writeFileRating(mp4Handle, 5, {fileName: `song-${label}.m4a`}), `mp4 ${label} write 5`)
    requireRating(
      await ownRead(svc, mp4Handle, `song-${label}.m4a`, 'audio'),
      5,
      `mp4 ${label} read 5`
    )
    const afterWrite = mp4Handle.bytes
    parseMp4Top(afterWrite)
    const offsetsAfter = mp4ChunkOffsets(afterWrite)
    assert(offsetsAfter.type === label && offsetsAfter.offsets.length === 2, `mp4 ${label} offsets after`)
    const topAfter = parseMp4Top(afterWrite)
    const mdatAfter = topAfter.find(box => box.type === 'mdat')
    assert(mdatAfter, `mp4 ${label} mdat missing`)
    const mdatPayloadAfter = afterWrite.slice(mdatAfter.end - mp4.samples.length, mdatAfter.end)
    assert(sha256(mdatPayloadAfter) === samplesHash, `mp4 ${label} mdat payload changed`)
    const ftypBoxAfter = topAfter.find(box => box.type === 'ftyp')
    assert(
      ftypBoxAfter.start === ftypBoxBefore.start &&
      ftypBoxAfter.end === ftypBoxBefore.end &&
      sha256(afterWrite.slice(ftypBoxAfter.start, ftypBoxAfter.end)) === ftypBefore,
      `mp4 ${label} ftyp changed`
    )
    assert(
      offsetsAfter.offsets[0] === mdatAfter.end - mp4.samples.length &&
      offsetsAfter.offsets[1] === offsetsAfter.offsets[0] + 1024,
      `mp4 ${label} offsets wrong after write: ${offsetsAfter.offsets} mdat=${mdatAfter.end - mp4.samples.length}`
    )
    const mp4Meta = await parseBlob(new File([afterWrite], `song-${label}.m4a`), {
      duration: false,
      skipCovers: true
    })
    assert(mp4Meta.common.title === 'Mp4Title', 'mp4 music-metadata title lost')
    // Tag-Update
    requireOk(await svc.writeFileRating(mp4Handle, 2, {fileName: `song-${label}.m4a`}), `mp4 ${label} update 2`)
    requireRating(await ownRead(svc, mp4Handle, `song-${label}.m4a`, 'audio'), 2, `mp4 ${label} read 2`)
    const offsetsUpdate = mp4ChunkOffsets(mp4Handle.bytes)
    const topUpdate = parseMp4Top(mp4Handle.bytes)
    const mdatUpdate = topUpdate.find(box => box.type === 'mdat')
    assert(
      offsetsUpdate.offsets[0] === mdatUpdate.end - mp4.samples.length,
      `mp4 ${label} offsets wrong after update`
    )
    assert(
      sha256(mp4Handle.bytes.slice(mdatUpdate.end - mp4.samples.length, mdatUpdate.end)) === samplesHash,
      `mp4 ${label} samples changed after update`
    )
    // Unrate
    requireOk(await svc.writeFileRating(mp4Handle, 0, {fileName: `song-${label}.m4a`}), `mp4 ${label} unrate`)
    requireRating(await ownRead(svc, mp4Handle, `song-${label}.m4a`, 'audio'), 0, `mp4 ${label} unrated`)
    const offsetsUnrate = mp4ChunkOffsets(mp4Handle.bytes)
    const topUnrate = parseMp4Top(mp4Handle.bytes)
    const mdatUnrate = topUnrate.find(box => box.type === 'mdat')
    assert(
      offsetsUnrate.offsets[0] === mdatUnrate.end - mp4.samples.length,
      `mp4 ${label} offsets wrong after unrate`
    )
    assert(
      sha256(mp4Handle.bytes.slice(mdatUnrate.end - mp4.samples.length, mdatUnrate.end)) === samplesHash,
      `mp4 ${label} samples changed after unrate`
    )
    ok(`MP4 ${label}: Offsets gepatcht, mdat/ftyp-Hash unverändert, music-metadata ok, Update/Unrate ok`)
  }

  // Fragmentierte MP4s: Ablehnung ohne Mutation
  for (const variant of [
    {label: 'moof+mvex', options: {fragmented: true}},
    {label: 'sidx', options: {sidxOnly: true}}
  ]) {
    const fragmented = makeMp4(variant.options)
    const fragmentedHandle = new MemoryHandle(`frag-${variant.label}.mp4`, fragmented.bytes)
    const before = new Uint8Array(fragmentedHandle.bytes)
    const result = await svc.writeFileRating(fragmentedHandle, 4, {fileName: `frag-${variant.label}.mp4`, kind: 'video'})
    assert(!result.ok, `fragmented mp4 ${variant.label} write must fail`)
    assert(result.reason === 'unsupported', `fragmented mp4 ${variant.label} reason: ${JSON.stringify(result)}`)
    assert(bytesEqual(before, fragmentedHandle.bytes), `fragmented mp4 ${variant.label} mutated`)
    ok(`Fragmentiertes MP4 (${variant.label}): unsupported, Bytes unverändert`)
  }

  // ---------------------------------------------------------------------
  section('6. Matroska/WebM Writer + SeekHead/Cues + Scan-Schnellpfad')
  // ---------------------------------------------------------------------
  const webm = makeWebm({rating: 3, placement: 'after', useSeekHead: true, clusterPayloadSize: 256 * 1024})
  const webmHandle = new MemoryHandle('video.webm', webm.bytes)
  requireRating(await ownRead(svc, webmHandle, 'video.webm', 'video'), 3, 'webm initial')
  requireRating(await ownRead(svc, webmHandle, 'video.webm', 'video', {scan: true}), 3, 'webm scan initial')
  const clusterBefore = webmFindElement(webm.bytes, 0x1f43b675)
  const clusterHashBefore = sha256(webmFraction(webm.bytes, clusterBefore))
  const tracksBefore = webmFindElement(webm.bytes, 0x1654ae6b)
  const tracksHashBefore = sha256(webmFraction(webm.bytes, tracksBefore))
  requireOk(await svc.writeFileRating(webmHandle, 5, {fileName: 'video.webm', kind: 'video'}), 'webm write 5')
  requireRating(await ownRead(svc, webmHandle, 'video.webm', 'video'), 5, 'webm read 5')
  requireRating(await ownRead(svc, webmHandle, 'video.webm', 'video', {scan: true}), 5, 'webm scan read 5')
  checkWebmStructure(webmHandle.bytes, 'webm after write')
  const clusterAfter = webmFindElement(webmHandle.bytes, 0x1f43b675)
  const tracksAfter = webmFindElement(webmHandle.bytes, 0x1654ae6b)
  assert(
    sha256(webmFraction(webmHandle.bytes, clusterAfter)) === clusterHashBefore,
    'webm cluster bytes changed'
  )
  assert(
    sha256(webmFraction(webmHandle.bytes, tracksAfter)) === tracksHashBefore,
    'webm tracks bytes changed'
  )
  ok('WebM Write 5: Cluster/Tracks byteidentisch, SeekHead/Cues/Segmentgröße gültig')
  requireOk(await svc.writeFileRating(webmHandle, 0, {fileName: 'video.webm', kind: 'video'}), 'webm unrate')
  requireRating(await ownRead(svc, webmHandle, 'video.webm', 'video'), 0, 'webm unrated')
  checkWebmStructure(webmHandle.bytes, 'webm after unrate')
  const clusterUnrate = webmFindElement(webmHandle.bytes, 0x1f43b675)
  assert(
    sha256(webmFraction(webmHandle.bytes, clusterUnrate)) === clusterHashBefore,
    'webm cluster bytes changed after unrate'
  )
  ok('WebM Unrate: RATING entfernt, Struktur gültig, Cluster unverändert')

  // SeekHead + Tags am Ende + großer Cluster: Scan liest Cluster nicht
  const bigWebm = makeWebm({
    rating: 4,
    placement: 'after',
    useSeekHead: true,
    clusterPayloadSize: 1024 * 1024
  })
  assert(bigWebm.bytes.length > 1000000, 'webm big fixture too small')
  const webmFullCount = countingFile(bigWebm.bytes, 'big.webm')
  const webmScanCount = countingFile(bigWebm.bytes, 'big.webm')
  const webmFull = await svc.readFileRating(webmFullCount, 'big.webm', 'video')
  const webmScan = await svc.readFileRating(webmScanCount, 'big.webm', 'video', {scan: true})
  requireRating(webmFull, 4, 'webm big full')
  requireRating(webmScan, 4, 'webm big scan')
  assert(webmFull.status === webmScan.status, 'webm big status mismatch')
  assert(
    webmScanCount.stats.bytesRead < 4096 && webmScanCount.stats.bytesRead < bigWebm.bytes.length / 100,
    `webm scan read too much: ${webmScanCount.stats.bytesRead}`
  )
  ok(`WebM Scan (SeekHead) liest ${webmScanCount.stats.bytesRead} B (voll ${webmFullCount.stats.bytesRead} B, ${bigWebm.bytes.length} B Datei), Rating identisch`)

  // WebM ohne SeekHead, Tags am Ende, Cluster bekannt → Top-Level-Größen
  const noSeekWebm = makeWebm({
    rating: 2,
    placement: 'after',
    useSeekHead: false,
    clusterPayloadSize: 512 * 1024
  })
  const noSeekCount = countingFile(noSeekWebm.bytes, 'noseek.webm')
  const noSeekFullCount = countingFile(noSeekWebm.bytes, 'noseek.webm')
  requireRating(await svc.readFileRating(noSeekFullCount, 'noseek.webm', 'video'), 2, 'webm noseek full')
  requireRating(
    await svc.readFileRating(noSeekCount, 'noseek.webm', 'video', {scan: true}),
    2,
    'webm noseek scan'
  )
  assert(noSeekCount.stats.bytesRead < 2048, `webm noseek scan too much: ${noSeekCount.stats.bytesRead}`)
  ok(`WebM Scan (ohne SeekHead) liest ${noSeekCount.stats.bytesRead} B, Rating identisch`)

  // Tags am Anfang + unbekannte Cluster-Größe → Scan-Fallback = voller Modus
  const beforeWebm = makeWebm({
    rating: 5,
    placement: 'before',
    useSeekHead: false,
    clusterUnknown: true
  })
  const beforeHandle = new MemoryHandle('before.webm', beforeWebm.bytes)
  const beforeFull = await ownRead(svc, beforeHandle, 'before.webm', 'video')
  const beforeScan = await ownRead(svc, beforeHandle, 'before.webm', 'video', {scan: true})
  requireRating(beforeFull, 5, 'webm before/unknown full')
  requireRating(beforeScan, 5, 'webm before/unknown scan')
  assert(beforeFull.status === beforeScan.status, 'webm before/unknown status mismatch')
  ok('WebM Tags am Anfang + unbekannter Cluster: Scan-Fallback liefert gleiches Rating')

  // Fehlerfälle: unbekannte Info-Größe + Truncation → error/keine Mutation
  const unknownInfoWebm = makeWebm({rating: 3, extraUnknownInfo: true})
  const unknownInfoHandle = new MemoryHandle('bad.webm', unknownInfoWebm.bytes)
  const unknownInfoRead = await ownRead(svc, unknownInfoHandle, 'bad.webm', 'video', {scan: true})
  assert(unknownInfoRead.status === 'error', `webm unknown info scan should error: ${JSON.stringify(unknownInfoRead)}`)
  const unknownInfoBefore = new Uint8Array(unknownInfoHandle.bytes)
  const unknownInfoWrite = await svc.writeFileRating(unknownInfoHandle, 4, {fileName: 'bad.webm', kind: 'video'})
  assert(!unknownInfoWrite.ok, 'webm unknown info write must fail')
  assert(bytesEqual(unknownInfoBefore, unknownInfoHandle.bytes), 'webm unknown info write mutated')
  const truncatedWebm = webm.bytes.slice(0, webm.bytes.length - 12)
  const truncatedWebmHandle = new MemoryHandle('trunc.webm', truncatedWebm)
  const truncatedRead = await ownRead(svc, truncatedWebmHandle, 'trunc.webm', 'video', {scan: true})
  assert(truncatedRead.status === 'error', `webm truncated scan should error: ${JSON.stringify(truncatedRead)}`)
  const truncatedBefore = new Uint8Array(truncatedWebmHandle.bytes)
  const truncatedWrite = await svc.writeFileRating(truncatedWebmHandle, 4, {fileName: 'trunc.webm', kind: 'video'})
  assert(!truncatedWrite.ok, 'webm truncated write must fail')
  assert(bytesEqual(truncatedBefore, truncatedWebmHandle.bytes), 'webm truncated write mutated')
  ok('WebM Fehlerfälle: unbekannte Größe/Truncation → error, kein Write, Bytes unverändert')

  // ---------------------------------------------------------------------
  section('7. Service-API / Defaults')
  // ---------------------------------------------------------------------
  const plainOgg = makeVorbisFile({rating: 2, comments: ['TITLE=ApiOgg']})
  const handleFast = new MemoryHandle('api.ogg', plainOgg)
  assert((await svc.readHandleFileRating(handleFast, 'api.ogg', 'audio')).rating === 2, 'api default read')
  assert((await svc.readHandleFileRating(handleFast, 'api.ogg', 'audio', {scan: true})).rating === 2, 'api scan read')
  const aacRead = await svc.readFileRating(new Blob([new Uint8Array([1, 2, 3])]), 'x.aac', 'audio', {scan: true})
  assert(aacRead.status === 'unsupported', 'aac still unsupported')
  assert(scales.isRatingWriteSupported('x.ogg', 'audio'), 'ogg supported')
  ok('Service-Signaturen: Default voll, options {scan:true} kompatibel, AAC unsupported')

  console.log('\nALL RATING-WRITER TESTS PASSED')
}

main().catch(error => {
  console.error('\nTEST FAILED:', error?.stack || error)
  process.exitCode = 1
})
