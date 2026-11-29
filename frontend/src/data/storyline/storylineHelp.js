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
  '<li><strong>Skills</strong> (skill/skills) – Skill-Liste ohne Fokus; <strong>Skilltree</strong> (skilltree/skilltrees) – Baum-Ansicht.</li>',
  '<li><strong>Walk</strong> (walk) – Gehen tracken, z. B. „walk 30 min“ oder „2 km“.</li>',
  '<li><strong>Autofahren</strong> (driving) · <strong>Zug</strong> (train) – Fahrt tracken, z. B. „driving 45 min“ (low impact, halbe XP).</li>',
  '<li><strong>Musik</strong> (music) – Bibliothek und Player.</li>',
  '<li><strong>Videos</strong> (video) – Video Library.</li>',
  '<li><strong>Journal</strong> (journal) – Tagebuch öffnen.</li>',
  '<li><strong>Focus</strong> (focus) · <strong>Release</strong> (release) · <strong>Awareness</strong> (awareness) – die drei Fokus-Seiten.</li>',
  '<li><strong>Questlines</strong> (questline) · <strong>Profil</strong> (profile) · <strong>Freunde</strong> (friends) · <strong>Challenges</strong> (challenges) · <strong>Wissen</strong> (knowledge) · <strong>Share-Links</strong> (shares) · <strong>World Peace Map</strong> (wpm) · <strong>Home</strong> (home) · <strong>Über uns</strong> (introduction) – Seiten öffnen.</li>',
  '<li><strong>Schlaf/Wach mit Uhrzeit:</strong> <code>sleep 22:30</code>, <code>wake: 07:15</code>, <code>wake 07:15 gestern</code>, <code>sleep in 30 min</code> – bucht direkt im Sleep-Modul.</li>',
  '<li><strong>Sub-Befehle</strong> (Groß/klein egal): <code>skilltree: strength</code> (auch <code>skilltrees:</code>) öffnet den Tree, <code>skilltree: 3 tab view</code> die Drei-Tab-Ansicht, <code>skill: push-ups</code> (auch <code>skills:</code>) den Skill im Fokus, <code>workout: push day</code> das Template im Builder.</li>',
  '<li><strong>Tags als Filter:</strong> <code>movement</code>, <code>tasks</code>, <code>release</code>, <code>food</code>, <code>day</code>, <code>social</code> – das erste Wort filtert die Vorschläge; der Befehl dahinter wird ausgeführt (z. B. <code>movement walk 30 min</code>).</li>',
  '<li><strong>Werte</strong> (values) – Stufe 1: alle XP-/Mastery-Formeln & Raten; einzeln mit <code>value: xp</code>, <code>value: mastery</code> usw. Systeme (Stufe 2): <code>value: systems</code>, <code>value: sleep</code>, <code>value: level</code>.</li>',
  '<li><strong>Statistik</strong> (stats) – Auswertung öffnen.</li>',
  '<li><strong>Einstellungen</strong> (settings) – Header-Menü öffnen.</li>',
  '<li><strong>Offline-Dateien</strong> (offline) – Dateien-Dialog öffnen.</li>',
  '<li><strong>Hilfe</strong> (help) – Diese Übersicht.</li>',
  '</ul>',
  '<p>Die Schnellstart-Buttons lösen dieselben Befehle aus.</p>'
].join('')
