/**
 * -------------------------------------------------------------------------
 * Matroska / WebM Rating Writer (Phase 2)
 *
 * Liest/schreibt das native `RATING` (TagName `RATING`, TagString 0–5) in
 * Matroska/WebM (`Tags` → `Tag` → `SimpleTag`). Eigener kleiner EBML-Parser/
 * Writer, keine neue Abhängigkeit; unbekannte Elemente (Cluster, Tracks,
 * SeekHead, Cues, Attachments, andere SimpleTags) bleiben erhalten.
 *
 * Lesepriorität:
 * 1. Track-Tag: `Tag` mit `Targets/TagTrackUID`, das zu einer echten
 *    `Tracks/TrackEntry/TrackUID` passt (Reihenfolge der Tracks)
 * 2. Container-Tag: `Tag` ohne `TagTrackUID` (z. B. leeres Targets)
 * 3. sonstiges Tag mit `RATING`
 * Schreiben aktualisiert alle vorhandenen RATING-SimpleTags (Track- und
 * Container-Tags); fehlt RATING, wird ein Container-Tag angehängt. 0 entfernt
 * alle RATING-SimpleTags. Größenänderungen werden per Segment-Rewrite
 * gestreamt; SeekHead-Positionen und Cues-Clusterpositionen werden angepasst,
 * die Segmentgröße wird aktualisiert. Grenzfälle (unbekannte Größen außer
 * Segment/Cluster, beschädigte/abgeschnittene EBML-Daten, zu breite
 * Positionsfelder) melden `error` statt die Datei zu beschädigen.
 * -------------------------------------------------------------------------
 */

import {fileSystemService} from '@/services/files/fileSystemService'
import {
  parseMatroskaRating,
  starsToMatroskaRating
} from '@/services/rating/ratingScales'

const MAX_METADATA_BYTES = 64 * 1024 * 1024
const MAX_TRACKS_BYTES = 16 * 1024 * 1024
const MAX_INDEX_BYTES = 64 * 1024 * 1024
const MAX_ELEMENTS = 500000
const MAX_DEPTH = 16

const ID = {
  EBML: 0x1A45DFA3,
  SEGMENT: 0x18538067,
  SEEK_HEAD: 0x114D9B74,
  INFO: 0x1549A966,
  TRACKS: 0x1654AE6B,
  CLUSTER: 0x1F43B675,
  CUES: 0x1C53BB6B,
  ATTACHMENTS: 0x1941A469,
  CHAPTERS: 0x1043A770,
  TAGS: 0x1254C367,
  SEEK: 0x4DBB,
  SEEK_ID: 0x53AB,
  SEEK_POSITION: 0x53AC,
  TRACK_ENTRY: 0xAE,
  TRACK_UID: 0x73C5,
  TAG: 0x7373,
  TARGETS: 0x63C0,
  TARGET_TRACK_UID: 0x63C5,
  SIMPLE_TAG: 0x67C8,
  TAG_NAME: 0x45A3,
  TAG_STRING: 0x4487,
  CUE_POINT: 0xBB,
  CUE_TRACK_POSITIONS: 0xB7,
  CUE_CLUSTER_POSITION: 0x97
}

// Elemente, die als Segment-Kinder eine unbekannt große Cluster-Grenze beenden.
const SEGMENT_LEVEL_IDS = new Set([
  ID.SEEK_HEAD,
  ID.INFO,
  ID.TRACKS,
  ID.CLUSTER,
  ID.CUES,
  ID.ATTACHMENTS,
  ID.CHAPTERS,
  ID.TAGS,
  ID.EBML
])

const textDecoder = new TextDecoder('utf-8')
const textEncoder = new TextEncoder()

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

// region EBML VINT / Elemente

function idByteLength(id) {
  if (id < 0x100) {
    return 1
  }
  if (id < 0x10000) {
    return 2
  }
  if (id < 0x1000000) {
    return 3
  }
  return 4
}

function encodeId(id) {
  const width = idByteLength(id)
  const bytes = new Uint8Array(width)

  for (let index = width - 1; index >= 0; index -= 1) {
    bytes[index] = id & 0xff
    id = Math.floor(id / 256)
  }

  return bytes
}

function sizeMax(width) {
  return (1n << BigInt(width * 7)) - 1n
}

function encodeUnknownSize(width) {
  const bytes = new Uint8Array(width)
  const marker = 1 << (8 - width)

  bytes[0] = marker | (marker - 1)

  for (let index = 1; index < width; index += 1) {
    bytes[index] = 0xff
  }

  return bytes
}

function encodeSize(value, width = null) {
  const target = BigInt(value)

  if (target < 0n) {
    fail('malformed')
  }

  let sizeWidth = width

  if (sizeWidth === null) {
    sizeWidth = 1
    while (sizeWidth <= 8 && target >= sizeMax(sizeWidth)) {
      sizeWidth += 1
    }
  }

  if (sizeWidth > 8) {
    fail('too-large')
  }

  // All-1s ist der Unknown-Size-Marker und darf für bekannte Größen nicht
  // verwendet werden.
  if (target >= sizeMax(sizeWidth)) {
    fail('too-large')
  }

  const bytes = new Uint8Array(sizeWidth)
  let remaining = target

  for (let index = sizeWidth - 1; index >= 0; index -= 1) {
    bytes[index] = Number(remaining & 0xffn)
    remaining >>= 8n
  }

  bytes[0] |= 1 << (8 - sizeWidth)

  return bytes
}

function decodeId(bytes, offset) {
  if (offset >= bytes.length) {
    fail('malformed')
  }

  const first = bytes[offset]

  if (!first) {
    fail('malformed')
  }

  let width = 1
  let mask = 0x80

  while (width <= 4 && !(first & mask)) {
    mask >>= 1
    width += 1
  }

  if (width > 4 || offset + width > bytes.length) {
    fail('malformed')
  }

  let id = 0

  for (let index = 0; index < width; index += 1) {
    id = id * 256 + bytes[offset + index]
  }

  return {id, width}
}

function decodeSize(bytes, offset) {
  if (offset >= bytes.length) {
    fail('malformed')
  }

  const first = bytes[offset]
  let width = 1
  let mask = 0x80

  while (width <= 8 && !(first & mask)) {
    mask >>= 1
    width += 1
  }

  if (width > 8 || offset + width > bytes.length) {
    fail('malformed')
  }

  let value = BigInt(first & (mask - 1))

  for (let index = 1; index < width; index += 1) {
    value = (value << 8n) | BigInt(bytes[offset + index])
  }

  const max = sizeMax(width)

  return {
    value,
    unknown: value === max,
    width
  }
}

function buildElement(id, payloadParts) {
  const payload = concatBytes(
    Array.isArray(payloadParts) ? payloadParts : [payloadParts]
  )
  const idBytes = encodeId(id)
  const sizeBytes = encodeSize(payload.length)

  return concatBytes([idBytes, sizeBytes, payload])
}

function parseElementAt(bytes, offset, end, depth = 0) {
  if (depth > MAX_DEPTH) {
    fail('malformed')
  }

  const idInfo = decodeId(bytes, offset)
  const sizeInfo = decodeSize(bytes, offset + idInfo.width)

  if (sizeInfo.unknown) {
    fail('unsupported')
  }

  const dataStart = offset + idInfo.width + sizeInfo.width

  if (sizeInfo.value > BigInt(Number.MAX_SAFE_INTEGER)) {
    fail('too-large')
  }

  const size = Number(sizeInfo.value)
  const dataEnd = dataStart + size

  if (dataEnd > end) {
    fail('malformed')
  }

  return {
    id: idInfo.id,
    idWidth: idInfo.width,
    sizeWidth: sizeInfo.width,
    headerSize: idInfo.width + sizeInfo.width,
    start: offset,
    dataStart,
    dataEnd,
    end: dataEnd,
    size,
    raw: bytes.subarray(offset, dataEnd)
  }
}

function parseElementList(bytes, start = 0, end = bytes.length, depth = 0) {
  if (depth > MAX_DEPTH) {
    fail('malformed')
  }

  const elements = []
  let offset = start

  while (offset < end) {
    if (elements.length >= MAX_ELEMENTS) {
      fail('malformed')
    }

    const element = parseElementAt(bytes, offset, end, depth)

    if (element.end <= offset) {
      fail('malformed')
    }

    elements.push(element)
    offset = element.end
  }

  return elements
}

function childrenOf(bytes, element) {
  return parseElementList(bytes, element.dataStart, element.end)
}

function readBigInt(bytes, element) {
  if (element.dataStart >= element.dataEnd) {
    return 0n
  }

  let value = 0n

  for (let index = element.dataStart; index < element.dataEnd; index += 1) {
    value = (value << 8n) | BigInt(bytes[index])
  }

  return value
}

function readText(bytes, element) {
  return textDecoder
    .decode(bytes.subarray(element.dataStart, element.dataEnd))
    .replace(/\0+$/g, '')
    .trim()
}

// endregion

// region Datei-Scan

async function readHeaderAt(file, offset, limit) {
  if (offset >= limit) {
    return null
  }

  const slice = await file.slice(
    offset,
    Math.min(limit, offset + 12)
  ).arrayBuffer()
  const bytes = new Uint8Array(slice)
  const idInfo = decodeId(bytes, 0)
  const sizeInfo = decodeSize(bytes, idInfo.width)
  const headerSize = idInfo.width + sizeInfo.width

  if (headerSize > bytes.length) {
    fail('malformed')
  }

  if (!sizeInfo.unknown && sizeInfo.value > BigInt(Number.MAX_SAFE_INTEGER)) {
    fail('too-large')
  }

  return {
    id: idInfo.id,
    idWidth: idInfo.width,
    sizeWidth: sizeInfo.width,
    headerSize,
    size: sizeInfo.unknown ? null : Number(sizeInfo.value),
    unknown: sizeInfo.unknown,
    headerBytes: bytes.subarray(0, headerSize)
  }
}

async function findUnknownClusterEnd(file, startAbs, limitAbs) {
  let position = startAbs
  let guard = 0

  while (position < limitAbs) {
    guard += 1
    if (guard > MAX_ELEMENTS) {
      fail('malformed')
    }

    const header = await readHeaderAt(file, position, limitAbs)

    if (!header) {
      return limitAbs
    }

    if (SEGMENT_LEVEL_IDS.has(header.id)) {
      return position
    }

    if (header.unknown) {
      fail('unsupported')
    }

    const end = position + header.headerSize + header.size

    if (end > limitAbs || end <= position) {
      fail('malformed')
    }

    position = end
  }

  return limitAbs
}

async function readFileStructure(file) {
  if (!file || file.size < 4) {
    fail('malformed')
  }

  let offset = 0
  let ebml = null
  let segment = null
  let guard = 0

  while (offset < file.size && !segment) {
    guard += 1
    if (guard > 64) {
      fail('malformed')
    }

    const header = await readHeaderAt(file, offset, file.size)

    if (!header) {
      fail('malformed')
    }

    if (header.id === ID.EBML) {
      if (header.unknown) {
        fail('malformed')
      }

      const end = offset + header.headerSize + header.size
      if (end > file.size) {
        fail('malformed')
      }

      ebml = {start: offset, end}
      offset = end
      continue
    }

    if (header.id === ID.SEGMENT) {
      const dataStart = offset + header.headerSize
      let dataEnd = file.size

      if (!header.unknown) {
        dataEnd = dataStart + header.size
        if (dataEnd > file.size) {
          fail('malformed')
        }
      }

      segment = {
        start: offset,
        dataStart,
        dataEnd,
        size: header.unknown ? null : header.size,
        unknown: header.unknown,
        idWidth: header.idWidth,
        sizeWidth: header.sizeWidth,
        sizeFieldOffset: offset + header.idWidth,
        headerBytes: header.headerBytes
      }
      break
    }

    if (header.unknown) {
      fail('unsupported')
    }

    const end = offset + header.headerSize + header.size
    if (end > file.size) {
      fail('malformed')
    }

    offset = end
  }

  if (!ebml || !segment) {
    fail('malformed')
  }

  return {ebml, segment}
}

async function scanFile(file) {
  const {ebml, segment} = await readFileStructure(file)
  const elements = []
  let position = segment.dataStart

  while (position < segment.dataEnd) {
    if (elements.length >= MAX_ELEMENTS) {
      fail('malformed')
    }

    const header = await readHeaderAt(file, position, segment.dataEnd)

    if (!header) {
      fail('malformed')
    }

    const dataStart = position + header.headerSize
    let end

    if (header.unknown) {
      if (header.id !== ID.CLUSTER) {
        fail('unsupported')
      }

      end = await findUnknownClusterEnd(file, dataStart, segment.dataEnd)
    } else {
      end = dataStart + header.size
      if (end > segment.dataEnd) {
        fail('malformed')
      }
    }

    if (end <= position) {
      fail('malformed')
    }

    elements.push({
      id: header.id,
      startAbs: position,
      endAbs: end,
      dataStartAbs: dataStart,
      size: end - dataStart,
      unknown: header.unknown,
      headerBytes: header.headerBytes
    })

    position = end
  }

  if (!elements.length) {
    fail('malformed')
  }

  return {ebml, segment, elements}
}

function parseSeekHeadEntries(payload) {
  const roots = parseElementList(payload, 0, payload.length)
  const entries = []

  for (const seek of roots) {
    if (seek.id !== ID.SEEK) {
      continue
    }

    const children = childrenOf(payload, seek)
    let seekId = null
    let position = null

    for (const child of children) {
      if (child.id === ID.SEEK_ID || child.id === ID.SEEK_POSITION) {
        const value = readBigInt(payload, child)

        if (value > BigInt(Number.MAX_SAFE_INTEGER)) {
          return null
        }

        if (child.id === ID.SEEK_ID) {
          seekId = Number(value)
        } else {
          position = Number(value)
        }
      }
    }

    if (seekId !== null && position !== null) {
      entries.push({id: seekId, position})
    }
  }

  return entries
}

async function resolveSeekTarget(file, segment, entry) {
  if (!Number.isFinite(entry?.position) || entry.position < 0) {
    return null
  }

  const abs = segment.dataStart + entry.position

  if (abs < segment.dataStart || abs + 2 > segment.dataEnd) {
    return null
  }

  let header

  try {
    header = await readHeaderAt(file, abs, segment.dataEnd)
  } catch {
    return null
  }

  if (!header || header.unknown || header.id !== entry.id) {
    return null
  }

  const end = abs + header.headerSize + header.size

  if (end > segment.dataEnd || end <= abs) {
    return null
  }

  return {
    id: header.id,
    startAbs: abs,
    endAbs: end,
    dataStartAbs: abs + header.headerSize,
    size: header.size,
    unknown: false,
    headerBytes: header.headerBytes
  }
}

/**
 * Schneller Scan-Pfad für Metadaten-Reads: navigiert über Top-Level-Größen
 * bzw. SeekHead zu Tracks/Tags und überspringt Cluster-Payloads. Unklare
 * Strukturen (unbekannte Größen, ungültige SeekHead-Ziele) liefern
 * `{fallback: true}`, damit der Aufrufer den vollständigen Pfad nutzt.
 */
async function scanFileFast(file) {
  const {ebml, segment} = await readFileStructure(file)
  const collected = new Map()
  const addElement = (element) => {
    if (element && !collected.has(element.startAbs)) {
      collected.set(element.startAbs, element)
    }
  }
  const sortedElements = () => [...collected.values()]
    .sort((a, b) => a.startAbs - b.startAbs)

  let position = segment.dataStart
  let seekHead = null
  let probeCount = 0
  let sawElement = false

  // Erste Top-Level-Elemente bis zum ersten Cluster prüfen (SeekHead/Tracks/Tags).
  while (position < segment.dataEnd && probeCount < 64) {
    probeCount += 1
    const header = await readHeaderAt(file, position, segment.dataEnd)

    if (!header) {
      fail('malformed')
    }

    if (header.unknown) {
      return {fallback: true}
    }

    const dataStart = position + header.headerSize
    const end = dataStart + header.size

    if (end > segment.dataEnd || end <= position) {
      fail('malformed')
    }

    sawElement = true

    if (header.id === ID.CLUSTER) {
      break
    }

    const element = {
      id: header.id,
      startAbs: position,
      endAbs: end,
      dataStartAbs: dataStart,
      size: header.size,
      unknown: false,
      headerBytes: header.headerBytes
    }

    if (header.id === ID.SEEK_HEAD && !seekHead) {
      seekHead = element
    }

    if (header.id === ID.TRACKS || header.id === ID.TAGS) {
      addElement(element)
    }

    position = end
  }

  if (seekHead && seekHead.size <= MAX_INDEX_BYTES) {
    let entries = null

    try {
      const payload = await readPayload(file, seekHead, MAX_INDEX_BYTES)
      entries = parseSeekHeadEntries(payload) || null
    } catch {
      // Beschädigter/zu großer SeekHead: Top-Level-Fallback unten.
    }

    if (entries) {
      const tagEntries = entries.filter(entry => entry.id === ID.TAGS)
      const trackEntries = entries.filter(entry => entry.id === ID.TRACKS)

      if (tagEntries.length) {
        let valid = true

        for (const entry of [...trackEntries, ...tagEntries]) {
          const target = await resolveSeekTarget(file, segment, entry)

          if (!target) {
            valid = false
            break
          }

          if (target.id === ID.TRACKS || target.id === ID.TAGS) {
            addElement(target)
          }
        }

        const hasTracks = [...collected.values()].some(
          element => element.id === ID.TRACKS
        )

        // Ohne Tracks-Element im Index/Probe lieber den Top-Level-Pfad
        // nehmen, falls Tracks doch noch zwischen Clustern liegt.
        if (valid && hasTracks) {
          return {ebml, segment, elements: sortedElements()}
        }
      }
    }
  }

  // Top-Level-Elemente über ihre deklarierte Größe ablaufen; Cluster werden
  // dabei nur anhand ihres Headers übersprungen (keine Payload lesen).
  const elements = []
  let scanPosition = segment.dataStart
  let guard = 0

  while (scanPosition < segment.dataEnd) {
    guard += 1
    if (guard > MAX_ELEMENTS) {
      fail('malformed')
    }

    const header = await readHeaderAt(file, scanPosition, segment.dataEnd)

    if (!header) {
      fail('malformed')
    }

    if (header.unknown) {
      return {fallback: true}
    }

    const dataStart = scanPosition + header.headerSize
    const end = dataStart + header.size

    if (end > segment.dataEnd || end <= scanPosition) {
      fail('malformed')
    }

    sawElement = true

    if (header.id === ID.TRACKS || header.id === ID.TAGS) {
      elements.push({
        id: header.id,
        startAbs: scanPosition,
        endAbs: end,
        dataStartAbs: dataStart,
        size: header.size,
        unknown: false,
        headerBytes: header.headerBytes
      })
    }

    scanPosition = end
  }

  if (!sawElement) {
    // Leeres Segment bleibt wie im vollständigen Pfad ein Fehler.
    fail('malformed')
  }

  return {ebml, segment, elements}
}

async function readPayload(file, element, maxBytes) {
  const size = element.endAbs - element.dataStartAbs

  if (size > maxBytes) {
    fail('too-large')
  }

  if (size <= 0) {
    return new Uint8Array(0)
  }

  return new Uint8Array(
    await file.slice(element.dataStartAbs, element.endAbs).arrayBuffer()
  )
}

// endregion

// region Matroska Tags / Tracks

function parseTrackUids(payload) {
  const entries = parseElementList(payload, 0, payload.length)
  const uids = []

  for (const entry of entries) {
    if (entry.id !== ID.TRACK_ENTRY) {
      continue
    }

    const children = childrenOf(payload, entry)
    const uidElement = children.find(child => child.id === ID.TRACK_UID)

    if (uidElement) {
      uids.push(readBigInt(payload, uidElement))
    }
  }

  return uids
}

function collectSimpleTagRatings(bytes, element, output) {
  const children = childrenOf(bytes, element)
  const nameElement = children.find(child => child.id === ID.TAG_NAME)
  const name = nameElement ? readText(bytes, nameElement) : ''
  const isRating = name.toUpperCase() === 'RATING'

  if (isRating) {
    const stringElements = children.filter(child => child.id === ID.TAG_STRING)
    const firstValue = stringElements.length
      ? readText(bytes, stringElements[0])
      : ''
    const parsed = parseMatroskaRating(firstValue)

    output.push({rating: parsed, value: firstValue})
  }

  for (const child of children) {
    if (child.id === ID.SIMPLE_TAG) {
      collectSimpleTagRatings(bytes, child, output)
    }
  }
}

function analyzeTagsPayload(payload) {
  const roots = parseElementList(payload, 0, payload.length)
  const tags = []

  for (const root of roots) {
    if (root.id !== ID.TAG) {
      continue
    }

    const children = childrenOf(payload, root)
    let trackUid = null
    const ratings = []

    for (const child of children) {
      if (child.id === ID.TARGETS) {
        const targetChildren = childrenOf(payload, child)
        const uidElement = targetChildren.find(
          item => item.id === ID.TARGET_TRACK_UID
        )

        if (uidElement) {
          trackUid = readBigInt(payload, uidElement)
        }
      } else if (child.id === ID.SIMPLE_TAG) {
        collectSimpleTagRatings(payload, child, ratings)
      }
    }

    tags.push({trackUid, ratings})
  }

  return tags
}

function pickTagRating(tag) {
  const entry = tag.ratings.find(item => item.value !== '') || tag.ratings[0]
  return entry ? entry.rating : 0
}

function resolveRating(tagAnalyses, trackUids) {
  for (const trackUid of trackUids) {
    for (const tag of tagAnalyses) {
      if (tag.trackUid !== null && tag.trackUid === trackUid && tag.ratings.length) {
        return pickTagRating(tag)
      }
    }
  }

  for (const tag of tagAnalyses) {
    if (tag.trackUid === null && tag.ratings.length) {
      return pickTagRating(tag)
    }
  }

  for (const tag of tagAnalyses) {
    if (tag.ratings.length) {
      return pickTagRating(tag)
    }
  }

  return 0
}

function transformSimpleTag(bytes, element, stars) {
  const children = childrenOf(bytes, element)
  const nameElement = children.find(child => child.id === ID.TAG_NAME)
  const name = nameElement ? readText(bytes, nameElement) : ''
  const isRating = name.toUpperCase() === 'RATING'

  if (isRating && stars === 0) {
    return {changed: true, removed: true, raw: null}
  }

  let changed = isRating
  const parts = []

  if (isRating) {
    // TagName behalten, alte TagStrings entfernen, neue TagString einsetzen.
    for (const child of children) {
      if (child.id === ID.TAG_STRING) {
        continue
      }

      if (child.id === ID.SIMPLE_TAG) {
        const nested = transformSimpleTag(bytes, child, stars)
        parts.push(nested.raw)
        changed = true
        continue
      }

      parts.push(child.raw)
    }

    parts.push(buildElement(
      ID.TAG_STRING,
      textEncoder.encode(starsToMatroskaRating(stars))
    ))

    return {
      changed,
      removed: false,
      raw: buildElement(ID.SIMPLE_TAG, parts)
    }
  }

  for (const child of children) {
    if (child.id === ID.SIMPLE_TAG) {
      const nested = transformSimpleTag(bytes, child, stars)

      if (nested.changed) {
        changed = true
      }

      if (!nested.removed) {
        parts.push(nested.raw)
      } else {
        changed = true
      }
    } else {
      parts.push(child.raw)
    }
  }

  return {
    changed,
    removed: false,
    raw: changed ? buildElement(ID.SIMPLE_TAG, parts) : element.raw
  }
}

function transformTagsPayload(payload, stars) {
  const roots = parseElementList(payload, 0, payload.length)
  const parts = []
  let changed = false

  for (const root of roots) {
    if (root.id !== ID.TAG) {
      parts.push(root.raw)
      continue
    }

    const children = childrenOf(payload, root)
    let tagChanged = false
    const tagParts = []

    for (const child of children) {
      if (child.id !== ID.SIMPLE_TAG) {
        tagParts.push(child.raw)
        continue
      }

      const transformed = transformSimpleTag(payload, child, stars)

      if (transformed.changed) {
        tagChanged = true
      }

      if (!transformed.removed) {
        tagParts.push(transformed.raw)
      }
    }

    if (tagChanged) {
      changed = true
      parts.push(buildElement(ID.TAG, tagParts))
    } else {
      parts.push(root.raw)
    }
  }

  return {
    changed,
    payload: changed
      ? concatBytes(parts)
      : payload
  }
}

function buildContainerRatingTag(stars) {
  const targets = buildElement(ID.TARGETS, new Uint8Array(0))
  const name = buildElement(ID.TAG_NAME, textEncoder.encode('RATING'))
  const value = buildElement(
    ID.TAG_STRING,
    textEncoder.encode(starsToMatroskaRating(stars))
  )
  const simpleTag = buildElement(ID.SIMPLE_TAG, [name, value])

  return buildElement(ID.TAG, [targets, simpleTag])
}

function buildNewTagsElement(stars) {
  return buildElement(ID.TAGS, [buildContainerRatingTag(stars)])
}

// endregion

// region Positions-Patches (SeekHead / Cues)

function mapPosition(oldRelative, changes) {
  let shift = 0

  for (const change of changes) {
    if (change.oldEndRel <= oldRelative) {
      shift += change.delta
    }
  }

  return oldRelative + shift
}

function writeFixedUnsigned(payload, element, value) {
  const length = element.dataEnd - element.dataStart
  const target = BigInt(value)
  const max = 1n << BigInt(length * 8)

  if (target < 0n || target >= max) {
    fail('too-large')
  }

  let remaining = target

  for (let index = element.dataEnd - 1; index >= element.dataStart; index -= 1) {
    payload[index] = Number(remaining & 0xffn)
    remaining >>= 8n
  }
}

function patchSeekHeadPayload(payload, changes) {
  const roots = parseElementList(payload, 0, payload.length)
  let changed = false

  for (const seek of roots) {
    if (seek.id !== ID.SEEK) {
      continue
    }

    const children = childrenOf(payload, seek)

    for (const child of children) {
      if (child.id !== ID.SEEK_POSITION) {
        continue
      }

      const oldPosition = readBigInt(payload, child)

      if (oldPosition > BigInt(Number.MAX_SAFE_INTEGER)) {
        fail('too-large')
      }

      const newPosition = mapPosition(Number(oldPosition), changes)

      if (BigInt(newPosition) !== oldPosition) {
        writeFixedUnsigned(payload, child, newPosition)
        changed = true
      }
    }
  }

  return changed
}

function patchCuesPayload(payload, changes) {
  const roots = parseElementList(payload, 0, payload.length)
  let changed = false

  for (const cuePoint of roots) {
    if (cuePoint.id !== ID.CUE_POINT) {
      continue
    }

    const pointChildren = childrenOf(payload, cuePoint)

    for (const positions of pointChildren) {
      if (positions.id !== ID.CUE_TRACK_POSITIONS) {
        continue
      }

      const trackChildren = childrenOf(payload, positions)

      for (const child of trackChildren) {
        if (child.id !== ID.CUE_CLUSTER_POSITION) {
          continue
        }

        const oldPosition = readBigInt(payload, child)

        if (oldPosition > BigInt(Number.MAX_SAFE_INTEGER)) {
          fail('too-large')
        }

        const newPosition = mapPosition(Number(oldPosition), changes)

        if (BigInt(newPosition) !== oldPosition) {
          writeFixedUnsigned(payload, child, newPosition)
          changed = true
        }
      }
    }
  }

  return changed
}

// endregion

async function loadMetadata(file, scan) {
  const trackUids = []
  const tags = []

  for (const element of scan.elements) {
    if (element.id === ID.TRACKS) {
      const payload = await readPayload(file, element, MAX_TRACKS_BYTES)
      trackUids.push(...parseTrackUids(payload))
    } else if (element.id === ID.TAGS) {
      const payload = await readPayload(file, element, MAX_METADATA_BYTES)
      tags.push({element, payload})
    }
  }

  return {trackUids, tags}
}

async function verifySampleBytes(handle, offset, expected) {
  const file = await fileSystemService.readFile(handle)
  if (!expected?.length) {
    return true
  }

  if (offset < 0 || offset + expected.length > file.size) {
    return false
  }

  const actual = new Uint8Array(
    await file.slice(offset, offset + expected.length).arrayBuffer()
  )

  return bytesEqual(actual, expected)
}

async function pickSample(file, scan, replacements) {
  const covered = (position) => replacements.some(
    replacement => replacement.oldStart <= position && position < replacement.oldEnd
  )
  const cluster = scan.elements.find(element => element.id === ID.CLUSTER)
  let sampleStart = cluster ? cluster.startAbs : 0

  if (covered(sampleStart)) {
    // Fallback: erster freier Bereich ab 0 (mind. 1 Byte).
    for (let position = 0; position < file.size; position += 1024) {
      if (!covered(position)) {
        sampleStart = position
        break
      }
    }
  }

  const length = Math.min(16, Math.max(0, file.size - sampleStart))

  if (length <= 0) {
    return {offset: sampleStart, bytes: new Uint8Array(0)}
  }

  const bytes = new Uint8Array(
    await file.slice(sampleStart, sampleStart + length).arrayBuffer()
  )

  return {offset: sampleStart, bytes}
}

/**
 * Liest das Matroska/WebM-Rating (TagName RATING). `scan: true` nutzt den
 * schnellen Navigationspfad (SeekHead/Top-Level-Größen, Cluster-Payloads
 * werden übersprungen) und fällt bei unklarer Struktur auf den vollständigen
 * Scan zurück; Default bleibt der vollständige Scan.
 */
export async function readRating(file, {scan = false} = {}) {
  try {
    let structure

    if (scan) {
      const fast = await scanFileFast(file)
      structure = fast.fallback ? await scanFile(file) : fast
    } else {
      structure = await scanFile(file)
    }

    const {trackUids, tags} = await loadMetadata(file, structure)
    const analyses = tags.flatMap(tag => analyzeTagsPayload(tag.payload))
    const rating = resolveRating(analyses, trackUids)

    return {
      rating,
      status: rating > 0 ? 'ok' : 'none',
      source: rating > 0 ? 'RATING' : null
    }
  } catch (error) {
    return {
      rating: 0,
      status: 'error',
      reason: error?.reason || error?.message || 'read-failed'
    }
  }
}

/**
 * Schreibt RATING (0 entfernt alle RATING-SimpleTags). Verifiziert wird
 * zusätzlich durch den zentralen Service per Re-Read.
 */
export async function writeRating(handle, {rating = 0} = {}) {
  const stars = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)))

  try {
    const file = await fileSystemService.readFile(handle)

    if (!file) {
      return {ok: false, reason: 'missing'}
    }

    const scan = await scanFile(file)
    const {tags} = await loadMetadata(file, scan)
    const analyses = tags.flatMap(tag => analyzeTagsPayload(tag.payload))
    let existingRatingCount = 0

    for (const entry of analyses) {
      existingRatingCount += entry.ratings.length
    }

    if (stars === 0 && existingRatingCount === 0) {
      return {ok: true, noop: true}
    }

    if (existingRatingCount === 0 && stars > 0 && tags.length === 0) {
      // Kein Tags-Element: neues Container-Tag am Segment-Ende anhängen.
      const newTags = buildNewTagsElement(stars)
      const appendAtAbs = scan.segment.dataEnd
      const segmentSize = scan.segment.size === null
        ? null
        : scan.segment.size + newTags.length
      const replacements = []

      if (segmentSize !== null) {
        const oldSizeBytes = scan.segment.headerBytes.subarray(
          scan.segment.idWidth,
          scan.segment.idWidth + scan.segment.sizeWidth
        )
        let newSizeBytes

        if (BigInt(segmentSize) < sizeMax(scan.segment.sizeWidth)) {
          newSizeBytes = encodeSize(segmentSize, scan.segment.sizeWidth)
        } else {
          newSizeBytes = encodeUnknownSize(scan.segment.sizeWidth)
        }

        if (!bytesEqual(oldSizeBytes, newSizeBytes)) {
          replacements.push({
            oldStart: scan.segment.sizeFieldOffset,
            oldEnd: scan.segment.sizeFieldOffset + scan.segment.sizeWidth,
            data: newSizeBytes
          })
        }
      }

      replacements.push({
        oldStart: appendAtAbs,
        oldEnd: appendAtAbs,
        data: newTags
      })

      const sample = await pickSample(file, scan, replacements)
      const segments = buildRewriteSegments(file.size, replacements)

      await fileSystemService.rewriteFile(handle, segments)

      if (!(await verifySampleBytes(handle, sample.offset, sample.bytes))) {
        return {ok: false, reason: 'verify-failed'}
      }

      return {ok: true}
    }

    if (tags.length === 0) {
      return {ok: true, noop: true}
    }

    const tagReplacements = []
    const changes = []

    for (let index = 0; index < tags.length; index += 1) {
      const tag = tags[index]
      const transformed = transformTagsPayload(tag.payload, stars)
      let newPayload = transformed.payload
      let changed = transformed.changed

      if (
        index === 0 &&
        existingRatingCount === 0 &&
        stars > 0
      ) {
        newPayload = concatBytes([
          newPayload,
          buildContainerRatingTag(stars)
        ])
        changed = true
      }

      if (!changed) {
        continue
      }

      const newRaw = buildElement(ID.TAGS, newPayload)
      const oldStart = tag.element.startAbs
      const oldEnd = tag.element.endAbs
      const delta = newRaw.length - (oldEnd - oldStart)

      tagReplacements.push({
        oldStart,
        oldEnd,
        data: newRaw
      })
      changes.push({
        oldStartRel: oldStart - scan.segment.dataStart,
        oldEndRel: oldStart - scan.segment.dataStart + (oldEnd - oldStart),
        delta
      })
    }

    if (!tagReplacements.length) {
      return {ok: true, noop: true}
    }

    const deltaTotal = tagReplacements.reduce(
      (sum, replacement) => sum + replacement.data.length - (replacement.oldEnd - replacement.oldStart),
      0
    )

    const replacements = []
    const oldSegmentSize = scan.segment.size
    const newSegmentSize = oldSegmentSize === null
      ? null
      : oldSegmentSize + deltaTotal

    if (newSegmentSize !== null) {
      const oldSizeBytes = scan.segment.headerBytes.subarray(
        scan.segment.idWidth,
        scan.segment.idWidth + scan.segment.sizeWidth
      )
      let newSizeBytes

      if (BigInt(newSegmentSize) < sizeMax(scan.segment.sizeWidth)) {
        newSizeBytes = encodeSize(newSegmentSize, scan.segment.sizeWidth)
      } else {
        newSizeBytes = encodeUnknownSize(scan.segment.sizeWidth)
      }

      if (!bytesEqual(oldSizeBytes, newSizeBytes)) {
        replacements.push({
          oldStart: scan.segment.sizeFieldOffset,
          oldEnd: scan.segment.sizeFieldOffset + scan.segment.sizeWidth,
          data: newSizeBytes
        })
      }
    }

    replacements.push(...tagReplacements)

    // SeekHead/Cues-Positionen an Größenänderungen anpassen (absolute
    // Positionen relativ zum Segment-Datenstart).
    const indexReplacements = []

    for (const element of scan.elements) {
      if (element.id !== ID.SEEK_HEAD && element.id !== ID.CUES) {
        continue
      }

      const payload = await readPayload(file, element, MAX_INDEX_BYTES)
      const changed = element.id === ID.SEEK_HEAD
        ? patchSeekHeadPayload(payload, changes)
        : patchCuesPayload(payload, changes)

      if (changed) {
        indexReplacements.push({
          oldStart: element.startAbs,
          oldEnd: element.endAbs,
          data: concatBytes([element.headerBytes, payload])
        })
      }
    }

    replacements.push(...indexReplacements)

    const sample = await pickSample(file, scan, replacements)
    const sampleNewOffset = sample.offset >= scan.segment.dataStart
      ? scan.segment.dataStart + mapPosition(
        sample.offset - scan.segment.dataStart,
        changes
      )
      : sample.offset

    const allSameLength = replacements.every(
      replacement => replacement.data.length === replacement.oldEnd - replacement.oldStart
    )

    if (allSameLength) {
      // Reine Inhaltsänderung ohne Längenverschiebung: nur die Bereiche
      // patchen (Cluster/Audio bleiben unberührt).
      const writes = replacements
        .filter(replacement => replacement.data.length > 0)
        .map(replacement => ({
          position: replacement.oldStart,
          data: replacement.data
        }))

      if (writes.length) {
        await fileSystemService.writeInPlace(handle, writes)
      }

      if (!(await verifySampleBytes(handle, sample.offset, sample.bytes))) {
        return {ok: false, reason: 'verify-failed'}
      }

      return {ok: true}
    }

    const segments = buildRewriteSegments(file.size, replacements)
    await fileSystemService.rewriteFile(handle, segments)

    if (!(await verifySampleBytes(handle, sampleNewOffset, sample.bytes))) {
      return {ok: false, reason: 'verify-failed'}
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

function buildRewriteSegments(fileSize, replacements) {
  const sorted = [...replacements].sort((a, b) => a.oldStart - b.oldStart)
  const segments = []
  let cursor = 0

  for (const replacement of sorted) {
    if (replacement.oldStart < cursor) {
      fail('malformed')
    }

    if (replacement.oldStart > cursor) {
      segments.push({
        sourceStart: cursor,
        sourceEnd: replacement.oldStart
      })
    }

    if (replacement.data?.length) {
      segments.push({data: replacement.data})
    }

    cursor = replacement.oldEnd
  }

  if (cursor < fileSize) {
    segments.push({
      sourceStart: cursor,
      sourceEnd: fileSize
    })
  }

  return segments
}
