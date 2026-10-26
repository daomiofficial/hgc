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

// Montag der Woche, in der das Datum liegt (lokale Mitternacht).
export function getWeekStart(date = new Date()) {
  const result = new Date(date)
  const day = result.getDay()
  const difference = day === 0 ? -6 : 1 - day

  result.setDate(result.getDate() + difference)
  result.setHours(0, 0, 0, 0)

  return result
}

// Sonntag der Woche, in der das Datum liegt (lokale Mitternacht).
export function getWeekEnd(date = new Date()) {
  const result = getWeekStart(date)
  result.setDate(result.getDate() + 6)

  return result
}

// Erster Tag des Monats (lokale Mitternacht).
export function getMonthStart(date = new Date()) {
  const result = new Date(date)
  result.setDate(1)
  result.setHours(0, 0, 0, 0)

  return result
}

// Letzter Tag des Monats (lokale Mitternacht).
export function getMonthEnd(date = new Date()) {
  const result = getMonthStart(date)
  result.setMonth(result.getMonth() + 1)
  result.setDate(0)

  return result
}

// Kalenderwoche (ISO 8601) für ein Datum.
export function getCalendarWeek(date = new Date()) {
  const target = new Date(date)
  target.setHours(0, 0, 0, 0)

  target.setDate(
    target.getDate() + 3 - ((target.getDay() + 6) % 7)
  )

  const firstThursday = new Date(target.getFullYear(), 0, 4)

  return 1 + Math.round(
    (target - firstThursday) / 86400000 / 7
  )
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
