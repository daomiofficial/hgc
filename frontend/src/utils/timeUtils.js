// region DURATION

function parseDuration(value) {
  if (typeof value === 'number') {
    return value
  }

  if (typeof value !== 'string') {
    return 0
  }

  const hours =
    parseInt(value.match(/(\d+)\s*h/)?.[1] ?? 0)

  const minutes =
    parseInt(value.match(/(\d+)\s*m/)?.[1] ?? 0)

  const seconds =
    parseInt(value.match(/(\d+)\s*s/)?.[1] ?? 0)

  return (
    hours * 3600 +
    minutes * 60 +
    seconds
  )
}

function formatDuration(seconds) {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return '—'
  }

  const totalMinutes = Math.round(seconds / 60)

  if (totalMinutes < 60) {
    return `${totalMinutes} min`
  }

  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60

  if (minutes === 0) {
    return `${hours}h`
  }

  return `${hours}h ${minutes}min`
}

// endregion

export {
  parseDuration,
  formatDuration
}
