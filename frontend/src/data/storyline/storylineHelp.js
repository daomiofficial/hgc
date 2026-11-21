/**
 * Formatierte Hilfe für Storyline und Hilfe-Questline.
 *
 * Wird sowohl als Intent-Antwort (Eingabefeld) als auch als Seed-Inhalt
 * der Hilfe-Questline genutzt, damit beide dieselbe Quelle haben.
 */

export const STORYLINE_HELP_HTML = [
  '<p><strong>Hilfe</strong></p>',
  '<p>Schreibe einen Befehl oder nutze die Schnellstart-Buttons:</p>',
  '<ul>',
  '<li><strong>Tagesanfang</strong> (wake) – Aufwach-Routine und Start in den Tag.</li>',
  '<li><strong>Sleep</strong> (sleep) – Tagesabschluss und Reflexion.</li>',
  '<li><strong>Task</strong> (task) – Aufgaben, Todos und nächste Schritte.</li>',
  '<li><strong>Workout</strong> (workout) – Workout Builder, Vorschläge und Skilltree.</li>',
  '<li><strong>Food</strong> (food) – Ernährungstracker und Tagesübersicht.</li>',
  '<li><strong>Skills</strong> (skills) – Skilltrees und Fokus.</li>',
  '<li><strong>Hilfe</strong> (help) – Diese Übersicht.</li>',
  '</ul>',
  '<p>Die Schnellstart-Buttons lösen dieselben Befehle aus.</p>'
].join('')
