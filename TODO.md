# HGC – TODO

## Important Notes

- Workout Builder needs *instructional dialog*:
- Idea: Build Workout Playlist & Save Workouts (+ use your own videos)
- lock button = lock/unlock playlist
- added videos are saved in cache (deleted when cache deleted)
- "connect folder" - chrome/edge -> uses direct connection
- "connect folder" - brave/safari/ecosia -> uses file upload (needs to be repeated)

INFO:
youtube keys are not relevant yet:
- youtube video loading to videoPlayer needs to youtube keys (unlimited access)
- become relevant with functions like = "load video duration & originalTitle" and "load youtube playlist into library"
notifications (timer module)
- Activate notifications in browser (promp/hint)
- Activate vibrate & banner: settings -> notifications -> browser (brave/chrome) -> thgc.info -> activate vibration & banner
- timer module needs windows permissions: browser->Benachrichtigungen->Banner&Ton&Vibration aktivieren // ->bitte nicht stören automatisch aktivieren->bei verwendung einer app im vollbildmodus deaktivieren sowie im spiel

# Roadmap
> - [ ] Build "Video Library" Page  
>> 06.09.2026
>>  - [X] create initial video library page
>>  - [X] implement simple video player for YouTube
>>  - [X] sort options (Bit/Short/Video, Kategorie, Suchoption)
>>  - [X] updated homepage & drawer
>
>> 07.09.2026
>>  - [X] add "dance" and "qi gong" to "categories"
>>  - [X] create statistics section (per day → set of workouts)
>>  - [X] make statistics draggable (+ lock/unlock)
>>  - [X] create storeWorkoutStatistics.js
>>  - [X] add delete & add text entry to statistics
>>  - [X] add "track" button to videoLibrary entries → adds to statistics
>
>> 14.09.2026
>>  - [X] initialize backend & test API call
>
>> 16.09.2026
>>  - [X] mobile: fullscreen auto rotate
>>  - [X] mobile/UI/UX design update & clean up
>>  - [X] deploy website as PWA for offline capabilities
>>  - [X] fix statistics frontend (cache)
>>  - [X] count ended videos in builder to statistics
>>  - [X] added +/- to statistic entries
>
>> 18.09.2026
>>  - [X] compressed video library seed data titles / descriptions
>
>> 20.09.2026
>>  - [X] initial commit of functional skilltree page with vue flow! :) (using static data)
>>  - [X] Added toolbar too skilltree for switching skilltrees, added reorder, added designs
>
>> 21.09.2026
>>  - [X] Integration of RLG into HGC !!! <3 LET'S GOOOO!
>>  - [X] Fixed layout, css, references, etc. for RLG in HGC
>
>> 23.09.2026
>>  - [X] Dailies Modul auf Datum-Historie Modell mit Navigation umgebaut
>>  - [X] Dailies Modul um "Wochenziel" und Progress Bar erweitert
>>  - [X] arrow keys left and right during video (activate youtube controls)
>>  - [X] updated tracking logic: track video on last 80% of video
>>  - [X] fix main page to / href issue with URLs
>
>> 24.09.2026
>>  - [X] rlg fixed i18n
>>  - [X] video library: local files system access api integrated
>>  - [X] video library: match local files & youtube videos
>>  - [X] video library: implemented local video player as primary source with youtube as fallback
>>  - [X] added dropdown for tools in mainLayout header
>
>> 25.09.2026
>>  - [X] fixed tracking bug on workout builder
>>  - [X] added skilltree detail view/edit to dialog drawer
>>  - [X] added skilltree youtube video integration
>>  - [X] added detail dialog mobile integration
>>  - [X] added skill orb & click activation/deactivation of skill (skill tree logic gameification)
>>  - [X] 6:43 (is this an achievement in cola power & passion or a bit too carefree? eh... progress!!! °°\^^/°°)
>
>> 26.09.2026
>>  - [X] fixed rlg settings saving & background stars for skilltrees
>>  - [X] video player component implemented in video library (cleaned up)
>>  - [X] fullscreen button show/hide logic
>>  - [X] video library type filter multiple option logic
>>  - [X] rlg settings fix
>
>> 27.09.2026 — großer RLG/HGC-System-Tag
>>  - [X] fix: delete button in quests module bubbling
>>  - [X] changed all storeConfig.settings.darkModeActive to $q.dark.isActive
>>  - [X] changed settings button design in RLG
>>  - [X] fix: "new", "save", "duplicate" & "delete" logic & dialogs for workouts list fixed
>>  - [X] fix: added video library filter to workout builder - videos showing again
>>  - [X] feat: implemented videoPlayer component in workoutBuilder (cleaned up)
>>  - [X] reps komplett ausblenden wenn nur 1 rep und ausblenden wie fullscreen bei video über 60 sec
>>  - [X] new page: worldPeaceMap introduced!!! <3
>>  - [X] feat: quests module & bar module overhaul
>
>> 30.09.2026
>>  - [X] added quest statistics tracking to statisticsPage
>>  - [X] extended youtube to local video matching by title & originalTitle raw matching & youtube id matching
>>  - [X] added "previous" & "next" buttons to videoPlayer & fixed controls hide
>
>> 01.10.2026
>>  - [X] fix: description not wrapping on questLog & updated UI
>>  - [X] fix: checkbox & delete button bubbling when drag is enabled on questLog
>>  - [X] feature: added default filter types: shorts & videos
>>  - [X] fix: skilltree - settings overflowing on android
>>  - [X] fix: skilltree - settings saving to localStorage
>>  - [X] fix: skilltree - save last open skilltree
>>  - [X] feature: backgroundStars for all pages (deleted from skilltrees & rlg individually)
>>  - [X] feature: settings menu - added backgroundStars options "off", "background" & "overlay"
>>  - [X] feature: settings menu - added darkMode options "dark", "light" & "system"
>>  - [X] feature: hide header logic implemented! :D!!!
>>  - [X] fix: workout statistics tracking
>>  - [X] added more workout videos to library
>
>>  - [X] Added "day summary" & "week summary" to workout statistics
>>  - [X] Added +- to skilltree mastery
>>  - [X] Refactored stores
>
>>  07.10.2026
>>  - [X] fix: video library & builder not properly showing duration & description
>>  - [X] feature: filter option: duration, ascending/descending
>>  - [X] fix: workout builder - list buttons touch on drag=enabled fixed for android
>>  - [X] fix: quests - speichert umsortieren nicht
>>  - [X] fix: module builder - delete has now verification
>
>>  10.10.2026
>>  - [X] feat: added +-X to CounterPopup component
>>  - [X] feat: put primaryColor setting into globalConfig
>>  - [X] feat: Admin Section angelegt -> reset data & ui aus rlg settings dialog ausgelagert
>>  - [X] feat: VideoPlayer added m for mute, player focus after overlay buttons are clicked
>>  - [X] feat: skilltree added +- 1, 5 & 10
>>  - [X] feat: deleted padding for wrapper on small screens
>
>>  12.10.2026
>>  - [X] feat: videoLibraryFilterToolbar in component ausgelagert
>>  - [X] feat: videoLibrary filters um duration range erweitert
>>  - [X] fix: reworked sorting
>>  - [X] feat: added backup export !!! :OOOO!
>
>>  13.10.2026
>>  - [X] fix: timer running in background
>
>>  14.-17.10.2026
>>  - [X] multiple fixes & changes
>
>>  18.10.2026
>>  - [X] mastered design for skilltrees
>>  - [X] header nodes for skilltrees
>>  - [X] v0.1 music player
>>  - [X] fix: reworked header toolbar for small screens
>>  - [X] reworked left navigation drawer
>>  - [X] v0.1 anatomy tool
>>  - [X] added some fields to worldPeaceMap
>>  - [X] v0.1 brandConnectionsPage
>
>>  19.10.2026
>>  - [X] V0.1 storage layer: storageService (async API), Envelope {schemaVersion, data, sync}, deviceId, Key-Registry
>>  - [X] MigrationService: v0 → v1 (nacktes Alt-JSON → Envelope), Bestandsdaten wandeln beim Laden automatisch um
>>  - [X] alle 10 Stores auf storageService umgestellt (Storage-Keys unverändert)
>>  - [X] fix: onMounted await loadStore (PageBuilder Dummy-Überschreibung u. a. Statistics/Quests/WorkoutBuilder)
>>  - [X] fix: rlgBackupImportService async (importRLGBackup + Rollback weiterhin korrekt)
>>  - [X] fix: AudioPlayer plain-CSS // Kommentare brachen den PWA-Build
>>  - [X] AI-README & README - Migration.md auf V0.1-Stand gebracht
>
>>  20.10.2026
>>  - [X] V0.2 full backup: fullBackupService (Export aller 10 Registry-Keys, 1:1-Import mit automatischer Migration, Pre-Import-Sicherung als Datei)
>>  - [X] Vollbackup-UI in LayoutSettings (Datenverwaltung), RLG-Backup bleibt bestehen
>>  - [X] Admin-Reset über Storage-Registry statt hardcoded Keys (Device-ID bleibt erhalten)
>>  - [X] storageService: remove() + getDeviceId() in Public API
>>  - [X] Handy-Fix: sichtbare Rückfrage nach dem stummen Pre-Import-Download ("Sicherung gestartet")
>>  - [X] V0.3 change tracking: touch() in allen Statistics-Mutations-Actions (lazy updatedAt/updatedBy pro Eintrag, kein Watcher)
>
>>  21.10.2026
>>  - [X] V0.4 Entscheidung: Auth-Plan A (E-Mail + Passwort, gleiche Zugangsdaten auf PC & Handy) statt Anonymous Auth – Anonymous kann die Geräte nicht verbinden
>>  - [X] V0.4 Schritt 1+2: Supabase-Projekt, .env (QCLI_SUPABASE_URL / QCLI_SUPABASE_PUBLISHABLE_KEY) & supabase.js Client existierten bereits
>>  - [X] V0.4 Schritt 3: Supabase Auth "Confirm email" ausschalten (detaillierte Anleitung 21.10.)
>>  - [X] V0.4 Schritt 4: SQL im Supabase SQL-Editor ausführen – hgc_sync_docs + RLS + Push-Funktion (Snippet 21.10.)
>>  - [X] V0.4 Schritt 5 (Code): syncService + "Jetzt synchronisieren"-UI in den Settings, Pilot nur hgc-workout-statistics
>>  - [X] V0.4 Fundament-Ergänzungen: storageService (getSyncInfo + Sync-Patch in save()), fullBackupService (Server-Snapshot als Backup-Datei)
>>  - [X] V0.4 Zwei-Geräte-Test PC ↔ Handy (21.10.2026: Round-Trip PC → Server → Handy → PC, Erst-Sync-Dialog mit -prepul-Sicherung, Konflikt-Verweigerung – alles grün)
>>  - [X] V0.5 Entscheidungen: Basis-Snapshot lastSyncedData + inhaltsbasierter Vergleich, Dreier-Merge mit Zähler-Arithmetik (lokal+server−Basis), Löschen gewinnt, Merge-Bericht statt Log, Backup-Wahl-Einstellung (21.10.2026)
>>  - [X] V0.5 Code: mergeService + syncService (Aktion "merge", Basis in jeder Sync-Speicherung) + LayoutSettings (Merge-Bericht-Dialog, Backup-Wahl, Konflikt nur noch Fallback) – ESLint + Build grün (21.10.2026)
>>  - [ ] V0.5 Zwei-Geräte-Merge-Test PC ↔ Handy (beide ändern → Merge-Bericht → konvergiert; Zähler-Doppelklick = Summe; Löschen gewinnt)

current stack (ca. 1-2h):
- edit video -> needs filepath + get filepath button
- edit video category and type broken- test & fix
- android: add video nur kleiner + button
- android: connect folder & reconnect in 3 dots, stattdessen kleiner Info Button direkt zwischen + und 3 dots wenn folder not connected oder not possible to connect

- workout builder can not use mp3 (music) files
- music section in header (check out daomi page)

next stack:
- video player - up down for volume

bugtracking:
- 20 min    - reset dialog global auslagern und überall verwenden
- 20 min    - architektur: stores machen loadStore + initializeSeedData -> dafür überall aus mounted raus (logik: store ist für laden selbst verantwortlich)

- workout finished dialog! (yay! little sparkly effekt and all) say "3 videos done this workout!" oder so -> track in list tracked videos of this workout (shall reflect what was tracked exactly!) and then show this on the success dialog. (Button -> see statistics oder so)
- offline - local files matching (Automatismus bei Library gut, bei Bilder nicht (Vergleichen), Was wenn Video komplett anders benannt wird? (z.b. von "strong & awake legs" zu "horse stance + wheel turns + down dog"))
- ~~build simple persistence (save all localStorage to supabase & get again - via admin pw in settings top right) v0.1 persistence~~ → erledigt als V0.1 (19.10.2026, localStorage-Layer über storageService); Supabase-Teil = V0.4 mit E-Mail+Passwort (Plan A, keine Admin-PW)
- logik definieren, um neue seed daten in library einzupflegen
- statistics: based on duration → weekly / monthly view (to compare)
- 10 min    - header - too large on old phone

XXX PLAN: videolibrary kann beide listen anzeigen und umschalten, pflegen. Im Skilltree adden wir einen dailog wo nur die skilltree videos angezeigt werden. und dort bauen wir dann eine logik mit ein, die die video für skilltrees lokal connected und auch die skilltrees offline verfügbar macht

PRIO 1:
- Video-Tracking im Workout Builder korrigieren.
  - if video is done on library side of builder, is not tracked -> maybe also track? (extend tracking, so that it needs at least one minute of real playtime to track (if video is not under a minute, i guess or do a percentage watched 20% count up oder so)) otherwise people skipping videos will also track them.
- Android-Header kompakter gestalten.
- Berechtigungsabfrage für lokale Videos rechtzeitig auslösen.
  - hgc: workout builder -> prüfe folder access on video click oder so - jedenfalls muss man erst den library dialog aufmacehn, damit er fragt, das ist zu spät
PRIO 2:
- Tagesziele hervorheben, sobald alle erreicht sind. 
  - alle daily goals reached? = hervorheben, sternchen, goldener Rand beim Tag oder so, irgendwie hervorheben und schön machen ;)
- Weekly Goals ebenfalls hervorheben.
  - dasselbe könnte man für die ganze Woche für weekly goals machen (das prio 2)
- Ziel-Fortschritt farblich darstellen.
  - daily goal definieren (weekly goal input feld "Vorschlag" wenn leer soll daily goal *7 sein) + coloring if goal met: red on 0, orange below 50%, yellow over 50%, green when done!
- dailies description (show in front) option machen, wie bei quests. alt. könnte man einen info button nutzen v-if description vorhanden
- Frontpage säubern: statt das überall steht "speichert im cache", könnten wir ein info icon irgendwo platzieren und den geklammerten Text kürzen. z.B. "local only" oder einfach "demo" oder sogar nur das info icon bei jedem button. idee wäre: neben dem hcg lifestyle tools ein gelbes hinweisschild und vllt. bei jedem button ein kleiner infobutton mit "Speichert so und so, Achtung, wenn du cache löscht"
PRIO 3-:
- Subquests für Quests und Dailies.
  - sind nicht alle subquests erledigt und man will die main quest erledigen kommt ein confirmation dialog "es sind nicht alle subquests erledigt" oder so
  - sind alle subquests erledigt, kann man die main quest ohne dialog erledigen. Keine automatik, soll manuell bleiben!
- maybe add little thumbnails to video library (if thumbnail available)
- maybe add little thumbnails to statistics too?
- thumbnails for workout builder?
- video library sort option (offline/local)
- 


NEUE DATABASE ROADMAP:

V0.1 — Storage-Layer (kein sichtbarer Unterschied für den Nutzer) ✅ FERTIG (19.10.2026)

[X] storageService mit async API (auch wenn localStorage async-backend ist — damit wir später IndexedDB ohne erneuten Refactor tauschen können)
[X] Envelope mit schemaVersion + sync-Metadaten, deviceId-Generierung
[X] Erste echte Migration nutzt den leeren MigrationService: nackte Daten → Envelope
[X] Alle 10 Stores auf storageService umstellen (gleiche Storage-Keys bleiben)
[X] Ergebnis: Fundament steht, keine Verhaltensänderung — verifiziert: ESLint sauber, PWA-Build erfolgreich

V0.2 — Full Backup + Sicherheitsnetz ✅ FERTIG (20.10.2026)

[X] RLG-Backup-Prinzip auf die ganze App ausweiten (Export/Import via storageService — kennt ja alle Keys) → fullBackupService, 1:1-Spiegel-Import, RLG-Backup bleibt bestehen
[X] Wird automatisch der "Sicherheits-Snapshot vor erstem Sync" → Pre-Import-Datei "-preimport.json", auf dem Handy mit sichtbarer Rückfrage

V0.3 — Change-Tracking (Pilot: Workout Statistics) ✅ FERTIG (20.10.2026)

[X] updatedAt/updatedBy pro Statistik-Eintrag, touch() in allen Mutations-Actions (lazy – Bestandseinträge werden beim nächsten Change mitgestempelt; bewusst kein Watcher)
[X] Noch kein Server — nur die Metadatenlandschaft lokal

V0.4 — Supabase Sync Pilot (manueller Knopf) ✅ FERTIG (21.10.2026) — Zwei-Geräte-Test bestätigt: Push/Uptodate/Pull/Erst-Sync-Dialog/Konflikt-Verweigerung

Auth-Plan A (21.10.2026): E-Mail-Adresse + Passwort, auf PC UND Handy identisch → gleiche user_id → RLS zeigt beide Geräte in dasselbe Fach. Anmeldung fehlgeschlagen oder offline = App läuft nur lokal weiter
[X] Schritt 1+2: Supabase-Projekt + .env (QCLI_SUPABASE_URL / QCLI_SUPABASE_PUBLISHABLE_KEY) + src/services/supabase.js — existierten bereits (21.10.2026)
[X] Schritt 3: Supabase Auth → E-Mail-Provider → "Confirm email" AUSSCHALTEN (21.10.2026, erledigt)
[X] Schritt 4: SQL-Editor → hgc_sync_docs + RLS (auth.uid()) + atomare Push-Funktion mit Revisions-Guard (21.10.2026, erledigt – Tabelle sichtbar)
[X] Schritt 5 (Code): syncService (auto signIn/signUp, Pull mit Erst-Sync-Dialog, Push nur bei passendem Server-Stand) + "Jetzt synchronisieren"-Sektion in den Settings + Sync-Status-Anzeige; Pilot nur hgc-workout-statistics
[X] Erst-Sync-Dialog: frisches Gerät mit lokalen Daten wählt explizit "Serverstand laden" oder "Lokalen Stand behalten & hochladen" – nie still überschreiben; beide Wege mit vorheriger Sicherungsdatei (-prepul bzw. -serversync als Vollbackup-Format)
[X] Beidseitig geändert (ohne Zwischen-Sync): verweigern + Klartext-Meldung statt raten; Ausweg-Option "Serverstand laden" im Konfliktdialog – Merge kommt mit V0.5
[X] Grant-Fix (21.10.2026): erster Sync scheiterte mit "permission denied for table hgc_sync_docs" – half erst GRANT usage/SELECT/INSERT/UPDATE/DELETE auf hgc_sync_docs + EXECUTE auf hgc_sync_push für "authenticated" (das Projekt vergab die Rechte offenbar nicht automatisch); Fehlerdialoge zeigen seither den technischen Grund (cause) mit
Eine generische Tabelle statt Tabelle-pro-Store:
hgc_sync_docs(user_id, store_key, payload jsonb, revision, device_id, updated_at,
PRIMARY KEY (user_id, store_key))
Die alte workout_statistics Testtabelle wird dann obsolet

V0.5 — Merge (Entscheidungen 21.10.2026, Code 21.10.2026)

Entscheidungen (mit Nutzer abgestimmt):
- Kern: Dreier-Vergleich mit Basis-Snapshot lastSyncedData (ein Slot pro Gerät pro Store, wird bei jedem Sync überschrieben – kein Versionsverlauf, wie der Server es auch ist)
- Vergleich ist INHALTS-basiert (lokal gegen Basis) statt zeitbasiert – fixet den Phantom-Push-Bug (nach jedem Pull wurde der unveränderte Stand nochmal hochgeladen)
- Regeln: nur einseitig geändert → gewinnt; beide geändert → pro Feld mergen; Zähler (count) → Delta-Arithmetik lokal + server − Basis (3→4 und 3→4 = 5, kein Klick geht verloren); Ergebnis ≤ 0 → Eintrag raus (wie decreaseCount); Löschen gewinnt (ohne Tombstones – die Basis zeigt die Löschung); Reihenfolge → lokale Ordnung als Gerüst
- Merge-Bericht-Dialog nach jedem Merge + Merge-Zusammenfassung in der "Zuletzt synchronisiert"-Zeile statt dauerhaftem Eintrags-Log (Dauer-Log bewusst nicht: Datenflut unlesbar; Kompakt-Verlauf evtl. V0.6)
- Doppel-Änderung am selben Eintrag: automatisch, pro Feld entschieden (Zähler additiv, Text nach neuem Stempel) – Nachfrage-UI später, datenbasiert über die Häufigkeit im Bericht
- Backup-Wahl: Einstellung "Vor dem Ersetzen nach Backup fragen" (Default AN = Extra-Auswahldialog Ja/Nein/Abbrechen; AUS = Häkchen in den Ersetzungs-Dialogen); saubere Syncs (push/pull/merge) lösen nie eine Rückfrage aus

[X] mergeService (Dreier-Merge, Zähler-Arithmetik, Löschen gewinnt, Report-Zählung)
[X] syncService: evaluateSync inhaltsbasiert + Aktion "merge"; push/pull legen lastSyncedData+Basis an; mergeAndPush (erst Server-Guard, dann lokal)
[X] storageService: Sync-Hülle um lastSyncedData (Basis) + lastSyncSummary (Statuszeile) erweitert
[X] LayoutSettings: Merge-Bericht-Dialog, Backup-Wahl-Einstellung (hgc-sync-settings in der Registry), Auswahldialog, Konfliktdialog als Template mit neuem Text (nur noch Fallback ohne Basis)
[ ] Verifikation: Zwei-Geräte-Merge-Test (siehe unten)

Zwei-Geräte-Test V0.5 (offen):
[ ] Beide Seiten geändert → Sync → Merge-Bericht zeigt Zählwerte, Daten konvergieren (z.B. PC: Eintrag X hochgezählt + Handy: Eintrag Y neu → beides da)
[ ] Zähler-Doppelklick: Basis 3, PC 4, Handy 4 → nach Merge 5
[ ] Löschen vs. Ändern: Handy löscht Eintrag, PC zählt hoch → Eintrag weg, Bericht nennt es
[ ] Phantom-Push: nach Pull ohne Änderung Sync → "Alles aktuell" (kein sinnloser Push mehr)
[ ] Backup-Wahl AUS: Erst-Sync-Dialog zeigt Häkchen; AN: Auswahldialog mit Abbrechen
[ ] Upgrade-Fall: Gerät ohne Basis (altes Sync-Meta) → einmal Konfliktdialog/Fallback, danach läuft der Merge

V0.6+ — Ausrollen & Options

Alle übrigen Stores an Sync anschließen
Optional: IndexedDB-Tausch (Adapter-Backend — genau dafür ist die API in V0.1 async)
Optional: Auto-Sync bei Online/Reload (Account-Upgrade entfällt – Auth ist von Anfang an E-Mail+Passwort)

---

---

---

**Persistenzschichten**:
- Schicht A -> localStorage, später IndexedDB (semi vorhanden)
- Migrationslogik -> Versionierung pro Datensatz & Datenmodell -> Migrationsservices
    zur Migration siehe: src/migration/README - Migration.md
- Schicht B -> Backup (download json, upload json)
- Schicht C -> Supabase (Cloud Persistenz & Sync Strategie)

Schicht	        Problem, das sie löst  
A: localStorage	Reload / Neustart  
A+: Migration   Neue HGC-Versionen  
B: JSON Backup	Datenverlust / Gerätewechsel  
C: Supabase	    Geräteübergreifende Synchronisierung

Bugfixes
   - [ ] think up strategy for "hide header" logic on skilltree & worldmap
   - [ ] add possibility to add local video files to library
   - [ ] add possibility to bulk load local video folder into library
   - [ ] add "comment" to getVideoFiles() and add comment -> extractYoutubeID from youtube.js logic to videoMatching.js
   - [ ] (maybe not do) workout does not reference video library, instead copies oject (new links/data not copied / connected)
   - [ ] add file system access api not available fallback (webdirectory) (siehe unten)
   - [ ] think up strategy for persistence (when seed data changes -> i need to delete cache to show it, persistence gone) maybe button (add new seed)

Features
   - [ ] implement migration new seed video library with DATA_VIDEO_LIBRARY_VERSION and fixed ID
   - [ ] local video same controls as youtube video (while keeping my own fullscreen logic in both)
   - [X] new filter option "length" (07.10.2026: duration-Filter)
   - [X] new filter options "ascending", "descending" (07.10./12.10.2026: sorting rework)
   - [ ] new filter options tags
   - [ ] "Eine Landkarte für den Frieden" (based on SkillTree / Map mit Nodes (wie Mario stage 1 - 99 -> goal Weltfrieden "Weg zum Weltfrieden / Der Piratenkönig", zwischenpunkte: Ressourcenverbrauch:Ressourcenwiederherstellung 1:1, Lokale Gemeinschaft, Globale Gemeinschaft, Mehr Ressourcen als Verbrauch 2:1+ (später hierfür Anzeigetool), Kapitalismus überwunden, usw.) Als Background Image eine One Piece Map! man startet unten EIngang der grand line, ganz oben ist "Weltfrieden" beim One Piece)
   - [ ] new tool: music tool oben in header rechts "music symbol" -> benutzt "category: music" und man kann musik abspielen die im Hintergrund läuft auf allen pages! -> wenn man ein videoplayer startet soll die musik ausgehen.
   - [ ] pilates als sport hinzufügen

   - [ ] new tool: lifetime-happiness calculator
     - uses 7 bars from top to bottom = 7 days
     - insert: days you work, hours you work (maybe even start to end)
     - insert: time you drive there and drive back, time you sleep, time you need for food, groceries and householding
     - show each "time block" in different color
     - insert: how happy does your work make you - 0 - 100%
     - "toggle" = show happiness scale
     - colors switch to (neon)red-green gradient, less happy work = time at work more red, driving time (75%), sleeping time (50%) of work happiness
     - usage: shows you how much "time" you actually loose & "get stolen" & how much 40 hour work weeks ACTUALLY affect your overall freetime & happiness

---

---

LOKALE VIDEODATEIEN IMPLEMENTIEREN:
🧭 Local Videos – TODO

Lokale Videos manuell mit Library-Einträgen verbinden
Lokale Videozuordnungen verwalten & Änderungen erkennen
Intelligentes Matching & Merge-Dialog entwickeln
Session-Upload als Fallback für nicht unterstützte Browser

HGC Offline-Fallback: Für Browser ohne File System Access API einen angenehmen Offline-Workflow mit webkitdirectory bauen:
Nur wenn der Nutzer offline ist und keine lokalen Videos verfügbar sind, soll HGC zur Ordnerauswahl auffordern.
Ordnername und Dateimetadaten dauerhaft speichern, aber die großen Videodateien nicht duplizieren.

ja das klingt vernünftig, also einen settings dialog über ein setting button im skill dialog wo man inhaltstypen hinzufügen kann, vermutlich ein vuedraggable element im settings dialog.
eine liste im skill dialog die darauf basierend dynamisch updated. Elegant.
Dann kann der Nutzer die Skills beliebig gestalten.
Typen:
📝 Text (Titel / Description)
🎬 YouTube / 🎥 Video (Video / Offline Files)
🖼️ Bild / 🖼️ Icon
🔗 Link
(required: title, rarity, mastery, status)

---

## Architekturziel

```text
                    ┌──────────────┐
                    │    User      │
                    │  Auth /      │
                    │   Session    │
                    └──────┬───────┘
                           │
                           ▼
┌──────────────┐     ┌──────────────┐
│ Local Cache  │ ↔   │   Supabase   │
│              │     │              │
│ Pinia        │     │ Auth         │
│ localStorage │     │ PostgreSQL   │
│ / IndexedDB  │     │ RLS          │
└──────────────┘     └──────────────┘
        ↕                    ↕
        └─────── Sync ───────┘
```

## Grundprinzip
> **Local First, Cloud Sync Second.**

---

DAILIES MODULE REWORK:
🧭 Dailies – TODO

Phase 1 – Persistente Daten
kurze Slide-Animation beim Wochenwechsel
aktuellen Tag hervorheben

Phase 3 – Monthly View
Umschalter: Weekly / Monthly / Yearly
Monatsansicht
Monatsnavigation ← →
erste Heatmap-/Intensitätsdarstellung

Phase 4 – Yearly Statistics
Jahresansicht als Statistik
GitHub-artige Heatmap
Intensität = Erfüllungsgrad
Basisstatistiken: Erfüllung, aktive Tage, Streak etc.

Später
quantitative Dailies sinnvoll auswerten
Weeklies / Monthly / Yearly Targets
Trends und Zusammenhänge
schönere Analytics/Visualisierungen


OTHER PROJECT POINTS:
   - [ ] more animations & designs for skill orb (fix current designs)

   - [ ] create local folder with videos
   - [ ] test with chrome (most important step)

   - [ ] implement "upload folder" for brave/safari/ecosia
   - [ ] test handling
   - [ ] create user info (corner popup or sth.)

   - [ ] capacitor app
   - [ ] implement "connect folder" with capacitor
   - [ ] "arcane" design option for skill tree "futuristic" nennen (arcane anlegen = solid corners)
   - [ ] skilltree background design settings: Simple: komplett clean , Fantasy: dezentes Raster/Punkte , Arcane: sehr feines magisches Grid , Arcane Glow: Grid + Glow


remember: supabase "anon" user grant unrestricted acess to DB zurücknehmen nach implementation auth users
next:
   - [X] test backend persistence (14.09.2026: backend init + API-Call getestet)
   - ~~add simple auth (login) -> 1 data set per user~~ → ersetzt durch V0.4 (E-Mail+Passwort, Plan A – gleiche Zugangsdaten auf allen Geräten)
   - ~~versioning of changes for backend (sync-logic)~~ → V0.3 (Change-Tracking) + V0.5 (Merge)
   - ~~offline-persistence -> pending changes sync logic~~ → V0.4 (manueller Sync), Auto-Sync optional in V0.6
   - ~~sync-conflict UX dialog~~ → V0.5 (Merge-Logik + Konflikt-Dialog)
   - [X] add +/- to statistics (16.09./10.10.2026)
   - [X] add statistics tracking for workout builder (ended) (16.09.2026)
   - ~~add backend OR export/import to statistics tracking, for persistence~~ → RLG-Backup da (12.10.2026); app-weit = V0.2, Cloud-Teil = V0.4

   - [ ] mobile: make wrapper full width for maximum space
   - [X] add "ascending/descending" to sort option (07.10./12.10.2026)
   - [ ] YouTube Playlist Import
   - [ ] pull "categories", "options" and such, from a central point (store or sth.)
   - [ ] add "description" (e.g.: down dog, cat cow, etc.) and "creator" (headspace) fields
   - [ ] add thumbnails to video library

 >  - [ ] local files integration
 >>  - [X] simple video player for local on video library (24.09.2026: lokaler Player als primäre Quelle)
 >>  - [ ] "+" Button "Add" with Dialog Options: YouTube Video, YouTube Playlist, Local Library
 >>  - [ ] Local Video / Library Import
 >>  - [ ] Sort options (YouTube/Lokal)
 >>  - [ ] Label for Local Files/YouTube (q-label)


boxing skill: body hook to lead hook to rear hand combo

explain to user: file system acess api bei brave aktivieren muss weil es grundsätzlich deaktiviert ist: brave://flags/#file-system-access-api
Hinweis: gibt keinen automatischen zugriff, nutzer wird aufgerufen einen ordner auszuwählen (Keine Sorge!)

easter egg einbauen:
lass uns rick astley irgendwo als kleines gimmik einbauen, wenn die nutzer den skilltree lernen


...

skilltree:

XP = Erfahrung & Wissen
Wie viel habe ich mich mit einem Skill auseinandergesetzt und wie viel verstehe ich davon?

Mastery = Umsetzungsfähigkeit
Wie gut kann ich dieses Wissen tatsächlich in Handlung umsetzen?

XP → „Wie viel habe ich mich damit beschäftigt / wie viel weiß ich?“
Mastery → „Wie gut kann ich es tatsächlich?“

+5 = ein bisschen was gelernt / geübt
+10 = gut weitergekommen
+20 = mächtig weitergekommen
-5 = realisation "habe mich überschätzt" -> das ist etwas gutes! du kennst dich nun besser und gehst realistischer mit der Wahrheit um! Congrats! :)

Und daraus entstehen interessante Kombinationen:

Viel Wissen, wenig Können
XP 800 / Mastery 250
„Theoretiker“
Du verstehst das Thema gut, hast es aber praktisch noch nicht verkörpert.

Wenig Wissen, viel Können
XP 250 / Mastery 700
„Praktiker“
Du kannst etwas ziemlich gut, ohne viel darüber theoretisiert zu haben.

Viel Wissen + viel Können
XP 850 / Mastery 850
„Sehr erfahren“
Hier sind Theorie und Praxis zusammengewachsen.

Wenig Wissen + wenig Können
XP 50 / Mastery 20
„Neu“


---

Für eine sichtbare Timer-Benachrichtigung müssen einmalig
Benachrichtigungen, Vibration und Banner aktiviert werden.

1. HGC fragt beim ersten Start nach Benachrichtigungen.
   → Erlauben

2. Android:
   Einstellungen → Benachrichtigungen → Browser
   → thgc.info

3. Für thgc.info aktivieren:
   → Vibration
   → Banner / Pop-up

Danach erscheint der Timer bei Ablauf mit
🔊 Ton + 📳 Vibration + 🔔 Banner.