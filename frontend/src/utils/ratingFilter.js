/**
 * Bewertungsfilter für Audio-/Video-Bibliotheken.
 *
 * Werte:
 * - 0 (aus): kein Filter, alle Einträge inkl. unbewertet
 * - 'unrated': nur unbewertete Einträge (HGC-rating === 0)
 * - 1–5: Einträge mit mindestens X Sternen (unbewertete fallen raus)
 */
export const RATING_FILTER_ALL = 0
export const RATING_FILTER_UNRATED = 'unrated'

export function normalizeRatingFilter(value) {
  if (value === RATING_FILTER_UNRATED) {
    return RATING_FILTER_UNRATED
  }

  const rating = Math.round(Number(value))

  if (!Number.isFinite(rating) || rating <= 0) {
    return RATING_FILTER_ALL
  }

  return Math.min(5, rating)
}

export function matchesRatingFilter(rating, filter) {
  const normalized = normalizeRatingFilter(filter)

  if (normalized === RATING_FILTER_ALL) {
    return true
  }

  const value = Math.min(5, Math.max(0, Math.round(Number(rating) || 0)))

  if (normalized === RATING_FILTER_UNRATED) {
    return value === 0
  }

  return value >= normalized
}
