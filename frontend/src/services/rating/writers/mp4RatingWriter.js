/**
 * -------------------------------------------------------------------------
 * MP4 Rating Writer (MP4/M4A/M4B/MOV)
 *
 * Liest/schreibt Nutzerbewertungen im iTunes-Metadatenbaum
 * (`moov/udta/meta/ilst`):
 * - kanonisch: Freeform `----:com.apple.iTunes:RATING` (0–5)
 * - zusätzlich: `rate`-Atom (1–100; recherchiert als etabliertes
 *   Popularitäts-Rating, z. B. Mp3tag `RATE`, music-metadata `rate`)
 * - `rtng` (Parental Advisory) wird nie als Rating gelesen/geschrieben
 * - `----:com.apple.iTunes:FMPS_Rating` (0–1) nur als Lesefallback
 *
 * Vorhandene ilst-Einträge, Cover, Streams und Chunk-Tabellen bleiben
 * erhalten; ändert sich die moov-Größe, werden stco/co64-Offsets und die
 * Datei per Segment-Rewrite angepasst. 0 Sterne entfernt RATING + rate.
 * -------------------------------------------------------------------------
 */

import {fileSystemService} from '@/services/files/fileSystemService'
import {
  parseFmpsRating,
  parseMp4FreeformRating,
  parseMp4Rate,
  starsToMp4FreeformRating,
  starsToMp4Rate
} from '@/services/rating/ratingScales'

const MAX_MOOV_BYTES = 64 * 1024 * 1024
const MAX_TOP_LEVEL_BOXES = 4096
const FOURCC_MEAN_ITUNES = 'com.apple.iTunes'
const FREEFORM_RATING = 'RATING'
const FREEFORM_FMPS_RATING = 'FMPS_RATING'

const textDecoder = new TextDecoder('utf-8')
const textEncoder = new TextEncoder()

const CONTAINER_TYPES = new Set([
  'moov',
  'trak',
  'mdia',
  'minf',
  'stbl',
  'edts',
  'dinf',
  'udta',
  'tref',
  'mvex',
  'moof',
  'traf',
  'mfra',
  'skip'
])

function fourcc(bytes, offset) {
  return String.fromCharCode(
    bytes[offset],
    bytes[offset + 1],
    bytes[offset + 2],
    bytes[offset + 3]
  )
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

function buildBox(type, payloadParts) {
  const payload = concatBytes(
    (Array.isArray(payloadParts) ? payloadParts : [payloadParts])
      .filter(Boolean)
  )
  const size = 8 + payload.length
  const box = new Uint8Array(size)
  const view = new DataView(box.buffer)

  view.setUint32(0, size, false)
  box.set([
    type.charCodeAt(0),
    type.charCodeAt(1),
    type.charCodeAt(2),
    type.charCodeAt(3)
  ], 4)
  box.set(payload, 8)

  return box
}

function readBoxHeader(bytes, offset, end) {
  if (offset + 8 > end) {
    return null
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let size = view.getUint32(offset, false)
  let headerSize = 8

  if (size === 1) {
    if (offset + 16 > end) {
      return null
    }

    const bigSize = view.getBigUint64(offset + 8, false)
    if (bigSize > BigInt(Number.MAX_SAFE_INTEGER)) {
      return null
    }

    size = Number(bigSize)
    headerSize = 16
  } else if (size === 0) {
    size = end - offset
  }

  if (size < headerSize || offset + size > end) {
    return null
  }

  return {
    type: fourcc(bytes, offset + 4),
    start: offset,
    end: offset + size,
    size,
    headerSize,
    payloadStart: offset + headerSize,
    payloadEnd: offset + size
  }
}

function parseBoxList(bytes, start, end) {
  const boxes = []
  let offset = start
  let guard = 0

  while (offset + 8 <= end) {
    guard += 1
    if (guard > 100000) {
      return null
    }

    const box = readBoxHeader(bytes, offset, end)
    if (!box) {
      return null
    }

    boxes.push({
      ...box,
      raw: bytes.subarray(box.start, box.end)
    })
    offset = box.end
  }

  // Erlaubt nur exakte Grenzen; übrige Null-Bytes am Ende sind Padding.
  for (let index = offset; index < end; index += 1) {
    if (bytes[index] !== 0) {
      return null
    }
  }

  return boxes
}

function decodeUtf8(bytes) {
  return textDecoder.decode(bytes).replace(/\0+$/g, '').trim()
}

function decodeDataValue(bytes, box) {
  const start = box.payloadStart

  if (box.payloadEnd - start < 8) {
    return null
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const type = view.getUint32(start, false) & 0xffffff
  const valueStart = start + 8
  const valueBytes = bytes.subarray(valueStart, box.payloadEnd)

  if (!valueBytes.length) {
    return ''
  }

  if (type === 0 || type === 1 || type === 18) {
    return decodeUtf8(valueBytes)
  }

  if (type === 21 || type === 22 || (type >= 65 && type <= 67)) {
    const signed = type === 21 || type === 65 || type === 66 || type === 67
    const length = valueBytes.length

    if (length === 1) {
      return String(signed
        ? view.getInt8(valueStart)
        : view.getUint8(valueStart))
    }

    if (length === 2) {
      return String(signed
        ? view.getInt16(valueStart, false)
        : view.getUint16(valueStart, false))
    }

    if (length === 4) {
      return String(signed
        ? view.getInt32(valueStart, false)
        : view.getUint32(valueStart, false))
    }

    if (length === 8) {
      const value = signed
        ? view.getBigInt64(valueStart, false)
        : view.getBigUint64(valueStart, false)

      return value.toString()
    }
  }

  try {
    return decodeUtf8(valueBytes)
  } catch {
    return null
  }
}

function parseFreeformText(bytes, box) {
  if (box.payloadEnd - box.payloadStart < 4) {
    return ''
  }

  return decodeUtf8(bytes.subarray(box.payloadStart + 4, box.payloadEnd))
}

function parseIlstItem(bytes, itemBox) {
  const item = {
    type: itemBox.type,
    raw: itemBox.raw,
    freeform: null,
    values: []
  }

  if (itemBox.type !== '----' && itemBox.type !== 'rate') {
    return item
  }

  const children = parseBoxList(bytes, itemBox.payloadStart, itemBox.payloadEnd)
  if (!children) {
    if (itemBox.type === '----') {
      item.freeform = {mean: '', name: ''}
    }

    return item
  }

  if (itemBox.type === '----') {
    let mean = ''
    let name = ''

    for (const child of children) {
      if (child.type === 'mean') {
        mean = parseFreeformText(bytes, child)
      } else if (child.type === 'name') {
        name = parseFreeformText(bytes, child)
      } else if (child.type === 'data') {
        const value = decodeDataValue(bytes, child)
        if (value !== null) {
          item.values.push(value)
        }
      }
    }

    item.freeform = {mean, name}
  } else {
    for (const child of children) {
      if (child.type === 'data') {
        const value = decodeDataValue(bytes, child)
        if (value !== null) {
          item.values.push(value)
        }
      }
    }
  }

  return item
}

function isFreeformRating(item) {
  return Boolean(
    item?.type === '----' &&
    item.freeform &&
    item.freeform.mean.trim().toLowerCase() === FOURCC_MEAN_ITUNES.toLowerCase() &&
    item.freeform.name.trim().toUpperCase() === FREEFORM_RATING
  )
}

function isFreeformFmpsRating(item) {
  return Boolean(
    item?.type === '----' &&
    item.freeform &&
    item.freeform.mean.trim().toLowerCase() === FOURCC_MEAN_ITUNES.toLowerCase() &&
    item.freeform.name.trim().toUpperCase() === FREEFORM_FMPS_RATING
  )
}

function parseMetaBox(bytes, metaBox) {
  const starts = [metaBox.payloadStart + 4, metaBox.payloadStart]

  for (const start of starts) {
    if (start > metaBox.payloadEnd) {
      continue
    }

    const children = parseBoxList(bytes, start, metaBox.payloadEnd)
    if (!children || !children.length) {
      continue
    }

    const prefix = bytes.subarray(metaBox.payloadStart, start)
    const ilstIndex = children.findIndex(child => child.type === 'ilst')
    let items = []

    if (ilstIndex >= 0) {
      const ilst = children[ilstIndex]
      const itemBoxes = parseBoxList(bytes, ilst.payloadStart, ilst.payloadEnd)

      if (!itemBoxes) {
        return {ok: false, reason: 'malformed'}
      }

      items = itemBoxes.map(item => parseIlstItem(bytes, item))
    }

    return {
      ok: true,
      metaBox,
      prefix,
      children,
      ilstIndex,
      items
    }
  }

  return {ok: false, reason: 'malformed'}
}

function analyzeMoov(bytes) {
  const root = readBoxHeader(bytes, 0, bytes.length)
  if (!root || root.type !== 'moov' || root.end !== bytes.length) {
    return {ok: false, reason: 'malformed'}
  }

  const moovChildren = parseBoxList(bytes, root.payloadStart, root.payloadEnd)
  if (!moovChildren) {
    return {ok: false, reason: 'malformed'}
  }

  const udtaIndex = moovChildren.findIndex(box => box.type === 'udta')

  if (udtaIndex >= 0) {
    const udta = moovChildren[udtaIndex]
    const udtaChildren = parseBoxList(bytes, udta.payloadStart, udta.payloadEnd)
    if (!udtaChildren) {
      return {ok: false, reason: 'malformed'}
    }

    const metaIndex = udtaChildren.findIndex(box => box.type === 'meta')
    if (metaIndex >= 0) {
      const meta = parseMetaBox(bytes, udtaChildren[metaIndex])
      if (!meta.ok) {
        return meta
      }

      return {
        ok: true,
        moovChildren,
        container: 'udta',
        udtaIndex,
        udtaChildren,
        metaIndex,
        meta
      }
    }
  }

  const directMetaIndex = moovChildren.findIndex(box => box.type === 'meta')
  if (directMetaIndex >= 0) {
    const meta = parseMetaBox(bytes, moovChildren[directMetaIndex])
    if (!meta.ok) {
      return meta
    }

    return {
      ok: true,
      moovChildren,
      container: 'moov',
      metaIndex: directMetaIndex,
      meta
    }
  }

  return {
    ok: true,
    moovChildren,
    container: null,
    meta: null
  }
}

function decodeMoovRating(bytes) {
  const tree = analyzeMoov(bytes)
  if (!tree.ok) {
    return tree
  }

  const items = tree.meta?.items || []
  let freeformPresent = false
  let freeformRating = 0
  let ratePresent = false
  let rateRating = 0
  let fmpsRating = 0

  for (const item of items) {
    if (isFreeformRating(item)) {
      for (const value of item.values) {
        if (String(value).trim() !== '') {
          freeformPresent = true
          freeformRating = Math.max(freeformRating, parseMp4FreeformRating(value))
        }
      }
    } else if (item.type === 'rate') {
      for (const value of item.values) {
        if (String(value).trim() !== '') {
          ratePresent = true
          rateRating = Math.max(rateRating, parseMp4Rate(value))
        }
      }
    } else if (isFreeformFmpsRating(item)) {
      for (const value of item.values) {
        fmpsRating = Math.max(fmpsRating, parseFmpsRating(value))
      }
    }
  }

  let rating
  let source

  if (freeformPresent) {
    rating = freeformRating
    source = 'RATING'
  } else if (ratePresent) {
    rating = rateRating
    source = 'rate'
  } else {
    rating = fmpsRating
    source = 'FMPS_Rating'
  }

  return {ok: true, rating, source: rating > 0 ? source : null}
}

function buildDataBox(valueText) {
  const value = textEncoder.encode(String(valueText))
  const header = new Uint8Array(8)
  const view = new DataView(header.buffer)

  // Typ 1 = UTF-8, Locale 0.
  view.setUint32(0, 1, false)
  view.setUint32(4, 0, false)

  return buildBox('data', [header, value])
}

function buildFreeformRatingItem(stars) {
  const meanText = textEncoder.encode(FOURCC_MEAN_ITUNES)
  const nameText = textEncoder.encode(FREEFORM_RATING)
  const zero = new Uint8Array(4)
  const meanBox = buildBox('mean', [zero, meanText])
  const nameBox = buildBox('name', [zero, nameText])
  const dataBox = buildDataBox(starsToMp4FreeformRating(stars))

  return buildBox('----', [meanBox, nameBox, dataBox])
}

function buildRateItem(stars) {
  return buildBox('rate', [buildDataBox(starsToMp4Rate(stars))])
}

function buildHdlrBox() {
  const payload = new Uint8Array(24)
  payload.set([
    0x6d, 0x64, 0x69, 0x72 // "mdir"
  ], 8)

  return buildBox('hdlr', payload)
}

function buildMoovWithRating(moovBytes, stars) {
  const tree = analyzeMoov(moovBytes)
  if (!tree.ok) {
    return tree
  }

  const existingItems = tree.meta?.items || []
  const keptItems = existingItems
    .filter(item => !isFreeformRating(item) && item.type !== 'rate')
    .map(item => item.raw)
  const removedCount = existingItems.length - keptItems.length

  if (stars === 0 && removedCount === 0) {
    return {ok: true, noop: true}
  }

  const nextItems = [...keptItems]

  if (stars > 0) {
    nextItems.push(buildFreeformRatingItem(stars))
    nextItems.push(buildRateItem(stars))
  }

  const nextIlst = buildBox('ilst', nextItems)
  let nextMeta

  if (tree.meta) {
    const metaChildren = tree.meta.children.map(child => child.raw)

    if (tree.meta.ilstIndex >= 0) {
      metaChildren[tree.meta.ilstIndex] = nextIlst
    } else {
      metaChildren.push(nextIlst)
    }

    nextMeta = buildBox('meta', [tree.meta.prefix, ...metaChildren])
  } else {
    nextMeta = buildBox('meta', [
      new Uint8Array(4),
      buildHdlrBox(),
      nextIlst
    ])
  }

  let nextMoovChildren

  if (tree.container === 'udta') {
    const udtaChildren = tree.udtaChildren.map(child => child.raw)
    udtaChildren[tree.metaIndex] = nextMeta
    const nextUdta = buildBox('udta', udtaChildren)
    nextMoovChildren = tree.moovChildren.map((child, index) => (
      index === tree.udtaIndex ? nextUdta : child.raw
    ))
  } else if (tree.container === 'moov') {
    nextMoovChildren = tree.moovChildren.map((child, index) => (
      index === tree.metaIndex ? nextMeta : child.raw
    ))
  } else {
    const udtaIndex = tree.moovChildren.findIndex(child => child.type === 'udta')

    if (udtaIndex >= 0) {
      const udta = tree.moovChildren[udtaIndex]
      const udtaChildren = parseBoxList(moovBytes, udta.payloadStart, udta.payloadEnd)

      if (!udtaChildren) {
        return {ok: false, reason: 'malformed'}
      }

      const nextUdta = buildBox('udta', [
        ...udtaChildren.map(child => child.raw),
        nextMeta
      ])
      nextMoovChildren = tree.moovChildren.map((child, index) => (
        index === udtaIndex ? nextUdta : child.raw
      ))
    } else {
      nextMoovChildren = [
        ...tree.moovChildren.map(child => child.raw),
        buildBox('udta', [nextMeta])
      ]
    }
  }

  return {
    ok: true,
    noop: false,
    moovBytes: buildBox('moov', nextMoovChildren)
  }
}

function patchChunkOffsets(bytes, start, end, oldMoovEnd, delta) {
  const boxes = parseBoxList(bytes, start, end)
  if (!boxes) {
    return false
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)

  for (const box of boxes) {
    if (box.type === 'stco') {
      if (box.payloadEnd - box.payloadStart < 8) {
        return false
      }

      const count = view.getUint32(box.payloadStart + 4, false)
      const entriesStart = box.payloadStart + 8

      if (entriesStart + count * 4 > box.payloadEnd) {
        return false
      }

      for (let index = 0; index < count; index += 1) {
        const position = entriesStart + index * 4
        const oldOffset = view.getUint32(position, false)

        if (oldOffset >= oldMoovEnd) {
          const nextOffset = oldOffset + delta
          if (nextOffset < 0 || nextOffset > 0xffffffff) {
            return false
          }

          view.setUint32(position, nextOffset, false)
        }
      }

      continue
    }

    if (box.type === 'co64') {
      if (box.payloadEnd - box.payloadStart < 8) {
        return false
      }

      const count = view.getUint32(box.payloadStart + 4, false)
      const entriesStart = box.payloadStart + 8

      if (entriesStart + count * 8 > box.payloadEnd) {
        return false
      }

      for (let index = 0; index < count; index += 1) {
        const position = entriesStart + index * 8
        const oldOffset = view.getBigUint64(position, false)

        if (oldOffset >= BigInt(oldMoovEnd)) {
          view.setBigUint64(position, oldOffset + BigInt(delta), false)
        }
      }

      continue
    }

    if (box.type === 'meta') {
      if (!patchChunkOffsets(bytes, box.payloadStart + 4, box.payloadEnd, oldMoovEnd, delta)) {
        return false
      }

      continue
    }

    if (CONTAINER_TYPES.has(box.type)) {
      if (!patchChunkOffsets(bytes, box.payloadStart, box.payloadEnd, oldMoovEnd, delta)) {
        return false
      }
    }
  }

  return true
}

async function readBytes(file, start, end) {
  return new Uint8Array(await file.slice(start, end).arrayBuffer())
}

async function readTopLevelBoxes(file) {
  const boxes = []
  let offset = 0
  let guard = 0

  while (offset + 8 <= file.size && guard < MAX_TOP_LEVEL_BOXES) {
    guard += 1
    const head = await readBytes(file, offset, Math.min(file.size, offset + 16))
    const view = new DataView(head.buffer, head.byteOffset, head.byteLength)
    let size = view.getUint32(0, false)
    let headerSize = 8

    if (size === 1) {
      if (head.length < 16) {
        return {ok: false, reason: 'malformed'}
      }

      const bigSize = view.getBigUint64(8, false)
      if (bigSize > BigInt(Number.MAX_SAFE_INTEGER)) {
        return {ok: false, reason: 'malformed'}
      }

      size = Number(bigSize)
      headerSize = 16
    } else if (size === 0) {
      size = file.size - offset
    }

    if (size < headerSize || offset + size > file.size) {
      return {ok: false, reason: 'malformed'}
    }

    boxes.push({
      type: fourcc(head, 4),
      start: offset,
      end: offset + size,
      size
    })
    offset += size
  }

  return {ok: true, boxes}
}

/**
 * Liest das MP4-Rating aus moov/udta/meta/ilst.
 */
export async function readRating(file) {
  try {
    const top = await readTopLevelBoxes(file)
    if (!top.ok) {
      return {rating: 0, status: 'error', reason: top.reason}
    }

    const moov = top.boxes.find(box => box.type === 'moov')
    if (!moov) {
      return {rating: 0, status: 'error', reason: 'malformed'}
    }

    if (moov.size > MAX_MOOV_BYTES) {
      return {rating: 0, status: 'error', reason: 'too-large'}
    }

    const moovBytes = await readBytes(file, moov.start, moov.end)
    const decoded = decodeMoovRating(moovBytes)

    if (!decoded.ok) {
      return {rating: 0, status: 'error', reason: decoded.reason}
    }

    return {
      rating: decoded.rating,
      status: decoded.rating > 0 ? 'ok' : 'none',
      source: decoded.source || null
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

/**
 * Schreibt RATING + rate (0 entfernt beide) in die moov-Metadaten.
 */
export async function writeRating(handle, {rating = 0} = {}) {
  const stars = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)))
  const file = await fileSystemService.readFile(handle)

  if (!file) {
    return {ok: false, reason: 'missing'}
  }

  const top = await readTopLevelBoxes(file)
  if (!top.ok) {
    return {ok: false, reason: top.reason}
  }

  const moov = top.boxes.find(box => box.type === 'moov')
  if (!moov) {
    return {ok: false, reason: 'malformed'}
  }

  if (moov.size > MAX_MOOV_BYTES) {
    return {ok: false, reason: 'too-large'}
  }

  const moovBytes = await readBytes(file, moov.start, moov.end)
  const topLevelFragmented = top.boxes.some(box => (
    box.type === 'moof' || box.type === 'sidx'
  ))
  const moovTree = analyzeMoov(moovBytes)
  const hasMvex = moovTree.ok && moovTree.moovChildren.some(
    box => box.type === 'mvex'
  )

  if (topLevelFragmented || hasMvex) {
    // Fragmentierte MP4s nutzen moof/tfhd/trun statt stco/co64; ein
    // moov-Rewrite mit Offset-Patch würde die Datei beschädigen.
    return {ok: false, reason: 'unsupported'}
  }

  const built = buildMoovWithRating(moovBytes, stars)

  if (!built.ok) {
    return {ok: false, reason: built.reason}
  }

  if (built.noop) {
    return {ok: true, noop: true}
  }

  const newMoovBytes = built.moovBytes
  const delta = newMoovBytes.length - moov.size

  if (delta !== 0) {
    const oldMoovEnd = moov.start + moov.size
    const patched = patchChunkOffsets(
      newMoovBytes,
      0,
      newMoovBytes.length,
      oldMoovEnd,
      delta
    )

    if (!patched) {
      return {ok: false, reason: 'patched-failed'}
    }
  }

  const sampleAtEnd = moov.end < file.size
  const oldSampleOffset = sampleAtEnd ? moov.end : 0
  const sampleLength = Math.min(16, Math.max(0, file.size - oldSampleOffset))
  const sample = sampleLength > 0
    ? await readBytes(file, oldSampleOffset, oldSampleOffset + sampleLength)
    : new Uint8Array(0)

  if (delta === 0) {
    await fileSystemService.writeInPlace(handle, {
      position: moov.start,
      data: newMoovBytes
    })
  } else {
    await fileSystemService.rewriteFile(handle, [
      {sourceStart: 0, sourceEnd: moov.start},
      {data: newMoovBytes},
      {sourceStart: moov.end, sourceEnd: file.size}
    ])
  }

  const newSampleOffset = sampleAtEnd
    ? moov.start + newMoovBytes.length
    : 0

  if (!(await verifySampleBytes(handle, newSampleOffset, sample))) {
    return {ok: false, reason: 'verify-failed'}
  }

  return {ok: true}
}
