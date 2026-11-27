/**
 * -------------------------------------------------------------------------
 * Storyline-Intents (Demo)
 *
 * Kleine, kuratierte Begriffswelt für das Eingabefeld der Storyline-Page.
 * Ein Intent bündelt:
 * - value:       stabiler Datenwert (später für Mapping/Trigger)
 * - label:       sichtbarer Name im Verlauf und in der Autocomplete
 * - synonyms:    alternative Schreibweisen für die Erkennung
 * - description: kurze Erklärung in der Vorschlagsliste
 *
 * Die Werte sind bewusst klein gehalten. Weitere Intents (task, workout,
 * food …) kommen später dazu, sobald die Module angebunden sind.
 * -------------------------------------------------------------------------
 */

export const STORYLINE_INTENTS = [
  {
    value: 'wake',
    label: 'Erwachen',
    subtitle: 'Tagesstart',
    icon: 'mdi-weather-sunset',
    description: 'Starte deinen Tag bewusst.',
    synonyms: [
      'aufgewacht',
      'aufgestanden',
      'woke up',
      'wake up',
      'day start'
    ]
  },
  {
    value: 'sleep',
    label: 'Schlafen',
    subtitle: 'Tagessende',
    icon: 'mdi-weather-night',
    description: 'Schließe den Tag ab.',
    synonyms: [
      'Tagesende',
      'day end',
      'schlafen',
      'Gute Nacht',
      'Schlaf gut'
    ]
  },
  {
    value: 'task',
    label: 'Task',
    subtitle: 'Heutiger Fokus',
    icon: 'mdi-checkbox-marked-circle-auto-outline',
    description: 'Aufgaben und nächste Schritte vorschlagen.',
    synonyms: [
      'Aufgabe',
      'Aufgaben',
      'todo',
      'to do',
      'quest',
      'questline'
    ]
  },
  {
    value: 'walk',
    label: 'Walk',
    subtitle: 'Gehen tracken',
    icon: 'mdi-walk',
    description: 'Gehen tracken – mit Dauer oder Distanz, z. B. „walk 30 min“.',
    synonyms: [
      'gelaufen',
      'war laufen',
      'spazieren',
      'spaziert',
      'spaziergang',
      'draußen',
      'draussen',
      'walked',
      'walking'
    ]
  },
  {
    value: 'workout',
    label: 'Workout',
    subtitle: 'Training starten',
    icon: 'mdi-dumbbell',
    description: 'Workout Builder oder Skilltree öffnen.',
    synonyms: [
      'Training',
      'trainieren',
      'work out',
      'sport',
      'Bewegung',
      'gym'
    ]
  },
  {
    value: 'food',
    label: 'Food',
    subtitle: 'Mahlzeit eintragen',
    icon: 'mdi-food-apple',
    description: 'Ernährungstracker öffnen.',
    synonyms: [
      'Essen',
      'Ernährung',
      'nutrition',
      'meal',
      'Mahlzeit',
      'food tracker'
    ]
  },
  {
    value: 'skills',
    label: 'Skills',
    subtitle: 'Fähigkeiten',
    icon: 'mdi-sitemap-outline',
    description: 'Skilltree öffnen.',
    synonyms: [
      'Skilltree',
      'Skill Tree',
      'Fähigkeiten',
      'skills',
      'skill tree 3 page'
    ]
  },
  {
    value: 'social',
    label: 'Social',
    subtitle: 'Profil & Freunde',
    icon: 'mdi-account-group-outline',
    description: 'Profil, Freunde und Challenges öffnen.',
    synonyms: [
      'social',
      'community',
      'freunde',
      'friends',
      'profil',
      'profile',
      'challenges'
    ]
  },
  {
    value: 'music',
    label: 'Musik',
    subtitle: 'Player & Bibliothek',
    icon: 'mdi-playlist-music',
    description: 'Musik-Player und Bibliothek öffnen.',
    synonyms: [
      'music',
      'musik',
      'mucke',
      'mukke',
      'player',
      'musikplayer',
      'playlist',
      'playlists',
      'songs',
      'song',
      'lieder',
      'lied',
      'tracks',
      'track',
      'tunes',
      'sound',
      'sounds',
      'soundtrack',
      'audio',
      'radio',
      'album',
      'alben',
      'mp3'
    ]
  },
  {
    value: 'video',
    label: 'Videos',
    subtitle: 'Video Library',
    icon: 'mdi-bookshelf',
    description: 'Video Library öffnen.',
    synonyms: [
      'video',
      'videos',
      'vid',
      'vids',
      'clip',
      'clips',
      'film',
      'filme',
      'movie',
      'movies',
      'youtube',
      'tutorial',
      'tutorials',
      'videothek',
      'videobibliothek',
      'video bibliothek',
      'video library',
      'videos ansehen',
      'trainingsvideos',
      'workoutvideos',
      'workout videos'
    ]
  },
  {
    value: 'help',
    label: 'Hilfe',
    subtitle: 'Befehle & Tipps',
    icon: 'mdi-help-circle-outline',
    description: 'Zeigt, was die Storyline schon kann.',
    synonyms: [
      'help',
      'hilfe',
      'was kann ich',
      'unterstützung'
    ]
  }
]

export function normalizeStorylineText(value) {
  return String(value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

/**
 * Liefert alle Suchbegriffe eines Intents (Wert, Label, Synonyme).
 */
export function storylineIntentTerms(intent) {
  return [
    intent.value,
    intent.label,
    ...(intent.synonyms ?? [])
  ].map(normalizeStorylineText)
}

/**
 * Filtert die Vorschläge für das Eingabefeld. Leere Eingabe zeigt alles.
 */
export function filterStorylineIntents(query) {
  const needle = normalizeStorylineText(query)

  if (!needle) {
    return STORYLINE_INTENTS
  }

  return STORYLINE_INTENTS.filter(intent =>
    storylineIntentTerms(intent).some(term =>
      term.includes(needle) || needle.includes(term)
    )
  )
}

/**
 * Nur exakte Treffer (Wert, Label oder Synonym). Wird für das Absenden
 * genutzt, damit keine freien Fantasietexte in den Verlauf wandern.
 */
export function resolveStorylineIntentExact(value) {
  const needle = normalizeStorylineText(value)

  if (!needle) {
    return null
  }

  return STORYLINE_INTENTS.find(intent =>
    storylineIntentTerms(intent).some(term => term === needle)
  ) ?? null
}

/**
 * Ordnet eine freie Eingabe einem Intent zu. Exakte Treffer gewinnen vor
 * Teilstring-Treffern (für Suche/Vorschläge).
 */
export function resolveStorylineIntent(value) {
  const exact = resolveStorylineIntentExact(value)

  if (exact) {
    return exact
  }

  const needle = normalizeStorylineText(value)

  if (!needle) {
    return null
  }

  return STORYLINE_INTENTS.find(intent =>
    storylineIntentTerms(intent).some(term =>
      term.includes(needle) || needle.includes(term)
    )
  ) ?? null
}
