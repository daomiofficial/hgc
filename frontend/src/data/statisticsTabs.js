/**
 * -------------------------------------------------------------------------
 * Statistik-Tabs
 *
 * Gemeinsame Quelle für die Tabs der Statistik-Seite. Die `value`s sind
 * stabile Datenwerte: sie liegen in `hgc-statistics-ui` (`activeTab`) und
 * werden als `?tab=`-Query von Questline-Antworten geöffnet.
 * -------------------------------------------------------------------------
 */

export const STATISTICS_TABS = [
  {value: 'character', label: 'Charakter'},
  {value: 'workout', label: 'Workout'},
  {value: 'todo', label: 'ToDo'},
  {value: 'nutrition', label: 'Ernährung'},
  // Fünfter Tab rechts von Ernährung: Aktivitäts-Bars (Design-Gerüst).
  {value: 'activities', label: 'Aktivitäten'}
]

export function isStatisticsTab(value) {
  return STATISTICS_TABS.some(tab => tab.value === value)
}

export function resolveStatisticsTabLabel(value) {
  return STATISTICS_TABS.find(tab => tab.value === value)?.label ?? ''
}
