/**
 * -------------------------------------------------------------------------
 * Nutrition Search Input
 *
 * Beschreibung:
 * Trennt eine am Ende eingegebene Menge vom Suchbegriff:
 *
 *   "Haferdrink 250"    → {query: "Haferdrink", amount: 250}
 *   "Haferdrink 250 g"  → {query: "Haferdrink", amount: 250}
 *   "Haferdrink 0,5"    → {query: "Haferdrink", amount: 0.5}
 *   "Haferdrink"        → {query: "Haferdrink", amount: null}
 *
 * Bewusst nur am ENDE: Mengen mitten im Text bleiben Teil der Suche.
 * Die Zahl muss durch ein Leerzeichen abgetrennt sein – "B12" bleibt
 * dadurch ein Suchbegriff. Ein einzelnes "250" ohne Wörter davor wird
 * ebenfalls nicht als Menge gelesen.
 *
 * Einschränkung: Ein Zahlenbestandteil mit Leerzeichen ("Omega 3") wird
 * als Menge interpretiert. Das ist der Preis für die kurze Eingabe.
 * -------------------------------------------------------------------------
 */

// Zahl am Ende, optional mit Einheit (g / gramm / gr).
const TRAILING_AMOUNT = /(^|\s)(\d+(?:[.,]\d+)?)\s*(?:g|gramm|gr)?\.?$/i

/**
 * @param {unknown} raw Wert des Suchfelds
 * @returns {{query: string, amount: number|null}}
 */
export function parseNutritionSearchInput(raw) {
  const text = String(raw ?? '')
  const match = text.match(TRAILING_AMOUNT)

  if (!match) {
    return {query: text, amount: null}
  }

  const query = text.slice(0, match.index + match[1].length).trim()

  // Ohne Wörter davor ist es keine Mengenangabe, sondern eine Suche.
  if (!/[a-zäöüß]/i.test(query)) {
    return {query: text, amount: null}
  }

  const amount = Number(match[2].replace(',', '.'))

  if (!Number.isFinite(amount) || amount <= 0) {
    return {query: text, amount: null}
  }

  return {query, amount}
}
