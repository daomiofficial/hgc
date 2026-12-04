/**
 * Formatierte Hilfe für Storyline und Hilfe-Dialog.
 *
 * Eine Quelle für Chat-Befehl und Hilfe-Menü. Die Befehle sind nach
 * denselben Kategorien gruppiert wie `COMMAND_TIER_DEFS` in der Storyline.
 */

export const STORYLINE_HELP_HTML = [
  '<p><strong>Hilfe</strong></p>',
  '<p>Schreibe einen Befehl oder nutze die Schnellstart-Buttons. Die Befehle sind gruppiert:</p>',

  '<p><strong>Zeitlich</strong></p>',
  '<ul>',
  '<li><strong>Tagesanfang</strong> (wake) – Aufwach-Routine und Start in den Tag.</li>',
  '<li><strong>Sleep</strong> (sleep) – Tagesabschluss und Reflexion.</li>',
  '<li><strong>Schlaf/Wach mit Uhrzeit:</strong> <code>sleep 22:30</code>, <code>wake: 07:15</code>, <code>wake 07:15 gestern</code>, <code>sleep in 30 min</code> – bucht direkt im Sleep-Modul.</li>',
  '</ul>',

  '<p><strong>Tagesstruktur</strong></p>',
  '<ul>',
  '<li><strong>Task</strong> (task) – Aufgaben, Todos und nächste Schritte.</li>',
  '<li><strong>Workout</strong> (workout) – Workout Builder, Vorschläge und Skilltree.</li>',
  '<li><strong>Food</strong> (food) – Ernährungstracker und Tagesübersicht.</li>',
  '</ul>',

  '<p><strong>Bewegung</strong></p>',
  '<ul>',
  '<li><strong>Walk</strong> (walk) – Gehen tracken, z. B. „walk 30 min“ oder „2 km“.</li>',
  '<li><strong>Autofahren</strong> (driving) · <strong>Zug</strong> (train) – Fahrt tracken, z. B. „driving 45 min“ (low impact, halbe XP).</li>',
  '<li><strong>Kommentar erlaubt:</strong> <code>walk 20 min am Fluss</code> – alles nach der Einheit wird als Notiz gespeichert.</li>',
  '<li><strong>Tags als Filter:</strong> <code>movement</code>, <code>tasks</code>, <code>release</code>, <code>food</code>, <code>day</code>, <code>social</code> – das erste Wort filtert die Vorschläge.</li>',
  '</ul>',

  '<p><strong>Wissen &amp; Medien</strong></p>',
  '<ul>',
  '<li><strong>Skills</strong> (skill/skills) – Skill-Liste ohne Fokus; <strong>Skilltree</strong> (skilltree/skilltrees) – Baum-Ansicht.</li>',
  '<li><strong>Musik</strong> (music) · <strong>Videos</strong> (video) · <strong>Journal</strong> (journal).</li>',
  '<li><strong>Wissen</strong> (knowledge) – Knowledge-Seite.</li>',
  '<li><strong>Sub-Befehle:</strong> <code>skilltree: strength</code>, <code>skilltree: 3 tab view</code>, <code>skill: push-ups</code>, <code>workout: push day</code>.</li>',
  '</ul>',

  '<p><strong>Social</strong></p>',
  '<ul>',
  '<li><strong>Profil</strong> (profile) · <strong>Freunde</strong> (friends) · <strong>Challenges</strong> (challenges).</li>',
  '</ul>',

  '<p><strong>Auswertung &amp; Fokus</strong></p>',
  '<ul>',
  '<li><strong>Focus</strong> (focus) · <strong>Release</strong> (release) · <strong>Awareness</strong> (awareness) – die drei Fokus-Seiten.</li>',
  '<li><strong>Werte</strong> (values) – XP-/Mastery-Formeln; einzeln mit <code>value: xp</code>, <code>value: mastery</code>, <code>value: level</code>.</li>',
  '<li><strong>Statistik</strong> (stats) – Auswertung öffnen.</li>',
  '</ul>',

  '<p><strong>System</strong></p>',
  '<ul>',
  '<li><strong>Questlines</strong> (questline) · <strong>Share-Links</strong> (shares) · <strong>World Peace Map</strong> (wpm) · <strong>Home</strong> (home) · <strong>Über uns</strong> (introduction).</li>',
  '<li><strong>Einstellungen</strong> (settings) · <strong>Offline-Dateien</strong> (offline) · <strong>Hilfe</strong> (help).</li>',
  '</ul>',

  '<p>Die Schnellstart-Buttons lösen dieselben Befehle aus.</p>'
].join('')
