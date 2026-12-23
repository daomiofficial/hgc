/**
 * -------------------------------------------------------------------------
 * Place Geocoding Service (Orts-Suche)
 *
 * Dünner Client für die Open-Meteo-Geocoding-API (kostenlos, kein Key,
 * GeoNames-basiert). Es wird nur der Suchbegriff gesendet – keine
 * Koordinaten, kein Standort. Ergebnisse werden lokal angezeigt.
 * -------------------------------------------------------------------------
 */

const GEOCODING_ENDPOINT = 'https://geocoding-api.open-meteo.com/v1/search'

/**
 * Sucht Orte (Stadt/Land) und liefert normalisierte Treffer.
 *
 * @param {string} query
 * @param {{language?: string, count?: number, signal?: AbortSignal}} [options]
 * @returns {Promise<Array<{
 *   id: string,
 *   name: string,
 *   region: string,
 *   label: string,
 *   latitude: number,
 *   longitude: number
 * }>>}
 */
export async function searchPlaces(query, options = {}) {
  const name = String(query ?? '').trim()

  if (name.length < 2) {
    return []
  }

  const count = Math.max(1, Math.min(10, Number(options.count) || 5))
  const language = String(options.language ?? 'de').toLowerCase().startsWith('de')
    ? 'de'
    : 'en'
  const params = new URLSearchParams({
    name,
    count: String(count),
    language,
    format: 'json'
  })
  const response = await fetch(`${GEOCODING_ENDPOINT}?${params.toString()}`, {
    method: 'GET',
    headers: {Accept: 'application/json'},
    signal: options.signal
  })

  if (!response.ok) {
    throw new Error(`geocoding-http-${response.status}`)
  }

  const payload = await response.json()
  const results = Array.isArray(payload?.results) ? payload.results : []

  return results
  .map((item, index) => {
    const latitude = Number(item?.latitude)
    const longitude = Number(item?.longitude)
    const placeName = String(item?.name ?? '').trim()

    if (
      !placeName ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      return null
    }

    const admin1 = String(item?.admin1 ?? '').trim()
    const country = String(item?.country ?? '').trim()
    const details = []

    if (admin1 && admin1 !== placeName) {
      details.push(admin1)
    }

    if (country) {
      details.push(country)
    }

    return {
      id: String(item?.id ?? `${latitude},${longitude},${index}`),
      name: placeName,
      region: details.join(', '),
      label: [placeName, ...details].join(', ').slice(0, 120),
      latitude,
      longitude
    }
  })
  .filter(Boolean)
  .slice(0, count)
}
