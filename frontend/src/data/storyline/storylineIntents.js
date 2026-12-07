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
      'aufstehen',
      'wach',
      'woke up',
      'wake up',
      'day start',
      'morgen',
      'guten morgen',
      'guten morgen!',
      'good morning',
      'sonnenaufgang',
      'sunrise',
      'morgens',
      'raus aus den federn',
      'aufraffen',
      'frühaufsteher',
      'rise and shine',
      'wakey wakey'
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
      'schlaf',
      'einschlafen',
      'ins bett',
      'müde',
      'Gute Nacht',
      'Schlaf gut',
      'nacht',
      'gute nacht',
      'good night',
      'sonnenuntergang',
      'sunset',
      'abends',
      'pennen',
      'ratzen',
      'schlummern',
      'schlafen gehen',
      'ab ins bett',
      'hit the sack',
      'hit the hay',
      'snooze',
      'nap'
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
      'todos',
      'to do',
      'todo liste',
      'aufgabenliste',
      'erledigen',
      'task',
      'tasks',
      'abarbeitern',
      'abhaken',
      'to-dos'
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
      'walking',
      'bummeln',
      'flanieren',
      'schlendern',
      'düsen',
      'stroll',
      'wander',
      'take a walk'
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
      'gym',
      'fitness',
      'krafttraining',
      'workouts',
      'pumpen',
      'bolzen',
      'ackern',
      'stählen',
      'sweat',
      'hit the gym',
      'get moving'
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
      'food tracker',
      'eat',
      'ate',
      'eating',
      'gegessen',
      'esse',
      'aß',
      'frühstück',
      'fruehstueck',
      'lunch',
      'dinner',
      'snack',
      'trinken',
      'getrunken',
      'mampfen',
      'futtern',
      'schmausen',
      'reinhauen',
      'speisen',
      'vespern',
      'chow',
      'grub',
      'munch',
      'nibble',
      'grab a bite'
    ]
  },
  {
    value: 'skills',
    label: 'Skills',
    subtitle: 'Fähigkeiten',
    icon: 'mdi-sitemap-outline',
    description: 'Skill-Liste öffnen (auch skill).',
    synonyms: [
      'skills',
      'Fähigkeiten',
      'talente',
      'skills page',
      'skill liste'
    ]
  },
  {
    value: 'skilltree',
    label: 'Skilltree',
    subtitle: 'Baum-Ansicht',
    icon: 'mdi-file-tree',
    description: 'Skilltree öffnen (auch skilltrees).',
    synonyms: [
      'skilltrees',
      'skill tree',
      'skill trees',
      'skillbaum',
      'skillbäume'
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
      'sozial',
      'community',
      'kontakte',
      'challenges',
      'leute',
      'crew',
      'buddies'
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
      'mp3',
      'beschallen',
      'dudeln',
      'aufdrehen',
      'jam',
      'tune in',
      'blast'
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
      'workout videos',
      'glotzen',
      'reinschauen',
      'anschauen',
      'binge',
      'watch'
    ]
  },
  {
    value: 'journal',
    label: 'Journal',
    subtitle: 'Tagebuch',
    icon: 'mdi-notebook-outline',
    description: 'Journal (Tagebuch) öffnen.',
    synonyms: [
      'tagebuch',
      'diary',
      'journaling',
      'eintrag',
      'notizen'
    ]
  },
  {
    value: 'stats',
    label: 'Statistik',
    subtitle: 'Auswertung',
    icon: 'mdi-chart-box-outline',
    description: 'Statistik-Seite öffnen.',
    synonyms: [
      'stats',
      'statistics',
      'statistik',
      'auswertung',
      'fortschritt'
    ]
  },
  {
    value: 'values',
    label: 'Werte',
    subtitle: 'Punkte-Regeln',
    icon: 'mdi-tune-variant',
    description: 'Alle XP- und Mastery-Regeln anzeigen.',
    synonyms: [
      'value',
      'wert',
      'werte',
      'regeln',
      'punkte',
      'xp regeln',
      'rate',
      'raten',
      'xp',
      'mastery',
      'level up'
    ]
  },
  {
    value: 'settings',
    label: 'Einstellungen',
    subtitle: 'Setup',
    icon: 'mdi-cog-outline',
    description: 'Einstellungen (Header-Menü) öffnen.',
    synonyms: [
      'settings',
      'einstellungen',
      'optionen',
      'preferences',
      'setup'
    ]
  },
  {
    value: 'focus',
    label: 'Focus',
    subtitle: 'Fokus-Modus',
    icon: 'mdi-focus-field',
    description: 'Focus-Seite (Fokus-Skilltree) öffnen.',
    synonyms: [
      'fokus',
      'focus mode',
      'konzentration'
    ]
  },
  {
    value: 'release',
    label: 'Release',
    subtitle: 'Loslassen',
    icon: 'mdi-leaf',
    description: 'Release-Seite öffnen.',
    synonyms: [
      'loslassen',
      'entspannen',
      'release mode',
      'let go'
    ]
  },
  {
    value: 'awareness',
    label: 'Awareness',
    subtitle: 'Achtsamkeit',
    icon: 'mdi-meditation',
    description: 'Awareness-Seite öffnen.',
    synonyms: [
      'achtsamkeit',
      'open awareness',
      'bewusstsein',
      'meditation'
    ]
  },
  {
    value: 'questline',
    label: 'Questlines',
    subtitle: 'Story-Editor',
    icon: 'mdi-script-text-outline',
    description: 'Questlines-Seite öffnen.',
    synonyms: [
      'questlines',
      'storyline editor',
      'ablauf'
    ]
  },
  {
    value: 'profile',
    label: 'Profil',
    subtitle: 'Charakter',
    icon: 'mdi-account-circle-outline',
    description: 'Charakter-Profil öffnen.',
    synonyms: [
      'profil',
      'profile',
      'charakter',
      'account'
    ]
  },
  {
    value: 'offline',
    label: 'Offline-Dateien',
    subtitle: 'Dateien',
    icon: 'mdi-folder-download-outline',
    description: 'Offline-Dateien-Dialog öffnen.',
    synonyms: [
      'offline-files',
      'offline files',
      'dateien',
      'files'
    ]
  },
  {
    value: 'friends',
    label: 'Freunde',
    subtitle: 'Social',
    icon: 'mdi-account-multiple-outline',
    description: 'Freunde öffnen (Social-Seite).',
    synonyms: [
      'freunde',
      'friends',
      'friend',
      'kontakte'
    ]
  },
  {
    value: 'challenges',
    label: 'Challenges',
    subtitle: 'Herausforderungen',
    icon: 'mdi-sword-cross',
    description: 'Challenges-Seite öffnen.',
    synonyms: [
      'challenge',
      'herausforderung',
      'herausforderungen',
      'duelle',
      'duel'
    ]
  },
  {
    value: 'knowledge',
    label: 'Wissen',
    subtitle: 'Knowledge',
    icon: 'mdi-book-open-variant',
    description: 'Wissensbibliothek öffnen.',
    synonyms: [
      'knowledge',
      'wissen',
      'wissensbibliothek',
      'guides',
      'artikel'
    ]
  },
  {
    value: 'shares',
    label: 'Share-Links',
    subtitle: 'Freigaben',
    icon: 'mdi-share-variant-outline',
    description: 'Share-Links-Seite öffnen.',
    synonyms: [
      'shares',
      'share links',
      'share-links',
      'freigaben',
      'freigabe'
    ]
  },
  {
    value: 'wpm',
    label: 'World Peace Map',
    subtitle: 'Weltkarte',
    icon: 'mdi-earth',
    description: 'World Peace Map öffnen.',
    synonyms: [
      'world peace map',
      'world peace',
      'weltfrieden',
      'weltkarte',
      'wpm'
    ]
  },
  {
    value: 'home',
    label: 'Home',
    subtitle: 'Startseite',
    icon: 'mdi-home-outline',
    description: 'Startseite öffnen.',
    synonyms: [
      'home',
      'start',
      'startseite',
      'dashboard',
      'zuhause'
    ]
  },
  {
    value: 'introduction',
    label: 'Über uns',
    subtitle: 'About',
    icon: 'mdi-information-outline',
    description: 'About-/Introduktion-Seite öffnen.',
    synonyms: [
      'introduction',
      'about',
      'über uns',
      'ueber uns',
      'info'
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
      'befehle',
      'commands',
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
