/**
 * -------------------------------------------------------------------------
 * Questline-Antwortmöglichkeiten (Trigger)
 *
 * Diese Liste füllt das Trigger-Select im Editor der Antwortmöglichkeiten.
 * Die `value`-Strings sind stabile Datenwerte; Labels, Icons und
 * Beschreibungen dürfen sich ändern.
 *
 * Aktionen:
 * - next:            nächster Text (folgt zuerst einem eigenen Unterdialog)
 * - stay:            aktuellen Dialog stehen lassen
 * - close:           Questline schließen
 * - open-route:      App-Seite im selben Tab öffnen (`target` = Route)
 * - open-url:        externe URL in neuem Tab öffnen (`target` = URL)
 * - open-skilltree:  Skilltree öffnen (`target` = Tree-ID)
 * - suggest-skills:  Skill-Vorschläge (`target` = focus|recent)
 * - suggest-workouts: Workout-Vorschläge (`target` = period|recent)
 * - open-rlg-module: RLG-Modul als Dialog öffnen (`target` = Modultyp)
 * - track-sleep:     Sleep-Eintrag direkt erfassen (`target` = wake|sleep)
 *
 * Vorschlags-Trigger erzeugen temporäre Antwort-Buttons; sie navigieren
 * nicht selbst und werden nicht persistiert.
 *
 * Alte, spezifische Trigger (`open-rlg`, `open-workout`, …) werden auf
 * `open-route` mit passender Route abgebildet.
 * -------------------------------------------------------------------------
 */

export const DEFAULT_QUESTLINE_RESPONSE_TRIGGER = 'next'

export const QUESTLINE_RESPONSE_TRIGGERS = [
  {
    value: 'next',
    label: 'Nächster Schritt',
    icon: 'mdi-arrow-right',
    description: 'Blättert zum nächsten Text der Questline.'
  },
  {
    value: 'stay',
    label: 'Hier bleiben',
    icon: 'mdi-pause-circle-outline',
    description: 'Lässt den aktuellen Dialog stehen, ohne etwas zu öffnen.'
  },
  {
    value: 'close',
    label: 'Questline schließen',
    icon: 'mdi-close',
    description: 'Beendet die Questline.'
  },
  {
    value: 'open-route',
    label: 'Öffne Seite X',
    icon: 'mdi-open-in-app',
    description: 'Öffnet eine App-Seite im selben Tab.'
  },
  {
    value: 'open-url',
    label: 'URL',
    icon: 'mdi-open-in-new',
    description: 'Öffnet eine externe URL in einem neuen Tab.'
  },
  {
    value: 'open-skilltree',
    label: 'Öffne Skilltree X',
    icon: 'mdi-file-tree',
    description: 'Öffnet einen bestimmten Skilltree im selben Tab.'
  },
  {
    value: 'suggest-skills',
    label: 'Skill-Vorschläge',
    icon: 'mdi-lightbulb-on-outline',
    description: 'Erzeugt Vorschläge aus Fokus oder letzter Nutzung.'
  },
  {
    value: 'suggest-workouts',
    label: 'Workout-Vorschläge',
    icon: 'mdi-dumbbell',
    description: 'Erzeugt Template-Vorschläge nach Periode oder letzter Nutzung.'
  },
  {
    value: 'open-rlg-module',
    label: 'RLG-Modul öffnen',
    icon: 'mdi-view-dashboard-outline',
    description: 'Öffnet ein RLG-Modul (z. B. Sleep) in einem Dialog.'
  },
  {
    value: 'open-questline',
    label: 'Questline starten',
    icon: 'mdi-book-play-outline',
    description: 'Beendet die aktuelle Questline und startet eine andere.'
  },
  {
    value: 'track-sleep',
    label: 'Schlaf erfassen',
    icon: 'mdi-power-sleep',
    description: 'Erfasst Aufwachen oder Schlafen direkt im Sleep-Modul.'
  }
]

/**
 * Ziele für `track-sleep`. Der Wert landet direkt als `kind` im Sleep-Store.
 */
export const SLEEP_TRACK_TARGETS = [
  {
    value: 'wake',
    label: 'Aufwachen',
    description: 'Legt einen Wake-Eintrag an (nur möglich, wenn du schläfst).'
  },
  {
    value: 'sleep',
    label: 'Schlafen',
    description: 'Legt einen Sleep-Eintrag an (nur möglich, wenn du wach bist).'
  }
]

export function normalizeSleepTrackTarget(value) {
  return SLEEP_TRACK_TARGETS.some(target => target.value === value)
    ? value
    : 'sleep'
}

// Frühere, fest verdrahtete Ziele → generische Route.
// `open-skilltree` fehlt hier absichtlich: Der Wert ist seit 21.11.2026 ein
// echter Trigger mit Tree-ID als Ziel. Ganz alte Daten ohne `target` werden
// im Store weiterhin auf `open-route` + `/skill-tree` abgebildet.
export const LEGACY_RESPONSE_TRIGGER_TARGETS = {
  'open-rlg': '/rlg',
  'open-workout': '/builder',
  'open-nutrition': '/nutrition'
}

const LEGACY_RESPONSE_TRIGGERS = {
  'open-rlg': 'open-route',
  'open-workout': 'open-route',
  'open-nutrition': 'open-route'
}

export function normalizeQuestlineResponseTrigger(value) {
  const normalized = LEGACY_RESPONSE_TRIGGERS[value] ?? value

  return QUESTLINE_RESPONSE_TRIGGERS.some(
    trigger => trigger.value === normalized
  )
    ? normalized
    : DEFAULT_QUESTLINE_RESPONSE_TRIGGER
}

export function resolveQuestlineResponseTrigger(value) {
  return QUESTLINE_RESPONSE_TRIGGERS.find(
    trigger => trigger.value === value
  ) ?? QUESTLINE_RESPONSE_TRIGGERS[0]
}
