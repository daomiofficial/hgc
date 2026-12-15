/**
 * Normalisiert eine Hex-Farbe für öffentliche Profil-/Challenge-Farben:
 * akzeptiert #rgb, #rrggbb und #rrggbbaa (Alpha wird verworfen), gibt
 * sonst '' zurück.
 *
 * @param {*} value Rohwert
 * @returns {string} '#rrggbb' (klein) oder ''
 */
export function normalizeHexColor(value) {
  const raw = String(value ?? '').trim()
  const short = /^#([0-9a-f])([0-9a-f])([0-9a-f])$/i.exec(raw)

  if (short) {
    return (
      `#${short[1]}${short[1]}${short[2]}${short[2]}${short[3]}${short[3]}`
    ).toLowerCase()
  }

  if (/^#[0-9a-f]{6}([0-9a-f]{2})?$/i.test(raw)) {
    return raw.slice(0, 7).toLowerCase()
  }

  return ''
}
