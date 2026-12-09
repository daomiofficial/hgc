# Changelog

Alle nennenswerten Änderungen an HGC.

## So liest du die Versionsnummer

`MAJOR.MINOR.PATCH.BUILD` — zum Beispiel **V0.8.0.105** (unten rechts im Settings-Menü).

| Stelle | Bedeutung | Wer pflegt |
|---|---|---|
| **MAJOR** | Neubau/Bruch — bei HGC lange `0` | manuell, sehr selten |
| **MINOR** | Roadmap-Meilenstein `V0.x` (V0.8 → 8) | manuell, einmal pro Phase |
| **PATCH** | Hotfix innerhalb der Phase | manuell, nur wenn nötig |
| **BUILD** | Anzahl der Commits beim Bauen | automatisch |

Die Build-Nummer wird beim Start von `quasar dev` bzw. `quasar build` einmal
eingefroren und zählt pro Commit um 1. Ein laufender Dev-Server behält seine
Nummer, bis er neu startet.

**Pflege:** Pro Commit bzw. Datum **max. 7 Listenpunkte**, Themen gebündelt,
ein Punkt = eine Zeile (Hinzugefügt/Geändert/Behoben/Entfernt). Reine
Refactorings, Kommentare und Formatierung gehören nicht hierher — dafür ist
`git log` da. Beim Deploy wandert `Unreleased` in einen Block mit Datum und
Build-Nummer.

---

## [Unreleased]

### 09.12.2026
- **Schnellregel links (Zoom + Mitwachsen):** sehr kleine vertikale q-card am linken Rand auf Höhe des Vue-Flow-Menüs, zwei schmale Slider nebeneinander. Slider 1 = Zoom (logarithmisch 0,2–8), Slider 2 = Node-Mitwachsen (100–400 %, Wert >100 schaltet die Funktion an, kleiner Icon-Button toggelt sie). Design (Rahmen/Hintergrund/Blur) folgt den Toolbar-UI-Settings; das Vue-Flow-Menü sitzt rechts daneben.
- **Auswahlring bei runden Nodes:** gestrichelter Ring folgt jetzt dem Kreis (`nodeShape=round`/Universe) statt der eckigen Box; Radius kommt sonst aus `--skill-node-radius`.
- **Universe-Hintergrundblur:** liegt jetzt direkt auf `.skill-node` (Backdrop unter dem translucenten Hintergrund) und wird dadurch exakt von der Node-Form beschnitten – bei runden Nodes ein Kreis, kein Blur-Überstand mehr. Auswahl-Blur (1 px) bleibt davon getrennt.
- **Auswahlrahmen:** Node-Auswahl ist jetzt grundsätzlich gestrichelt (`2px dashed`, Primary) und liegt als `::after`-Pseudo-Ring mit `filter: blur(1px)` über dem Node; dadurch bleibt der Inhalt scharf. Gilt auch im 2×-Zoom (Ring am inneren Node) und für Klassen-Nodes (Kreis am Emblem).
- **Skilltree-Einstellungen (Menü):** Sektions-Köpfe sind dünner (32 px, 18-px-Icon, 13-px-Label) und tragen den Chevron rechts (`mdi-chevron-right`, offen `mdi-chevron-down`). Die aufgeklappte Sektion nutzt eine dynamisch gemessene Höhe (Viewport-Rest minus 16 px Rand) statt `70vh`; bei Fenstergröße/Öffnen wird neu gemessen, damit nichts über den Bildschirm läuft.
- **Doppelklick auf Node (Auswahl):** klappt alle Ebenen darunter auf (inkl. verschachtelter Zweig-/Selbst-Einklappung) und selektiert Node + alle Nachfahren als Gruppe. Karten, Frames und External Links bleiben ausgenommen.
- **Auto-Layout (Setting, Default aus):** Das ✨-Layout-Menü bietet „Auto-Layout: Aus / Auto“ (`layoutAuto`). Auf „Auto“ ordnet der Tree nach dem Ausklappen eines Zweigs oder einer neuen Verbindung automatisch neu an (400 ms entprellt, nur im Edit-Modus, nie beim Einklappen).
- **Lern-Tour „Nacheinander“:** Neuer Modus startet am Top-Node und läuft jeden Strang komplett von oben nach unten (Tiefensuche, Kinder links → rechts), erst danach den nächsten Strang. Zusätzlich „Von „<Skill>“ nach außen“ (nur bei genau einer Auswahl): ringförmig über Vor- und Nachfahren, je Ring links → rechts; ohne Auswahl Fallback auf „nacheinander“.
- **Node-Typ „Teleport“ (v0.1):** Fenster mit einem Skill (Icon, Titel, State, Mastery-Balken), Quelle-Tree-Label, „Teleport“-Badge und Öffnen-Button. Auswahl über Dialog (Tree + Skill); Öffnen wechselt in den Ziel-Tree, klappt Vorfahren auf, selektiert/zentriert den Skill und setzt den Toolbar-Zurück-Button. In Edit: Duplizieren/Löschen. Icon: `mdi-door-open` (MDI hat kein dediziertes Fantasy-Portal; FontAwesome Free ebenfalls nicht).
- **View/Edit-Button:** Beide Zustände haben jetzt Secondary-Fläche; der Stift bleibt in Standard-Icon-Farbe, das aktive Auge in Primary.
- **UI-Toolbar-Hintergrund:** Neue Settings in der UI-Sektion: Hintergrund Default / 50 % / 100 % transparent und Blur 0/2/4/6 px. Werte global (`uiToolbarBackground`, `uiToolbarBlur`); alte Toolbar-Designs werden beim ersten Laden auf die passende Transparenz/Blur-Stufe migriert.
- **UI-Sektion (Settings):** Toolbar-Padding an/aus, Button-Abstand Normal/Kleiner/Aus, Toolbar-Rahmen an/aus, Button-Rahmen an/aus und separater Rahmen für den Tree-Select (Kein/Dünn/Primary). Global gespeichert (`uiToolbar*`, `uiButtonBorder`, `uiTreeSelectBorder`).
- **View/Edit-Button:** Im View-Modus (Stift) neutraler Default-Look mit Standard-Icon-Farbe; im Edit-Modus (Auge) Secondary-Fläche mit Primary-Icon.
- **Default-Ansicht pro Tree:** „Dieser Tree“ bietet oben „Ganzer Tree“ / „Erster Skill“. First-Skill zentriert den obersten Skill und zoomt auf max. 20 % Viewport-Breite/-Höhe; gilt beim nächsten Laden. Neues `MiniInfoIcon`-Component im Section-Kopf. Toolbar: Settings-Button sitzt direkt rechts vom Filter; Stift-Button hat Secondary-Fläche + Primary-Icon.
- **Node-Wachstum (v0.1):** Pro Tree unter „Dieser Tree“: Mitwachsen aus/an, Zoom-Start (0 = Auto-Fit-Zoom nach dem Laden) und Max-Wachstum 100–400 %. Knoten skalieren per CSS `scale` ab dem Start-Zoom linear bis zum Max; Handle-Bounds werden nach dem Zoom entprellt neu gemessen. Default: aus.
- **Layout ohne Auswahl:** Ohne selektierten Skill bleibt der Viewport stehen; das Layout zentriert sich um den sichtbaren Mittelpunkt (Hierarchie und Universe) und animiert nur die Nodes. Bei Auswahl wird weiter auf die Auswahl gefittet. TODO Phase 2: Node-Größen/Bounds wachsen während der Animation noch nicht mit.
- **Layout-Abstände:** Statt Narrow/Wide gibt es jetzt fünf Presets: Max (24/56), Dicht (40/72), Schmal (60/100, Default), Weit (140/180), X-Weit (220/280) – gespeichert in `layoutSpacing`, Universe-Abstände leiten sich daraus ab.
- **Universe: alle Node-Typen mittig:** Header/Text/Content/Klasse/Frame verbinden im 360°-Modus ebenfalls über die Node-Mitte (oberer Handle wird per CSS zentriert, unterer ausgeblendet). Alle Universe-Kanten laufen direkt (`connectionStyle: direct`), auch zu Nicht-Skill-Nodes.
- **Button-Policy:** Stufen-Segmente (`SkillMasteryBar`) und ±-Buttons (`SkillStepControls`) tragen jetzt die Default-Klasse `toolbar-btn`; Glow läuft über `filter: drop-shadow`, Separatoren über Pseudo-Elemente. AI-README-Regel entsprechend verschärft (gilt auch für eigene Komponenten).
- **Detail-Panel-Toolbar:** Rarity, Status und Fokus sitzen jetzt in einer dünnen Kopfzeile über dem Titel (links/mittig/rechts). Status ist icon-only: Lock, Kreis (aus), Haken-Kreis (an), Trophy (gemeistert); Tooltip/ARIA bleiben.
- **Mastery-Hinweis:** Im Edit-Modus zeigt das Detail-Panel bei nicht aktivem Skill (available/locked) einen Hinweis, dass Meisterschaft erst ab „Aktiv“ (bzw. nach Freischalten) editierbar ist.
- **Schritt-Controls:** Mastery-/XP-±Leiste ist jetzt eine gemeinsame Komponente `SkillStepControls.vue` (flache Mini-Buttons, Gruppenrahmen, Separatoren). Farbton je Achse; nach außen wird die Fläche pro Stufe transparenter, ±1 in der Mitte am klarsten. XP ±1 bleibt absolute XP, große Schritte skalieren im Prozent-Modus.
- **Stufen-Duo im Detail-Panel:** Die „Stufe zurück/Nächste Stufe“-Zeilen sind entfernt. Die 5 Segmente und die Stufen-Bar sind gleich dick (8 px); im Edit-Modus sind die Segmente klickbar (`selectable`) und setzen Mastery/XP exakt auf die Stufe (Stufe 5 = Max). Im View-Modus bleiben sie deaktiviert.
- **Universum: Path of Exile:** Neue Layout-Strategie `universe-radial` – ein Zentrum (gewählter Skill oder Node mit den meisten Verbindungen), Äste wachsen 360° nach außen, Abzweigungen verteilen sich über Blatt-Sektoren und entfernen sich immer weiter vom Zentrum.
- **Modus-Wechsel-Fix:** Ein explizit gespeicherter Modus „default“ gewinnt jetzt gegen die Modus-Vorlage (vorher blieb ein Universum-Tree beim Zurückschalten im Universe-Modus). Kanten werden im Default-Modus weiterhin oben/unten gerendert; die gespeicherten Links/Rechts-Anker bleiben nur für einen späteren Compass-Wechsel erhalten.
- **Universe-Layouts:** Im 360°-Modus zeigt das Layout-Menü nur flache Strategien: **Fokus um Skill** (gewählter Skill mittig, andere gleichmäßig in Ringen), **Kreis** (alle gleichmäßig auf einem Kreis) und **Raster**. Hierarchische Strategien werden dort nicht angeboten; Abstände folgen Narrow/Wide, danach wird auf alle Nodes gefittet.
- **Universe-Node-Hintergrund:** Neues per-Tree-Setting `universeNodeBackground` (Durchlässig / Blur 2, 4 oder 10 px; Default 4 px). Blur legt einen Backdrop-Filter über die Kanten hinter den runden Nodes; Auswahl erscheint unter „Dieser Tree“, wird in Vorlagen/JSON mitgeführt.
- **Universe-Fix:** Zyklische Vault-Nodes wurden beim ersten Laden als „alle Zweige eingeklappt“ behandelt und dadurch komplett ausgeblendet. Compass/Universe schalten Auto-Collapse, Selbst-Einklappen und Branch-Chevrons jetzt ab; der Modus wird zusätzlich aus der Modus-Vorlage abgeleitet, wenn `treeMode` fehlt. Universe rendert alle Nodes (kein Visible-Culling).
- **Baum-Modi Fix:** `treeAppearance`-Sanitizer behält jetzt `treeMode` (und erzwingt bei Universe rund); vorher ging der Modus beim Reload verloren. Picker-Gruppe „Modi“ steht jetzt oben, damit die Vorlagen sichtbar sind.
- **Baum-Modi (Phase A):** Pro Tree `treeMode` in `treeAppearance` (default/compass/universe). Compass ergänzt links/rechts-Handles (nur Verbindungen, Kante wird `related`); Universe schaltet runde Nodes, nutzt einen unsichtbaren Center-Handle und zeichnet direkte Kanten. Drei neue Modi-Vorlagen (`mode-classic`, `mode-compass`, `mode-universe`), Picker-Gruppe „Modi“. Eigene Vorlagen und der JSON-Export tragen `treeMode`/`nodeShape` mit; „Voraussetzung“ ist für Cross-/Universum-Kanten gesperrt. Cross-Kanten bleiben sichtbar (Opazität 0,6), Endpunkte werden pro Seite gemappt (auch gemischte Sub-Tree-Kanten), der Universe-Griff sitzt mittig und ist im Edit-Modus greifbar. Im Kantenmenü wird „Voraussetzung“ für Links-/Rechts-(und Universe-)Kanten gar nicht mehr angeboten.
- **Bar-Component (Stufen):** Neue Variante `levels` = Duo aus 5 Stufen-Segmenten (an/aus) direkt über einer dünneren Stufen-Bar; die Bar zeigt den Fortschritt innerhalb der aktuellen Stufe. Detail-Panel (View + Edit) nutzt das Duo für Mastery und XP, die alten Track-/Segment-Markups entfallen.
- **Skill-Node-Fortschritt:** Balken erscheinen jetzt auch im Prozent-Modus; die beiden Eck-Orbs zeigen ohne Stufen immer Prozent (auch im Balken-Modus) und füllen sich per CSS-Verlauf von unten nach oben. Im Stufen-Modus zeigt der Pegel den Fortschritt innerhalb der aktuellen Stufe, die Zahl bleibt die Stufe.
- **Class-Node-Bildmenü:** Nur noch zwei Felder – Online-URL und ein readonly „Lokales Bild“-Feld, das per Klick direkt den Datei-Dialog öffnet; der separate Upload-Input entfällt.
- **Skilltree-Einstellungen:** Die globale Sektion (Design, Farben, Glow, Button-/Toolbar-Stil) ist aus dem Zahnrad-Menü in einen eigenen Dialog gewandert; der Globus-Button sitzt oben rechts neben dem Menütitel (`toolbar-btn`).
- **Skilltree-Einstellungen (Scroll):** Kein doppelter Scrollbalken mehr – das q-menu scrollt nicht, nur die aufgeklappte Sektion (max. 70 vh bzw. viewport-gebunden). Sektions-Header haben feste Höhe; nach dem Aufklappen springt das Panel an den Anfang und der Header erhält den Fokus.
- **Skilltree-Einstellungen:** Alle Sektionen starten geschlossen, auch beim erneuten Öffnen des Zahnrad-Menüs (Remount per Öffnungs-Zähler); „Dieser Tree“ ist nicht mehr standardmäßig offen.
- **Layout:** Der ✨-Layout-Dialog ist jetzt ein q-menu am Layout-Button; dort zusätzlich der Abstand (Narrow/Wide, persistiert in `layoutSpacing`). Die komplette Layout-Sektion im Einstellungs-Menü ist entfernt.
- **Skilltree-Liste/ID:** Pin nur im View-Modus, Bearbeiten-Stift nur bei offenem Lock, Sub-Badge direkt links vom Pin. Der Bearbeiten-Dialog zeigt die technische Tree-ID; eigene Trees lassen sie ändern (Migration von Record, Design, Punkten, Pins, Fokus, Sub-Tree-/eingebetteten Verweisen), Seed-IDs bleiben fest.
- **Skilltree-Templates (Phase C, Teil 1):** Verwaltungs-Dialog für eigene Vorlagen (Umbenennen, Löschen mit Confirm, Auswahl-Reset), gruppierter Picker mit Suche (Struktur/Inhalt/Eigene), Content-Hinweise an leeren Bild-/Video-Nodes, `templateVersion` an Vorlage und Tree, JSON-Export/Import einer Vorlage.
- **Class-Node-Detail-Panel:** Klassen-Nodes öffnen jetzt das Detail-Panel (Name + Bild). Bild nur als kleiner Cover-Button (bzw. „Bild +“), Hover/Klick blendet kurz den Mülleimer-Hinweis ein; Klick öffnet ein Menü mit Online-URL, readonly lokalem Pfad, lokalem Upload und „Bild löschen“ (mit Confirm). Das alte Inline-Bildmenü am Node entfällt.
- **Skilltree-Vorlagen:** Stammbaum geteilt in **Nachfahren** (Eltern oben) und **Vorfahren** (Start oben, darunter Eltern, dann Großeltern); damit 11 Presets.
- **Neuer Skilltree:** Anlegen wandert aus der Inline-Leiste in einen `DialogShell` (Name oben, Vorlage + Mini-Vorschau, Anlegen erst mit Namen); + sitzt rechts neben dem Lock und erscheint nur bei entsperrter Reihenfolge; Lock = Primary-Inset, + = Secondary-Fläche.
- **Skilltree-Buttons:** Einheitliche `SkillTreeToolbarButton.vue` (quadratisch, Hintergrund/Rand/Radius, Varianten active/secondary/accent/ghost, Tone mastery/xp, Gradient-Prop); alle 12 Toolbar-Icon-Buttons migriert. Detail-Panel (Edit): Zahnrad rechts am Mastery-/XP-Balken, Balken rückt per 6-px-Gap auf; View bleibt randlos. Fix: Mastery-/XP-Anzeige lässt sich auch bei „Aus“/„Binär“ über das Zahnrad wieder aktivieren.
- **Skill-Detail-Panel:** Mastery-Balken als eigene Komponente `SkillMasteryBar.vue` (stat/line, Mastery/XP), im Edit-Modus per Ziehen mit 1-%-Schritten editierbar; die drei Mastery-Slider sind entfernt.
- **Skilltree-Vorlagen (Bugfixes):** Vorlagen-Select wieder volle Breite, Vorlagen setzen XP/Mastery/State zurück, eingebettete Sub-Trees werden nicht mitkopiert, doppelte Vorlagennamen werden nummeriert.
- **Skilltree-Templates (Phase B):** SVG-Mini-Vorschau der Vorlage im Anlegen-Dialog (kompaktes Raster) und eigene Vorlagen: "Als Vorlage" im Bearbeiten-Dialog speichert den Tree nach `customTemplates`, Picker und Anlegen klonen ihn mit neuen IDs. Behoben: `customSkillTrees`/`customTemplates` sind jetzt Store-State, Tree-Metadaten überleben den Reload.
- **Skilltree-Templates (Phase A):** Zehn Presets in `data/skilltree/templates.js` (Standard/Leer/Hierarchie/Kette/Verzweigung/Stammbaum/Meilensteine/Bild-Galerie/Video-String/Wissenspfad); Picker im Anlegen-Dialog, Nodes/Edges mit neuen IDs, `templateId` + `masteryMax` im Tree-Metadatum. Keine Vorschau, keine bestehenden Trees werden verändert.

### 08.12.2026
- **Layout springt zur Auswahl:** Sind beim Layouten Nodes selektiert (Mehrfachauswahl oder Detail-Panel-Node), fittet der Viewport nach der Animation auf deren Bounding-Box statt auf den gesamten Tree; ohne Auswahl bleibt der Gesamt-Fit.
- **Musik-Tags:** Maximal 30 Tags pro Datei (Store-Cap + Hinweis im Dialog); der Tag-Dialog zeigt jetzt den freien Platz im ID3-Tag inkl. ersetzbarem `HGC-TAGS`-Frame und warnt unter 100 B.
- **Musik-Tags schreiben:** Reicht der Platz im ID3-Tag nicht, baut die App die MP3 im RAM mit neuem Tag (1 KB Padding) und ersetzt sie über `createWritable()`; danach Read-Back-Prüfung (Frame, Audio-Anfang, Dateigröße). Über 150 MB bleibt es bei HGC. Auf Android/Firefox/Safari erscheint ein Hinweis, dass Datei-Tags nur am PC gehen.
- **Musik-Tags löschen:** Eine leere Tag-Liste entfernt den `HGC-TAGS`-Frame aus der MP3 statt `[]` zu schreiben. Trägt die Datei einen HGC-Frame, hat sie beim Refresh Vorrang (auch leer); ohne Frame bleiben App-Tags erhalten.
- **Musik-Dialog aufgeräumt:** „Eintrag bearbeiten" (520 px): erster Input ist der Dateiname, darunter „Mehr" mit Titel/Interpret (schreiben TIT2/TPE1 in die Datei); Sektion „Quellen" mit MP3 (Online-URL, lokaler Pfad) und Video (Online = gleiche URL vorerst, Lokal als Platzhalter); Bewertung und Datei (Tags) darunter; der Schreib-Schalter sitzt mit Trenner in der Fußzeile.
- **Musik-Dialog: Genre, Speicher-Vorschau, Ergebnisbericht:** Unter den Tags gibt es ein Genre-Feld (Chips, schreibt `TCON` in die MP3); bei aktivem Schreib-Haken zeigt der Speichern-Button einen Tooltip mit der kompletten Zusammenfassung (Änderungen fett); nach dem Speichern meldet die App je Schritt „✓/✗ + Grund" (Bewertung, Tags/Text, Dateiname).
- **Ein Dialog für alle Metadaten:** „Eintrag bearbeiten" ist der einzige Einstieg (Bibliothek und `/music`) und enthält jetzt alles: Dateiname, Titel/Interpret, Quellen, Bewertung, Tags, Genre und Datei-Optionen. Das separate Menü „Metadaten bearbeiten" ist entfernt; Speichern läuft über den gemeinsamen Composable `useTrackMetadataEditor` und `applyTrackFileMetadata()`.
- **Musikbibliothek merkt den Tab:** Der zuletzt offene Tab (Titel/Playlists) wird pro Gerät in `hgc-config.musicLibraryTab` gespeichert und beim Öffnen/Reload wiederhergestellt; das Wiederherstellen der letzten Playlist springt nicht mehr zwangsweise in den Playlists-Tab.
- **Bibliotheks-Button folgt der Queue-Herkunft:** Der Player merkt sich mit `queueOrigin`, ob die Wiedergabeliste aus einer Playlist oder aus Titeln entstand; Bibliotheks-Buttons öffnen entsprechend den Playlists- bzw. Titel-Tab, ohne Herkunft gilt der gemerkte Tab.

### 07.12.2026
- **Admin-Dialog abgesichert:** Der 5-Klick-Dialog im Einstellungen-Menü prüft jetzt Supabase-Login, `is_admin` und das gemeinsame Admin-Passwort (`verify_admin_password`); Admin-Tools erscheinen erst nach Unlock, das Passwort bleibt nur im Speicher. Ohne Adminrolle/SQL-Migration bleibt der Dialog gesperrt.
- **Behoben: F11 blendete den Header nicht aus:** F11 wird jetzt abgefangen (`preventDefault`) und läuft über dieselbe Fullscreen-API wie der Header-Button (ein Zustand, ein `fullscreenchange`); die widersprüchliche Fenstermaß-Erkennung (`f11Active`/`outerHeight`) ist entfernt. Auto-Modus hält den Header im Vollbild eingeklappt und holt ihn beim Verlassen zurück; der Chevron im Seiten-Header (`WrapperHeader`) öffnet ihn jetzt auch im Vollbild und im Modus `hidden` per Klick (explizit gewinnt – sonst gäbe es dort keinen Weg zurück); die `hidden`-Freigabe endet beim nächsten Vollbild, bei „Header ein/aus" und beim Seitenwechsel.
- **Admin-Auth-SQL (Phase 2):** Neue Migration `20261207_admin_access.sql`: `admin_users` als echte Autorisierung, gemeinsamer bcrypt-Hash in `admin_auth` (keine RLS-Policies), Rate-Limit-Tabelle sowie `is_admin()`/`verify_admin_password()`. Client-Passwörter bleiben außen vor.
- **Community Hub (Phase 1):** Neue Seite `/community` mit Default-Layout, Titel „Community Hub“ und Tab „Trees“; Einstieg über einen Button auf `/skill-tree/manage`. Statischer Seed-Beispiel-Tree, Download nur eingeloggt (Login-Dialog, kein Redirect), immer neue Kopie mit Version (`(Community)`, `(Community v2)` …). Payload enthält Fortschritt, Charakterwert, Composition und Per-Tree-Design, aber keine globalen User-Settings.
- **Behoben: gespeicherte Trees wurden nicht gelistet:** `buildSkillTreeCatalog` übernimmt jetzt auch IDs aus `hgc-skilltrees`, die keine Katalog-Metadaten mehr haben (Titel aus `skillTreeTitles` bzw. ID). Verborgene Trees erscheinen automatisch, wenn keine aktiven vorhanden sind; der Inaktive-Chevron bleibt sonst. Kein Auto-Reset auf Seeds mehr.
- **Seeds niemals destruktiv:** Die Martial-Arts-/Strength-Seed-Migrationen ersetzen keine kompletten Trees mehr, sondern ergänzen nur fehlende Nodes und Kanten und behalten bestehende Nutzerstände inkl. geänderter Kantentypen. Auto-Reset und Speicher-Blockade bei Cross-Tree-Verdacht sind entfernt.
- **Behoben: Skilltree-Auto-Reset auf Seeds:** Die Cross-Tree-Erkennung ersetzt gespeicherte Trees nicht mehr automatisch durch Seed-Stände und blockiert das Speichern nicht mehr bei einem einzelnen kopierten Skill (neue Schwelle: ≥3 Treffer und ≥50 % Überlappung). Bereits ersetzte lokale Stände sind nur über Fullbackup/Sync-Sicherung wiederherstellbar.
- **Bibliothekssuche (V1):** Lupe links neben den Tabs; q-menu mit kompakten Checkboxen Trees/Skills/Inhalte/Versteckt (pro Gerät in `hgc-config` gemerkt), Suchfeld und Autocomplete darunter. Der Index vereint Tree-Labels, Skill-Titel und optional Detail-Inhalte; Enter öffnet den ersten Treffer, Klick öffnet Tree bzw. Skill-Panel und zentriert den Node.
- **Color Design (dieser Tree):** Jeder Rarity-Punkt zeigt im Tooltip Hex-Wert + Farbwort (z. B. „#22C55E · Grün“); rechts neben den Punkten steht der Designname (bei „Default“ der aktive globale Name) — im Feld und in den Dropdown-Optionen.
- **Per-Tree-Design im Export:** Skilltree-Dateien enthalten nur explizite Tree-Designs (Design, Color-Design, Glow, Form, Other-Nodes + Farbe) plus Charakterwert; fehlt ein Feld, greift beim Import der User-Default. Globale Toolbar-/Button-Designs bleiben außen vor. Alte Dateien bleiben lesbar.
- **Charakterpunkt-Palette synchronisiert:** `characterPointPalette` liegt jetzt in `hgc-skilltree-settings` (Sync + Fullbackup) statt `hgc-config`; Tracking-Dialog, Profil und Statistik lesen dieselbe Quelle. Alle Skilltree-Designoptionen (Toolbar-, Button-, Node-Design, Glow, Appearance, Sortierung/Pins) bleiben in den synchronisierten Settings; nur Session-UI (Lock, Filter, Collapse) bleibt lokal.
- **Tracking-Punkte als Dialog + Palettenwahl:** Das QMenu ist durch einen `InputDialog` im q-dialog ersetzt (Titel/Save/Cancel vom Standard-Wrapper). Neues Select „Paletten-Design“ (Default/Sanft/Kräftig) mit 7 Farbpunkten; `hgc-config.characterPointPalette` färbt Profil- und Statistik-Charakterpunkte.
- **Liste: Checkboxen und Griffe nur im Edit:** Neue Prop `visibilityControls` (Default an). Sichtbarkeits-Checkboxen und Drag-Handles erscheinen nur bei entsperrtem Lock (Edit-Modus); im View bleibt die Zeile sauber und nicht ziehbar.
- **Zuletzt benutzt: sanfte Rangfarbe:** Nur im Sortiermodus „Zuletzt benutzt“ erhalten die obersten fünf Trees einen sehr dezenten Secondary-Hintergrund (10/8/6/4/2 %), von oben nach unten abnehmend.
- **Inaktive Skilltrees eingeklappt:** `hideInactive` (Default an) blendet ausgeblendete Trees aus der Liste aus. Ein flacher Chevron am Listenende öffnet sie als Expansion-Section; Reaktivieren per Checkbox oder Name, danach rutschen sie zurück in die aktive Liste.
- **Pin-Buttons inaktiv grau:** Ungesetzte Pins sind immer neutral grau (auch im Dark Mode, nicht weiß); gesetzte Pins bleiben primary.
- **Skilltree-Select: Anlegen-Feld wie Select:** Im Toolbar-Menü ist das „Neuer Skilltree“-Feld randlos mit leichter Fläche (36 px, Radius 8) und Primary-Fokusring; Bibliothek/Verwaltung bleiben unverändert.
- **Lern-Tour fokussiert:** Bei aktiver Tour werden alle Skill-Nodes außer dem aktuellen auf 22 % abgedunkelt (weiche Transition). Nach dem Beenden kehrt die normale Ansicht sofort zurück.
- **Lern-Tour: Empfohlen-Reihenfolge + Standard-Buttons:** „Empfohlen“ startet mit Fokus-Skills (Q→F3), danach Legendary→Epic→Rare→Uncommon→Common. Alle Tour-Buttons (Menü-Footer, Leiste, Autoplay) nutzen die Standard-`toolbar-btn`-Klasse.
- **Play-Button-Zustand:** Bei aktiver Lern-Tour ist der Toolbar-Button in der Primärfarbe gefüllt (Accent-Stil), sonst bleibt er in der Standard-Optik.
- **Skills-lernen-Menü aufgeräumt:** Nur noch Titel pro Modus (keine Beschreibungen), dünne 32-px-Optionen und Tooltips mit der genauen Wirkung. Am unteren Menürand sitzt eine feste Steuerleiste (Prev/Auto/Next/Stop), die Liste scrollt darüber.
- **Lern-Tour gefestigt:** Alle Modi (Empfohlen/Rundgang/Schwächste/Fokus/Shuffle/Hierarchie) geprüft. Hierarchie läuft jetzt auch durch Header/Nicht-Skill-Nodes; nach Abbruch/Neustart springt die Tour nicht mehr nachträglich, fehlende Nodes werden übersprungen. Die Leiste zeigt den Modus, Esc beendet, Detail-Edit und Tree-Wechsel stoppen.
- **Dark Mode als Auslieferungs-Default:** Quasar startet mit `dark: true`; `hgc-config.darkmodeActive` bleibt Default `true`, nur echte Boolean-/null-Werte überschreiben ihn. Light/System bleiben optional, bestehende Nutzerwahl bleibt erhalten.
- **Bibliotheksliste: fester Footer:** „Neuer Skilltree“, Import/Export/Teilen und „Tree löschen“ stehen als drei kompakte Zeilen fest unter der Liste; nur die Tree-Liste scrollt. Alles randlos: kein Body-Padding, Buttons bündig am Menürand und ohne Abstand zu den Separatoren; Import/Export ohne Section-Titel.
- **Löschen-Button im Bibliotheksmenü:** Label jetzt „Tree löschen (Name)“; bleibt einzeilig, lange Namen werden per Ellipse gekürzt.
- **Bibliotheksmenü aufgeräumt:** Tabs heißen jetzt „Trees“ und „3 x focus“. Die komplette Sub-Trees-Section (Liste, „Keine Sub-Trees“, Hinweis, „Verlinkung zu Tree hinzufügen“) ist entfernt — Referenzkarten laufen weiterhin über das +-Menü.
- **Skilltree-Liste: einzeiliger Kopf, randlose Liste:** Titel „Skilltrees“ links, Alle/Klassen mittig, Sortierung + Lock-Outline rechts — eine Zeile. Die Liste ist randlos ohne vertikales Padding, oben/unten mit vollem q-separator. Bei jedem Öffnen gesperrt; das Schloss entsperrt Zeilen-Drag ohne Griff (wie Quests), interaktive Elemente sind ausgenommen; Drop speichert.
- **Skilltree-Liste: Charakter-Badges abgekürzt:** Die Badges zeigen nur noch die sprachabhängigen Kürzel (STR, DEX, INT, WIS/AUS, VIT, CHA) statt voller Labels; Punktzahl unverändert.
- **Skilltree-Liste Phase 2:** Sortierung Manuell/A–Z/Zuletzt benutzt/Größe, Pins (immer oben) und `markSkillTreeUsed`; gespeichert als `skillTreeSort`/`skillTreePins`/`skillTreeLastUsed`. Drag wechselt zurück auf Manuell. Gilt in Toolbar-Menü, Bibliothek und Verwaltungsseite.
- **Trainings-Playlist-Button kontextuell:** Der Button erscheint nur noch, wenn Einträge vorhanden sind, und sitzt jetzt rechts vom Settings-Zahnrad (vorher links). Mobil bleibt die Playlist im Dots-Menü und wird dort ebenfalls nur mit Einträgen gezeigt.
- **Skilltree-Liste als gemeinsames Component:** Neues `SkillTreeList` bündelt die Baum-Liste aus dem Bibliotheksmenü (Drag-Reihenfolge, Sichtbarkeit, Klassen-Markierung, Umbenennen, Anlegen) inklusive Alle/Klassen-Filter. Es ersetzt das Toolbar-Select und wird im Bibliotheksmenü wiederverwendet; Default-Breite 320 px (16 px Rand), Bibliothek volle Breite.
- **Header-Designs:** Neues Select „Header-Design“ in den Design-Settings mit zehn Varianten: Standard, Glas 50 %, Glas+Blur, 75 %/90 % transparent mit Blur, Primary-Linie (mit/ohne Glow), voll transparent mit Rand+Glow sowie zwei kreative Varianten (getöntes Glas, Neon-Kanten). Gespeichert in `hgc-config.headerDesign` (gerätespezifisch).
- **Klassen-Tree-Markierung:** Der Button aus der Tree-Liste ist entfernt; die Markierung liegt jetzt als Toggle im „Skilltree bearbeiten“-Dialog. Ein Tree mit mindestens einem Class-Node ist automatisch Klasse (Toggle gesperrt mit Hinweis); ohne Class-Node entscheidet die manuelle Markierung, Seeds weiterhin über `category: 'class'`.
- **Skilltree-Verwaltung:** Alle runden Aktions-Buttons (Sortierung, Sperre, Pin, Bearbeiten) haben jetzt einen dezenten Hintergrund (7 %, Hover 13 %), damit sie sich in der dichten Liste klarer trennen.
- **Toolbar-Skilltree-Select:** wieder randlos (`border: 0`, kein Schatten) — nur die graue Fläche bleibt.
- **Globales `BtnTabs`-Component:** Die Alle/Klassen-Tabs der Skilltree-Verwaltung laufen jetzt über `components/general/BtnTabs.vue` (Standard für künftige Button-Tabs): aktive Option Primary, inaktive Secondary-Hintergrund statt transparent; Props `spread`/`dense`.
- **Skilltree-Select-Liste:** In der Toolbar-Auswahl ist die komplette Zeile klickbar (lädt den Tree, Enter/Leertaste inklusive); Checkbox, Pin und Bearbeiten stoppen die Propagation. Im Umsortier-Modus bleibt der Zeilen-Klick aus.
- **Skilltree-Toolbar:** Der Edit-Toggle (Stift/Auge) sitzt jetzt rechts neben dem Filter; Reihenfolge: Tree-Select, Zurück, Lern-Tour, Filter, Edit.
- **Lern-Tour-Autoplay:** Neues `LearningTourAutoMenu.vue` — Button mit q-menu für An/Aus und Zeit pro Skill (2–60 s, Presets 3/5/7/10/15/30). Autoplay ist standardmäßig **aus** und wird in `hgc-skilltree-settings` (`learningTourAuto`, `learningTourAutoMs`) gemerkt; erreichbar im Play-Menü und in der View-Leiste.
- **Lern-Tour-Name:** Der Menü-Kopf heißt „Lern-Tour“ und wechselt per Klick zyklisch zu „Skills lernen“ (neue i18n-Keys `SkillTree.learningTour.name`/`altName`, Tooltip/Aria folgen dem aktiven Namen).
- **`+`- und Layout-Button:** Ruhezustand jetzt Secondary statt Primary; Primary nur bei offenem Hinzufügen-Menü bzw. Layout-Dialog. Nach „Layout anwenden“ fadet der Layout-Button in 1,2 s als Links→Rechts-Gradient von Primary auf Secondary.

### 06.12.2026
- **Rich-Text: Enter setzt die Farbe zurück:** Ein neuer Absatz (Enter) startet wieder in der Standardfarbe; die Textfarbe des vorherigen Blocks wandert nicht mit. Shift/Ctrl/Cmd/Alt+Enter bleiben unverändert.
- **Toolbar-Design wählbar:** Neues Select unter Settings → Global → Toolbar-Design: Default, 50 % Opazität (Gradient + Blur), 50 % Opazität randlos, Transparent, Transparent randlos. Gilt für linke und rechte Skilltree-Toolbar, hell und dunkel (`toolbarDesign` in `hgc-skilltree-settings`).
- **Detail-Panel: Fortschritts-Balken im HP-Stil:** Mastery und XP sind im View 30 px hoch; Titel und Wert stehen innen (Inset-Labels), die Füllung trägt Gradient, Glow und dezenten Glitter; der Schimmer läuft nur über die gefüllte Fläche, nicht über den leeren Rest. Farben in Rarity- bzw. XP-Ton. Stufen-Modus behält die Segmentbalken, Edit weiterhin Slider.
- **Rich-Text: neuer Farb-Picker:** Die Textfarben im Editor sitzen in einem eigenen, dünnen Menü: oben eine Swatch-Leiste mit denselben Farben, darunter die Optionen mit Farbpunkt und farbigem Label (inkl. Standard). Das Toolbar-Icon zeigt die zuletzt gewählte Farbe.
- **Rich-Text: Mehrfachauswahl:** Doppelklick (mit oder ohne Ctrl/Cmd) merkt im Editor weitere Wörter/Textstellen (CSS Custom Highlight API, kein Eingriff in QEditors Modell/Undo). Ein einfacher Klick oder Fokusverlust löst die Zusatzauswahl, Strg+C kopiert alle Bereiche in Dokumentreihenfolge als Klartext. Toolbar-Formatierungen wirken weiter nur auf die aktive Auswahl.
- **Skill-Lern-Tour (Automatik):** Neuer Play-Button in der Skilltree-Toolbar startet eine geführte Tour durch den offenen Tree (Empfohlen/Rundgang/Schwächste zuerst/Fokus/**Shuffle**/**Hierarchie**). Die Automatik wählt sichtbare Skills, klappt Vorfahren auf, zentriert den Canvas und zeigt eine schwebende Schrittleiste (Prev/Next, Auto 7 s, Beenden). Hierarchie läuft Strang für Strang von links nach rechts, Layer für Layer abwärts; bei ausgewähltem Ober-Node bietet das Menü „Ab <Titel>“ den Lauf nur für dessen Teilbaum. Klick auf einen anderen Skill oder auf die Canvas-Fläche stoppt die Tour.
- **Detail-Panel: Fortschritt direkt unter dem Titel:** Mastery + XP liegen als ein `bars-section`-Block direkt unter Titel/Badges und vor der Beschreibung (View + Edit); kompakt (Labels 11 px, Balken 6 px, Werte 11 px/62 %), Trenner unten. Das Fokus-Menü ist ebenfalls kompakter: Menütitel mit 2 px Abstand, Trenner vor dem Hauptpfad randlos, Items 32 px. Der „Fortschritt loggen“-Button übernimmt Radius (10 px) und Randstärke (1 px) der Beschreibung, dazu Rarity-Rand und Glow des Detail-Panels.
- **Other-Nodes-Verbindungspunkte folgen der Palette:** Die Handles an Header, Text, Inhalt, Link, Klasse, Karte und Frame nutzen jetzt `--other-accent` (Grey/Primary) statt des lila `--skill-node-frame-color`-Fallbacks; Border/Glow passen zum Preset.
- **Weitere Other-Nodes-Presets:** „Nur Fläche“ (kein Rand/Glow), „Nur Fläche (dunkler)“, „Sanft (transparent, sehr dezenter Rand)“, „Neon Full (ohne Glow)“, „Gradient Glow (randlos)“ (Radialverlauf aus der Mitte, außen transparent), „Sanft (dunkler, ohne Rand)“ und „Sanft (ohne Rand)“. Global/per Tree, Export/Import. **Options-Vorschau:** Jede Zeile zeigt links Mini-Indikatoren für Rand, äußeren Glow und Fläche (inaktiv stark gedimmt), die Fläche im Kreis in der aktiven Other-Nodes-Farbe.
- **Color-Design als Rarity-Punkte:** Die Color-Design-Selects (global und „dieser Tree“) zeigen statt Textlabels fünf kleine Punkte von Common→Legendary je Palette; Dropdown-Optionen sind ebenfalls nur die Punktreihen, Control dünn (28 px). Die Glow-System-Selects (Rarity/Little Light/Heaven-Hell) zeigen in den Optionszeilen ebenfalls fünf Farbpunkte — Rarity erbt die aktive Palette, Little Light gold-weiß, Heaven/Hell rot→grün — plus Label.
- **Other-Nodes-Design gilt für Overlays:** Chevrons (`NodeBranchControls`), Menü-/Action-Buttons von Header, Text, Inhalt, Link, Klasse, Karte und Frame sowie Resize-Griffe übernehmen Overlay-Fläche, Rand und Glow des Presets; Neon-Presets mit stärkerem Glow.
- **Bibliotheks-Menü bleibt bei Detail-Panel-Fokus offen:** Das Skilltree-Library-`q-menu` nutzt `no-focus`; Pointer-/Click-/Focus-Events im Detail-Panel werden bei offenem Menü gestoppt. Klicks außerhalb schließen weiterhin.
- **Detail-Panel: deaktivierte Achsen ausgeblendet:** Ist XP auf „off“ oder Mastery auf „Binär“ gestellt, wird die jeweilige Sektion (inkl. „deaktiviert“-Hinweis) im View- und Edit-Modus nicht mehr gerendert.
- **Other Nodes: Farbe + randloses Full Body:** Neuer Select „Other Nodes (Farbe)“ mit **Grey (Default)** und **Primary**; Grey nutzt neutrale Ränder, Primary färbt Rand, Glow, Inset und Ornamente. Neues Preset **Neon Full (ohne Rand)** analog zum Skill-Design. Beides global und per Tree (Override + Reset), Export/Import inklusive.
- **Animations-Restart entprellt:** Nach Drag/Zoom bleiben Background-Stars, Orb-Glow und SMIL-Partikel noch **200 ms** pausiert; erst dann werden CSS-Animationen gemeinsam neu gestartet (`ANIMATION_RESTART_DEBOUNCE_MS`). Verhindert Flackern/Pop bei Wheel- und Trackpad-Gesten.
- **Settings-Menü kompakt:** Alle Optionen zeigen nur noch Titel/Labels; Beschreibungen, Captions und Hinweise im Skilltree-Settings-Menü entfernt, Bedienelemente dense (Toggles, Tabs, Selects, Presets).
- **Dynamische Primärfarbe für Tabs/Overlays:** `applyColors()` setzt `--q-primary/-secondary/-accent` jetzt zusätzlich auf `<html>` und `#q-app` (Quasar-Default war nur `<body>`); q-btn-toggles/q-tabs in Menüs und Dialogen laden damit die Nutzerfarbe statt des statischen `:root`-Werts.
- **Other-Nodes Phase 3 P3:** Arcane-Ornamente bei Text/Inhalt kleiner und weiter innen (kollisionsfrei), Export-Dialog weist auf die Grenze hin (Per-Tree-Designs in der Datei, globale User-Designs lokal); Performance geprüft.
- **Other-Nodes Phase 3 P2:** Dark Mode mit kräftigeren Rändern/Glows, Content-Frame lässt den Neon-Full-Tint durch (Video bleibt darüber), Vorschauzeile der aktiven Tree-Appearance und Reset-Icon je Override (i18n DE/EN).
- **Other-Nodes Phase 3 P1:** Radius je Node-Typ (Header-Pill 999, Text/Content/Frame 18, Link/Karte 14), `box-sizing: border-box` gegen Größenwachstum, Frame vom Neon-Full-Tint ausgenommen; Klassen-Ring behält seine Conic-Glow-Animation (Glow jetzt via `filter` statt `box-shadow !important`).
- **Settings i18n + Label „Verlinkung zu Tree“:** Add-Menü und Dialog nennen den Tree-Link jetzt „Verlinkung zu Tree“; alle Settings-Labels, Sektionen, Toggles, Hinweise und generischen Optionslabels laufen über `SkillTree.settings.*` (DE/EN). Design-/Palettennamen bleiben Markenbegriffe.
- **Labels: Tree-Links statt Referenzkarten:** Karten-Meta „Referenz · Verlinkung“, Add-Menü „Link to tree“ / „Sub-Tree“, Toasts/Fehlermeldungen und Export-Checkbox angepasst.
- **Other-Nodes-Design Phase 2:** Per-Tree-Override (`treeAppearance.otherNodeDesign`, Default = globaler User-Default) als vierter Select unter „Dieser Tree“; Export/Import nimmt das Per-Tree-Setting mit. Arcane-Ornamente jetzt auch am runden Klassen-Emblem (vier Punkte).
- **Other-Nodes-Design (Phase 1):** Neuer Select „Other Nodes (Design)“ unter Global mit **Default** (bestehende Ränder/Shadows), **Modern**, **Arcane** (Rand-Ornamente), **Neon Outline** und **Neon Full** (getönte Fläche + Inset/Glow). Gilt für Header, Text, Inhalt, Link, Klasse, Karten/Frames; Skill-Nodes behalten ihr eigenes Design. Video/Inhalte liegen über der Full-Fläche; gespeichert als `otherNodeDesign`.
### 06.12.2026 – Sleep
- **Sleep-Qualität:** Aufwach-Einträge erfassen optional „Ausgeschlafen“ 0–100 % (5er-Schritte, jederzeit editierbar); Default 0 = **nicht gespeichert**, erst über 0 % wird die Qualität gebucht. Gradient-/Silber-Shine-Bar im Dialog; Tagesliste zeigt den Ø (Klick auf Einzelwerte), Verlauf zeigt sie am Aufwach-Eintrag. **Balken-Ansicht umschaltbar:** Klick auf die Balken wechselt im Kreis zwischen Dauer (Skala `0 h`–längste Nacht), Zeitfenster (Segment je Tag zwischen frühester Einschlaf- und spätester Aufwachzeit, Primary für die letzten 3 Tage, Secondary für ältere) und Schlafqualität **mittig** (Füllung wächst von der Mitte nach beiden Seiten, Quality-Gradient mit Prozentwert). **Tagesliste:** neueste unten, max. 7 Zeilen gleichzeitig, Chevron schaltet 3 ↔ 7 sichtbare Zeilen; bei 14/30 Tagen startet sie unten (letzte 3) und ist für alle Einträge hochscrollbar. Ältere Balken nutzen Secondary (Qualität dunkler). Der Zeitraum (3/7/14/30) ist jetzt ein gerätespezifisches User-Setting in `hgc-config.sleepRangeDays`. **Tageszeiten-Spalte umschaltbar:** Die gesamte linke Spalte ist ein Klickbereich (wie die Balken); der Prozentwert steht in beiden Ansichten oben rechts neben dem Datum in Quality-Farbe, die eingeblendete Bar liegt als dünner 3-px-Strich ohne Padding direkt darunter.

### 05.12.2026
- **Tagesanfang an der Aufwachzeit:** Neuer Trigger `wake-window` (Mitte = Ø-Aufwachzeit aus `hgc-sleep`, 14 Tage zirkulär, Fallback 07:00 bei <3 Wach-Einträgen) mit **Vorher/Nachher** in Minuten (Default 120/240, max 1440; altes `timeWindowMinutes` zählt als „nachher"). Runner prüft Start/Rückkehr/minütlich, einmal pro Kalendertag; Editor zeigt den berechneten Ø und den Fallback nur, wenn er aktiv ist (dann „Fallback: 07:00"). **Migration v40** ersetzt die bestehende Tagesanfang-Questline (auch bei eigenen Texten); gelöschte Seeds bleiben gelöscht.
- **Tagesanfang-Seed v40:** Dreiteilig — „Guten Morgen" → Sleep-Modul öffnen → Erinnerung mit drei Ideen → Ende; Trigger `wake-window`, Fenster 2 h vor / 4 h nach der Ø-Aufwachzeit.
- **„Eine Ebene“ gefixt:** Öffnet jetzt immer alle direkten Verbindungen des Nodes (auch bei Fold-Kindern); nur deren Nachfahren werden wieder zugeklappt – exakt eine Ebene.
- **Ausklapp-Menü sortiert + Gesamter Tree:** Klein→groß: „Nur diesen Knoten ausklappen (Folds behalten)“, „Eine Ebene“, „Alles unter diesem Node“, „Gesamten Tree ausklappen“; letztere löscht alle Einklapp-Tags/Snapshots im Tree.
- **Bild-Menü fokussiert URL-Feld:** Beim Öffnen des Cover-/Bild-Menüs im Detail-Panel springt der Fokus ins URL-Feld und markiert den Wert; kein Extra-Klick nötig; bei Uploads steht Format + MIME klein/grau darunter.
- **Vollbild/Header:** F11 und der Vollbild-Button teilen jetzt einen Merker (`storeConfig.fullscreen`, Laufzeit, nicht gespeichert). Der Header verschwindet beim Eintritt ohne 0,3-s-Nachlauf (instant-Flag 500 ms) und kommt nur zurück, wenn er vorher sichtbar war; alle Vollbild-Einstiege nutzen denselben Pfad.
- **Titel der Skill-Nodes ausblendbar:** Im Filter-/Hervorhebungsmenü stehen oben zwei flache Tabs „Titel anzeigen“ (Default) / „Titel ausblenden“. Ausblenden betrifft nur `.skill-node__title` der Skill-Nodes (inkl. Cover-Pille), nicht Header/Text/Inhalt/Karten; gespeichert als `nodeTitleVisible`, gilt auch in der Mini-Ansicht.
- **Node-Form pro Tree:** Zwei kompakte Tabs über den Dieser-Tree-Selects: **Normal** (160×148, Design-Radius) und **Rund** (Kreis 160×160). Nur Skill-Nodes werden rund; Design, Color Design, Glow und Border bleiben erhalten, andere Node-Typen unverändert. Gespeichert als `treeAppearance[nodeShape]`, Export/Import inklusive.
- **Dämpfungsstärke für inaktive Nodes:** Neuer Select unter Darstellung (Aus/Sanft/Standard/Stark) steuert Deckkraft und Graustufen für verfügbare, gesperrte und gemeistert-aus Nodes; gespeichert als `dimLevel`, gilt für Haupt- und Mini-Ansicht.
- **Inset bleibt im Leuchten-Modus:** `skill-heat--glow`/`--ring` überschreiben den `box-shadow` des Nodes; beide Regeln tragen jetzt `var(--skill-node-inner-border)` mit, und die Pseudo-/Icon-Inset-Fläche wird dort nicht doppelt gezeichnet. Icon-Nodes verlieren den Innenschein nicht mehr, wenn „Leuchten“ aktiv ist.
- **Neon-Inset bei Icon-Nodes (Live-Fix):** Inset-Kante jetzt auf einer eigenen `::before`-Fläche (über Hintergrund, unter Inhalt) statt nur im Node-`box-shadow`; Cover-Bilder nutzen `::after`, Cover-Icons die Icon-Ebene. Damit kann Produktions-CSS-Order den Inset bei Icons nicht mehr überschreiben.
- **Settings-Menü neu sortiert:** 6 Sektionen mit Tree-Kopf (Name + „Tree“-Badge): Dieser Tree (Design/Color/Glow-Overrides), Global (Design, Color, Glow, Button-Stil), Darstellung (Zoom, Cover, Transparenz, Hover, Fokus), Verbindungen (Stil, Pfeile, Default-Typ, Presets), Layout (Abstände), Fortschritt (Modi, Badges, Glanz, Anzeigen, Level-Namen). Alle bisherigen Funktionen bleiben erhalten; die drei Dieser-Tree-Selects sitzen kompakt ohne Hinweistexte.
- **Sub-Tree als Top-Layer:** Der ausgeklappte Sub-Tree-Canvas hat jetzt einen Blur-Hintergrund (`backdrop-filter: blur(10px)`) mit sanftem Primary-Schleier, Rand und Tiefenschatten; der Hauptbaum darunter wird unscharf, die Ebenen sind klar unterscheidbar.
- **Layout nur um Sichtbares:** Sortieren/Aufräumen rechnet nur mit sichtbaren Nodes; eingeklappte/ausgeblendete bleiben an ihrer Position (hidden) und beeinflussen das Layout nicht mehr. Gilt für alle Strategien. Ausgeklappte Sub-Trees zählen ausschließlich mit ihrer Titel-Leiste (300×64), nie mit dem großen Canvas; der Frame wird am Titel oben links verschoben.
- **Layout „Anker“:** Neuer optionaler Modus, bei dem Haupt-/Eltern-Nodes dicht beieinander bleiben; Unterknoten werden darunter platziert und weichen bei Platzmangel nach rechts aus, statt die Eltern auseinanderzuziehen. Im Layout-Dialog wählbar, gespeichert als `skillLayoutPreset: 'anchored'`.
- **Chevrons nur im Edit-Modus:** Im Ansichtsmodus sind Isolation, Selbst-Einklappen und der offene Zweig-Chevron ausgeblendet; sichtbar bleibt nur ein bereits eingeklappter Zweig (zum Ausklappen). Gilt für Skill-Nodes und alle `NodeBranchControls`-Typen.
- **Phase C – Per-Tree-Aussehen überall:** Export/Import nimmt `appearance` (Design, Color Design, Glow-System) mit und validiert beim Import; `SkillTreeMiniView`/Fokus-Ansicht nutzt dieselben per-Tree-Overrides inkl. Color-/Glow-Klassen; Mini-Kanten lesen jetzt `--skill-node-color-*`/`--skill-node-edge-common` und folgen damit auch Heaven/Hell.
- **Design & Color Design pro Tree:** Unter „Design“ zwei neue Selects „Node-Design (dieser Tree)“ und „Color Design (dieser Tree)“; Default = globale Einstellung, eigene Auswahl hat Vorrang. Gespeichert in `treeAppearance[treeId]`, additiv/validiert, beim Tree-Wechsel sofort aktiv.
- **Heaven/Hell färbt alles:** Gleiche Variablen wie das Color Design, nur Farben – Nodes (Rand/Fläche/Glow), Kanten (auch Common im Light Mode) und Detail-Panel folgen. Little Light bleibt gold-weiß.
- **Sub-Trees beliebig einbinden:** Die „enthält selbst Sub-Trees“-Sperre ist entfernt – jeder Tree ist als Karte/Frame nutzbar, auch mehrfach und nach dem Entfernen erneut.
- **Verweis-Regel für Karten-Kanten:** Verbindungen zu Sub-Tree-/Referenzkarten werden beim Laden und beim Verbinden nie „Voraussetzung“; Altbestände werden auf „Verwandt“ normalisiert.
- **Verweis-Button im Detail-Panel:** Eingebettete Sub-Tree-Nodes zeigen oben rechts (statt Bearbeiten) „Im Original-Tree öffnen“ – wechselt dorthin, klappt Vorfahren auf und zentriert/selektiert den Skill.
- **Ausklappen vollständig:** „Alles ausklappen“ löst zusätzlich verschachtelte Zweig-Einklappungen unterhalb des Nodes (alle Ebenen), „Eine Ebene“ bleibt beim ersten Level.
- **Glow-Systeme Phase 2:** Heaven/Hell färbt Titel/Status/Badges mit der Stufenfarbe, Little Light warm-weiß; Icon-Glow skaliert mit der Rarity (Blur 2→14 px) und gilt für Icons wie Cover.

### 05.12.2026 – Fix
- **Lifestyle-Menü – Linkfarben:** Questlines, Storyline, Statistiken und Quellen nutzen mit **Titel und Icon** die dynamische Quasar-Secondary-Farbe; nur die aktuell geöffnete Route bleibt Primary.
- **F11-Vollbild blendet den Header aus:** Erkennung über `outer ≈ inner` (F11 ohne Chrome, zoomfest); `revealHeader()` respektiert jetzt eine zentrale `fullscreenLock` im Store, die der Vollbild-Watcher im Modus `auto` setzt. Damit sind **alle** Reveal-Pfade (WrapperHeader, Reveal-Menü, SkillTree/Music/WPM, Settings, Questline-Aktionen, Pull-Geste, `syncFromMode`) im Vollbild blockiert. Resize beendet F11 nicht mehr fälschlich, Key-Repeat wird ignoriert.

### 04.12.2026
- **Icon-Glow in Neon-Designs:** Icon- und Emblem-Nodes erhalten denselben Farb-/Glow-Filter wie Bild-Cover (`--skill-node-icon-glow`, `drop-shadow`); Little Light nutzt gold-weiß, Rarity/Heaven-Hell die Stufenfarbe. Behebt, dass nur Nodes mit Bild leuchteten.
- **Farb-Glow pro Tree:** Neue Sektion im Toolbar-Settings-Menü (Override + Tree-Default). Systeme: Rarity, **Little Light** (gold-weiß, Intensität nach Stufe), **Heaven/Hell** (Legendary grün bis Common rot, inkl. Fläche/Rand/Glow). Fallback: Override → Tree-Default → global; gespeichert in `treeAppearance`/`defaultGlowSystem`.
- **Neue Standard-Designs:** Neue Nutzer starten mit **Neon Full Body Borderless** (`design`) und **Nico Extras (Earth)** (`colorDesign`); bestehende gespeicherte Einstellungen bleiben unverändert.

### 05.12.2026 – Musik
- **Wiedergabeliste – Default-Funktionen:** `addToQueue` (ans Ende/als Nächstes), `removeFromQueue`, `clearQueue`, `moveQueueItem` in `useMusicPlayer`. Bibliothek (lokal + Online) hat „Zur Wiedergabeliste“/„Als Nächstes“; Music-Page-Zeilen „Aus Wiedergabeliste entfernen“ und ein Leeren-Button im Playlist-Kopf.

### 03.12.2026
- **Player-Fokus:** Start aus Bibliothek, Playlist, Zeilen-Play/Pause, Play und Shuffle setzt den Fokus auf die Player-Karte (`focusPlayer` in `useMusicPlayer`), damit Space/Pfeile/M/L sofort greifen.
- **Leertaste global:** `useMediaFocus` merkt den zuletzt benutzten Player (Audio/Video, per Fokus, Klick oder Play). Space startet/stoppt danach diesen Player – auch wenn der Nutzer inzwischen daneben geklickt hat; Eingabefelder bleiben ausgenommen.
- **Leertaste über Header-Buttons:** Der globale Handler lauscht jetzt in der Capture-Phase – Quasars Header-/Menü-Buttons konsumierten das Space-Event vorher (StopPropagation), dadurch wirkte die Leertaste „verloren“.
- **Pfeiltasten global:** Beim zuletzt benutzten Player springen ←/→ 5 s (Shift 30 s) und regeln ↑/↓ die Lautstärke (±5 %) – auch ohne Fokus; VideoPlayer bekam dafür `seekRelative` und den Capture-Listener. Space bestätigt keine Menüs mehr (dafür Enter), Pfeile in offenen Menüs bleiben der Navigation.
- **Datei-Service (Phase 1):** Neuer `services/files/fileSystemService.js` bündelt FSA-Schreiben: `writeInPlace`/`writeWhole` (POPM, HGC-Tags), `renameFile` (move oder Kopie+Delete), `copyFile`, `removeFile`, `exists`, `resolveFile`, `createObjectUrl`, Permission-Check mit `readwrite`. Bestehende Helfer bleiben, Aufrufer nutzen den Service.
- **Datei-Service (Phase 2):** Alle Lesezugriffe laufen jetzt ebenfalls über den Service (`findFile`, `findDirectory`, `resolveDirectory`, `createObjectUrl`, `queryPermissionState`/`requestPermissionState`); umgestellt in `VideoPlayer`, Musik-/Video-Store und `localFileAccessStore`. Entfernt: `getFileHandleByPath`, `getDirectoryHandleByPath`, `createVideoUrl` und die vier Permission-Helfer samt toten Zeitkonstanten.
- **Datei-Service (Phase 2b):** `pickDirectory`/`pickFile` im Service (Ordner- und MP3-Picker), `ensurePermission` statt direkter `requestPermission`-Aufrufe, `readFile` für Cover-, Metadaten- und Tag-Reads, Capability-Checks über `isSupported`/`canWrite` (Musik, Video-Bibliothek, Tools-Test).
- **Sleep-Ziele:** Ziel-Button links vom Zeitraum-Select; Menü mit Aufsteh- und Schlafenszeit (leer = inaktiv, Reset je Feld). Aktive Ziele erscheinen pro Tag als dünne, weit gepunktete, sehr transparente gelb-weiße Linien im Rhythmus-Chart.
- **Sleep-Chart & Singleton:** Chart lädt immer 30 Tage; 3/7/14 Tage sind nur ein Fenster am rechten Rand, nach links scrollbar (Start rechts). Sleep-Modul ist im Page Builder auf **eine** Instanz begrenzt.

### 02.12.2026
- **Musik – Eintrag bearbeiten:** 3-Punkte-Menü (Music-Page, Musikbibliothek, Videobibliothek) mit „Eintrag bearbeiten“; Dialog zeigt Titel, lokalen Pfad (read-only), YouTube-URL/ID mit `extractYouTubeId`, Online-Pfad und Thumbnail; Speichern über `updateTrackMetadata` (Einweg, Datei bleibt unangetastet), Body scrollt, Aktionen bleiben sichtbar.
- **Mini-Player:** globales Overlay (dauerhaft gemountet), Start unten rechts, an allen Ecken 200–640 px skalierbar, immer ≥ 8 px im Viewport; Auto-Übergabe aus der Videobibliothek (Sichtbarkeit/Route) mit Positionsübernahme.
- **Musik/Video-Kopplung:** Online-Track startet im Mini-Player statt auf `/music` umzuleiten; beim Wechsel auf die Music-Page übernimmt die Stage (Musik-Tracks), X am Mini übergibt Position an die Stage.
- **Player-Tastatur:** Space, ←/→ (5 s, Shift 30 s), Strg+←/→ (Titel), ↑/↓ (Lautstärke), M, L, Strg+↑ (Music-Page) – nur bei fokussierter Player-Karte.
- **Cover:** Größe A/B/C jetzt im Format-Menü auf dem Cover; Cover/Video-Toggle ohne Rahmen, aktiver Tab in Primary.
- **Wiedergabeliste:** fester Kopf, scrollende Queue, aktiver Titel oben, Titelzeile klickbar (öffnet `/music`), Trenner default 30 %, Suchfeld randlos mit Innenabstand.
- **Musikbibliothek:** „Bewertung“ und Sterne in einer Zeile; Videobibliothek-Zeilen mit 3-Punkte-Menü (Bearbeiten oben).

### 01.12.2026
- **Sleep-Tracker:** eigene Seite `/sleep-tracker` (Alias `/sleep`), Modul-Dialog rendert auch ohne RLG-Instanz, Quick-Menü mit „Wie letztes Mal“ (gleiche Uhrzeit, letzte 24 h) und 30-Minuten-Shifts.
- **RLG-Status:** Status-Bars (XP, Mastery, HP) rechts, Stufe über dem XP-Balken, Neon-Farben aus `rewardStyles`.
- **Quests:** Titelfarbe = höherer Grad aus Priorität/Schwierigkeit, XP-Badge in den Rohdaten, Klick-Feedback bei X × XP.
- **Lifestyle-Menü:** Quellen (Dev) neben Statistiken, ein globaler `showDevTools`-Toggle für Header und Homepage, einzeilige Beschreibungen, Alpha-/Versions-Badge mit Changelog-Link (Hover/Klick nur auf der Version, `@click.stop` gegen das Aufklappen), Footer-Padding, Hover-Feedback und 420-px-Menübreite. Unter 600 px Breite öffnet derselbe Button die Liste als Dialog (`LifestyleToolsMenu.vue` als gemeinsame Quelle).
- **Homepage:** Dev-Paare (Questlines/Storyline, Statistiken/Quellen) im Bibliotheks-Layout; der Dev-Schalter ist ein voll breiter, komplett rahmenloser `q-btn` (Border/Outline/Schatten hart aus) mit Icon, Label und Toggle innen (Hover/Klick 17/24 % Grau, volle Fläche). Die separate „Dev-Tools“-Section entfällt.
- **Fokus & Credits:** Questboard als Hero auf `/focus` mit Skilltree darunter; Sebastian-
- **Skilltree-Layout:** Sub-Trees/Referenzkarten rechnen nur noch mit eingeklappter Größe (300×64); ausgeklappte Embedded-Sub-Trees werden beim Sortieren geschlossen, virtuelle Inner-Nodes bleiben außen vor. Kein Springen ans andere Baumende mehr.
- **Skilltree Export/Import mit Sub-Trees:** Neue Checkbox „Mit Sub-Trees & Referenzkarten exportieren“ (Default aus) schreibt die Composition samt Titeln in die Datei. Import übernimmt die Referenzen; fehlt der verlinkte Tree, bleibt die Karte mit Titel („Sub-Tree fehlt“) und der Öffnen-Button meldet den fehlenden Tree. Ohne Häkchen bleiben Karten/Frames wie bisher draußen. **Format v3:** saubere Node-Daten (keine Vue-Flow-Runtime-Felder), Fokus-Stufen-Option wirkt jetzt, Einklapp-Zustand wird mit exportiert/remappt importiert, neue Typen (Text/Inhalt/Link/Klasse/Header) mit vollständigen Defaults und Feldern (Video/Musik, Größe, `multiline`).
- **Einklapp-Chevron ohne Umweg:** Hat ein offener Node keine willentlich zugeklappten Kinder, klappt ein Klick auf den unteren Chevron sofort ein, statt das Ein-Optionen-Menü zu öffnen (Doppelklick-Zweitschlag <300 ms wird ignoriert). Gilt für alle Node-Typen.
- **Skilltree-Darstellung:** Fokus-Stufen als opt-in (Aus/Standard, Fokus-Stufen, Fokus + Default) – Default bleibt die bisherige Abdunklung; Strg-Mehrfachauswahl im View und Orb-Batch, Color-Designs (Nico Air/Earth, Pastel, Inferno, Heatmap) inkl. Kantenfarben.Dank ab V0.8 (0.8.0.120^).

### 21.–30.11.2026
- **Storyline/Narrator:** Keeper, Chat-Befehle mit Autocomplete, Tag-Trenner, Peek-Leiste, Android-Höhe, Session-Verlauf, Journal-Sync.
- **Questlines:** Editor mit Hierarchie und Aktionen, Trigger, Semi-Automatik, Hilfe- und Seed-Questlines.
- **Musik & Audio:** Bibliothek (Suche, Tags, POPM, Online-Import), Player-Toolbar, Mini-Player, Wiedergabeliste, Cover/Video-Umschalter.
- **Skilltree:** Mastery-/XP-Skalen, Node-Typen (Text, Inhalt, Link, Klasse), Layouts und Zoom, Einklapp-Chevrons, Neon- und Color-Designs, Import/Export.
- **RLG:** Quests/Dailies mit Klassifikation, Sleep-Tracker mit Chart, Statistik-Tabs, Seeds.
- **Nutrition, Workout, Challenges:** Suche/Portionen, Rezepte, XP und Impact, Templates, Coop-Fortschritt, Aktivitäten.
- **Plattform:** E2EE-Sync, Vollbackup, i18n, Design-System, System-Map und Tools-Test.

### Roadmap (Stand 01.12.2026)
- **Erledigt:** Verbindungen lösen (Phase 1), Einklapp-Chevrons für alle Node-Typen, Eine-Ebene-Ausklappen, Neon-Designs.
- **Offen:** Hervorhebung 2.0 und eigene Main-Streams (Phase 2–3).
- **Offen:** Sortier-/Layout-Werkzeuge und getrennte Info-Nodes (Phase 4–5).
- **Offen:** Verlauf/Undo ≥30 Schritte (Phase 6) und Titel in eine Node-Ecke einklappen (Phase 7).

---

## [0.8.0] — Stand 17.11.2026

### 17.11.2026 · Build 105
- **Systemkarte** (`/system-map`): Punkteflüsse, Skill-XP/Mastery, Charakter-XP, Live-Werte und Level-Balken.
- **Tools-Test** (`/tools-test`): neun read-only Selbsttests (Speicher, Keys, XP, Grenzen, Vollbild, Dateien, Sync, Größe).
- **Reward-Animationen** für XP, Mastery, Stufe, Level-Up und „Gemeistert“ inkl. Testbühne.
- Profil-XP-Einstellungen, Musikseite und Skilltree-Track-Progress überarbeitet.
- Videoplayer-Fullscreen blendet den App-Header aus.

### 17.11.2026 · Build 104
- **Share-Service v0.1** (Gast-Links), **Credits-Seite**, Security-Patch 1.

### 17.11.2026 · Build 103
- **Android-UI:** Workout Builder, Skilltrees und Video Library auf schmalen Screens.
- **Header-Titel:** Breite wird gemessen statt pauschal abgezogen.

### 16.11.2026 · Build 102
- Ungelesen-Markierungen im Chat, Challenges-UI überarbeitet.

### 14.11.2026 · Build 101
- Mehrpersonen-Challenges, Questline-Tool v0.1, Skillpunkte/-stufen, zentraler Offline-Service.

### 13.11.2026 · Build 96–100
- Sync-Protokoll und Einstellungsmenü neu strukturiert (96–97).
- Workout-Tracking überarbeitet (98).
- Chat-Fenster v0.1 als Demo (99–100).

### 12.11.2026 · Build 95
- Profilseite v0.1, Freunde-Seite v0.1, erste Challenge-Typen.

### 10.11.2026 · Build 94
- Musik-Player: Ordnerverbindung, Overlay, Songliste, eigene Musikseite.
- Erste Skilltree-Workout-Builder-Anbindung.

---

> **Ab hier nur aus den Commit-Messages rekonstruiert** — Kurzfassung des Commit-Inhalts.

### 09.11.2026 · Build 93
- Skills-Section, Workout-Templates mit Checkbox, Video-Checkoff, Sessions mit Reset.

### 09.11.2026 · Build 92
- Skilltree i18n (DE).

### 08.11.2026 · Build 91
- Skill-Node-Expansion, Seltenheits-Detailpanel, Auto-Sync-Merge-Fix, Video-Library-Duplikate, Gewicht bei Reps, Notizen, Quests-Überarbeitung.

### 06.11.2026 · Build 90
- Mikronährstoff-Chart auf der Nutrition-Seite.

### 06.11.2026 · Build 89
- Nährstoff-Synonyme, Rezeptbibliothek, Quellen-Kategorien, Skilltree-Verbindungen.

### 03.11.2026 · Build 88
- EmojiPicker, externe Links im Skilltree, Header-Reveal-Rework.
