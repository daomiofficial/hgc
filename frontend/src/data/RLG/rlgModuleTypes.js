/**
 * Unterstützte RLG-Modultypen für den Modul-Dialog.
 *
 * Die Werte entsprechen `ModuleSelector.vue`; Labels dürfen sich ändern,
 * die Werte nicht. `sleep` ist der Default für neue Antworten.
 */

export const DEFAULT_RLG_MODULE_TYPE = 'sleep'

export const RLG_MODULE_TYPE_OPTIONS = [
  {value: 'sleep', label: 'Sleep-Tracker', icon: 'mdi-weather-night'},
  {value: 'quests', label: 'Quests', icon: 'mdi-format-list-checkbox'},
  {value: 'dailies', label: 'Dailies', icon: 'mdi-table-row'},
  {value: 'timer', label: 'Timer', icon: 'mdi-timer-alert-outline'},
  {value: 'note', label: 'Notiz', icon: 'mdi-note-plus-outline'},
  {value: 'bar', label: 'Bar', icon: 'mdi-hexagon-slice-2'},
  {value: 'vitals', label: 'Status-Bars', icon: 'mdi-chart-bar'},
  {value: 'ticker', label: 'Ticker', icon: 'mdi-numeric-positive-1'}
]

/**
 * Modultypen, die ohne gespeicherte RLG-Instanz vollständig funktionieren
 * (eigene Datenquelle, eigene Defaults). Der Modul-Dialog darf sie deshalb
 * immer rendern – auch wenn auf keiner RLG-Seite ein solches Modul liegt.
 */
export const SELF_CONTAINED_MODULE_TYPES = ['sleep']

export function resolveRlgModuleType(value) {
  return RLG_MODULE_TYPE_OPTIONS.find(option => option.value === value)
    ?? RLG_MODULE_TYPE_OPTIONS[0]
}
