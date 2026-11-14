/**
 * -------------------------------------------------------------------------
 * Questline Triggers
 *
 * Zentrale Liste der Auslöser für Session-Questlines. Die `value`-Strings
 * sind stabile Datenwerte und dürfen NICHT umbenannt werden – nur Labels
 * und Beschreibungen werden angepasst. Gespeichert wird immer `value`.
 *
 * Die Questline-Ausführung selbst ist noch nicht implementiert (Demo);
 * diese Liste beschreibt nur, WANN eine Questline später feuern soll.
 * -------------------------------------------------------------------------
 */

export const QUESTLINE_TRIGGERS = [
  {
    value: 'app-open',
    label: 'App öffnen (erster Aufruf)',
    description: 'Löst aus, wenn der Nutzer die App öffnet – also beim ersten Aufruf nach dem Start.',
    icon: 'mdi-login-variant'
  },
  {
    value: 'app-return',
    label: 'Zur App zurückkehren',
    description: 'Löst jedes Mal aus, wenn der Nutzer zur App zurückkehrt – auch nach einem Tab- oder App-Wechsel.',
    icon: 'mdi-backup-restore'
  },
  {
    value: 'session-start',
    label: 'Neue Session starten',
    description: 'Löst einmal pro Kalendertag aus – z. B. beim ersten App-Start des Tages (Phase 1).',
    icon: 'mdi-play-circle-outline'
  },
  {
    value: 'manual',
    label: 'Nur manuell',
    description: 'Die Questline startet nicht automatisch, sondern nur auf Knopfdruck.',
    icon: 'mdi-gesture-tap-button'
  }
]

export const DEFAULT_QUESTLINE_TRIGGER = 'app-open'

/**
 * Liefert den Trigger-Eintrag zu einem gespeicherten Wert. Unbekannte oder
 * fehlende Werte werden auf den Default abgebildet, damit alte/importierte
 * Daten ohne Migration nutzbar bleiben.
 */
export function resolveQuestlineTrigger(value) {
  return QUESTLINE_TRIGGERS.find(trigger => trigger.value === value)
    ?? QUESTLINE_TRIGGERS.find(trigger => trigger.value === DEFAULT_QUESTLINE_TRIGGER)
}
