/**
 * Auslieferungs-Seeds für die Online-Bibliotheken (Audio + Video).
 *
 * Der Testtitel wird in `hgc-sources` mit beiden Arten (music/video) angelegt,
 * damit Audio- und Video-Library jeweils mindestens einen Online-Titel zeigen.
 * `addLibrarySources`/`loadStore` ergänzen fehlende Seeds idempotent; bestehende
 * Nutzerdaten und Bearbeitungen bleiben unangetastet.
 */

export const DEFAULT_TEST_VIDEO_TITLE = 'Gabber Gandalf Jazz'
export const DEFAULT_TEST_VIDEO_YOUTUBE_ID = '4lQDepOPeiE'
export const DEFAULT_TEST_VIDEO_URL =
  `https://www.youtube.com/watch?v=${DEFAULT_TEST_VIDEO_YOUTUBE_ID}`

const SEED_CREATED_AT = Date.UTC(2027, 0, 1)

export const LIBRARY_SEED_SOURCES = [
  {
    id: '6f3c2d7e-8a1b-4c9d-9e0f-1a2b3c4d5e6f',
    name: DEFAULT_TEST_VIDEO_TITLE,
    url: DEFAULT_TEST_VIDEO_URL,
    kind: 'music',
    provider: 'youtube',
    externalId: DEFAULT_TEST_VIDEO_YOUTUBE_ID,
    category: '',
    tags: [],
    description: '',
    createdAt: SEED_CREATED_AT,
    updatedAt: SEED_CREATED_AT,
    libraryMeta: {
      isPlaylist: false
    }
  },
  {
    id: '7a4d3e8f-9b2c-4d0e-8f1a-2b3c4d5e6f70',
    name: DEFAULT_TEST_VIDEO_TITLE,
    url: DEFAULT_TEST_VIDEO_URL,
    kind: 'video',
    provider: 'youtube',
    externalId: DEFAULT_TEST_VIDEO_YOUTUBE_ID,
    category: 'Music',
    tags: [],
    description: '',
    createdAt: SEED_CREATED_AT,
    updatedAt: SEED_CREATED_AT,
    libraryMeta: {
      originalTitle: DEFAULT_TEST_VIDEO_TITLE,
      videoType: 'video',
      impact: 'medium',
      playbackRate: 1,
      repetitions: 1
    }
  }
]
