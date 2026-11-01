/**
 * -------------------------------------------------------------------------
 * Dynamisches Favicon
 *
 * CSS kann ein Favicon nicht gestalten – es ist ein Bild, kein DOM-Element.
 * Was geht: das Icon zur Laufzeit im Canvas zeichnen und als Data-URL in
 * einen <link rel="icon"> schreiben. Der Browser übernimmt das sofort.
 *
 * Hier: der farbige Baum (transparentes PNG) auf der Akzentfarbe des
 * Nutzers. Ändert er die Farbe, wird das Icon neu gerendert.
 * -------------------------------------------------------------------------
 */

const LOGO_SRC = '/hgc_logo_cut_leaf.png'

// 64px reicht für Tab (16/32) und Lesezeichen; der Data-URL bleibt klein.
const SIZE = 64
const PADDING_RATIO = 0.07
const FALLBACK_COLOR = '#1976d2'
const DEBOUNCE_MS = 150

// Wie stark der Verlauf oben aufhellt / unten abdunkelt.
const GRADIENT_LIGHTEN = 0.16
const GRADIENT_DARKEN = 0.22

let logoPromise = null
let iconLink = null
let debounceTimer = null

/**
 * Lädt das Logo genau einmal. Bei Fehlern bleibt das statische Favicon.
 *
 * @returns {Promise<HTMLImageElement|null>}
 */
function loadLogo() {
  if (logoPromise !== null) {
    return logoPromise
  }

  logoPromise = new Promise(resolve => {
    const image = new Image()

    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = LOGO_SRC
  })

  return logoPromise
}

/**
 * Liest eine beliebige CSS-Farbe als RGB aus. Nötig, weil wir für den
 * Verlauf einen helleren und einen dunkleren Ton derselben Farbe brauchen –
 * und die Nutzerfarbe kann hex, rgb(), hsl() oder ein Name sein.
 *
 * @param {string} color CSS-Farbe
 * @returns {{r: number, g: number, b: number}}
 */
function sampleColor(color) {
  const probe = document.createElement('canvas')
  probe.width = 1
  probe.height = 1

  const context = probe.getContext('2d')

  if (context === null) {
    return {r: 25, g: 118, b: 210}
  }

  // Ungültige Farben lässt der Browser unverändert – dann bleibt der
  // vorher gesetzte Wert stehen.
  context.fillStyle = FALLBACK_COLOR
  context.fillStyle = color || FALLBACK_COLOR
  context.fillRect(0, 0, 1, 1)

  const [r, g, b] = context.getImageData(0, 0, 1, 1).data

  return {r, g, b}
}

/**
 * Mischt eine Farbe Richtung Weiß (target 255) oder Schwarz (target 0).
 *
 * @param {{r: number, g: number, b: number}} color
 * @param {number} target 0 oder 255
 * @param {number} amount 0 … 1
 * @returns {string} CSS-Farbe
 */
function mixColor(color, target, amount) {
  const channel = value => Math.round(
    Math.min(255, Math.max(0, value + (target - value) * amount))
  )

  return `rgb(${channel(color.r)}, ${channel(color.g)}, ${channel(color.b)})`
}

/**
 * Ersetzt alle vorhandenen Icon-Links durch einen eigenen. So kann der
 * Browser nicht doch eine der statischen Größen aus index.html bevorzugen.
 *
 * @param {string} href Data-URL
 */
function applyIcon(href) {
  if (iconLink === null) {
    document
      .querySelectorAll('link[rel~="icon"]')
      .forEach(link => link.remove())

    iconLink = document.createElement('link')
    iconLink.rel = 'icon'
    iconLink.type = 'image/png'
    document.head.appendChild(iconLink)
  }

  iconLink.href = href
}

/**
 * Zeichnet das runde Icon und schreibt es ins Favicon.
 *
 * Aufbau von unten nach oben:
 *   1. Kreis mit vertikalem Verlauf (Akzentfarbe, oben heller, unten dunkler)
 *   2. dünner heller Ring innen – gibt dem Kreis eine Kante, auch auf
 *      dunklen Tab-Leisten
 *   3. Baum, proportional eingepasst und mittig
 *
 * Die Ecken bleiben transparent – dadurch wirkt das Icon im Tab rund,
 * obwohl die Datei quadratisch ist.
 *
 * @param {string} color CSS-Farbe für den Hintergrund
 */
async function render(color) {
  const image = await loadLogo()

  if (image === null) {
    return
  }

  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE

  const context = canvas.getContext('2d')

  if (context === null) {
    return
  }

  const base = sampleColor(color)
  const center = SIZE / 2
  const radius = SIZE / 2

  // 1) Runder Hintergrund mit Verlauf
  const gradient = context.createLinearGradient(0, 0, 0, SIZE)
  gradient.addColorStop(0, mixColor(base, 255, GRADIENT_LIGHTEN))
  gradient.addColorStop(1, mixColor(base, 0, GRADIENT_DARKEN))

  context.save()
  context.beginPath()
  context.arc(center, center, radius, 0, Math.PI * 2)
  context.closePath()
  context.clip()
  context.fillStyle = gradient
  context.fillRect(0, 0, SIZE, SIZE)
  context.restore()

  // 2) Baum proportional einpassen, mittig, mit etwas Rand.
  //    Auf den Kreis geclippt, damit an den Rändern nichts übersteht.
  const padding = SIZE * PADDING_RATIO
  const box = SIZE - padding * 2
  const scale = Math.min(
    box / image.naturalWidth,
    box / image.naturalHeight
  )

  const width = image.naturalWidth * scale
  const height = image.naturalHeight * scale

  context.save()
  context.beginPath()
  context.arc(center, center, radius, 0, Math.PI * 2)
  context.closePath()
  context.clip()
  context.drawImage(
    image,
    (SIZE - width) / 2,
    (SIZE - height) / 2,
    width,
    height
  )
  context.restore()

  // 3) Feiner Innenring zuletzt, damit er sauber über allem liegt.
  context.beginPath()
  context.arc(center, center, radius - 1, 0, Math.PI * 2)
  context.lineWidth = 2
  context.strokeStyle = 'rgba(255, 255, 255, 0.22)'
  context.stroke()

  applyIcon(canvas.toDataURL('image/png'))
}

/**
 * Favicon an die Akzentfarbe anpassen.
 *
 * Entprellt, weil der Color-Picker bei jedem Ziehen ein Update feuert –
 * ohne Debounce würden pro Sekunde Dutzende Data-URLs erzeugt.
 *
 * @param {string} color CSS-Farbe aus storeConfig.settings.colorPrimary
 */
export function updateFavicon(color) {
  clearTimeout(debounceTimer)

  debounceTimer = setTimeout(() => {
    debounceTimer = null
    void render(color)
  }, DEBOUNCE_MS)
}
