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
  {value: 'ticker', label: 'Ticker', icon: 'mdi-numeric-positive-1'}
]

export function resolveRlgModuleType(value) {
  return RLG_MODULE_TYPE_OPTIONS.find(option => option.value === value)
    ?? RLG_MODULE_TYPE_OPTIONS[0]
}
