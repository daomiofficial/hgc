# HGC — TODO-ARCHIVE

> Historischer Stand: komplettes TODO.md vom 18.11.2026, unverändert übernommen.
> Hier liegt alles, was **erledigt** oder **verworfen** ist, plus alte Brainstormings.
> Aktuelle Todos stehen in TODO.md. Nichts hier löschen, nur ergänzen.

---

# HGC – TODO

## Versionslogik x.x.x.x (Konzept 21.10.2026)

Format: `MAJOR.MINOR.PATCH.BUILD`. **Globale Quelle ist `frontend/package.json` ("version")** – dort steht die manuelle Zahl, die Build-Nummer wird beim Bauen automatisch aus git ergänzt. Anzeige unten rechts im Settings-Menü, klein/grau: `V0.5.0.153`

| Stelle | Beispiel | Bedeutung | Wer pflegt sie? |
|---|---|---|---|
| 1. Major | `0` | Neubau/Bruch – bei HGC lange 0 | manuell, sehr selten |
| 2. Minor | `5` | Roadmap-Meilenstein V0.x (V0.6 → 6) | manuell, **einmal pro Phase**: `npm version 0.6.0 --no-git-tag-version` (aus `frontend/`) |
| 3. Patch | `0` | Hotfix/Korrektur innerhalb der Phase | manuell, nur wenn nötig (sonst bleibt 0) |
| 4. Build | `153` | Anzahl der Commits (`git rev-list --count HEAD`) | **automatisch – nie anfassen** |

- **Hybrid**: nur Minor/Patch sind manuell (brauchen Meilenstein-Semantik), die Build-Nummer zählt sich pro Commit selbst hoch und kann nicht vergessen werden.
- Der Stand gilt erst nach dem Bauen (`quasar dev`-Neustart bzw. `npm run build`) – das Handy zeigt immer die Nummer seines letzten Builds. Wer den aktuellen Code baut, bekommt die höchste Nummer; uncommittete Änderungen erhöhen sie erst nach dem Commit.
- Keine andere Stelle trägt eine Versionsnummer: `src-pwa/package.json` (1.0.0) ist nur Quasar-Scaffold und wird nirgends ausgewertet. `package-lock.json` folgt package.json automatisch (mit `npm version`).
- Umsetzung: `quasar.config.js` (Funktion `readBuildInfo`) liest version+commits und injiziert `__APP_BUILD__` per Vite-define; `src/services/buildInfo.js` formatiert; Anzeige in `LayoutSettings.vue`.
- **CI-Falle (22.10.2026): Cloudflare Pages klont nur EINEN Commit (shallow clone)** → `git rev-list --count HEAD` zählte dort 1 (Handy zeigte `0.6.0.1`). Fix in `readBuildInfo`: prüft `git rev-parse --is-shallow-repository`, ruft bei flachem Repo einmal `git fetch --unshallow --quiet` (nur Metadaten, kein Einfluss auf den Build), zählt dann. Klappt das nicht, gibt es KEINE Build-Nummer (Anzeige `V0.6.0`) statt einer falschen 1. Danach zeigen PC und Handy dieselbe Zahl.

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

# TEMP: Design Test (04.11.2026)
> - [ ] Nach dem Design-Vergleich **4 Sample-Nodes** entfernen: `design-test-modern`, `design-test-fantasy`, `design-test-arcane`, `design-test-arcaneglow`.
> - [ ] `design-test-arcaneglow` referenziert den entfernten Border-Stil; beim Aufräumen ersetzen oder löschen.
> - [ ] Danach entscheiden: `design-test-current` behalten oder den kompletten Tree löschen.
> - [ ] Temporären Seed `designTest` in `SkillTree.vue` und `src/data/skilltree/designTest.js` entfernen.

## Skilltree-Trainings-Playlist (10.11.2026)

> Stand: Staging, Badge-Mini-Select, Player-Toolbar und einheitliche Checkbox (Video/Reps/Tutorial) stehen; Rest offen.

- [x] Reps-/Tutorial-Zeilen-UI: `sets × reps` + Satz-Chips, Tutorial `Reps: x` + `+`; Sätze/Reps nur builder-lokal, Commit per Checkbox (13.11.2026).
- [ ] `weight` (optional) am Playlist-Item + UI/Statistik.
- [x] Statistik: `trainingType` mitspeichern (13.11.2026); offen: Identität `videoKey + trainingType` oder eigener `exerciseKey`.
- [x] Template-Save: `source`, `skillTitle`, `skillVideoKey` mitnehmen (13.11.2026).
- [x] Track-Video-Kategorie im Skill-Detail-Panel (13.11.2026); offen: gleiche Auswahl im Workout-Player/Builder und bei `trackCheckedVideo`.
- [x] Reps/Tutorial: Rep-Länge (s/Rep) je Playlist-Item, Default 5; Commit schreibt s/Rep als `duration`, Charts/Profil rechnen `duration × count` (13.11.2026).
- [x] `skillRef {treeId,nodeId}` am Playlist-Item/Template; Mastery 1:1 aus Workout-Reps (nur Sets/Reps), reversibel per Marker; Broken-Link-Icon/-Tooltip (14.11.2026). Offen: Badge/Icon klickbar → Skill öffnen.
- [ ] Eigener Store für `workoutSkillPlaylist` statt Skilltree-Settings.
- [ ] Tracking vereinheitlichen (Analyse: `AI-SYSTEM-MAP.md` §8): Library-Track mit Nutzung/Skill, Wissen-XP-Tagescap durchsetzen, Follow-Repetitions vs. Mastery, `type:'skill'`/`type:'video'` zusammenführen.
- [ ] Player-Toolbar: überlappt bei sichtbaren nativen YouTube-Controls Settings/Volume; Offset oder separate Position prüfen.

## Skilltree-Hervorhebung & Layout (12.11.2026)

> Stand: Filtermenü mit Hervorhebungs-Metriken/Stilen und drei Layout-Presets.

- [ ] Heat-Kalibrierung mit echten Nutzungsdaten (Halbwertszeit, Sqrt-Normalisierung, Schwellen).
- [ ] Fokus-Layout: Karten/Subtree-Frames in die Reihen integrieren (aktuell bestehende Kartenplatzierung).
- [ ] Prerequisite-Mitte v2: Zweige nach Subtree-Breite balancieren statt nur Rang-Zeilen zu verschieben.
- [ ] Layout-Preset „aktuell aktiv“ kennzeichnen bzw. nach manuellem Drag zurücksetzen.
- [ ] Fokus-Queue v2: Stufen 1–3 per Drag sortierbar, „Heute trainieren“-Liste und automatische Empfehlung.
- [ ] Fokus-Stufen mit Statistik koppeln (z. B. „seit X Tagen nicht trainiert“ im Fokus-Chip).
- [ ] Unverbundene Karten/Sub-Trees: Fallback-Spalte prüfen (aktuell rechts neben dem Baum).

## Skilltree-Fokus-Ansicht „3 page view" (12.11.2026)

> Umgesetzt: Bibliotheks-Toolbar, Route `/skill-tree/focus`, drei Spalten mit Select + Jump, read-only Mini-Flow, Slot-Persistenz (`focusViewTreeIds`).

- [ ] Eingebettete Sub-Trees (Composition) in der Mini-Ansicht darstellen (aktuell nur Haupt-Nodes).
- [ ] Node-Klick als Sprung in den normalen Skilltree inkl. Auswahl/Zentrierung.
- [ ] Mobile/Tablet-Layout: drei Spalten untereinander oder Swipe (aktuell Desktop-Grid).
- [ ] Mini-Ansicht: Auto-Fit bei Größenänderung/Spaltenwechsel prüfen.
- [ ] Optionale Zoom-Synchronisation der drei Spalten (gemeinsamer Fokus-Level).

## Skilltree-Mastery-Anzeige (14.11.2026)

> Umgesetzt: Anzeige-Modi Binär/%/Balken/Stufen, globale Standard-Anzeige, Stufen 0–5 (Badge ab 1, 5 = Gold), Dreyfus/Gaming-Namen im Detail-Panel.

- [x] XP-Feld + Level-Schwellen definiert (Phase 1, 14.11.2026).
- [ ] Stufen-Farben/Skins pro Design abstimmen (aktuell Rahmenfarbe, Stufe 5 = Gold).
- [x] Detail-Panel im Stufen-Modus: 5 Segmente, „Level X · Name“, Rest-Mastery bis zur nächsten Stufe, ±Stufe-Sprung (14.11.2026).
- [x] View/Edit-Trennung (14.11.2026): View nur Bar/±, Anzeige-Optionen im Edit-Gear; Levels = 5 Segmente + Stufenbar (View) bzw. Stufen-Slider (Edit), Sprung bei 100 %/0 %.

## Skilltree-Node-Designs (14.11.2026)

> Border-Stil und kombinierbare Fortschritts-Bausteine sind getrennt; das Detail-Panel bleibt die vollständige Ansicht (5 Segmente + Balken + Text).

- [x] **Border:** Modern/Fantasy/Arcane; „Arcane Glow“ entfernt und beim Laden zu Arcane + Fortschritts-Stil „Rahmen“ migriert.
- [x] **Fortschritt:** Checkboxen für 2 Kreise/Balken/5 Striche/Rahmen; Kreis-Platzierung inline/am Rand; Balken liegen unter den Strichen der jeweiligen Achse; XP-Ring außen dünner um den Mastery-Ring.
- [x] Glow-Ringe designabhängig (14.11.2026): Modern rund (Radius 10), Arcane eckig (2), Fantasy eckig+dicker (5) und weiter außen.
- [x] Toolbar links per Chevron ein-/ausklappbar; eingeklappt bleibt nur der dünne Button (14.11.2026). Chevron klappt seit 17.11.2026 auch die Toolbar-Fläche selbst auf Pillenbreite ein.
- [x] Mobile Toolbar (≤600px): Ansicht einzeilig mit kompaktem Select; Edit zeigt eine zweite Zeile nur mit Auswahl/+ /Layout. Playlist im 3-Punkte-Menü (Dialog), Settings bleiben oben; 3-Punkte-Badge zählt Playlist-Videos; getestet 360/320 px ohne Überlauf (17.11.2026).
- [x] Branch-Isolation: Chevron oben am Node blendet alles außer dem Branch darunter aus; erneutes Klicken hebt auf (14.11.2026).
- [x] Filter-Button markiert ein aktives Hervorhebungs-System; `focus`/`focusUsage` bleiben jetzt auch nach Reload erhalten (14.11.2026).
- [x] Inaktive Cover-Nodes: Titel-Pille bleibt deckend (Kanten scheinen nicht mehr durch), nur die Kinder werden gedimmt (14.11.2026).
- [x] Bild-Drag: Option „frei“ im Bild-Modus erlaubt Verschieben über den Bildrand hinaus (`imageFit.free`); Drag läuft 1:1 zum Zeiger auch bei Canvas-Zoom (14.11.2026).
- [x] 3-Punkte- und Bild-Zoom-Button: Default 20 px (wie Einklapp-Chevron), skalieren mit dem Canvas-Zoom, sichtbar begrenzt auf 50-150 % (14.11.2026).
- [x] Audio-Player als fixes Overlay (17.11.2026): kein `q-footer`, keine Layout-Höhe, liegt über Canvas/allen Seiten; sichtbare Karte klickbar, transparenter Rand click-through.
- [x] Kein Dokument-Scrollbalken auf der Skilltree-Seite (17.11.2026): `height` wird abgerundet, Route setzt `html/body { overflow: hidden }` nur solange sie aktiv ist; Canvas füllt 904/904 px.
- [x] SkillTreeREADME als Konzept-/Visionsebene markiert und §12 „Umsetzungsstand“ (17.11.2026) ergänzt; maßgeblich bleiben AI-README/TODO.
- [x] Schnellsteuerung (+, −, große Schritte) nur im Edit-Modus unter Mastery-/XP-Bar; im View keine manuellen Regler mehr – Verantwortung liegt beim Workout-Tracking (17.11.2026).
- [x] Anzeige-Optionen (17.11.2026): gemeinsamer Dialog ersetzt durch je ein QMenu am Mastery- und XP-Zahnrad – jedes zeigt nur den eigenen Select (XP inkl. „Aus“).
- [x] Bibliothek (17.11.2026): Charakterwert-Select aus der Tree-Zeile entfernt, stattdessen graue Zeile „Charakterwert: …“ unter dem Namen; der Select lebt jetzt im Dialog „Skilltree bearbeiten“.
- [x] „Fortschritt loggen“ (17.11.2026): Modi Reps | Wissen | Workout; Minuten-Buchung je Achse (XP bzw. Mastery), gemeinsamer Tages-Eintrag, Minuten in der Statistik per Chip editierbar (bucht nach/zurück).
- [x] Balance (17.11.2026): Minuten-Achsen auf 4 Punkte/Minute angehoben (`POINTS_PER_MINUTE`), damit Video und Reps vergleichbar sind (Reps ≈ 4–6/Min inkl. Pausen). Reps bleiben 1:1.
- [x] Design-Overhaul Log-Menü (17.11.2026): 320 px, vier Blöcke mit randlosen Trennlinien, gleich breite Tabs, einteiliger Stepper mit Placeholder, 2-spaltige Felder, Ergebnis-Panel (gültig/fehlend), Buchung als farbiger Chip (Gold = Mastery, Blau = XP) und breiter Loggen-Button.
- [x] Log-Menü-Scroll (17.11.2026): Kopf (Titel/Skill) und Aktionsleiste bleiben fix, nur der Mittelteil (Tabs + Formular) scrollt; Trennlinien begrenzen den Bereich und laufen auch im Scrollteil randlos.
- [x] Skill-Skalen (17.11.2026): Mastery-Max 10.000, XP-Max 3.000, Stufen 2.000er/600er; Prozent-/Cap-/Slider-Stellen auf `MASTERY_MAX`/`XP_MAX` umgestellt, Seeds mitgezogen. Migration v4→v5 skaliert gespeicherte Werte einmalig (Mastery ×10, XP ×0,8, Stufen bleiben erhalten).
- [x] Skill-Stufen-Animation (17.11.2026): Beim Loggen im Stufenmodus spawnt ein Stufen-Aufstieg `type:'skill-level'` am Mittelpunkt der Loggen-Schaltfläche (nicht Bildschirmmitte).
- [x] Gemeinsamer Buchungs-Kern (17.11.2026): `trackSkillProgress` (Reps/Minuten/Video) liefert `{entry, skill, rewards, levels}`; `useSkillTrackingFeedback().announce` zeigt Zahlen unten und Stufe am Button. Log-Menü und Skill-Video-Menü laufen jetzt über denselben Weg.
- [x] Live-Update nach Tracking (17.11.2026): lokale Node-Kopie + offenes Detail-Panel werden aus `result.skill` sofort nachgezogen; Detail-Balken wachsen mit Feder-Transition und Bump, der Skill-Node pulsiert kurz.
- [x] Einzelanimation ohne Deckel (17.11.2026): Der Brunnen zählt jede Menge vollständig hoch (Test 120 → +120); Staffel wird nur bei großen Mengen auf min. 12 ms gestaucht, statt bei 100 abzuschneiden.
- [x] Belohnungs-Animation beim Loggen (17.11.2026): `FloatingRewardLayer` liegt jetzt global im MainLayout; „Loggen“ spawnt `+X Mastery` bzw. `+X XP` am Klickpunkt (nur bei verdienter Achse). Testpage nutzt denselben Layer.
- [x] Testpage-Spiegel (17.11.2026): Checkbox „Skillpunkte einzeln animieren“ auf der Tools-Testpage, gebunden an dieselbe Store-Option; XP/Mastery-Buttons nutzen `spawnSkillReward` (unten mittig, Brunnen optional). Einzelmodus hat eine hochzählende Hauptzahl (`+1…+N`), die ab 10, 20, 50 und 100 in Stufen wächst (2,6–5,6 rem) und beim Wechsel kurz „bubbled“.
- [x] Profil-Option „Skillpunkte einzeln animieren“ (17.11.2026): Checkbox im 4-Sterne-Menü (`trackingAnimateIndividually`); aktiv → 20 XP als 20 × „+1 XP“ im Brunnen (`motion: 'fountain'`). Alle Zahlen starten fest unten mittig; Lebensdauer 2,2 s (gesammelt) bzw. 1,9 s je Brunnenzahl; gemeinsamer Helper `spawnSkillReward`, auch von der Tools-Testpage genutzt.
- [x] Globales Profil-Level-Up (17.11.2026): `useProfileLevelUp` im MainLayout beobachtet `stats.level` nach dem Store-Laden; jeder Anstieg spawnt `spawnLevelUp({from,to})` – große Zahl springt gestaffelt von der alten auf die neue Stufe (Ghost der alten Zahl, letzter Schritt mit stärkerem Nachhall), auch auf der Testpage nutzbar.
- [x] Profil-Charakterpunkte live an die Skilltree-Stufen gekoppelt (1 Punkt je Stufe, Tree-Wert nötig); Demo-Werte entfernt (14.11.2026).
- [x] Rich-Text-Entities (16.11.2026): `escapeHtml` escaped `&` bei jedem Normalisieren erneut (`&amp;amp;`); vorhandene Entities bleiben jetzt erhalten. Plain-Text-Felder (Titel, Header, Inhalt) sind nicht betroffen.
- [x] XP folgt der XP-Sichtbarkeit: aus = keine XP-Reihe/-Ring; kein zweiter „mit XP“-Schalter.
- [x] Balken liegen unten mittig (40 px Abstand zu den Eckbadges); Meilensteine nutzen dieselbe Zone.
- [x] Edit-Slider in Achsenfarbe (14.11.2026): Mastery = Rarity-/Segmentfarbe, XP = Hellblau (#38bdf8).
- [x] Edit: Seltenheit/Status als Chip-Menüs im Header; die separaten Sections darunter entfernt (14.11.2026).
- [x] Detail-Header: Bild+Titel in Zeile 1; Rarity/Status/Fokus gestapelt links, Edit rechts (14.11.2026).
- [x] Beschreibung im View als neutraler Block (Label + Rahmen); persönliche Notiz bleibt violett/dashed (14.11.2026).
- [ ] Feinschliff bei 160×148: lange Titel, Bild-Cover, Mobile und 2 Achsen gleichzeitig visuell prüfen.
- [ ] Per-Skill-Override für die Fortschritts-Bausteine? (aktuell global)

## Skilltree-Fortschritt: 4 Modi + XP (Phasenplan, 14.11.2026)

> Phase 1–3 umgesetzt: `src/utils/skilltree/skillProgress.js`; `xp` + `progressDisplay` werden beim Laden/Speichern/Import/Paste normalisiert. UI für Binär/%/Balken/Stufen auf beiden Achsen, globale Standard-Anzeigen, Dreyfus/Gaming-Namen.

- [x] **Phase 1:** Foundation (`xp` default 0, `progressDisplay {mastery, xp}`, Schwellen, Normalisierung).
- [x] **Phase 2a:** Binär + Prozent für Mastery (Node + Detail-Panel, per-Skill `progressDisplay.mastery`); Binär nutzt den State, Prozent skaliert 0–100 % auf 0–1000. Level 0 ohne Zahl. **Standard (global)** als Reset; Settings-Default (Default `bar`); Prozent-Buttons `−10 %/−5 %/−1 %/+1 %/+5 %/+10 %`; Level-Namen Dreyfus/Gaming. (14.11.2026)
- [x] **Phase 2b:** 1–1000 + 5 Stufen für Mastery (14.11.2026): Badge ab Level 1, Level 0 ohne Zahl; Schwellen 200/400/600/800/1000; Detail zeigt 5 Segmente, „Level n · Name“ und Rest bis zur nächsten Stufe, ±Stufe springt auf die Schwelle; Dreyfus (Anfänger → Experte) bzw. Gaming (Rookie → Legend); Level 5 = Gold, „Meister“ = `mastered` danach.
- [x] **Phase 3:** XP-Achse + XP-Anzeige (14.11.2026): `xp` 0–3750, Schwellen 750/1500/2250/3000/3750; Modi Aus/Binär/%/Balken/Stufen; globaler Default `skillXpDefaultDisplay` (Default `off`), per Skill `hidden` = nur dort aus; XP-Balken unten mit eigener Farbe, XP-Badge rechts unten; Detail-Panel + Edit-Slider; XP-Level setzt kein `mastered`. Legacy `xp:'off'` wird zu `null` (globaler Default).
- [x] **Phase 4a:** Charakterpunkte v1 (14.11.2026): Tree-Leitwert im Bibliotheksmenü, Skill-Override im Detail-Panel (`pointStat`, `none` = bewusst aus); nur `levels`, `active`/`mastered`, 1 Punkt/Stufe; Summe in `utils/skilltree/skillPoints.js`, eingebettete Kopien zählen nicht; Profil zeigt Live-Werte.
- [x] Tree-Leitwert aus den Design-Settings ins Bibliotheksmenü verschoben (q-select je Tree, 14.11.2026).
- [ ] **Phase 4b:** 5-Stufen-Plan pro Skill (`pointPlan`: Stufe 1–5 → je ein Charakterwert) inkl. Presets (alle/3-2/50-50); Plan hat Vorrang vor `pointStat`, dann Tree-Leitwert.
- [ ] **Phase 4c:** Optional: XP-Level als eigene Wissenspunkte, Punkte-Historie/Respec, dynamische Balkenskala im Profil prüfen.
- [ ] **Phase 5:** XP-/Mastery-Quellen automatisieren, Schwellen/Labels konfigurierbar, alte `masteryDisplayMode`-Logik ablösen.
- [x] XP-Erfassung ab `available` (14.11.2026); Mastery bleibt ab `active`, `locked` ist für beides gesperrt.
- [x] Tracking-Rewards (16.11.2026): getrennte Achsen – Workout 1 Mastery/Min, Wissen 1 XP/Min, Reps 1 Mastery/Rep; Video-Nutzung + Kategorie am Skill-Block, Vererbung/Override im Builder, Dauer aus Player-Cache (Fallback 5 min), Rückbuchung bei Zähleränderung/Löschen; Charakterpunkte weiter nur über Stufen.
- [ ] Offen: Primärachse am Node, Export/Import der Punkte-Zuordnung prüfen, Punkte für Binär/Prozent bewusst 0.
- [x] XP nutzt vorerst dieselben Dreyfus/Gaming-Namen wie Mastery (14.11.2026); eigene Wissens-Labels später prüfen.

## Skilltree-Freischalt-Animation (12.11.2026)

> Umgesetzt: `skillUnlockAnimation` im Filtermenü, Sequenz für neu verfügbare Skills (max. 10), Web-Animations-API, exakter Viewport-Restore.

- [ ] Mit mehreren gleichzeitig freigeschalteten Skills testen (Reihenfolge, 10-Cap, Gesamtdauer).
- [ ] Abbruch bei Nutzer-Interaktion oder neuer Aktivierung während der Sequenz definieren.
- [ ] Dauer/Intensität als Settings (statt fix ~1,8 s und 40 % Viewport-Breite).
- [ ] Mobile: Zoom, Viewport-Restore und Performance prüfen.

## Social-Identität & Challenge-Farben (Konzept 12.11.2026)

> Coop-Team-Balken bleibt bewusst geteilt; Versus soll später Profilfarben/Avatare nutzen.

- [ ] Versus: Profilfarben der Teilnehmer statt festem `positive`/`negative`; Fallback auf kuratierte, kontrastgeprüfte Palette.
- [ ] `profiles.profile_color` (Hex, 6-stellig) + RPC `set_profile_color`; Rückgabe in `my_profile`, `friend_overview`, `challenge_overview` (nicht über `hgc-config` – gerätespezifisch, nicht im Sync).
- [ ] Farbwahl: kuratierte Palette und/oder freie Profilfarbe; Kontrast in Dark/Light prüfen, Kollisionen beider Teilnehmer abfangen.
- [ ] Coop-Anonymität: prüfen, ob die Einzelwerte unter dem Team-Balken optional/versteckt werden.
- [X] Profilbilder in Challenge-Karten (16.11.2026): `profiles.avatar` aus `friend_overview`/`my_profile`, Fallback-Icon; Anzeige in aktiv/Archiv/Verlauf.
- [ ] Profilbilder langfristig als Storage-URL + Thumbnail statt Data-URL in `profiles`; auch in Freunden/Dialog/Karten konsistent.
- [ ] Profilfarben/Avatare erst nach den offenen SQL-Migrationen 03/04/05 und dem Zwei-Geräte-Test finalisieren; `20261113_profiles_avatar.sql` muss angewendet sein.

## Skilltree-Modularisierung / Teil-Trees (13.11.2026)

> v1 umgesetzt: Header mit `data.scopeRoot` werden im 3-Panel-View als `Tree › Header` angeboten; der Scope folgt starken Kanten (prerequisite/recommended/possibility, `related` nur ohne stärkere Kante).

- [x] **v1:** Virtuelle Header-Scopes, view-only, keine Datenmigration.
- [ ] **v2:** Gespeicherte Views/Scopes (`skillTreeScopes`), Verwaltung, Export/Share.
- [ ] **v3:** Header-Bereich als eigenen Tree/Sub-Tree auslagern (Move/Copy, Grenzkanten-Vorschau, Parent-Stub).
- [ ] **v4:** Gruppen/Tags als First-Class-Modell; Nodes in mehreren Gruppen, Cross-Group-Kanten normal.
- [ ] **v5:** Echte Cross-Tree-Edges (Single-Canvas mit Namespace-IDs oder Ports/Interfaces).
- [ ] Scope-Grenzkanten: ausblenden vs. Grenz-Stub vs. Nachbar-Nodes einbeziehen.
- [ ] Scopes für alle Trees vs. nur opt-in (Custom Trees / markierte Header).
- [ ] Scope-Titel: Header-Titel vs. eigenes `scopeTitle` (falls Header mehrzeilig/technisch sind).
- [ ] Scope-Verwaltung im normalen Skilltree (Breadcrumb/Ansicht-Wechsler), nicht nur im 3-Panel-View.

## Architektur-Review Frontend (06.11.2026)
> Analyse ohne Codeänderung. Reihenfolge = Aufwand/Nutzen.

**Quick Wins (Bugfixes)**
- [ ] `data/RLG/dataService.js`: `formatDate` auf `getLocalDateKey` umstellen (UTC-Bug) + `crypto.randomUUID` → `crypto.randomUUID()` (Z. 58, 251).
- [ ] `NoteModule.vue`: Notes über `RichTextView`/`sanitizeRichText` rendern statt rohem `v-html`.
- [ ] `RLGPage.vue` + `DailiesModule.vue`: `:deep()` in globalen Styles entfernen (wird nicht angewendet).
- [ ] `QPageCardWrapper` + `QuestsModule.vue`: Resize-Listener mit Referenz speichern und in `onUnmounted` entfernen.
- [ ] `SkillTree`/`storeVideoLibrary`: `loadStore()` nur speichern, wenn sich Daten wirklich geändert haben (Auto-Sync-Trigger).

**Struktur**
- [ ] Eine Tool-Registry statt drei Listen (`lifestyleTools`, `navigationLinks`, `OurProjectsData`).
- [ ] `VideoListItem.vue` für Library/Builder/Skilltree; `createModule(type)` für Modul-Defaults zentralisieren.
- [ ] `SkillTree.vue` splitten: Detail-Panel, Toolbar/Menüs, Layout/Composition, Clipboard.
- [ ] `LayoutSettings.vue` in Appearance/Backup/Cloud-Sync splitten; `StatisticsPage` in drei Tab-Komponenten.
- [X] Settings-UX (13.11.2026): „Datenverwaltung" und „Cloud-Sync" zu einer Section **„Daten & Sync"** zusammengeführt; Subheader „Synchronisation" und „Backup"; Backup-Zeile `Backup: [⬇] [⬆]` mit Icon-Buttons, Tooltips und Einspielen in Primary; Warnung im Tooltip + Bestätigungsdialog; verstecktes QFile statt Formularfeld.
- [X] Backup-Frage aus dem Menü in die Entscheidungs-Queue verlagert: ein Häkchen „Vor dem Ersetzen ein lokales Backup anlegen"; die letzte Wahl wird als Default gemerkt (`backupAskBeforeReplace`). Der Menü-Toggle ist entfernt.
- [X] `ButtonInfoDialog` um `mini`-Modus erweitert: 16-px-Icon, 32-px-Touchfläche, Tap öffnet Dialog (mobil Bottom-Sheet), Desktop-Hover-Tooltip; Default-Verhalten unverändert. Erster Einsatz: Info-Icon rechts neben „Synchronisation".
- [X] Sync-Info-Dialog ausführlich: „Lokal & privat" (offline außer Online-Funktionen, keine Analytics/Werbe-Cookies, ohne Anmeldung kein Upload), „Synchronisation – optional" (Store-Liste per Hover/Tap-Tooltip, Online-Funktionen-Tooltip), „Alternative: Backup" (manuell, ohne Anmeldung/Cloud); Inline-Beschreibung entfernt.
- [X] Konto/Anmeldung aus „Daten & Sync" in die obere Toolbar verlagert: „Profil" + „Anmelden/Konto" nebeneinander, Login/Logout im Konto-Dialog; Sync-Section zeigt nur noch „Nicht angemeldet – Sync ist optional" bzw. die Sync-Steuerung.
- [X] Offline-Hub: `localFileAccessStore` + Header-Button „Offline-Dateien" + Dialog für Video-/Musikordner; Start prüft nur `queryPermission()`, `requestPermission()`/`showDirectoryPicker()` nur per Klick; Auto-Prompts aus VideoLibraryContent, VideoPlayer und Music-Store entfernt; Store-Watcher aktualisieren Verfügbarkeit.
- [X] Skilltree-Video-Picker (Schritt 1): pro Bibliotheksvideo Offline-Pin oder Cloud-Icon, Filter „Nur offline", Offline-Zähler, Hint „offline verfügbar"/„nur online".
- [ ] Verifikation Offline-Hub: beide Ordner verbinden, Seitenwechsel ohne erneuten Prompt, Trennen/Neuverbinden, Musikbibliothek nach Verbinden scannen; Android-Fallback prüfen.
- [ ] Settings-UX Rest: Cloud-Sync als Statuskopf + klare Primäraktion, „Was wird synchronisiert?" als sichtbare Sektion, Sicherheits-Einstellung bündeln, „Zuletzt gesichert" anzeigen, mobil stapeln.
- [ ] `VideoPlayer`: DOM-ID per `useId()` statt fixem `youtube-player`.

**Aufräumen/Tooling**
- [ ] Prettier als devDependency (oder `format`-Script entfernen), Test-Setup (Vitest) für Merge/Migration/Nutrition-Search.
- [ ] Totholz entfernen: `pages/sorted_out`, `templates/VueTemplate.vue`, `InventoryModule`, `ChallengesModule`, `skilltree/nutritioning.js`, `acrobatics.js`, ungenutzte WAVs/Bilder, `services/api/statisticsApi.js`, `boot/axios.js`.
- [ ] Share-ID validieren (`/^[a-z0-9-]+$/`) und Cloudflare-SPA-Fallback (`_redirects` oder Worker) prüfen.

**Konto-Bereich (Konzept 04.11.2026, nicht umgesetzt)**
- [ ] Eigene Settings-Sektion „Konto": E-Mail-, Passwort- und Anzeigename ändern + Freundesliste; Cloud-Sync behält nur Sync-Themen.

**Security (17.11.2026)**
- [X] `SECURITY.md` als zentrale Strategie + Review-Log angelegt; verlinkt in `AI-README.md` §16 und `AGENTS.md`.
- [ ] SEC-01: `hgc_sync_docs`/`hgc_sync_push` als Migration nachziehen; RLS, Grants und Realtime-Publication im Dashboard prüfen.
- [ ] SEC-02: `20261117_share_links.sql` anwenden; Anon-/RLS-/Gast-Test; Manage-Token-Hash von MD5 auf SHA-256.
- [X] SEC-03a: CSP als **Report-Only** in `frontend/public/_headers`; `NoteModule` auf `RichTextView` umgestellt; `SkillTree.hasRichTextContent` sanitisiert.
- [ ] SEC-03b: Nach CSP-Testmatrix (YouTube, Supabase Realtime, lokale Blobs, PWA, Share, Chat) auf Enforcement umstellen und HSTS, XFO, Referrer-Policy, Permissions-Policy ergänzen.
- [ ] SEC-04: Chat-/Social-Rate-Limits, Passwort-Reset/E-Mail-Verifikation, Account-Löschung/Datenexport entscheiden.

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
>>  - [X] V0.5 Zwei-Geräte-Merge-Test PC ↔ Handy (beide ändern → Merge-Bericht → konvergiert; Zähler-Doppelklick = Summe; Löschen gewinnt)
>>  - [X] Versionslogik x.x.x.x (21.10.2026): package.json 0.0.9 → 0.5.0 als globale Quelle, Build-Nummer = Commit-Anzahl (automatisch, hybrid), Anzeige klein/grau unten rechts im Settings-Fuß; Format-Doku oben in dieser Datei unter "Versionslogik"
>
>>  22.10.2026
>>  - [X] Weltfriedens-Map: Hover-Tooltip durch Detail-Panel ersetzt (SkillTree-Stil: schließt per Klick auf die Map, kein X-Button, mobil als Bottom-Sheet)
>>  - [X] Weltfriedens-Map: Content-Pflege über Markdown + YAML-Frontmatter (eine .md-Datei pro Node in src/data/worldpeace/nodes/), validiert über zod — DEV wirft bei ungültigem Node hart
>>  - [X] Weltfriedens-Map: Parteien-Registry (Node trägt nur die party-ID, Name/Farbe zentral) + stance-Enum pro/contra/neutral als Basis für einen späteren Vergleichsmodus
>>  - [X] Weltfriedens-Map: Panel-Bereiche als q-expansion-item ("Beschreibung" mit Kurzbeschreibung + verschachtelter "Ausführlicher Beschreibung", plus Aktueller Stand, Position der Parteien, Fakten)
>>  - [X] Weltfriedens-Map: Darkmode-Fix (Expansion-Titel und Chevron bleiben braun statt weiß)
>>  - [X] Weltfriedens-Map: 2 Proof-of-Concept-Nodes migriert (minimum-wage, inheritance-tax)
>>  - [X] RLG im Sync + Backup (V0.5+): Sync-Bereiche = Workout-Statistiken, RLG-Seite, RLG-Einstellungen; fullscreen gerätespezifisch ausgenommen; Bereichsnamen in Dialogen/Statuszeilen; Backup war schon registry-getrieben
>>  - [X] Auto-Sync (V0.5++): Schalter mit 3 Fangnetzen (Änderung entprellt 2 s / Weggehen keepalive / Start+Online+5-min-Intervall), nur mit Sitzung, still (keine Dialoge/Dateien); manueller Knopf disabled mit Tooltip
>>  - [X] Versionslogik-CI-Fix: Cloudflare-shallow-clone → git fetch --unshallow im Build, sonst Handy-Zahl falsch (0.6.0.1)

- [ ] World Peace Map Main Nodes -> Rund anders (Meilensteine, besonders)
- [ ] World Peace -> 2 Levels (grauer Bereich = unerforscht, erforscht = schon geschafft)
- [ ] World Peace -> Mehrstufiger Ablauf -> Per ChatGPT verschiedene Maps generieren für mehrere Levels
- maybe neben Philosophie Skill: Lernen zu lernen
- Skill: Wissen holistisch verknüpfen
- [ ] Weltfriedens-Map: restliche ~23 Nodes aus worldPeaceMap.js nach Markdown migrieren (inkl. Ableitung der Kategorien)
- [ ] Weltfriedens-Map: Platzhalter in minimum-wage.md / inheritance-tax.md mit echten, geprüften Quellen füllen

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
- 20 min    - architektur: stores machen loadStore + initializeSeedData -> dafür überall aus mounted raus (logik: store ist für laden selbst verantwortlich) → V0.7 Store-Vertrag (kein Schreiben beim Laden)

- workout finished dialog! (yay! little sparkly effekt and all) say "3 videos done this workout!" oder so -> track in list tracked videos of this workout (shall reflect what was tracked exactly!) and then show this on the success dialog. (Button -> see statistics oder so)

Tracking-Checkbox (09.11.2026, V1; 13.11.2026 V2 = einheitlicher Commit):
- [x] Statistik: `videoKey` (yt:/local:), Check-Marker, Log-reps, Uncheck per Marker-Snapshot, 0 ⇒ Eintrag löschen/Auto-Uncheck
- [x] Builder: Session (`sessionId` in `hgc-workout-builder`), Checkbox-Spalte (Setting `showPlaylistCheckboxes`), 3-Dots-Fallback + Status-Punkt, Overlay-Check, Check all
- [x] Templates: Pencil/Eye-Modus, Duplicate/Delete/Tracking-Menü (session/daily/weekly, Default session)
- [x] Einheitliche Checkbox für alle drei Formate; Sätze/Reps nur in `sessionProgress` (Builder), Commit erst per Check (13.11.2026).
- [ ] Solo-Export Workout Builder: `showPlaylistCheckboxes` aus `hgc-config` mit exportieren – sonst ist der Export unvollständig (das Setting steuert die Builder-Playlist-UI).
- [ ] Offen: RLG-Anbindung (read-only), Check-Status pro Zeile bei Duplikat-Videos, Sync-Randfall Count-0-Löschung (Delete-wins), Alt-Einträge ohne Rep-Länge (0 min).
- offline - local files matching (Automatismus bei Library gut, bei Bilder nicht (Vergleichen), Was wenn Video komplett anders benannt wird? (z.b. von "strong & awake legs" zu "horse stance + wheel turns + down dog"))
- ~~build simple persistence (save all localStorage to supabase & get again - via admin pw in settings top right) v0.1 persistence~~ → erledigt als V0.1 (19.10.2026, localStorage-Layer über storageService); Supabase-Teil = V0.4 mit E-Mail+Passwort (Plan A, keine Admin-PW)
- logik definieren, um neue seed daten in library einzupflegen → V0.7 Seed-Verwaltung („Seeds nachladen")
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

V0.5+ — RLG im Backup & Sync (Entscheidungen 22.10.2026, Code 22.10.2026)

Backup: keine Änderung nötig — fullBackupService läuft über die Registry (Object.values(STORAGE_KEYS)), damit sind rlg.page + rlg.settings schon im Vollbackup, in den Sync-Sicherungsdateien (-prepul/-serversync) und im Admin-Reset.

Sync: drei Bereiche statt Pilot (SYNC_STORES in syncService):
- Workout-Statistiken (Pilot, unverändert)
- RLG-Seite (rlg.page = moduleLayout-Array; Module und Quests/Dailies/Items haben IDs → der bestehende Merge greift voll)
- RLG-Einstellungen (rlg.settings, flaches Objekt)
- `fullscreen` wird NICHT synchronisiert (gerätespezifisch): vor dem Upload entfernt, beim Pull/Merge bleibt der lokale Wert erhalten (omitField je Store)

Details:
- handleSyncRun zweistufig: erst alle Bereiche BEWERTEN (nur lesen), dann AUSFÜHREN; am Ende EINE Zusammenfassung statt einer Meldung je Bereich
- Erst-Sync/Konflikt-Dialoge nennen den Bereich (Titel-Zusatz "Bereich: …") – erscheinen nur beim allerersten RLG-Sync, danach läuft alles automatisch
- Merge-Bericht-Dialog fasst alle Bereiche zusammen (Bereichsname als Präfix); Neustart nur, wenn tatsächlich lokal Daten geändert wurden
- Statuszeile: eine Zeile je Bereich (Bereichsname als Präfix, Datum + Zusammenfassung/Zählstand)
- LWW-Stempel-Ersatz (storeStamps): RLG-Daten haben keine V0.3-Einzelstempel → bei echter Doppeländerung am selben Feld entscheiden die Speicher-Zeitpunkte beider Seiten (sonst würde immer "lokal" gewinnen); ohne Stempel weiter "lokal"

[X] mergeService: mergeStoreData mit optionalem rootStamps (Blatt-Konflikt ohne V0.3-Stempel)
[X] syncService: SYNC_STORES-Liste (key + label + omitField), getSyncStore, storeStamps, withoutOmittedFields/keepOmittedFields; Pull/Merge erhalten lokale Nur-Gerät-Felder
[X] LayoutSettings: handleSyncRun/applySyncResult/finishSyncRun (Mehrbereichs-Lauf), Statuszeilen je Bereich, Bereichsnamen in Bootstrap-/Konfliktdialog, zusammengefasster Merge-Dialog
[X] ESLint + Build grün (22.10.2026)
[ ] Verifikation: zwei Geräte — RLG-Module auf PC ändern, RLG-Einstellungen am Handy, Sync auf beiden → beide Stände da, fullscreen bleibt lokal

V0.5++ — Auto-Sync (Entscheidungen 22.10.2026, Code 22.10.2026)

Idee: syncen ohne Knopfdruck — bei Änderung, beim Weggehen, beim Start. Wie Cloud-Apps: nicht "jede Änderung sofort", sondern entprellt + Fangnetze.

Entscheidungen (mit Nutzer abgestimmt):
- Neuer Schalter "Auto-Sync" neben dem Sync-Knopf; MANUELLER Knopf ist bei aktivem Auto-Sync DISABLED (bleibt sichtbar + Tooltip "Auto-Sync ist aktiv – läuft automatisch"). Beim Abmelden wird Auto-Sync gestoppt.
- Greift NUR mit Sitzung (getSessionEmail). Ohne Anmeldung passiert nichts – App läuft wie gewohnt nur lokal weiter (localStorage bleibt Quelle der Wahrheit).
- Alle drei Fangnetze:
  1) ÄNDERUNG: jeder normale storageService.save (OHNE Sync-Patch) plant einen Lauf – entprellt 2 s (drei Klicks = ein Upload). Neue Speicher-Meldung storageService.onStoreChanged; Sync-interne Speichervorgänge (mit Patch) sind stumm → kein Feedback-Loop.
  2) WEGGEHEN: visibilitychange (hidden) / pagehide → sofortiger Push mit keepalive (fetch keepalive, überlebt das Schließen im Rahmen der Browser-Grenzen; NICHT sendBeacon – das kann keine Supabase-Header). BEST EFFORT, keine Garantie, 64-KB-Grenze.
  3) START/ONLINE: beim Start, beim Einschalten, bei online und bei Rückkehr der Sichtbarkeit einmal still laufen + Intervall alle 5 min. Das ist die eigentliche Garantie (holt Netz 1/2 nach).
- STILL: der Auto-Lauf macht nur die ruhigen Aktionen (push/pull/uptodate/merge). bootstrap/conflict werden NUR gemeldet (needsAttention) – der nächste MANUELLE Sync fragt nach. Keine Dialoge, KEINE Sicherungsdateien (-prepul/-serversync entstehen ausschließlich beim bewussten Ersetzen über den manuellen Knopf).
- Einzige sichtbare Meldung: nach einem STILLEN MERGE einmal kurz "Automatisch zusammengeführt" (Daten wurden verändert → soll der Nutzer wissen). Sonst nur die Statuszeile.
- Einstellung gerätespezifisch in hgc-sync-settings (autoSync: true/false), Default aus.

Technik:
- storageService: onStoreChanged(listener) + notifyStoreChanged (nur bei save ohne syncPatch)
- supabase.js: eigenes fetch im Client, hängt keepalive NUR an die nächste Anfrage (setKeepaliveNext); rpcPush/pushStore mit keepalive-Option
- syncService: runSilentSync({keepalive}) – Mehrbereichs-Lauf, liefert {lines, needsAttention, merged, revised, any}
- NEU services/sync/autoSync.js: Schalter, Debounce (2 s), Interval (5 min), die drei Netze, Sicherung gegen Doppelläufe (runQueued); UI-frei, Callbacks onState/onMerged
- NEU services/sync/realtimeSync.js (V0.6+): Realtime-Kanal hgc-sync-docs → sofortiges Signal an andere Geräte; Selbst-Push-Schutz über device_id; nur bei Auto-Sync an offen
- LayoutSettings: Toggle syncAuto, watch → autoSync.setEnabled; onMounted setHandlers + init; Status spiegelt Lauf; Abmelden stoppt Auto-Sync

[X] storageService: Change-Listener (nur Nutzer-Saves, nicht Sync-Saves)
[X] supabase.js: keepalive-fetch-Wrapper (nur nächste Anfrage)
[X] syncService: runSilentSync + keepalive in rpcPush/pushStore
[X] autoSync.js: Toggle/Debounce/Interval/3 Netze/Doppellauf-Schutz
[X] LayoutSettings: Auto-Sync-Toggle, manuell disabled + Tooltip, stille Merge-Meldung, Stop beim Abmelden
[X] Nachbesserung 22.10.2026 (Test-Befund: Handy zeigte nichts, auch nach Reload)
    - runSilentSync liefert jetzt `revisedKeys`; LayoutSettings lädt nach einem stillen Pull/Merge die betroffenen In-Memory-Stores nach (loadStore) → Änderung erscheint OHNE manuellen Reload (kein harter Neustart: der würde mitten im Arbeiten unterbrechen)
    - Live-Zeile "Auto-Sync: <Uhrzeit> – geprüft / Änderung übernommen / pausiert (nicht angemeldet) / fehlgeschlagen" in der Cloud-Sektion → zeigt schwarz auf weiß, ob der Auto-Sync feuert
[X] MERGE-BUG RLG gefixt 22.10.2026 (Test-Befund: Auto-Sync klappt für Statistics, aber NICHT für RLG)
    - Ursache: mergeArrays behandelte Array-Einträge OHNE `id` als "Legacy – lokal behalten". Das `data: [ {...} ]`-Feld JEDES RLG-Moduls hat aber keine id → der komplette Modul-Inhalt (title/quests/dailies/items/note) wurde beim Merge stumpf lokal übernommen, jede Server-Änderung darin ging verloren. Modulebene (Objekte MIT id) funktionierte, deshalb syncten nur Anlegen/Löschen ganzer Module.
    - Fix 1: Einträge ohne id werden POSITIONSWEISE gemergt (Index gegen Basis/Server), statt übersprungen.
    - Fix 2: mergeEntry nutzt jetzt die durchgereichten Root-Stempel als Fallback, wenn der Eintrag kein eigenes `updatedAt` hat (RLG-Module/Quests haben keins) – vorher wurden die Stempel durch {0,0} ersetzt → jeder Feld-Konflikt entschied "lokal".
    - Verifiziert mit Wegwerf-Node-Test (5 RLG-Fälle + 4 Regressionsfälle Statistics/settings/ohne-Basis), alle grün: unterschiedliche Quests im selben Modul, Titel+Quest gleichzeitig, Quest-Löschung, Notiz-LWW, Modul-Anhängen beidseitig; Statistics-Delta-Arithmetik unverändert
[X] ESLint + Build grün (22.10.2026)
[X] REALTIME-SIGNAL (V0.6+, 22.10.2026) — Test-Befund: "Auto-Sync klappt, aber nur wenn ich die Page sofort reloade, sonst dauert es (Timer)"
    - Ursache: Es gab KEIN Signal zum anderen Gerät. Gerät B erfuhr von einer Änderung auf Gerät A erst beim nächsten EIGENEN Auslöser (Tab-Wechsel, eigener Save, 5-min-Intervall). Das ist normal für Polling – aber nicht "wie Cloud-Apps".
    - Lösung: Supabase Realtime auf der Tabelle hgc_sync_docs abonnieren (postgres_changes, event '*'). Gerät A pusht → Server meldet "Doc geändert" (NUR ein Signal, KEIN Dateninhalt) → Gerät B startet sofort einen stillen Lauf. Deine Supabase-Instanz hat Realtime schon aktiv → keine Dashboard-Änderung nötig.
    - Datenlast: praktisch null (Signal ~100 Byte; die Daten holt B weiterhin per normalem Pull). Free-Tier-Grenzen (200 gleichz. Verbindungen / 2 Mio. Messages) werden bei 2 Geräten weit unterschritten → keine Zusatzkosten, kein Extra-Abo.
    - NEU services/sync/realtimeSync.js: setHandler/isActive/start/stop; Kanal "hgc-sync-docs"; Selbst-Push-Schutz über device_id (eigene Push-Nachricht wird verworfen → keine Endlosschleife); Fehler ohne Folgen (ohne Kanal greifen die 3 Fangnetze unverändert).
    - autoSync.js: Kanal startet/stoppt MIT dem Schalter (nur bei Auto-Sync an = keine offene Verbindung im Aus-Zustand, mit Nutzer abgestimmt); Signal → scheduleRun(REALTIME_DEBOUNCE_MS 500 ms) → bestehender runOnce; stop() (Abmelden) schließt den Kanal.
    - Verifiziert: ESLint 0, Build 0; Bundle (dist/pwa) enthält hgc-sync-docs + postgres_changes + removeChannel.
[X] DUMMY-DATEN-BLOCKER + RENDER-CRASH gefixt 22.10.2026 (Test-Befund: "beim Einloggen + Auto-Sync an kommen die Beispiel-Daten statt der Server-Daten; vermutlich Konflikt")
    - Zwei getrennte Ursachen:
      (1) PageBuilder.vue speicherte die Beispiel-Module (Quests/Dailies/Bar) als ECHTE Daten in rlg.page. Frisches Gerät → Sync sah "lokalen Bestand" → evaluateSync meldete `bootstrap` → der stille Auto-Sync lässt bootstrap liegen (by design) → der echte Server-Stand kam NIE an. Statistics syncte, weil es KEIN Dummy-Seed hat.
      (2) DailiesModule renderte unsicher: `quest.completedDates.includes(...)` (Zeile 605) crasht bei fehlendem Feld. Ein gesyncter/älterer Stand ohne `completedDates` riss den ganzen Vue-Update-Zyklus ab → "es hackt rum".
    - Fix (1): PageBuilder zeigt die Beispiel-Module nur noch AN (kein saveStore beim Mount). Ein frisches Gerät hat damit keinen gespeicherten rlg.page-Stand → localEntries 0 → pull → Server-Daten kommen beim ersten Login sofort. (Entscheidung mit Nutzer: "Dummy nur Anzeige, nie speichern".)
    - Fix (2a): page-store normalisiert beim Laden JEDES Modul (fehlende Felder auffüllen: quests/dailyQuests/completedDates/values/items/note/barValue/tickerValue) – zentrale Reparatur, nur ergänzend, kein Datenverlust.
    - Fix (2b): DailiesModule zusätzlich direkt abgesichert (Template values?., toggleQuestCompletion, getWeeklyCompletedCount, getWeeklyValue) – ein Render-Crash darf nie passieren.
    - evaluateSync: bootstrap bleibt für ECHTE lokale Daten (Nutzer entscheidet, kein stiller Verlust). Server-Vorrang greift über den leeren-lokal-Zweig (Fix 1).
    - Verifiziert: ESLint 0, Build 0.
[ ] Verifikation DUMMY/BOOTSTRAP: frisches Gerät (oder localStorage geleert) → einloggen + Auto an → die RLG-Seite zeigt die SERVER-Daten (nicht die Beispiele); kein Dailies-Crash in der Konsole.
[ ] Verifikation REALTIME: auf dem PC einen Quest ändern und am Handy GLEICHZEITIG zusehen (ohne Reload, ohne Tab-Wechsel) → Änderung erscheint binnen ~1 s; umgekehrt genauso. "Auto-Sync"-Zeile zeigt den Lauf.
[ ] Verifikation: Auto an, auf Gerät A etwas ändern → kurz danach oben (Statuszeile + "Auto-Sync"-Zeile); App direkt schließen → beim nächsten Öffnen nachgeholt; Doppeländerung → einmalige Merge-Meldung; Auto aus → Knopf wieder klickbar
[ ] Verifikation RLG-Merge: auf PC einen Quest ändern/löschen, am Handy einen ANDEREN Quest im selben Modul → nach Sync sind BEIDE Änderungen da; Modul-Titel am PC + Quest am Handy → beides überlebt

V0.6+ — Ausrollen & Options

Alle übrigen Stores an Sync anschließen (RLG erledigt in V0.5+; offen: Quests, Skilltrees, Video Library, Workouts …)
RLG-Stores auf das neue Datenmodell migrieren (V0.3-Stempel je Eintrag) → dann greift der Dreier-Merge voll auch für RLG; bis dahin Fangnetz storeStamps (Speicher-Zeitpunkte)
Optional: IndexedDB-Tausch (Adapter-Backend — genau dafür ist die API in V0.1 async)

V0.7 — Seed- & Sync-Architektur für große Stores (KONZEPT 26.10.2026)

Status: Konzept beschlossen (Overlay-Modell), noch KEIN Code.
Betrifft: hgc-skilltrees, hgc-video-library, hgc-workouts (Reihenfolge = Risiko).
Nicht betroffen: hgc-quest-statistics (kein Seed → kann sofort synchronisiert werden).

Warum überhaupt?
Die drei Stores mischen heute Seed-Daten (Code) und Nutzerdaten in EINEM Blob.
Beim ersten Laden wird der Seed in localStorage kopiert und danach wie Nutzerdaten
behandelt. Folgen: Duplikate (Workouts: Zufalls-IDs), Wiederauferstehung gelöschter
Seeds (Video), zerstörte Nutzerdaten bei Seed-Versionssprüngen (Martial Arts) und
Bloat im Sync. Vor dem Anschließen an SYNC_STORES muss das Modell sauber sein.

Entscheidung: Overlay-Modell
Seed = Code (nicht synchronisiert). Nutzeränderung = Overlay (wird synchronisiert).
Zur Laufzeit: sichtbar = Seeds(Code) + added + changed − deleted + Gerätefelder.

Datenmodell (ein Store):
{
  seedVersion: 3,                  // höchste integrierte Seed-Generation
  appliedPackages: [...],          // z.B. 'video:yoga-v2', 'skilltree:strength-v5'
  added: [ {id, ..., updatedAt} ], // eigene Einträge (stabile UUID)
  changed: { [seedId]: {changes, updatedAt} }, // nur geänderte Felder
  deleted: { [id]: deletedAt },    // Grabsteine (Seed ODER eigener Eintrag)
  settings: {...}                  // UI-Filter/Sortierung → NUR lokal
}

Regeln (Store-Vertrag):
1. Stabile IDs: Seeds haben feste IDs; Nutzereinträge UUID. Keine Zufalls-ID für Seeds.
2. Seeds sind Code: nie in localStorage duplizieren, nie synchronisieren.
3. Kein Schreiben beim Laden: loadStore() liest nur.
4. Jede Nutzeränderung stempelt updatedAt (oder Grabstein).
5. Löschen ist ein Grabstein (deleted[id] = Zeit), keine Schlussfolgerung aus "fehlt".
6. Gerätespezifische Felder pro Eintrag deklarieren:
   Video: localFilePath, localFileMatchType, lastUsedAt.
   Vor Push entfernen, nach Pull wieder einsetzen.
7. Merge pro Eintrag/Feld (nicht ganzer Store).
8. Ein Store darf nie andere blockieren (try/catch pro Store in runSilentSync).
9. Nie leer über nicht-leer pushen (Schutz gegen Datenverlust bei korruptem Store).
10. Migrationen vorwärts/rein/additiv; Seed-Integration nie destruktiv.

"Seeds nachladen" = Seed-Verwaltung (Entscheidung 26.10.2026)
Kein Server-Download nötig: Der Seed-Katalog steckt in der App. "Nachladen" heißt:
die aktuelle Seed-Generation kontrolliert in das Overlay integrieren.
Dialog "Seeds verwalten" (Settings → Cloud-Sync) mit Vorschau + Bestätigung:
- Neue Seeds übernehmen: nur fehlende Seed-IDs additiv ergänzen (nie überschreiben).
- Gelöschte Seeds wiederherstellen: Grabstein(e) entfernen.
- Auf Seed zurücksetzen: nur changed[seedId] entfernen (nie added anfassen).
- Paket neu laden: dieselben Aktionen für ein Paket/Baum (z.B. Strength V5).
- Status: seedVersion, Anzahl added/changed/deleted, unbekannte Seed-IDs
  ("deine App-Version kennt diesen Seed noch nicht → App aktualisieren").
Wichtig: Jede Aktion zeigt vorher, WAS sich ändert (Anzahl + Namen) und fragt nach.
Seed-Integration ist lokal; das Ergebnis (added/changed/deleted) synct normal.
Unbekannte Seed-IDs werden NICHT gelöscht, sondern erhalten und ignoriert, bis die
App-Version sie kennt (Vorwärtskompatibilität zwischen Geräten).
Später optional: Seed-Pakete vom Server (Content-Packs). Das Overlay trägt das
schon über appliedPackages; heute reichen App-Seeds.

Sync-Diagnose (separat, nicht mit Seeds mischen!)
Ein Merge-Konflikt ist kein Seed-Problem. Eigener Dialog "Sync-Diagnose":
- pro Store: lokaler Zählstand, Server-Zählstand, Basis vorhanden?, letzte Meldung
- Aktionen: Vorschau (Merge ohne Schreiben), Serverstand übernehmen, lokal hochladen
- bootstrap/conflict werden hier sichtbar und entscheidbar; sie blockieren nie die App.

Bekannte Altlasten, die V0.7 behebt:
- [ ] dataVideoLibrary: doppelte ID 4a1e5b91-… (zwei Videos) → eindeutige ID
- [ ] Video: Seeds bei jedem loadStore neu anhängen → Ledger/Tombstone statt "fehlt"
- [ ] Video: createdAt=Date.now() für Seeds → deterministischer Seed-Stempel
- [ ] Video: localFilePath/localFileMatchType/lastUsedAt → Gerätefelder
- [ ] Video: saveStore() am Ende von loadStore() → entfernen (kein Phantom-Sync)
- [ ] Workouts: crypto.randomUUID() für Seed-Workout + Playlist → stabile Seed-IDs
- [ ] Skilltree: Martial-Arts-Versionssprung ersetzt ganzen Baum → additiv
- [ ] Skilltree: Strength ersetzt Seed-Kanten → nur fehlende ergänzen
- [ ] Skilltree: saveStore() nach loadStore() + verschluckte Fehler → beheben
- [ ] Sync: hasData({trees:{}}) zählt als "hat Daten" → isEmpty pro Store
- [ ] Sync: ein werfender Store bricht den ganzen Lauf ab → pro Store isolieren
- [ ] Sync: {} kann vollen Server überschreiben → "nie leer pushen"-Guard
- [ ] (Phase 2) Alle drei: updatedAt je Eintrag + Tombstones (Merge-Grundlage)

Rollout (jeweils ESLint+Build grün, Zwei-Geräte-Test):
- [X] Phase 0: dieses Konzept (26.10.2026)
- [ ] Phase 1: Seed-Hygiene (Altlasten oben, OHNE updatedAt/Tombstones) — noch OHNE Sync
- [ ] Phase 2: Overlay + lokale Migration v2→v3 — noch OHNE Sync
- [ ] Phase 3a: hgc-quest-statistics in SYNC_STORES (kein Seed, einfach)
- [ ] Phase 3b: hgc-workouts als Overlay-Pilot (kleinster Store)
- [ ] Phase 3c: hgc-video-library
- [ ] Phase 3d: hgc-skilltrees (komplexester Store)
- [ ] Phase 4: Sync-Diagnose + Seed-Verwaltung UI, Vorschau, Guard, pro-Store-Isolation
- [ ] Verifikation: frisches Gerät → Seeds erscheinen, keine Duplikate, Löschung bleibt,
      neuer Seed wird nach "Übernehmen" auf beiden Geräten sichtbar, Reset zerstört
      keine eigenen Einträge, ein kaputter Store blockiert die anderen nicht.

V0.7b — Sync-Safety (CODE 06.11.2026)

Auslöser: Auto-Sync hat nach einem Merge/Reload lokale Handydaten überschrieben.

- [X] Merge-Journal `hgc-sync-pending-merge` (außerhalb der Registry): unterbrochener Merge wird erkannt; kein stiller zweiter Merge. Manueller Dialog: Serverstand laden / Lokalen Stand hochladen / Erneut zusammenführen.
- [X] Local-Changed-Guard: Pull/Merge bricht ab, wenn sich der lokale Store während des Laufs geändert hat (`updatedAt`-Vergleich); es wird nichts überschrieben.
- [X] Cross-Tab-Lock (Web Locks `hgc-sync-run`): nur ein Tab/Fenster synct gleichzeitig.
- [X] Reload-Stopp: PWA-Update-Banner deaktiviert „Jetzt neu laden" während `syncActivity` läuft.
- [X] Sync-Ergebnisdialog (manuell): pro Bereich Server-/Lokal-Zählstand vorher → nachher, Aktion (hochgeladen/runtergeladen/zusammengeführt/aktuell/wartet/Fehler), Zählstandswechsel und fachlicher Datenzähler (z.B. „22 Trees").
- [X] Entscheidungs-Queue statt Einzeldialoge: alle offenen Bereiche werden in einem Lauf gesammelt und in EINEM Dialog entschieden; danach ein Hot-Reload der betroffenen Stores.
- [X] Hot-Reload statt Seiten-Reload nach Pull/Merge/Server-Übernahme (`reloadRevisedStores`, inkl. Skilltree-`loadGeneration`); Full-Reload nur noch bei Reset/Fullbackup-Import.
- [X] Fachliche Datenzähler je Store (`unit` + `countStoreEntries`): Skilltrees zählen Trees, Ernährung Tage+Rezepte, RLG Seiten – nicht mehr die Top-Level-Keys des Store-Objekts.
- [X] Protokoll-Zeitstempel (Header-Q-Menü + Ergebnisdialog) und Delta-Badges: `Zählstand +1`/`unverändert`, `Bestand +N Trees`, „neu"-Marker + linker Farbbalken für den letzten Lauf; relativer Zeit-Tooltip; Zeitstempel der im letzten Lauf geänderten Stores fett (mehrere Stores desselben Laufs gemeinsam).
- [X] Account-Guard (`lastSyncedAccountId`): Konto-ID wird je Store gespeichert und bei jedem Push/Pull/Merge/„aktuell" gestempelt; bei Wechsel `accountChanged` → Auto-Sync stoppt, die Queue bietet „Serverstand dieses Kontos laden" oder bewusst „Lokale Daten hochladen".
- [X] Backup-Import leert Sync-Basis, Revision und Konto-Zuordnung – ein Restore startet keinen falschen Dreier-Merge.
- [X] Auth-Cache 30 s (memory-only, wird bei Auth-Events geleert, RLS bleibt Autorität).
- [ ] Verifikation Queue/Hot-Reload: Bootstrap-Kette in einem Lauf auflösen, kein Seiten-Reload; Workout-Statistiken erscheint nach Auflösung als `hochgeladen`/`runtergeladen`; offene Bereiche bleiben bei „Später“ unverändert. Praxis 13.11.: ein Bootstrap-Dialog, danach kein Konflikt mehr; Protokoll- und Zwei-Geräte-Test offen.
- [ ] Verifikation Account-Guard: Konto A → B wechseln, Auto-Sync darf nichts übertragen; Queue zeigt `anderes Konto`; nach bewusster Wahl wird B korrekt zugeordnet. Beim ersten Sync nach dem Update wird die aktuelle Konto-ID je Store eingetragen – bis dahin nicht mit einem anderen Konto anmelden.
- [ ] Verifikation: Reload mitten im Merge → Pending-Dialog, kein Doppel-Merge; lokale Änderung während Pull → Pull bricht ab, Daten bleiben.
- [ ] Edit-Lock für ungespeicherte In-Memory-Änderungen (Skilltree/RLG) – offen.
- [ ] Protokoll-Ausbau (optional): Run-Historie statt Upsert, Filter „nur geänderte", Per-Feld-Diff, „neu seit letztem Öffnen".
- [ ] Server-History (letzte 10 Versionen pro Store) + 3-Punkte-UI im Protokoll – geplant.

V0.7a — PWA-Update (CODE 30.10.2026)

Problem: Nach einem Deploy brauchten PC/Handy 5–6 Reloads. Ursachen:
- register-sw.js hatte einen leeren updated-Hook (kein Hinweis).
- Es gab keinen aktiven registration.update()-Aufruf; der Browser
  prüfte nur gedrosselt/soft.
- Der Precache war 12,51 MB groß (174 Dateien).
- .xcf-Quelldateien und Wissens-/Custom-Bilder lagen im Precache.

Lösung:
- register-sw.js: updateViaCache:'none', aktive Prüfung bei Start,
  Sichtbarkeit, online, alle 15 min und per Settings-Knopf.
- Update-Banner (PwaUpdateBanner.vue) mit "Später" / "Jetzt neu laden".
- custom-sw.js: skipWaiting bleibt, clientsClaim entfernt → nächster
  Reload liefert sicher die neue Version, laufende Tabs behalten bis
  dahin ihren alten Cache (kein Chunk-Mismatch).
- Precache-Diät: knowledge/**, custom/**, *.xcf, _headers, sources
  und nutrition-*.json ignoriert; maximumFileSizeToCacheInBytes 1 MB.
- Runtime-Cache für same-origin-Bilder (30 Tage, 80 Einträge).
- public/_headers für Cloudflare: sw.js no-store, index/manifest
  no-cache, /assets/* immutable.

Dateien:
- src-pwa/register-sw.js (Update-Check, Banner-Events, Reload)
- src-pwa/sw/custom-sw.js (skipWaiting, Runtime-Cache)
- src/services/pwaUpdate.js (gemeinsame Eventnamen/Helfer)
- src/components/layout/PwaUpdateBanner.vue (Banner)
- src/layouts/MainLayout.vue (Banner eingebunden)
- src/components/layout/LayoutSettings.vue ("Nach Update suchen")
- quasar.config.js (Precache-Diät)
- public/_headers (Cloudflare)

Fix 13.11.2026: „Nach Update suchen" ist jetzt ein kompakter Icon-Button links neben der Version in der Fußzeile (Tooltip, Lade-Spinner); die eigene Menüzeile entfällt.

Verifikation (30.10.2026): ESLint 0, Build 0.
Precache: 174 Dateien / 12,51 MB → 165 Dateien / 6,04 MB.
dist/pwa/sw.js: skipWaiting ✓, clients.claim ✗ (bewusst),
hgc-runtime-images ✓, knowledge/custom nicht im Precache ✓.
dist/pwa/_headers vorhanden ✓; updateViaCache + Banner im Bundle ✓.

Einmaliger Umstieg: Beim letzten Deploy mit dem ALTEN Code muss die
PWA auf dem Handy einmal komplett geschlossen und neu geöffnet werden
(der alte Code kennt den Banner noch nicht). Danach erscheint bei
jedem Deploy der Banner → ein Klick → neue Version.

- [ ] Verifikation auf thgc.info: Deploy → Banner erscheint ohne
      manuelles Reload; "Jetzt neu laden" → genau ein Reload, neue
      Build-Nummer; "Später" → App bleibt nutzbar; Settings →
      "Nach Update suchen" meldet "Du bist aktuell" bzw. "verfügbar".

---

V0.8 — Social / Challenges-Backend (PHASE 1+2 ✅ 02.11.2026)

Phase 1 (Freunde) umgesetzt:
- [X] Supabase: profiles (id = auth.users.id, display_name, friend_code),
      friendships, RLS; RPCs send/respond/remove, my_profile,
      update_my_profile, regenerate_friend_code, friend_overview.
- [X] SQL im Supabase-Editor ausgeführt; Migrationen im Repo historisiert.
- [X] Frontend: friendService, useFriendsStore, Tabs "Herausforderungen/Freunde",
      FriendsPanel, Profil-/Add-/Login-Dialog; i18n DE/EN.
- [X] Zwei-Account-Test: Anfrage per Code, Annahme, Freund sichtbar.

Phase 2 (Cloud-Challenges) — UMGESETZT & GETESTET:
- [X] Tabellen challenges/challenge_participants/challenge_entries;
      Status pending/active/declined/finished; RLS; RPCs.
- [X] Nur eigene Einträge (user_id = auth.uid()), Annahme/Ablehnung,
      beide dürfen beenden/reopen; Einheit nach Annahme fix.
- [X] Frontend: challengeApi, useCloudChallengesStore, CloudChallengeDialog,
      ChallengeCard-Statusmodi, "Herausfordern" in der Freundesliste.
- [X] hgc-challenges aus SYNC_STORES entfernt; lokaler Altbestand read-only.
- [X] SQL `supabase/migrations/20261102_challenges_phase2.sql` ausgeführt.
- [X] Zwei-Account-Test: anfordern → annehmen → je eigene Werte →
      beenden/reopen → löschen.
- [X] Migrationen im Repo: `20261102_profiles.sql`,
      `20261102_friends_phase1.sql`, `20261102_challenges_phase2.sql`
      + `README.md`.
- [X] Realtime-Code für Challenges: signal-only, Debounce, RLS,
      Fokus-/Visibility-Fallback (`realtimeChallenges.js`).
- [ ] SQL `20261103_challenges_realtime.sql` im Supabase-Editor ausführen.
- [ ] SQL `20261104_challenge_types.sql` im Supabase-Editor ausführen.
- [ ] SQL `20261115_challenges_multiplayer.sql` nach 04 ausführen.
- [X] Multiplayer-Code (15.11.2026): 1–7 Freunde je Challenge (max. 8 inkl. Owner), Status aktiv erst wenn alle geantwortet haben, Owner-only Finish/Reopen bei >2, Multi-Karten/Selects.
- [ ] Multiplayer-Test: 3 Accounts, ein Decline, alle-antworten-Start, Owner-Finish, Versus-Liste.
- [ ] Multi-Offen: offene Einladung nachträglich entfernen bzw. Start erzwingen (aktuell blockiert eine nicht beantwortete Einladung den Start; Owner kann nur die pending-Challenge löschen).
- [X] Challenges ohne Tabs (16.11.2026): Freunde-Dialog über Header-Button und Settings-Menü; Archiv/Legacy in eigener WrapperCard; Info-Button im Header.
- [ ] Zwei-Geräte-Test: Eintrag auf A erscheint auf B ohne Reload.

Nächste Schritte (Phase 3):
- [ ] Cross-Device-Test nach Push (Handy + PC, PWA-Cache, mobile UX).
- [ ] Invite-Flow konzipieren: Link/WhatsApp/SMS, Gast via Anonymous Auth,
      Claim auf echtes Konto, Token-Expiry/Widerruf.
- [ ] Realtime für Freundes-Updates (Challenge-Realtime ist da).
- [X] Typ-Framework: `metric`/`aggregation`/`rule`/`mode`, `config`,
      `target_value`, `ends_at`; **Co-op Default**, Versus Option.
- [X] Erste Typen im Frontend: Mengen-Ziel + Bestleistung (Count/Time) +
      Check-in `total_days`.
- [ ] Typen-Test mit zwei Accounts: Co-op/Versus, Ziel, Deadline,
      Bestleistung Count/Time, Check-in heute.
- [ ] Danach Workout-Einzelvideo (Source-Referenz auf Workout-Session)
      und Skill (Demo nur Seed-Skills).
- [ ] Challenge-Statistik als Social-Layer; keine Doppelzählung in
      Workout-/Quest-/Daily-Statistik (Domain-Event bleibt Quelle).
- [ ] Altbestand-Import/-Archivierung komfortabler.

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
   - [ ] think up strategy for persistence (when seed data changes -> i need to delete cache to show it, persistence gone) maybe button (add new seed) → V0.7 Seed-Verwaltung (Overlay + „Neue Seeds übernehmen", kein Cache-Löschen)

Features
   - [ ] Single-Store-Backup / -Restore zusätzlich zum Full Backup (einzelne Registry-Bereiche gezielt exportieren/importieren; ersetzt die entfernte RLG-Backup-UI).
   - [ ] implement migration new seed video library with DATA_VIDEO_LIBRARY_VERSION and fixed ID → V0.7 (Seed-Ledger + stabile IDs; doppelte ID 4a1e5b91-… zuerst fixen)
   - [ ] local video same controls as youtube video (while keeping my own fullscreen logic in both)
   - [X] new filter option "length" (07.10.2026: duration-Filter)
   - [X] new filter options "ascending", "descending" (07.10./12.10.2026: sorting rework)
   - [ ] new filter options tags
   - [ ] "Eine Landkarte für den Frieden" (based on SkillTree / Map mit Nodes (wie Mario stage 1 - 99 -> goal Weltfrieden "Weg zum Weltfrieden / Der Piratenkönig", zwischenpunkte: Ressourcenverbrauch:Ressourcenwiederherstellung 1:1, Lokale Gemeinschaft, Globale Gemeinschaft, Mehr Ressourcen als Verbrauch 2:1+ (später hierfür Anzeigetool), Kapitalismus überwunden, usw.) Als Background Image eine One Piece Map! man startet unten EIngang der grand line, ganz oben ist "Weltfrieden" beim One Piece)
     - [X] Detail-Panel statt Hover-Tooltip (22.10.2026) — Panel-Verhalten wie SkillTree: schließt per Klick auf die Map-Hintergrfläche, kein X-Button, mobil als Bottom-Sheet
     - [X] Content-Pflege über Markdown + YAML-Frontmatter statt großer JS-Datei (22.10.2026) — eine .md-Datei pro Node, zod-Validierung, Pflege im Editor, Git als Versionierung, kein Backend
     - [X] Panel-Bereiche als q-expansion-item, Darkmode-Fix (22.10.2026)
     - [ ] restliche ~23 Nodes aus src/data/worldPeaceMap.js nach src/data/worldpeace/nodes/ migrieren
     - [ ] Kategorien aus den 7 Kommentar-Gruppen (START, PHILOSOPHIE, AKTIVISMUS, AKTUELLES RECHT, GLOBALE ZIELE, NEUE WELTORDNUNG, ZIEL) ableiten — sie bilden den Pfad/Phase ab, nicht das Thema
     - [ ] Platzhalter in minimum-wage.md / inheritance-tax.md mit echten, geprüften Quellen füllen (keine Behauptungen/Quellen erfinden)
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
   - [ ] skilltree resizable nodes (Konzept): per-Tree-Standardgröße + Presets in den Skilltree-Settings, später per-Node-Override mit Snap; Details im Chat-Konzept (11/2026). Phase 1: Presets/Default pro Tree, Phase 2: Resize-Handles + Snap + Persistenz, Phase 3: Content-Skalierung/Container-Queries.
   - [ ] Statistiken: Charakter-Tab v1 (Dashboard: XP/Quellen, Mastery/Skill-XP, Charakterpunkte) steht; offen: Verlauf/Filter (XP pro Tag), Mastery-Historie (keine Zeitstempel), i18n.
   - [ ] Charakter-Verlauf: aus Statistik-Buchungen rekonstruiert (Altwerte/Seeds = undatierte Baseline); exakte Historie vor Einführung der Buchungen und manuelle Mastery-/XP-Änderungen offen.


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

# HGC – Ernährungstracker: Roadmap

DATA SOURCES:
- USDSA (EN) // https://fdc.nal.usda.gov/download-datasets
- BLS (DE) // https://blsdb.de/

Potenziell Datensätze mit automatisch generierten Übersetzungen ergänzen

## Ziel
Einen lokal nutzbaren Ernährungstracker mit einer umfangreichen Lebensmitteldatenbank entwickeln. Fokus auf Kalorien, Makro- und Mikronährstoffe sowie weitere Nahrungsbestandteile. Die Architektur soll später zusätzliche Datenquellen unterstützen.

## Phase 1 – USDA-Daten importieren
- USDA FoodData Central als erste Datenquelle integrieren.
- Für den Start Foundation Foods und SR Legacy prüfen.
- Importer für CSV/JSON erstellen.
- Lebensmittel und Nährstoffe anhand der USDA-IDs korrekt verknüpfen.
- Unnötige Labor-, Analyse- und technische Metadaten herausfiltern.

## Phase 2 – Einheitliches HGC-Datenmodell
Alle importierten Lebensmittel auf eine gemeinsame Struktur normalisieren.

**Nährwerte pro 100 g essbarem Anteil:**
- Energie: kcal und kJ
- Makronährstoffe: Protein, Kohlenhydrate, Fett
- Weitere Nahrungsbestandteile: z. B. Wasser, Ballaststoffe, Zucker, Stärke und Alkohol
- Fettsäureprofil: gesättigte, einfach und mehrfach ungesättigte Fettsäuren sowie Omega-3/Omega-6, soweit verfügbar
- Mikronährstoffe: Vitamine, Mineralstoffe und Spurenelemente
- Aminosäuren: optional

Zusätzlich speichern:
- Interne ID, Lebensmittelname und Kategorie
- Datenquelle und Original-ID
- Nährstoffeinheiten und Datenqualität
- Portionsgrößen separat, sofern verfügbar

Fehlende Werte müssen von echten Nullwerten unterscheidbar bleiben. Flüssigkeiten und abweichende Bezugsbasen müssen korrekt behandelt werden.

## Phase 3 – Lokale Datenbank und Suche
- Normalisierte Lebensmittel lokal in IndexedDB speichern.
- Offline-Suche nach Lebensmitteln ermöglichen.
- Lebensmittel auswählen und Mengen in Gramm eingeben.
- Nährwerte proportional zur eingegebenen Menge berechnen.
- Speicherbedarf und Suchperformance anhand des tatsächlichen Imports messen.

## Phase 4 – Ernährungstagebuch
- Lebensmittel zu Mahlzeiten hinzufügen.
- Tagesübersicht mit Kalorien, Makros und ausgewählten Mikronährstoffen.
- Einträge bearbeiten und löschen.
- Eigene Lebensmittel und Mahlzeiten ermöglichen.
- Daten lokal speichern.

## Phase 5 – Weitere Datenquellen
- Open Food Facts für Markenprodukte und Barcodes integrieren.
- Eigenen Importer auf dasselbe HGC-Datenmodell abbilden.
- Duplikate erkennen, ohne bestehende Nutzerdaten zu überschreiben.
- Quellen, Lizenzbedingungen und Datenherkunft erhalten.

## Phase 6 – Spätere Erweiterungen
- Referenzwerte für die tägliche Nährstoffzufuhr als separate Datenebene.
- Nährstoffziele und Fortschrittsanzeigen.
- Barcode-Scanner.
- Optionale Datenpakete und aktualisierbare Kataloge.
- Synchronisierung und Backups, sofern benötigt.

## Architekturprinzipien
1. Local-first und offlinefähig.
2. Externe Datenquellen durch getrennte Importer integrieren.
3. Einheitliches internes Schema statt direkter Abhängigkeit von Quelldaten.
4. Original-ID und Datenherkunft für jeden Datensatz bewahren.
5. Import und Aktualisierung idempotent gestalten: keine Duplikate und kein Verlust von Nutzerdaten.
6. Tagesreferenzwerte zunächst bewusst nicht implementieren.

## Nächster konkreter Schritt
USDA-Datensätze und deren Lizenzbedingungen prüfen, einen kleinen repräsentativen Datenausschnitt importieren und daraus das endgültige HGC-Nährstoffschema ableiten. Erst danach den vollständigen Katalog importieren.

...

# Erweitertes Skilltree Konzept

A. Skillgraph – das Wissen
Alle Fähigkeiten, Konzepte und ihre Beziehungen. Zum Beispiel, dass Mobility, Balance und Körperspannung für bestimmte Calisthenics-Skills relevant sind.
Beantwortet: Was hängt womit zusammen?

B. Progression Tree – der Lernpfad
Ein kuratierter Weg durch den Skillgraph mit Einstiegspunkten, Voraussetzungen, optionalen Abzweigungen und Meilensteinen.
Beantwortet: Was sollte ich als Nächstes lernen?

C. Quests & Challenges – die Aktionen
Konkrete Aufgaben, Trainings, Übungen oder Projekte, mit denen der Nutzer Skills erwirbt und Fortschritt nachweist.
Beantwortet: Was muss ich tatsächlich tun?


## Weiteres Skilltree Konzept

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

# Quellen-Tool (03.11.2026)

## V1 - gebaut
- [x] Empfohlene Quellen: `/knowledge/recommended-sources` (statisch, kuratiert, Kategorien + `subLinks`)
- [x] Quellen-Tool: `/knowledge/sources` mit CRUD (`useStoreSources`, `hgc-sources`), leerer Start, Suche (Titel+URL) und `+`-Menü (Titel/Beschreibung/URL/Kategorie)
- [x] Kategorie-Filter (q-select mit Counts), Sortierung (createdAt/lastUsed/Name/Kategorie/Manuell) + Richtung, Datum bei createdAt neben der Beschreibung
- [x] Fullbackup + Auto-Sync für `hgc-sources` (SYNC_STORES, Store-Nachladen in LayoutSettings)

## Offen
- [ ] Tags: einheitliches Vokabular (Suche/Autocomplete + Nutzungszahl), noch kein UI
- [ ] Sub-Links (`subLinks`) im Editor pflegbar
- [ ] Drag-Reihenfolge für "Manuell" + Sortier-Persistenz
- [ ] "Übernehmen" aus den empfohlenen Quellen (Opt-in, keine Auto-Übernahme)
- [ ] Import/Export als JSON
- [ ] Bias-Kennzeichnung (Perspektive/Rationale) - bewusst zurückgestellt

# Musik-Tool (10.11.2026)

## V1 - gebaut
- [x] FSA-Basis: eigener Ordner-Key `musicDirectory`, `save/loadMusicDirectoryHandle`, `getAudioFiles` (`utils/localFileSystem.js`)
- [x] `hgc-music` in der Key-Registry (Fullbackup automatisch, **nicht** im Sync)
- [x] `useStoreMusicLibrary` (`stores/music/storeMusicLibrary.js`): Ordner verbinden/wiederherstellen, Sync mit `missing`-Markierung, Verfügbarkeits-Check, `getFileHandleForTrack`
- [x] Player-State zentralisiert: `<audio>` in `useMusicPlayer` (Queue, Auto-Next, Seek, Volume, Object-URL-Lifecycle); `AudioPlayer.vue` ist reine UI
- [x] Settings-Menü: Icon-Button „Musikordner verbinden" + Sync + Ordnername/Status; `q-file` bleibt als Fallback
- [x] Reconnect-Prompt (Banner in Settings + Library) bei verlorener Berechtigung; Fehler beim Abspielen landen als Tooltip in der Leiste
- [x] Library-Dialog: Suche, Liste, aktueller Track, `missing`-Einträge gedimmt + „Fehlende entfernen", Klick = Play, Auto-Next
- [x] Player-Leiste: Prev/Play/Next, Titel (Desktop), Library-Button, Volume-Slider nur ab `sm`
- [x] Auto-Sync beim Öffnen des Dialogs (5-Minuten-Throttle) + manueller Sync

## V2 - Now-Playing-Page (10.11.2026)
- [x] Eigene `/music`-Page: Cover im Originalformat zentriert, Titel + Dateiname darunter, Queue; Overlay-Leiste ist dort der Player (kein Inset-Player)
- [x] Ordner-Cover (`cover/folder/front/album` als jpg/jpeg/png/webp) via `getCoverFile`
- [x] Cover-Reihenfolge final: eingebettete Tags (`music-metadata`, lazy) → Ordner-Cover → schlichtes Musik-Symbol (kein generierter Verlauf mehr)
- [x] Cover-Format-Select unten rechts am Cover (1:1 Default, Auto, 16:9, 4:3, 3:2, 9:16); gespeichert in `hgc-config`
- [x] Overlay-Leiste auf `/music` sichtbar; der Expand-Button wird dort zum Minimieren-Button, Musik-Button im Header bleibt auf der Page aus
- [x] Nahtloser Wechsel Overlay ↔ `/music`: Toggle-Button, Browser-Back aktiviert die Leiste wieder (gemeinsamer Audio-Singleton)
- [x] Route `/music`; bewusst kein Tool-Listen-Eintrag (Homepage/Dropdown/Side-Nav) — Einstieg nur Header-Symbol, Page über Overlay-Expand
- [x] Video-Player: Musik-Button im Burger-Menü; Fullscreen über `<html>` + fixierten Video-Container, Music-Overlay bleibt darüber (z-index 3500, bottom 88px)

## V3 - Ordnerbaum, Metadaten & Playlists (10.11.2026)
- [x] Ordnerbaum im Library-Dialog (Desktop) / Ordner-Select (Mobil); Kategorien aus `folderPath`
- [x] Metadaten beim Sync für neue Tracks (Titel/Artist/Album/Genre/Jahr, `music-metadata` lazy, `metaVersion`)
- [x] User-Tags pro Track bearbeiten, Chips in der Liste, Tag-Filter
- [x] Playlists: manuell + Ordner (verknüpft/Kopie), Library-Tab, Editor, Play/Reorder/Remove
- [x] Queue-Label (Playlist-/Ordner-Name auf `/music`)
- [x] Migration v3→v4 (folderPath, Metadaten, Tags, Playlists)

## Offen
- [ ] Persistenz: Volume/Mute/letzter Track (Ort noch offen: `hgc-config` oder `hgc-music`)
- [ ] i18n für Player-Labels (aktuell hart deutsch), MediaSession-Metadaten + Action-Handler
- [ ] Android-/Browser-Fallback ohne `showDirectoryPicker()` (wie Video Library, offen)
- [ ] Mehrere Musik-Roots mit Quellen-Select (v1 bewusst ein Root)
- [ ] Smart-Playlists (Regeln, match all/any)
- [ ] YouTube als Mini-Player (sichtbares Video, kein Audio-Only) - bewusst verschoben

# Musik-Playlists & Quellen (Stand 10.11.2026)

## Entscheidungen
- v1: ein FSA-Root; mehrere Roots später mit Quellen-Select und `sourceId` (Track-Identität dann `sourceId + path`).
- Playlists: `manual` (feste Reihenfolge) + `folder` (verknüpft oder Kopie); `smart` später.
- Metatags beim Scan für neue Tracks (`music-metadata`, gedrosselt, `metaVersion`); User-Tags separat.
- Kategorien: Ordnerpfad (automatisch) → Metatags (Artist/Album/Genre/Jahr) → User-Tags (querschnittlich) → Playlists (Kurierung); Quellen später.
- Migration v3→v4 umgesetzt: `folderPath`, Metadaten, Tags, Playlists; ein Root (`musicDirectory`).
- `hgc-music` bleibt ein Key und außerhalb des Syncs; Playlists/Tags im Fullbackup, Handles nicht.
- UI umgesetzt: Library-Tabs „Titel“/„Playlists“, Ordnerbaum, Genre/Tag-Filter, Playlist-Editor; Quellenliste später.

## Phasen
- [x] P1 Ordnerbaum + Migration (ein Root): `folderPath`, Ordnerbaum/Select, v3→v4
- [x] P2 Playlists: Store-CRUD, Library-Tab, Editor, „Aus Ordner“ (verknüpft/Kopie), Queue-Label
- [x] P3 Metadaten/Tags: Tag-Parsing beim Sync, Genre/Artist/Album-Filter, Tag-Editor
- [ ] P4 Smart Playlists (Regeln, match all/any)
- [ ] P5 Mehrere Roots: Quellen-Select, `sourceId`, per-Source-Handles

## Offene Designpunkte
- Datei-Umbenennung bricht Playlist-Referenzen (Content-Hash später)
- localStorage-Größe bei vielen Metatags; ggf. Tracks später nach IndexedDB
- Playlist-Sync über Geräte braucht stabile Track-Identität

# Quests - offen (02.11.2026)
- [ ] Erledigen-Dialog, Fortschritt `2/5`, Collapse für Unterquests
- [ ] Progressive Difficulty, Filter/Sortierung (vs. Drag), Dailies-Anbindung

# Nutrition - offen
- [ ] UI zum Selbstpflegen eigener Synonyme; einige Kräuter/Gewürze fehlen im BLS (u. a. Oregano, Kurkuma, Muskat, Kümmel, Minze)

# Sleep-Tracker - erledigt (21.11.2026)
- [x] Nachtragen/Bearbeiten von Schlaf-/Wach-Zeiten mit Datum und Uhrzeit (Dialog +/Stift, Zukunfts-Guard).
- [x] Verlauf mit Einzel-Löschen und „Letzte Session löschen“.
- [x] Plausibilität: nur Paare ≤ 24 h zählen, Lücken erlaubt + Abdeckung, unplausible/verwaiste Einträge markiert.
- [x] Hinweis für Wachphasen > 2 Tage (Verlauf + Status), ohne Einfluss auf die Wertung.

# Nutrition-Statistik v2 - erledigt (21.11.2026)
- [x] Freie Reihen-Auswahl statt vier fester Modi: Dialog mit Checkboxen (Basis, Vitamine, Mengen- & Spurenelemente), Bulk „Alle / Basis / Alle Mikros / Keine“, Warnung ab 9 Linien; v1-Modi bleiben Presets.
- [x] Auswahl (`nutritionSeries`) und Skala (`nutritionScale` = `percent`/`absolute`) in `hgc-statistics-ui`; Chart unterstützt per-Serie `target`/`factor`/`precision` und absolute Y-Achse.
- [x] Mikro-Tageswerte nur laden, wenn eine Mikro-Reihe sichtbar ist; Tooltip bei vielen Reihen auf Top 8 + Rest begrenzt.

# Game Loop 1.0 - Phase 1 erledigt (27.12.2026)
- [x] **`A` 🟨 🟠 · 27.12.2026:** **Phase 1:** `today-goals` v1 (Dailies + offene Hauptlog-Quests, direkt abhaken/Rückbuchung über gemeinsame Helfer), Abschluss-Feedback (ruhiger Toast bei Zeilen-Abschluss, „Alles erledigt“ einmal pro Tag) und „Tagesrückblick“-Button zur Storyline. Details: `concepts.md` C-12 / `AI-README.md` „Tagesloop Phase 1“.

# Buff-Fenster (HUD) erledigt (28.12.2026)
- [x] **`B` 🟩 🟡 · 28.12.2026:** Vor Phase B – Buff-Fenster: Toggle „Buff-Fenster anzeigen“ auf `/buffs` (global gespeichert), globaler HUD-Layer unten rechts (quadratische Kacheln, Icon, clockwise ablaufender SVG-Rand, Tooltip), Memory-Runtime mit 30-s-Vorschau/Auto-Expire und globalen Buff-Animationen. Details: `concepts.md` C-13.
