/**
 * -------------------------------------------------------------------------
 * Storage Keys
 *
 * Beschreibung:
 * Zentrale Liste aller HGC Storage-Keys. Quelle der Wahrheit für
 * storageService, Backup, Admin-Reset und (später) Sync.
 *
 * WICHTIG:
 * Die Key-Strings DÜRFEN NICHT geändert werden. Ein umbenannter Key
 * bedeutet, dass bestehende Nutzerdaten im Browser nicht mehr gefunden
 * werden – die Daten wären da, aber für die App unsichtbar.
 *
 * Wird verwendet von:
 * - storageService (Laden/Speichern)
 * - Backup & Admin-Reset (Export, Import, Löschungen)
 * - Sync (V0.4/V0.5, aktiv)
 * -------------------------------------------------------------------------
 */

export const STORAGE_KEYS = {
  config: 'hgc-config',
  // User-eigene Sprachtexte (pro Konto synchronisiert, Fullbackup).
  languageTexts: 'hgc-language-texts',
  // Wiederverwendbare Icon-Bibliothek: Favoriten + zuletzt genutzt (Sync).
  iconLibrary: 'hgc-icons',
  rlgPage: 'rlg.page',
  // Zusatzseiten der RLG-Seite (links/rechts). Absichtlich ein eigener Key:
  // `rlg.page` bleibt das unveränderte Array der Hauptseite (Bestand + Sync).
  rlgPages: 'rlg.pages',
  // Dailies-/Heute-Seite (`/dailies`): eigenes Modul-Layout, getrennt von
  // `rlg.page`/`rlg.pages`. Module in derselben Eintragsform `{id,type,data}`.
  dailiesPage: 'hgc-dailies-page',
  rlgSettings: 'rlg.settings',
  questStatistics: 'hgc-quest-statistics',
  skilltrees: 'hgc-skilltrees',
  skilltreeSettings: 'hgc-skilltree-settings',
  videoLibrary: 'hgc-video-library',
  fileLinks: 'hgc-file-links',
  workouts: 'hgc-workouts',
  workoutBuilder: 'hgc-workout-builder',
  workoutStatistics: 'hgc-workout-statistics',
  nutrition: 'hgc-nutrition',
  challenges: 'hgc-challenges',
  statisticsUi: 'hgc-statistics-ui',
  statisticsGoals: 'hgc-statistics-goals',
  // V0.8: persönliche Quellen des Nutzers (Quellen-Tool)
  sources: 'hgc-sources',
  // Musikbibliothek: nur Pfade/Metadaten, die Audiodateien bleiben im
  // per File System Access verbundenen Ordner.
  music: 'hgc-music',
  // Charakter-Profil (Demo 0.1): Profilkopf, Werte, Anzeigefelder.
  characterProfile: 'hgc-character-profile',
  // Session-Questlines (Demo): Questlines mit Trigger und Text-Blöcken.
  questlines: 'hgc-questlines',
  // Storyline (Demo): narrativer Verlauf; vorerst lokal, nicht im Sync.
  storyline: 'hgc-storyline',
  // Ereignis-Ledger (Phase 0): append-only Liste aller fachlichen Buchungen.
  // Vorerst lokal-only; Sync/Backup-Anbindung folgt bewusst später.
  events: 'hgc-events',
  // V0.5: gerätespezifische Sync-Einstellungen (Backup-Wahl)
  syncSettings: 'hgc-sync-settings',
  // Share Phase 1: lokal erstellte Gast-Links inkl. Manage-Token.
  // Eingeloggte Links liegen serverseitig; diese Liste ist bewusst
  // gerätebezogen und wird nicht synchronisiert.
  shareLinks: 'hgc-share-links',
  // Sleep-Tracker (RLG-Modul): Schlaf-/Wach-Ereignisse. Eigener Store,
  // damit die Historie das Löschen des Moduls überlebt und einzeln
  // synchronisiert werden kann.
  sleep: 'hgc-sleep',
  // Aktivitäts-Log (Phase 1): freie Aktivitäten wie Gehen/Wandern ohne
  // Video-/Skill-Bindung. Dauer + Distanz mit Herkunfts-Flags
  // (`measured`/`estimated`). Chat-Mapping folgt in Phase 2.
  activities: 'hgc-activities',
  // Journal (Phase 1): ein Markdown-Text pro Kalendertag.
  journal: 'hgc-journal',
  // Fokus-Tripel: editierbare Inhaltstexte (Awareness/Focus/Release).
  // Standardtexte liegen in `data/focus/focusTripletTemplates.js`.
  focusTriplet: 'hgc-focus-triplet',
  // Buff-Runtime (Phase B): aktive Buffs + Heal-Tagesguard; gerätelokal,
  // kein Sync/Backup. Eigener Key für Reload-Persistenz.
  buffRuntime: 'hgc-buff-runtime'
}
