/**
 * -------------------------------------------------------------------------
 * Questline-Antwortmöglichkeiten (Trigger)
 *
 * Diese Liste füllt das Trigger-Select im Editor der Antwortmöglichkeiten.
 * Die `value`-Strings sind stabile Datenwerte; Labels, Icons und
 * Beschreibungen dürfen sich ändern.
 *
 * Aktionen:
 * - next:        nächster Text
 * - close:       Questline schließen
 * - open-route:  App-Seite im selben Tab öffnen (`target` = Route)
 * - open-url:    externe URL in neuem Tab öffnen (`target` = URL)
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
  }
]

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
