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

**Pflege:** Pro Commit bzw. pro Änderungsstack eine kurze Zeile unter
`Unreleased` (Hinzugefügt/Geändert/Behoben/Entfernt). Reine Refactorings,
Kommentare und Formatierung gehören nicht hierher — dafür ist `git log` da.
Beim Deploy wandert `Unreleased` in einen Block mit Datum und Build-Nummer.

---

## [Unreleased]

### Hinzugefügt
- **Storyline-Sprung im Narrator:** In der unteren Action-Zeile sitzt mittig ein runder Icon-Button mit dem Storyline-Buch (`mdi-book-open-page-variant-outline`). Er schließt den Narrator und öffnet `/storyline`; auf der Storyline-Seite selbst ist er ausgeblendet.
- **Skills-Seite (Demo):** Neue Route `/skills` ohne Navigations-Eintrag – Einstieg nur über die Skilltree-Bibliothek (Abschnitt „Skills", Pfeil-Button im Kopf). Links Back-Button (History) mit Tabs „Skills" und „Description": der Skills-Tab nutzt die ausgelagerte `SkillList` (auch in der Bibliothek), die Beschreibung zeigt `SkillDetailBadges` plus Titel, Beschreibung und persönliche Notiz. Rechts ein großes quadratisches Skill-Cover im Node-Design in einer vollflächigen Tint-Karte (übernimmt alle Skilltree-Design- und Anzeige-Settings); Skill per `?tree=&skill=`, sonst der erste Skill des aktiven Trees.
- **Antwort-Trigger „Öffne Skilltree X“:** Antwortmöglichkeiten können jetzt einen konkreten Skilltree per Auswahl öffnen. `target` speichert die Tree-ID aus dem Skilltree-Katalog (inkl. eigener/umbenannter Trees); der Narrator setzt `activeSkillTreeId` und öffnet `/skill-tree`, optional mit Narrator-schließen. Alte `open-skilltree`-Antworten ohne Ziel bleiben die Skilltree-Übersicht.
- **Sortierlisten-Komponente:** Neue gemeinsame `SortableList` (plus `SortableLockButton`) bündelt Drag-and-drop, Lock-Zustand, Drag-Handle, Edit-Button und Delete-Button (nur entsperrt) inklusive Slots für Zeileninhalt, Zusatz-Aktionen, Vorschau und Leerzustand. Questlines-Liste sowie Inhalte- und Antworten-Listen im Editor nutzen sie jetzt.
- **Workout-Seed:** Die Questline „Workout" hat jetzt echten Inhalt statt Platzhalter: Begrüßung mit Antworten (Workout Builder, Skilltree, „Erst orientieren", „Später") und ein Orientierungs-Block (Skilltree, Skilltrees verwalten, Workout Builder, Fertig). Bestehende unveränderte Platzhalter werden einmalig ersetzt; eigene Inhalte bleiben unangetastet.
- **Seed-Questlines:** `Task`, `Workout`, `Food` und `Skills` (`trigger: manual`, `active: true`, je ein Platzhalter-Textblock) werden versioniert aus `data/questlines/seedQuestlines.js` angelegt; die Storyline-Buttons sind per Default auf `questline-seed-*` gemappt. Neue Seeds kommen nur beim Versions-Upgrade dazu, bestehende leere Seeds erhalten den Platzhalter einmalig.
- **Storyline-Demo (`/storyline`):** neuer narrativer Hauptbildschirm mit Verlauf (Narrator/Du), Chat-Eingabe mit Autocomplete (`wake`/`sleep`/`task`/`workout`/`food`/`skills` inkl. Synonymen) und Schnellstart-Buttons; Eingabe, Send-Button und Buttons sind deaktiviert, das Zahnrad öffnet eine `VueDraggable`-Liste (Reihenfolge; Stift = Icon/Titel/Questline). Intents in `data/storyline/storylineIntents.js`, Verlauf + `quickButtons` in `hgc-storyline` (`useStoreStoryline`, max. 200, lokal + Fullbackup, nicht im Sync), Rückweg-Pfeil zu `/questlines`.
- **Cover-Größen A–C (`/music`):** drei dense Radio-Buttons unter dem Cover schalten zwischen fast randfüllend (`a`), bisheriger Größe (`b`, Default) und einer Zwischengröße (`c`); gespeichert in `hgc-config.musicCoverSize`, mobil relativ (96/58/78 %).
- **Play/Shuffle in der Musikbibliothek:** Rechts in der Tab-Zeile (auf Höhe der Tabs, unter dem Refresh-Button) sitzen zwei gleich aussehende primäre Buttons für die geöffnete Playlist — Play und Shuffle (Fisher-Yates). Sichtbar nur bei gewählter Playlist, deaktiviert bei leerer Liste; der alte Play-Button im Detailkopf entfällt.
- **Rand-Design des Overlay-Players:** Im Zahnrad-Menü umschaltbar zwischen `fade` (Default: Blur-Background, Bloom per `drop-shadow`, radialer Transparenz-Verlauf), `soft` (leichter Verlauf + 6 px Blur), `classic` (runde Kante ohne Maske) und `hard` (eckig, harte Kante); gespeichert in `hgc-config.audioPlayerEdge`.
- **Zweite Ansicht der Player-Leiste:** Ein Chevron rechts neben X schiebt den Overlay-Player an den rechten Rand (gleicher Abstand wie unten), die Leiste schrumpft auf 108 px und blendet alle Controls außer X und Chevron in `overflow: hidden` aus; im Mini-Zustand sitzt der Chevron links von X und zeigt zurück. Zustand ist lokal, nicht persistiert.
- **Zurück-Button auf der Music-Bühne:** oben links in der linken Karte, halbtransparent dunkel (wie der Cover-Format-Button), führt per Router-Link nach `/music-library`.
- **Cover-Button in der Musikbibliothek:** Rechts neben dem Anzeige-Settings-Button im Kopf führt ein `mdi-album`-Button zur Music-Page (`/music`) — auf der Bibliotheks-Seite und im Dialog.
- **Inline-Player als dritte Card (`/music`):** `AudioPlayer` hat jetzt `variant="overlay"` (Default, fixierte Leiste) und `variant="inline"` (Karte im Seitenfluss, ~112 px, gleiche Features/Optik wie die beiden Panels). Auf `/music` übernimmt die Inline-Karte, die Overlay-Leiste ist dort ausgeblendet.
- **Schnellzeile im Settings-Menü:** Unter Profil/Freunde/Konto, durch eine Trennlinie abgesetzt, teilen sich zwei gleich breite Flächen die Zeile: links klappt ein Chevron den Header ein/aus, rechts sitzt der Website-Vollbild-Button. Der Vollbild-Button blendet beim Aktivieren zusätzlich den Header aus (und schließt das Menü); beim Beenden – egal ob per Button, ESC oder F11 – kommt der Header zurück. Das Menü bleibt beim Einklappen über den Chevron offen und schließt erst bei Klick außerhalb.
- **Eigene Lebensmittel:** Nutrition erlaubt eigene Foods pro 100 g (Makros + optionale Mikros), Suche mit „Eigenes“-Badge, Bearbeiten/Archivieren; gespeichert in `hgc-nutrition` (Schema 4, Sync/Backup).
- **Hanfsamen-Seed:** `Hanfsamen` (USDA FDC 170148, pro 100 g) wird beim ersten Laden als eigenes Lebensmittel angelegt; bestehende/gleichnamige Einträge werden nicht überschrieben.
- **Workout Builder:** „Show tags“ und „Show description“ im Playlist-Settings-Menü (beide Default an) blenden Tag-Chips bzw. Beschreibungen in Playlist- und Library-Einträgen aus; Alt-Configs mit `null` werden auf `true` normalisiert.
- **Workout Builder (Zustand):** Ein-/Ausklappzustand von Templates-, Filter- und Library-Section wird pro Gerät in `hgc-config` persistiert (kein Sync). Defaults: Templates/Filter offen, Library auf Desktop offen und auf Android zu.
- **Changelog im Frontend:** `/changelog` rendert `CHANGELOG.md` (Kopie über `scripts/sync-changelog.mjs` nach `frontend/src/data/changelog.md`, per `predev`/`prebuild`). Die Build-Nummer im Settings-Fuß ist jetzt klickbar und führt dorthin.
- **Changelog-Pflicht:** `CHANGELOG.md` im Repo-Root, erzwungen durch `.githooks/pre-commit` (`git config core.hooksPath .githooks`). Notausgang: `--no-verify`.
- **Profil-Level-Up-Animation:** Steigt das Profil-Level, erscheint eine große Animation; die Zahl springt sichtbar von der alten auf die neue Stufe (auf jeder Seite).
- **Skill-Stufen-Animation beim Tracken:** Im Stufenmodus erscheint der Stufen-Aufstieg direkt am auslösenden Track-Button (Log-Menü und Skill-Video).
- **Charakterwert „Ausdauer“:** Siebter Wert zwischen Weisheit und Vitalität (engl. *Endurance*, Kürzel `AUS`/`END`, ID `endurance`) – wählbar als Tree-Leitwert und pro Skill, zählt 1 Punkt je Mastery-Stufe wie die übrigen Werte. Erscheint auch in Statistik und Verlauf.
- **Button-Stil für Overlay-Buttons:** In den Skilltree-Einstellungen unter „Design“ wählbar zwischen „Primärer Rand“ (Rahmen in der Primärfarbe, Hintergrund wie der Node) und „Weich“ (randlos, translucent). Default ist der Primär-Rand; gilt für 3-Punkte-Menüs, Node-Zoom, Auf-/Zuklappen und die Kanten-Bubble.

### Geändert
- **Storyline-Ansichten:** Neuer Settings-Button **links neben „Informationen“** mit Modus-Auswahl und Verlauf-Auswahl. „User“ (Default) zeigt nur Dialoge, gewählte Antworten und ausgeführte Aktionen; „Dev“ blendet zusätzlich Questline-Starts mit Trigger und alle Antwortmöglichkeiten inkl. Trigger/Ziel ein. Der Verlauf lässt sich pro Öffnung leeren (Default) oder dauerhaft behalten und beim Zurückkehren anzeigen. Beide Einstellungen werden in `hgc-storyline` gespeichert und filtern den Verlauf dynamisch.
- **Storyline-Hinweis:** Die Box „Dein Weg durch den Club“ lässt sich im Settings-Menü per Checkbox „Hinweis anzeigen“ ausblenden; Einstellung ist default an und wird in `hgc-storyline` gespeichert.
- **Storyline-Archiv:** Jede Öffnung ist eine eigene Session. Im Behalten-Modus liegen ältere Sessions zunächst verborgen; ein Archiv-Button am oberen Rand lädt alle vergangenen Nachrichten nach. Im Dev-Modus trennt eine gestrichelte Linie die Sessions, mit „Ende der Session“ und „Anfang der Session“ inklusive Datum und Uhrzeit.
- **Storyline-Verlauf live:** Statt aller Blöcke beim Start wächst der Verlauf jetzt mit jedem angezeigten Block. Gewählte Antworten erscheinen als User-Nachricht, Seiten-/Skilltree-/URL-Aktionen als eigener Aktionstext (Narrator meldet sie über den Storyline-Event-Bus).
- **Antwort-Route:** Bei „Öffne Seite X“ gibt es im Antwort-Editor die Checkbox „Narrator nach dem Öffnen schließen“ (Default an). Aus bedeutet: Seite öffnet im selben Tab, der Narrator bleibt offen.
- **Lösch-Bestätigungen:** Blöcke und Antworten löschen jetzt immer über einen Bestätigungsdialog – sowohl in der Liste als auch im Detail-Dialog. Der Dialog bietet „Nicht mehr fragen“; der Haken gilt nur für diese Liste und nur, solange der umgebende Dialog offen ist.
- **Questline löschen:** nutzt denselben Bestätigungsdialog inklusive „Nicht mehr fragen“ (gilt für die Questlines-Liste).
- **Antwort-Löschbutton:** Im entsperrten Modus ist der Delete-Button bei Antwortmöglichkeiten rot hinterlegt (Test der hervorgehobenen Variante in `SortableList`).
- **Questlines-Liste:** Die Liste auf `/questlines` ist jetzt eine sperrbare `VueDraggable`; Drag-Handle und Delete-Button erscheinen nur im entsperrten Modus (Lock oben rechts). Löschen bleibt bestätigt. Die Reihenfolge wird als Array-Ordnung im Store gespeichert (`reorderQuestlines`) und löst bewusst keinen `updatedAt`-Bump aus.
- **Storyline-Start:** Beim Öffnen der Seite wird der Verlauf geleert und mit zwei kurzen Begrüßungsnachrichten neu gestartet; der Schnellstart enthält zusätzlich „Hilfe“ (`help`).
- **Questline-Inhalte löschen:** In der Inhalte-Liste hat jeder Eintrag rechts neben dem Stift einen Delete-Button, der nur im entsperrten Drag-Modus sichtbar ist.
- **Storyline-Questline-Verlauf:** Beim Start über einen Schnellstart-Button wird pro Questline-Inhalt eine eigene Verlaufsnachricht angelegt; oben links steht klein der Questline-Titel, darunter der Rich-Text des Blocks. Die Statusmeldung „Questline gestartet“ entfällt.
- **Storyline-Eingabe aktiv:** Eingabe, Send-Button und Schnellstart-Buttons sind wieder nutzbar; die Eingabe akzeptiert nur exakte Autocomplete-Intents (Wert/Label/Synonym) oder eine Auswahl aus der Vorschlagsliste, ungültiger Freitext wird verworfen. Schnellstart-Buttons starten ihre gemappte Questline manuell über den Narrator; ohne Mapping schreiben sie den Intent in den Verlauf.
- **Storyline-Rückweg:** Der Back-Pfeil auf `/storyline` nutzt jetzt dieselbe Optik wie der Storyline-Shortcut im Questlines-Header (`toolbar-btn`, flat, round, dense, primary); `WrapperHeader` hat dafür den neuen `back`-Slot.
- **Questline-Editor:** Jede aufgeklappte Expansion-Section zeigt direkt unter dem Header eine eigene Trennlinie; zugeklappt bleibt sie unsichtbar. Die Inhaltsbereiche (Sections, Titel/Trigger, Inhalt-Dialog) nutzen jetzt q-pa-md/q-card-section-Padding statt der engen 8-px-Custom-Abstände.
- **Inhalt-Dialog:** Der Textbereich hat oben rechts einen „Icon“-Button; er öffnet den neuen Cover-Subdialog für das alternative Bild (URL + Vorschau). Die frühere Bild-Expansion im Inhalt-Dialog ist entfernt.
- **Antwortmöglichkeiten:** Unter dem Inhaltstext sitzt eine sperrbare `VueDraggable`-Liste mit „+ Antwort“, Titel und Trigger/Ziel-Label; der Stift (immer) öffnet einen Subdialog mit Titel und Trigger-Select: „Nächster Schritt“, „Questline schließen“, „Öffne Seite X“ (dynamische App-Routen-Liste) oder „URL“ (extern, neuer Tab). Der Delete-Button erscheint nur im entsperrten Drag-Modus; Speichern verlangt Titel und gültiges Ziel.
- **Questline-Antworten im Narrator:** Der Dialog zeigt unter dem Text die Antwort-Buttons des aktuellen Blocks. „Nächster Schritt“/„Schließen“ steuern die Questline, eine App-Route öffnet im selben Tab (Dialog schließt), eine externe URL im neuen Tab (Dialog bleibt offen).
- **Questlines-Header:** Ein Pfeil-Button direkt rechts neben dem Info-Button verlinkt auf `/storyline`; `WrapperHeader` hat dafür den neuen Slot `info-actions`.
- **Questline-Editor kompakt:** Titel und Trigger stehen fest im Dialogkopf (je 50 %, mobil untereinander); darunter zugeklappte Akkordeon-Sections (Narrator, Sound, Inhalte) mit randlosen Headern und vollen Trennlinien, alle Felder dense. Der Narrator-Modus ist eine Checkbox „Charakterbild anzeigen“ (Default aus); Narrator-Name (optional, mit Info-Button zur Personifizierung) und Bild-URL stehen untereinander links, die Bild-Vorschau rechts daneben (124 px breit, Höhe deckungsgleich mit beiden Feldern), required-Felder nutzen `hide-bottom-space`.
- **Questline-Inhalt-Editor kompakt:** Der Rich-Text-Editor im Inhalt-Dialog startet einzeilig (`2.25rem`) und wächst automatisch mit dem Text; Toolbar bleibt dense, der Dialog-Body ist enger gesetzt.
- **Questline-Inhalte als Liste:** Die Inhalte-Section zeigt statt der aufgeklappten Editoren eine gesperrte `VueDraggable`-Liste (Lock-Button wie Workout-Playlist); Drag-Handle nur entsperrt, Titel aus dem Text, Stift öffnet den Inhalt-Dialog (Rich-Text + optionales Bild) mit „Block löschen“ und „Fertig“.
- **Questline-Sounds pro Questline:** Im Editor stehen „Next Dialog Sound“ (Aus/RLG Next Button) und „Questline Background Music“ (Aus/RLG Moments) je 50 % in einer Zeile (mobil untereinander); die Background Music looped während der Questline. Das globale Sound-Zahnrad der Seite enthält nur noch die Lautstärke; Alt-`introSound` wird beim Laden automatisch zugeordnet.
- **Skill-Node-Randbuttons im Node-Look:** Baum/Zweig einklappen, Node-Zoom und 3-Punkte teilen sich eine Klasse: Hintergrund wie die Node-Fläche, 1-px-Rahmen in der Node-Rahmenfarbe (statt Primärfarbe), Textfarbe geerbt. Die Tooltips heißen jetzt „Von oben einklappen (Baum)“ und „Von unten einklappen (Zweig, N Nodes)“.
- **Status im Detail-Panel:** Der Status-Chip ist jetzt der einzige AN/AUS-Schalter – Klick wechselt zwischen „Aktiv (AN)“ und „Verfügbar (AUS)“, das Auswahlmenü entfällt. „Gesperrt“ ist nicht klickbar. „Gemeistert“ ergibt sich aus der Mastery und bleibt als Gold-Look am Node und an den Kanten erhalten, nur gedämpft; der Chip zeigt dann „Gemeistert (AN/AUS)“, und ein gemeisterter Skill wird nie wieder gesperrt.
- **Button-Stil im Skilltree:** „Button-Stil“ ist jetzt ein einzeiliger Toggle „Rand“ / „Weich“ im Design-Menü. „Weich“ entfernt den Rahmen an allen vier Randbuttons der Skill-Nodes, „Rand“ behält ihn wie bisher.
- **Node-Randbuttons einheitlich:** 3-Punkte-Menü, Node-Zoom und die beiden Einklapp-Buttons (Baum oben links, Zweig unten links) teilen sich jetzt ein Design – gleiche Größe, Rahmen, Fläche, Schatten, Hover und Icon-Größe (etwas kleiner als Quasars Standard). Unterschiedlich sind nur Icon, Position und Tooltip; die Einklapp-Buttons sitzen jetzt gespiegelt halb über den linken Ecken (bei „Kreise am Rand“ weichen sie wie der Zoom-Button nach innen), zugeklappt wächst der Zweig-Button weiterhin zur Zahlen-Pille.
- **Skill-Liste als Komponente:** Die globale Skill-Liste der Bibliothek lebt jetzt in `SkillList.vue` (Suche, Vorschläge, Zeilen, optionaler Sprung-Button) und wird von Bibliothek und Skills-Seite gemeinsam genutzt. Rarity/Status/Fokus-Badges gibt es zusätzlich als `SkillDetailBadges.vue` für die Skills-Seite.
- **Skills-Section in der Bibliothek:** Der Eintrag heißt nur noch „Skills" (Caption mit „Demo" entfernt) und trägt rechts vom Chevron einen reinen Icon-Button, der die Skills-Seite öffnet (Klick stoppt die Expansion, Tooltip statt Label).
- **Bearbeiten-Bubble an Verbindungen:** Der 3-Punkte-Button sitzt nicht mehr auf 50 % des Pfads, sondern gleitet beim Hover entlang der Linie: Er sitzt mittig auf dem mausnächsten Punkt der Kante (Pfad-Sampling), ohne Versatz daneben/darüber. Liegen mehrere Kanten übereinander, erscheint nur eine Bubble – nach Priorität prerequisite > recommended > possibility > related.
- **Fokus-Auswahl im Detail-Panel:** Das Fokus-Menü zeigt pro Stufe dasselbe Badge wie der Skill-Node (Ziel-Icon + Stufe) und ist absteigend sortiert: Primärer Fokus (1), Sekundärer Fokus (2), Beobachten (3), Kein Fokus (`mdi-target-off`, unten). Gespeicherte Werte bleiben unverändert (3 = stärkster Fokus), nur die angezeigte Stufe und die Labels sind neu. Das Badge am Node glüht jetzt in allen drei Stufen in der Fokusfarbe – bei F1 am stärksten, F2 mittel, F3 leicht.
- **Button-Größe am Canvas:** Overlay-Buttons (3-Punkte, Zoom, Baum/Zweig, Kanten-Bubble) wachsen jetzt mit dem Canvas-Zoom (`20 px × Zoom`) und werden nur noch von zwei viewport-relativen Grenzen gestoppt – 1,15 % (Min) und 5 % (Max) der Viewportbreite. Kein fester px-Deckel mehr; beim Reinzoomen bleiben sie proportional, beim Rauszoomen zu klein ist ausgeschlossen. Die Grenzen folgen einem Fenster-Resize.
- **Reveal der Node-Buttons:** Alle vier Randbuttons (3-Punkte, Zoom, Baum/Zweig) blenden jetzt identisch ein und aus – gleiche Auslöser (Hover, Fokus, geöffnete Detailauswahl, 2x-Ansicht) und dieselbe 0,15-s-Blende wie der Zoom-Button. Auf Touch erscheinen sie erst nach dem Antippen des Nodes; zugeklappter Zweig, aktive Isolation und ein offenes Menü bleiben dauerhaft sichtbar.
- **Einheitliche Zoom-Logik für alle Canvas-Buttons:** Statt drei verschiedener Verhalten (18–30 px geklemmt, gar nicht skaliert, fixe 22 px) nutzen jetzt 3-Punkte, Node-Zoom, Auf-/Zuklappen und Kanten-Bubble dieselbe Größe: 18 px Boden, 20 px bei 100 % Zoom, 36 px Deckel ab 180 %. Die Auf-/Zuklapp-Chevrons sind damit bei starkem Herauszoomen nicht mehr 4 px klein.
- **Anzeigefelder ohne Slot-Grenze:** Statt fester 6 Felder wächst die Zahl der „Charakterpunkte“-Karten mit den vorhandenen Werten – aktuell 7, weitere Werte kommen automatisch dazu. Der Hinzufügen-Dialog zeigt alle noch nicht gewählten Werte.
- **Kürzel zweisprachig:** Deutsch `AUS` (Ausdauer) und `VIT` (Vitalität), englisch `END`/`VIT` – abhängig von der Browsersprache.
- **Header-Settings (Design):** Einheitliche Abstände zwischen den Feldern – jede Optionszeile 4 px oben/unten, Abschnittstitel 8 px; Inline-Sonderabstände (z. B. `padding-bottom: 8px` an Farbfeldern) entfernt.
- **CounterPopup (Zahlen-Picker):** Neues Design **Version 2** (Stepper-Reihe −5 − + +5, weitere Schritte expandieren nach außen); umschaltbar in den Header-Settings unter „Design“ (`counterPopupVersion`, Default 1 = klassisch). Gilt überall, wo `CounterPopup` hängt (u. a. Dailies).
- **Workout Builder (Counter):** `CounterPopup` sitzt jetzt an Sätze, Reps, s/Rep und Gewicht (Sets-Edit), an den Wiederholungen (Workout, rechts vom „/“) und am +-Button der Reps-Zeile. Der „Log reps“-Dialog ist entfernt, Tutorial-Reps laufen direkt über den Zähler.
- **Video Player (Overlay):** Das Overlay bleibt sichtbar, solange die Maus über dem Player steht, und blendet erst nach Inaktivität aus (4 s nach Verlassen). Ein offenes Burger-Menü (samt Lautstärke-Karte) wird beim Ausblenden mitgeschlossen. Hover-Karte direkt über dem Mute-Button mit Lautstärke-Slider (Desktop).
- **Tastatur:** Leertaste = Play/Pause – auch bei offenem Player-Menü; Ausnahme ist der fokussierte Mute-Button (dann native Auslösung).
- **Sets-Menü im Player:** Sätze und Reps sind read-only-Felder mit `CounterPopup` (+1/±2/±5 direkt am Feld); Check-Button hat jetzt einen Tooltip.
- **Video Player (Fullscreen):** Beim Verlassen wird nicht mehr die alte Scroll-Position wiederhergestellt, sondern der Viewport auf den Player zentriert (`centerPlayerInViewport`); im Builder landet die Seite dadurch unten beim Video. Gilt für Button- und Esc-/Browser-Ausstieg.
- **Video Player (Autostart-Regel):** Videos starten nie automatisch – auch nicht beim Page-Reload; `autoplay` ist deprecated und wird ignoriert, es wird immer nur gecuet/vorgeladen. Play nur über explizite Nutzeraktion (`playRequested`).
- **Lautstärke global:** neues Geräte-Setting `volume` (Default 50 %) in `hgc-config`; Video- und Musik-Player starten damit, Hover-Slider/Pfeiltasten/native Controls und der Musik-Slider schreiben den Wert zurück.
- **„Konstitution“ heißt jetzt „Vitalität“:** Anzeigename in Auswahl, Badge, Profil und Statistik; die gespeicherte ID bleibt `constitution`, damit bestehende Trees und Sync-Daten unverändert weiterlaufen (Kürzel `VIT`).
- **Gleiche Abstände im Header:** Die rechten Header-Buttons sitzen in einem gemeinsamen Cluster mit `gap: 4px`; der Dark-Mode-Toggle wird um seine 12-px-Innenabstände negativ ausgeglichen, sodass alle fünf sichtbaren Abstände gleich wirken.
- **Info-Dialog der Herausforderungen neu:** Gegliedert in Lead, „So funktioniert's" (4 Schritte), Modi, Arten und Regeln/Login-Hinweis, mit Icons und kompakter Typografie; neue Texte unter `ChallengesPage.info.*` (DE/EN).
- **Herausforderungen-Seite:** Reload wandert vom Kopf in die aktive Challenge-Liste (oben rechts); die Intro-Zeile enthält nur noch den „Herausfordern"-Button, Titel/Description sind ausschließlich über den Info-Button im Header erreichbar.
- **Music-Page-Layout:** Der Grid-Bereich ist gedeckelt (`calc(100dvh - 250px)`, scrollt bei Bedarf), damit der Inline-Player immer sichtbar bleibt; unter 900 px stapeln die Karten, der obere Bereich scrollt und der Player belegt `20dvh` am unteren Rand.
- **Settings-Sektion heißt „Design":** Der Titel „Layout & Erscheinungsbild" im Settings-Menü ist durch „Design" ersetzt (in beiden Sprachen verständlich); Caption „Darstellung und Farben" bleibt.
- **Player-Expand je nach Zustand:** Ohne laufenden Titel öffnet der Button im Audio-Player die Musikbibliothek (`/music-library`), mit Titel weiterhin die Music-Page (`/music`); Tooltip passt sich an.
- **Header verschwindet synchron im Vollbild:** `hideHeaderInstantly()` (Store-Flag `instant` + `.layout-header--instant`) schaltet die 0,3-s-Transition beim Eintritt ab; Header-Button und Settings-Schnellzeile nutzen ihn, die normale Reveal-Animation beim Austritt bleibt.
- **Vollbild-Direktzugang:** Im Layout-Header sitzt jetzt ein Website-Vollbild-Button direkt neben dem Ausblende-Chevron (Reihenfolge: Settings → Chevron → Vollbild); beim Aktivieren geht der Header mit aus, bei ESC/F11 wieder an (`composables/useWebsiteFullscreen.js`). Auf `/music` erscheinen bei verstecktem App-Header rechts neben dem Design-Button zusätzlich Chevron (Header einblenden) und Vollbild.
- **AudioPlayer-Hintergrund:** Leiste und Inline-Karte nutzen jetzt den halbtransparenten Primär-Hintergrund der Music-Panels (`color-mix` 6 %) statt der schwarzen Standard-Karte.
- **`toolbar-btn` als Button-Grundregel:** Der Format-Button am Cover, der Design-Button im Playlist-Kopf, der Play-Button der Musikbibliothek und **alle** Buttons des AudioPlayers (Leiste, Inline-Karte, Einstellungs-Menü) tragen die Klasse jetzt; sie entfernt im Dark Mode den Default-Rahmen/-Schatten. Regel in `AI-README.md` §9.9 festgehalten: jeder Standard-Button bekommt `toolbar-btn`.
- **Layout-Header:** Der Ausblende-Chevron sitzt jetzt ganz rechts außen und ist immer sichtbar; der Settings-Button rückt einen Platz nach links. Der frühere 12-px-Abstand des Chevrons entfällt (der Rand kommt vom Toolbar-Padding).
- **Music-Seite (`/music`) zweispaltig und randlos:** links die Bühne mit Cover (max. 380 px, zentriert, Format-Select) und einzeiligem Titel/Interpret/Dateiname (Ellipsis, voller Text im Tooltip), rechts die Playlist als Liste (Nummer bzw. Equalizer-Icon, Titel, Meta-/dritte Zeile, Play/Pause, Hover/Active); beide Spalten 50/50, ab 900 px nebeneinander, darunter gestapelt; beide Panels sind gleich hoch (auch bei leerer Playlist). Im Playlist-Kopf steht die Titelanzahl jetzt links in grauen Klammern mit primärfarbener Zahl, rechts öffnet ein Design-Menü: **Default** (Karte + Margin + Seitenkopf), **No header** (Karte + Margin, ohne Kopf) und **Fullscreen** (randlos ohne Karte/Kopf + Browser-Vollbild), dazu der Toggle „Karte anzeigen" (dann 800-px-Wrapper mit Margin und gleichem Innen-/Außenabstand von 16 px). Der Ausgangszustand bleibt der bisherige freie Look. Diese Kombination ist ab jetzt der kanonische Default-Wrapper für randlose Seiten.
- **Page-Wrapper variabel:** `WrapperCard` hat jetzt `width` (`narrow` = 800 px, Default | `full`), `margin` (Default an; `false` = randlos), `appearance` (`auto` | `plain` | `outline` | `elevated`) und `no-header` (unterdrückt den eingehängten `WrapperHeader`). Defaults reproduzieren das bisherige Verhalten — keine Seite ändert sich ungefragt.
- **Header-Verhalten auf zwei Optionen reduziert:** „Normal“ (Header sichtbar, Chevron blendet aus) und „Beim Scrollen ausblenden“. Die Option „Automatisch ausblenden“ entfällt — ein Ausblenden von selbst gab es nicht, nur die Handlung. Der Chevron im Header ist jetzt immer sichtbar und blendet in beiden Modi aus; die Zugänge zum Zurückholen (Chevron, 3-Dots-Menü, Pull) erscheinen unabhängig vom Modus.
- **Kalorientracker:** Der Datumsswitch hat jetzt denselben „Heute“-Button (`my_location`) wie Statistics/Dailies; sichtbar, sobald ein anderer Tag gewählt ist.
- **Video Player:** Speed-Slider aus dem Workout Builder in das Burger-Menü des Players verschoben (eigener Speed-Button mit Slider-Menü); funktioniert in allen Player-Einsätzen.
- **Workout Builder (Klick auf Eintrag):** Playlist- und Library-Einträge laden das Video nur noch in den Player (Cue/Preload); gestartet wird ausschließlich über den Play-Button. Ein evtl. offener Play-Wunsch des vorherigen Videos wird dabei verworfen (`preloadOnly()`).
- **Workout Builder (Playlist-Zeile):** Die untere Toolbar-Zeile wird nur noch gerendert, wenn sie Inhalt hat – bei `follow` mit einem Durchlauf im View-Mode entfällt sie komplett (`hasPlaylistToolbar`). Der 3-Punkte-Button wandert in genau diesem Fall in die Kopfzeile (rechts), sonst bleibt er wie bisher unten rechts. Menü-Inhalt liegt jetzt in `components/workout/PlaylistEntryOptions.vue`.
- **Templates:** Der Delete-Button fragt jetzt per Dialog nach („<Name> wirklich löschen?“) statt sofort zu löschen.
- **Templates:** Das Session/Daily/Weekly-Badge ist im Edit-Mode ein Select-Chip (`toolbar-btn`) mit Chevron im Label, das beim Öffnen rotiert: Klick öffnet die Modi direkt am Chip (ohne den Eintrag auszuwählen); der separate `tune`-Button entfällt.
- **Workout Builder (Sets im View-Mode):** Anzeige `Sets: [Satz-Chips] × 12 Reps × 10 kg` – Reps dynamisch, Gewicht nur wenn > 0. Die Satz-Chips erscheinen **nur im View-Mode**; im Edit-Mode stehen dort stattdessen Sätze×Reps-Inputs, s/Rep und ein Gewichtsfeld (`weight` am Playlist-Item, 0–999 kg, 1 Dezimalstelle), getrennt durch vertikale Trenner.
- **Workout Builder (Sets):** Der **letzte erledigte Satz** hakt die Zeile automatisch ab (Commit). Manuelles Uncheck bei vollständig erledigten Sätzen fragt nach: die Sätze bleiben erledigt, der Tag wird aber nicht getrackt (Dialog „Aus der Statistik entfernen?“).
- **Workout Builder (Sets-Design):** Satz-Chips ohne Rahmen, mit soft-grauem Hintergrund (erledigt weiterhin primary); ±-Chips nutzen dieselbe graue Fläche mit 50 % Opacity. In der Reps-Zeile ist „Reps: x“ selbst der Button für den CounterPopup – der separate +-Button entfällt.
- **Workout Builder (Options-Button):** Der 3-Punkte-Button der Playlist- und Library-Einträge nimmt jetzt die volle Kartenhöhe am rechten Rand ein (28 px breit, kleineres Icon). Das Offline-Icon sitzt als Badge oben rechts auf dem Button; das Menü startet mit einer Status-Sektion („Offline verfügbar“/„Nur online“) plus Trenner zu den Aktionen. Die Kopfzeilen-Variante für leere Toolbar-Zeilen entfällt.
- **Workout Builder (Listen):** Playlist-/Library-Titel über i18n (`workoutBuilder.playlistTitle`/`libraryTitle`) und innerhalb ihrer Kopfzeile unten ausgerichtet (`align-self: flex-end`), die Buttons bleiben mittig. Library-Chevron: Button bleibt 36 px, Icon jetzt 24 px, ohne Rahmen (`flat`/`unelevated`).
- **Workout Builder (Sets):** Neben den Satz-Chips sitzen −/+ Chips (leicht grau/transparent) zum Entfernen/Hinzufügen von Sätzen; im Player-Menü wachsen die Chips zentriert (ab 240 px horizontal scrollbar). Entfernen nimmt bevorzugt einen unerledigten Satz (Indizes rutschen nach); sind alle Sätze erledigt, fragt ein kurzer Dialog nach.
- **Video Library (Add/Edit):** „Type“ sitzt jetzt direkt rechts neben „Duration“ in einer Zeile (`row` + zwei `col`), „Category“ folgt darunter.
- **Workout Builder (Listen):** Trainingsart als Full-Width-Select, Titel/Description mit 2-Zeilen-Clamp + „mehr“, Meta-Icons rechts, kompaktere Android-Typografie, 3-Dots kompakter, Wiederholungsfeld nur bei mehr als einem Durchlauf; Library-Chevron auf allen Größen (Desktop einklappbar, Zustand in `hgc-config` persistiert; Default Desktop offen / Android zu), Lock- und Check-all-Button primary bei aktivem Zustand; Playlist-Header mit Settings-Menü (Checkbox-Spalte) statt „Playlist display“.
- **Templates & Listen:** Chevron und Titel bilden je Section **einen Button** – zugeklappt randlos/voll (kein Außenabstand, kein Radius, 40 px), aufgeklappt mit Padding, 6 px Radius und voller Breite bis zu den Aktionen rechts. Playlist-/Library-Kopf-, Filter- und Templates-Header-Buttons sind jetzt quadratisch mit 6 px Radius (kein Rand) statt rund, durchgehend 36 px (Filter-Aktionen ohne dense); die Share-/Duplicate-/Delete-Buttons in Template-Einträgen bleiben rund und sind echt zirkelrund. Filter hat zwei Zeilen (Toggle oben, Toolbar unten mit `hide-actions`/`v-model:search-open`). Templates-Header-Buttons (Edit/Settings) nur aufgeklappt, 36 px. Trenner Filter ↔ Listen eingerückt, 50 % transparent. Session/Daily/Weekly steht immer neben der Video-Anzahl; Playlist/Library bekommen rechtes Padding nur bei sichtbarem Scrollbalken.
- **Video Library Filter:** „Duration / Type“ zeigt **Alle**, wenn alle drei Typen oder keiner ausgewählt ist (statt der Typ-Liste).
- **Workout Builder (Außenabstand):** Der Listen-Bereich (Playlist + Library) hat auf Desktop 16 px Padding rundherum – deckungsgleich mit dem Section-Padding von Templates/Filter; auf Android bleibt es kompakt bei 8 px.
- **Version 0.8.0** in `frontend/package.json` (Minor = Roadmap-Meilenstein V0.8).
- **Doku-Struktur:** `TODO.md` neu aufgebaut (nur offene Todos, nach Bereich gruppiert); alles Erledigte und alle alten Brainstormings liegen unverändert in `TODO-ARCHIVE.md`. Rollen von TODO / Changelog / `/changelog` / AI-README stehen im Kopf der TODO.
- **Doku:** `SYSTEM-MAP.md` §0 vergleicht die Auslieferungsebenen PWA / APK / Desktop (Build, Update-Weg, Offline, Dateizugriff, Benachrichtigungen) und benennt die je Ebene zu ersetzenden Stellen (`browserNotifications.js`, `localFileSystem.js`, `custom-sw.js`).
- **Musikbibliothek:** Zahnrad im Header/Seitenkopf; Titel- und Interpret-Anzeige wahlweise aus Metadaten, Dateiname oder Dateiname vor/nach „-“; Interpret kann ausgeblendet werden, Dateinamen wahlweise mit/ohne Endung. Optionale dritte Zeile (Album, Genre, Jahr, Genre+Jahr, Tags, Ordner, Dateiname, Pfad). Gilt für Bibliothek, Playlist, Player und `/music`. Alt-`musicTrackLabel` wird migriert.
- **Audio-Player-Menü:** Musikbibliothek-Link jetzt oben im Playlist-q-menu; darunter Playlist-Suche und aktuelle Queue.
- **Musik-Meta-Zeile:** Ist der angezeigte Interpret identisch mit dem Titel, wird er nicht doppelt angezeigt.
- **Skilltree-Skalen:** Mastery maximal 10.000, XP maximal 3.000, Stufen entsprechend angepasst; bestehende Werte werden einmalig migriert (Stufen bleiben erhalten).
- **„Track video“ im Skill-Inhalt:** nutzt dieselbe Belohnungs- und Stufenlogik wie „Fortschritt loggen“, inklusive Animationen.
- **Verwandt-Verbindungen:** Ohne anvisierten Skill sind sie kaum noch sichtbar (6 % Deckkraft, nicht entfernt); bei Hover oder geöffnetem Detail-Panel leuchten sie wie bisher auf.
- **Header-Node-Panel:** „Mehrzeilig“ und „Als Teil-Tree anbieten“ sind jetzt ein klar getrennter Optionsblock mit Beschreibungstexten und Abstand statt zwei eng gestapelter Schalter.
- **Branch-Isolation-Chevron:** Der Button oben links („Alles darüber einklappen“) erscheint nur noch bei Hover, Fokus oder geöffnetem Detail; auf Touch-Geräten nicht mehr dauerhaft.
- **Neuer Skilltree:** Das Start-Layout besteht jetzt aus einem Header („Neuer Bereich“) und einem darunterliegenden Skill („Erster Skill“), verbunden per Voraussetzung – statt zwei Skills.
- **Skilltree-Verwaltung:** Die Liste im „Skilltrees verwalten“-Menü ist eine scrollbare Karte (max. 45 vh), „Anlegen“ bleibt sichtbar. Neue Trees übernehmen den eingegebenen Namen für Header und ersten Skill.
- **Verwaltungsseite:** Zweite Ansicht unter `/skill-tree/manage` (800-px-Karte) mit derselben Verwaltungs-Komponente; Mobil öffnet der Toolbar-Button diese Seite, Desktop weiter das Menü.
- **Header-Menü:** Rechts außen ersetzt ein „Ansicht & Layout“-Button (Cover-Format-Icon) Chevron und Vollbild; sein Menü bündelt Header ausblenden, Vollbild und Seitenwechsel. Die Seiten-Auswahl zeigt ohne Treffer wieder „Seite wechseln“.
- **Skilltree-Bibliotheksmenü:** Ein Chevron oben rechts schaltet die Menübreite zwischen 320 px und doppelter Breite (640 px, mobil begrenzt); der Zustand wird beim Öffnen zurückgesetzt.
- **Skilltree-Liste:** Statt der Zeile „Charakterwert: …“ zeigt ein kompaktes Badge rechts in der Zeile den Charakterwert samt Punkten (z. B. „Stärke 6“); ohne zugeordneten Wert bleibt die Zeile ohne Badge.
- **Skilltree-Zoom:** Herauszoomen endet jetzt bei 0,2 statt 0,1; die Node-Menü-Buttons (3 Punkte) behalten dabei mindestens 90 % ihrer Größe (~18 px) statt auf 10 px zu schrumpfen.
- **Zweite Skilltree-Toolbar rechts:** Ist der Main-Header ausgeblendet, sitzt am rechten Rand eine eigene Karte in derselben Optik wie die linke Toolbar (Border, Padding, gleiche 24-px-Abstände) mit genau einem Button. Er zeigt das Aspect-Ratio-Icon und öffnet dasselbe Menü „Ansicht & Layout“ (Header anzeigen, Vollbild, Seitenwechsel); bei sichtbarem Header entfällt die Toolbar ganz. Mobil liegt sie unten rechts.

### Behoben
- **„Große Verwaltungsansicht" im Skilltree-Menü:** Der runde Icon-Button erbte `flex: 1` und `justify-content: flex-start` der Text-Buttons und wurde dadurch breitgezogen; Icon-Buttons haben jetzt eine eigene Modifier-Klasse (natürliche Größe, zentriertes Icon).
- **Skills-Kopf in der Bibliothek:** Die Side-Section von Quasar stapelt ihre Kinder (column) – Chevron und Pfeil-Button standen dadurch untereinander und ragten aus der Kopfzeile. Der Kopf ist jetzt explizit eine Zeile (row, kein Side-Padding).
- **Storyline-Hinweis-Checkbox:** Fehlende oder `null`-Werte für `showHint` werden als „an“ normalisiert. Die Checkbox ist damit standardmäßig aktiviert und die Hinweis-Box sichtbar; der korrigierte Wert wird beim Laden gespeichert.
- **Status-Chip-Icons:** „Verfügbar“ und „Aktiv“ nutzten Material-Icon-Namen statt `mdi-*` und blieben dadurch leer (der Chip zeigt ohnehin nur noch Schloss/Stern).
- **Header verschwand im Modus „Normal" beim Pannen:** Der SkillTree rief `hideHeader()` unabhängig vom Modus auf. Automatisches Ausblenden läuft jetzt ausschließlich über `hideHeaderOnScroll()` (no-op außer im Modus `scroll`); Scroll/Wheel nutzen sie ebenfalls. In „Normal" blendet der Header nur noch auf Klick (Chevron, Menü, Vollbild).
- **Player-Vollbild vs. Website-Vollbild getrennt:** Der Player reagierte auf *jeden* Dokument-Fullscreen, deshalb sah „Vollbild" im Header-Menü (und Skilltree-Toolbar/RLG-Settings) aus wie der Player-Vollbild-Button. Das Player-Layout wird jetzt nur noch vom Button im Player-Overlay gesetzt (`ownsDocumentFullscreen`); Website-Vollbild blendet weiterhin nur die Browser-Chrome aus und lässt den Player in Normalgröße.
- **YouTube-Video sprang nach ~1 s aufs Thumbnail zurück:** Der Player beobachtet jetzt die Wiedergabe-Identität (`id` + YouTube-ID + lokaler Pfad) statt der Objekt-Referenz; Eltern (SkillTree) bauen die `video`-Prop bei jedem Render neu. Zusätzlich cached `resolveSkillVideo()` seine Rückgabe — sonst lud der Player bei jedem Render neu (Thumbnail, Wiedergabe von vorn).
- **Workout Builder (Playlist-Zeile):** Video-Einträge (`follow`) mit nur einem Durchlauf und ohne Edit-Mode zeigten fälschlich „Reps: 0 +“ – der Tutorial-Zweig war ein `v-else`-Fallback. Er greift jetzt nur noch bei `tutorial`.
- **Video-Fullscreen-Scrollbalken:** `html`/`body` bekommen im Fullscreen jetzt tatsächlich `overflow: hidden` (die `:global(...)`-Selektoren waren in einem globalen Style-Block ungültig); der Fullscreen-Container füllt per `inset: 0` statt `100vw/100vh`.
- **Versionsnummer im Settings-Fuß:** Text wieder auf die vorherige Schriftgröße gebracht; der Button bleibt kompakt innerhalb der bestehenden Zeilenhöhe.
- **Build-Nummer im Settings-Fuß** bleibt rechtsbündig: Der PWA-Prüf-Button hatte per `margin-left: -8px` alle Buttons im Footer nach links gezogen, inklusive der neuen Changelog-Verlinkung.
- **Detail-Panel und Skill-Node aktualisieren nach dem Tracken live:** Balken, Stufen-Text und Badges ziehen sofort nach; die Balken bekommen einen kurzen Schub/Bounce, der Node pulsiert.
- **Einzelanimationen sind nicht mehr bei 100 gedeckelt:** Auch größere Mengen (z. B. 120) werden vollständig hochgezählt und als Einzelzahlen gespielt.
- **Skilltree-Menü wuchs nur als leere Hülle:** Im breiten Modus (640 px) blieb der Inhalt auf 320 px, weil der Scoped-Selektor am teleportierten `q-menu` ins Leere lief. Die Breite läuft jetzt über `--skill-tree-menu-width`; Liste, Zeilen, Badges und Eingabefelder nutzen die volle Breite.

---

## [0.8.0] — Stand 17.11.2026

### 17.11.2026 · Build 105
- **Systemkarte** (`/system-map`): Nutzer-Ansicht der Punkteflüsse — woher Skill-XP und Mastery kommen, wie Charakter-XP entsteht, welche Regeln für Charakterwerte gelten. Inklusive Live-Aufschlüsselung der eigenen Werte und Level-Balken.
- **Tools-Test** (`/tools-test`): neun read-only Selbsttests (Speicher, Registry-Keys, XP-Konsistenz, Skill-Grenzen, Vollbild, Dateizugriff, Benachrichtigungen, Sync, Speichergröße).
- **Reward-Animationen**: XP, Mastery, Skill-Stufe, Profil-Level und „Gemeistert" nach WoW-Vorbild — zentral konfiguriert, mit Verlaufs-Text, Funken und Blitz bei den großen Ereignissen. Auf der Testseite als reine Vorschau (bucht nichts).
- **Profil: XP-Einstellungen**, **Musikseite** und **Skilltree-Track-Progress** überarbeitet.
- **Videoplayer-Fullscreen** blendet den App-Header jetzt explizit aus, statt sich auf die z-index-Reihenfolge zu verlassen.

### 17.11.2026 · Build 104
- **Share-Service v0.1** (Gast-Links), **Credits-Seite**, Security-Patch 1.

### 17.11.2026 · Build 103
- **Android-UI-Überarbeitung**: Workout Builder, Skilltrees und Video Library auf schmalen Screens.
- **Header-Titel** (WrapperHeader): verfügbare Breite wird gemessen statt pauschal abgezogen — zweiteilige Titel bleiben einzeilig.

### 16.11.2026 · Build 102
- **Ungelesen-Markierungen** im Chat inkl. Symbol, **Challenges-UI** überarbeitet.

### 14.11.2026 · Build 101
- **Mehrpersonen-Challenges**, **Questline-Tool v0.1**, **Skillpunkte / Skill-Stufen / Mastery-Typen**, zentraler Offline-Service.

### 13.11.2026 · Build 96–100
- **Sync-Protokoll überarbeitet** (protokollierte Läufe, Merge-Safety) und **globales Einstellungsmenü** neu strukturiert (96–97).
- **Workout-Tracking** überarbeitet (98).
- **Chat-Fenster v0.1** als Demo inkl. Korrekturen (99–100).

### 12.11.2026 · Build 95
- **Profilseite v0.1** (Live-Statistiken, Werte, Anzeigefelder), **Freunde-Seite v0.1**, erste **Challenge-Typen**.

### 10.11.2026 · Build 94
- **Musik-Player** überarbeitet: Ordnerverbindung (File System Access), erweitertes Overlay, Songliste, eigene Musikseite.
- Erste **Skilltree-Workout-Builder**-Anbindung.

---

> **Ab hier nur aus den Commit-Messages rekonstruiert** — keine funktionale
> Zusammenfassung, sondern die Kurzfassung dessen, was im Commit stand.

### 09.11.2026 · Build 93
- Skills-Section im Skilltree, Workout-Builder-Templates mit Checkbox, Video-Checkoff, Sessions mit Reset.

### 09.11.2026 · Build 92
- Skilltree i18n (DE).

### 08.11.2026 · Build 91
- Skill-Node-Expansion, Seltenheits-Detailpanel, Auto-Sync-Merge-Fix, Duplikat-Fix in der Video Library, Gewicht bei Reps, persönliche Notizen, Quests-Überarbeitung.

### 06.11.2026 · Build 90
- Mikronährstoff-Chart auf der Nutrition-Seite.

### 06.11.2026 · Build 89
- Nährstoff-Synonyme, Rezeptbibliothek, korrigierte Quellen-Kategorien, erweiterte Skilltree-Verbindungen.

### 03.11.2026 · Build 88
- EmojiPicker, externe Links im Skilltree, Header-Reveal-Rework.
