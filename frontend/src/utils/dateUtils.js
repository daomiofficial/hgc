// Gibt das aktuelle Datum im lokalen Format YYYY-MM-DD zurück.
export function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

// Gibt die Datums-Schlüssel (YYYY-MM-DD) von start bis ende zurück
// (beide inklusive). Nützlich für lückenlose Zeitreihen in Diagrammen.
export function getDateKeyRange(startDate, endDate) {
  const keys = []

  const current = parseLocalDate(startDate)
  const last = parseLocalDate(endDate)

  while (current <= last) {
    keys.push(getLocalDateKey(current))
    current.setDate(current.getDate() + 1)
  }

  return keys
}

// Parst "YYYY-MM-DD" (oder ein Date) als LOKALE Mitternacht.
// new Date('2026-10-19') wäre UTC-Mitternacht und in westlichen
// Zeitzonen der Vortag – deshalb hier explizit lokal aufbauen.
function parseLocalDate(value) {
  if (value instanceof Date) {
    const copy = new Date(value)
    copy.setHours(0, 0, 0, 0)

    return copy
  }

  const [year, month, day] = String(value).split('-').map(Number)

  return new Date(year, month - 1, day)
}
