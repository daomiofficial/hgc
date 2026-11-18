/**
 * -------------------------------------------------------------------------
 * Nutrition Custom Foods
 *
 * Beschreibung:
 * Reine Datenlogik für selbst angelegte Lebensmittel. Bewusst ohne Vue,
 * Store oder Katalogzugriff – so nutzen Store, Migration und Dialog
 * dieselbe Normalisierung.
 *
 * Ein eigenes Lebensmittel liegt als Objekt-Map im Tagebuch:
 *   customFoods: { 'custom:<uuid>': { id, nameDe, nameEn, group: 'custom',
 *     per: 100, unit: 'g', n: { ENERCC, CHO, PROT625, FAT, ... },
 *     note, archived, createdAt, updatedAt, updatedBy } }
 *
 * `n` enthält nur echte Zahlen. Ein fehlender Eintrag heißt "keine
 * Angabe" – 0 bleibt ein echter Nullwert. Die ID ist bewusst von BLS-IDs
 * getrennt (`custom:`), damit Katalog und Nutzerdaten nie kollidieren.
 * -------------------------------------------------------------------------
 */

export const CUSTOM_FOOD_PREFIX = 'custom:'

export function isCustomFoodId(id) {
  return typeof id === 'string' && id.startsWith(CUSTOM_FOOD_PREFIX)
}

export function customFoodId(uid) {
  return `${CUSTOM_FOOD_PREFIX}${uid}`
}

/**
 * Normalisiert Name und optionale englische Bezeichnung.
 */
export function normalizeCustomFoodName(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim()
}

/**
 * Übernimmt nur echte, nicht-negative Zahlen. Marker/Leerfelder werden
 * weggelassen, damit "keine Angabe" nicht zu 0 wird.
 */
export function normalizeCustomFoodNutrients(source) {
  if (source === null || typeof source !== 'object' || Array.isArray(source)) {
    return {}
  }

  const nutrients = {}

  for (const [code, value] of Object.entries(source)) {
    if (typeof code !== 'string' || code.length === 0) {
      continue
    }

    const number = Number(value)

    if (Number.isFinite(number) && number >= 0) {
      nutrients[code] = number
    }
  }

  return nutrients
}

/**
 * Normalisiert die Formular-/Importdaten eines eigenen Lebensmittels.
 * `id`, Zeitstempel und Sync-Metadaten setzt der Store.
 *
 * @param {object} source
 * @returns {{nameDe: string, nameEn: string, n: object, note: string,
 *   archived: boolean}|null}
 */
export function normalizeCustomFoodInput(source) {
  const nameDe = normalizeCustomFoodName(source?.nameDe)

  if (nameDe.length === 0) {
    return null
  }

  const nameEn = normalizeCustomFoodName(source?.nameEn) || nameDe

  return {
    nameDe,
    nameEn,
    n: normalizeCustomFoodNutrients(source?.n),
    note: String(source?.note ?? '').trim(),
    archived: Boolean(source?.archived)
  }
}

/**
 * Macht aus einem beliebigen Wert eine saubere customFoods-Map.
 * Wird von der Migration genutzt; vorhandene IDs und Zeitstempel bleiben
 * erhalten, damit ein erneuter Lauf idempotent ist.
 *
 * @param {unknown} source
 * @returns {Object<string, object>}
 */
export function normalizeCustomFoods(source) {
  if (source === null || typeof source !== 'object' || Array.isArray(source)) {
    return {}
  }

  const customFoods = {}

  for (const [key, food] of Object.entries(source)) {
    if (food === null || typeof food !== 'object' || Array.isArray(food)) {
      continue
    }

    const id = isCustomFoodId(food.id)
      ? food.id
      : isCustomFoodId(key)
        ? key
        : customFoodId(key)
    const input = normalizeCustomFoodInput(food)

    if (!input) {
      continue
    }

    customFoods[id] = {
      ...food,
      ...input,
      id,
      group: 'custom',
      per: 100,
      unit: 'g'
    }
  }

  return customFoods
}
