// region Matching: YouTube ID

/**
 * Checks whether a local file contains the same YouTube ID
 * as the library video.
 *
 * This is intended to be the strongest matching signal.
 */
function matchByYouTubeId(video, localFile) {
  if (!video.youtubeId) {
    return null
  }

  if (!localFile.youtubeId) {
    return null
  }

  if (video.youtubeId !== localFile.youtubeId) {
    return null
  }

  return {
    score: 100,
    matchType: 'youtube-id',
    matchedAgainst: 'youtubeId',
    reasons: [
      'YouTube ID matches'
    ]
  }
}

// endregion

// region Matching: Title

/**
 * Normalizes a title so that superficial filename differences
 * do not negatively affect matching.
 */
function normalizeTitle(title) {
  if (!title) {
    return ''
  }

  return title
  .toLowerCase()
  .replace(/\.[^/.]+$/, '')
  .replace(/[^\p{L}\p{N}]+/gu, ' ')
  .replace(/\s+/g, ' ')
  .trim()
}

/**
 * Calculates the similarity between two titles.
 *
 * Returns a value from 0 to 100.
 */
function calculateTitleSimilarity(firstTitle, secondTitle) {
  const first = normalizeTitle(firstTitle)
  const second = normalizeTitle(secondTitle)

  if (!first || !second) {
    return 0
  }

  if (first === second) {
    return 100
  }

  const firstWords = new Set(first.split(' '))
  const secondWords = new Set(second.split(' '))

  const intersection = [...firstWords]
  .filter(word => secondWords.has(word))

  const union = new Set([
    ...firstWords,
    ...secondWords
  ])

  if (union.size === 0) {
    return 0
  }

  const score = Math.round(
    (intersection.length / union.size) * 100
  )

  return score
}

/**
 * Finds the best title match for a library video.
 *
 * Both `originalTitle` and `name` are considered independently.
 */
function matchByTitle(video, localFile) {
  const titleCandidates = [
    {
      value: video.originalTitle,
      source: 'originalTitle'
    },
    {
      value: video.name,
      source: 'name'
    }
  ].filter(candidate => candidate.value)

  if (!localFile.name || titleCandidates.length === 0) {
    return null
  }

  let bestMatch = null

  for (const candidate of titleCandidates) {
    const score = calculateTitleSimilarity(
      candidate.value,
      localFile.name
    )

    if (!bestMatch || score > bestMatch.score) {
      bestMatch = {
        score,
        matchedAgainst: candidate.source
      }
    }

  }

  if (!bestMatch || bestMatch.score === 0) {
    return null
  }

  return {
    score: bestMatch.score,
    matchType: 'title',
    matchedAgainst: bestMatch.matchedAgainst,
    reasons: [
      `Title similarity: ${bestMatch.score}%`
    ]
  }
}

// endregion

// region Matching: Duration

/*
 * Duration matching is currently disabled.
 *
 * We will implement this once the local file duration
 * and the library video duration are available.
 */

// endregion

// region Matching: Main

/**
 * Finds the strongest match between a library video
 * and a local video file.
 */
export function matchVideoToLocalFile(video, localFile) {
  const matches = [
    // Matching: YouTube ID
    matchByYouTubeId(video, localFile),

    // Matching: Title
    matchByTitle(video, localFile)
  ].filter(Boolean)

  if (matches.length === 0) {
    return null
  }

  const strongestMatch = matches.reduce(
    (best, current) =>
      current.score > best.score ? current : best
  )

  return {
    file: localFile,
    score: strongestMatch.score,
    matchType: strongestMatch.matchType,
    matchedAgainst: strongestMatch.matchedAgainst,
    reasons: matches.flatMap(match => match.reasons)
  }
}

// endregion
