/**
 * Bild-Helfer für Skill-Nodes.
 *
 * Hochgeladene Bilder werden vor dem Speichern verkleinert. Die Skilltree-
 * Daten liegen im localStorage; ungefilterte Kamerabilder würden das
 * Speicherkontingent sehr schnell sprengen.
 */

const DEFAULT_MAX_DIMENSION = 1024
const DEFAULT_QUALITY = 0.9
const MAX_FILE_SIZE = 20 * 1024 * 1024

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()

    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(
      new Error('Die Bilddatei konnte nicht gelesen werden.')
    )

    reader.readAsDataURL(file)
  })
}

function loadImage(source) {
  return new Promise((resolve, reject) => {
    const image = new Image()

    image.onload = () => resolve(image)
    image.onerror = () => reject(
      new Error('Die Bilddatei konnte nicht geladen werden.')
    )

    image.src = source
  })
}

/**
 * Wandelt eine Bilddatei in eine verkleinerte Data-URL um.
 *
 * @param {File} file Ausgewählte Bilddatei
 * @param {{maxDimension?: number, quality?: number}} [options]
 * @returns {Promise<string>} Data-URL (WebP, Fallback PNG)
 */
export async function readImageFileAsDataUrl(file, options = {}) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Bitte eine Bilddatei auswählen.')
  }

  if (file.size > MAX_FILE_SIZE) {
    throw new Error('Das Bild ist zu groß (maximal 20 MB).')
  }

  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION
  const quality = options.quality ?? DEFAULT_QUALITY

  const source = await readFileAsDataUrl(file)
  const image = await loadImage(source)

  if (!image.naturalWidth || !image.naturalHeight) {
    throw new Error('Das Bild hat keine gültigen Abmessungen.')
  }

  const scale = Math.min(
    1,
    maxDimension / Math.max(image.naturalWidth, image.naturalHeight)
  )

  const width = Math.max(1, Math.round(image.naturalWidth * scale))
  const height = Math.max(1, Math.round(image.naturalHeight * scale))

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height

  const context = canvas.getContext('2d')

  if (!context) {
    throw new Error('Das Bild konnte nicht verarbeitet werden.')
  }

  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'
  context.drawImage(image, 0, 0, width, height)

  // WebP ist deutlich kleiner als PNG/JPEG. Sollte der Browser es nicht
  // unterstützen, liefert toDataURL eine PNG-Data-URL zurück.
  const webp = canvas.toDataURL('image/webp', quality)

  return webp.startsWith('data:image/webp')
    ? webp
    : canvas.toDataURL('image/png')
}

/**
 * Re-encodiert eine bereits gespeicherte Data-URL (Migration alter Uploads).
 * Vergrößert nie künstlich: Ist das Bild kleiner als `maxDimension`, bleiben
 * die Pixelmaße; nur die Kompression wird erneuert.
 *
 * @param {string} source Data-URL
 * @param {{maxDimension?: number, quality?: number}} [options]
 * @returns {Promise<string>} Data-URL (bei Fehlern die Quelle)
 */
export async function recompressImageDataUrl(source, options = {}) {
  if (typeof source !== 'string' || !source.startsWith('data:image/')) {
    return source
  }

  // Animationen (GIF) und Vektor (SVG) nicht durch Canvas jagen.
  if (!/^data:image\/(png|jpe?g|webp)/i.test(source)) {
    return source
  }

  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION
  const quality = options.quality ?? DEFAULT_QUALITY

  try {
    const image = await loadImage(source)
    const scale = Math.min(
      1,
      maxDimension / Math.max(image.naturalWidth, image.naturalHeight)
    )
    const width = Math.max(1, Math.round(image.naturalWidth * scale))
    const height = Math.max(1, Math.round(image.naturalHeight * scale))
    const canvas = document.createElement('canvas')

    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d')

    if (!context) {
      return source
    }

    context.imageSmoothingEnabled = true
    context.imageSmoothingQuality = 'high'
    context.drawImage(image, 0, 0, width, height)

    const webp = canvas.toDataURL('image/webp', quality)
    const result = webp.startsWith('data:image/webp')
      ? webp
      : canvas.toDataURL('image/png')

    // Kein Speicher-Ballast: nur ersetzen, wenn kleiner oder herunterskaliert.
    return scale < 1 || result.length < source.length ? result : source
  } catch {
    return source
  }
}
