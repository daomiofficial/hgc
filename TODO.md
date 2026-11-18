# HGC — TODO

Aktueller Arbeitsstand: **alle offenen Todos**, gruppiert nach Bereich.

| Datei | Rolle |
|---|---|
| `TODO.md` | ausführlicher Arbeitsstand — offene Todos (und zuletzt Erledigtes) |
| `TODO-ARCHIVE.md` | alte, erledigte und verworfene Todos + Brainstormings |
| `CHANGELOG.md` | lesbare Historie je Version/Build |
| `/changelog` | schlanke Kurzfassung für Nutzer im Frontend |
| `AI-README.md` | Architektur, Entscheidungen, Risiken |
| `SECURITY.md` | Auth/RLS/Sync-Sicherheit |

**Pflege:** Pro Commit bzw. Änderungsstack abhaken oder ergänzen. Erledigtes beim
Aufräumen nach `TODO-ARCHIVE.md` verschieben, nicht löschen.

---

## Zuletzt erledigt (18.11.2026)

- Header-Verhalten als 3-Zustands-Select (`normal`/`scroll`/`auto`), Reveal-Zugänge und Chevron-Position.
- Systemkarte (`/system-map`) inkl. Live-Charakter-XP; `SYSTEM-MAP.md` als Entwickler-Referenz.
- Tools-Test (`/tools-test`) und Reward-Animationen (XP/Mastery/Stufe/Level/Gemeistert + Funken).
- Changelog im Frontend (`/changelog`), Pflicht-Hook, Version 0.8.0.

---

## Workout Builder & Tracking

- [ ] **Player-Overlay-Check an Settings koppeln:** Ist „Show checkboxes“ (`showPlaylistCheckboxes`) aus, muss der Check im Video-Overlay als „Track video“ (bzw. ohne Checkbox-Optik) dargestellt werden statt als Checkbox.
- [ ] **Schlanke Design-Version anbieten.** Zwei Varianten: „schlank" und „voll"; pro Variante ein Aufklapp-Bereich mit Detailoptionen. Schaltbar: Video-Typen, Checkbox, Player-Overlay-Checkbox, Video-Beschreibung.
- [ ] **Ersteller je Video anzeigen** (Channel/Interpret/Urheber) — neben dem Titel, überall wo Videos gelistet werden (Library, Builder, Skilltree-Content).
- [ ] `weight` (optional) am Playlist-Item + UI/Statistik.
- [ ] Eigener Store für `workoutSkillPlaylist` statt in den Skilltree-Settings.
- [ ] Tracking vereinheitlichen (`SYSTEM-MAP.md` §8): Library-Track mit Nutzung/Skill, Wissen-XP-Tagescap durchsetzen, Follow-Reps vs. Mastery, `type:'skill'`/`type:'video'` zusammenführen.
- [ ] Track-Video-Kategorie auch im Player/Builder (bisher nur im Skill-Detail).
- [ ] Skill-Badge im Builder klickbar → Skill öffnen.
- [ ] Player-Toolbar überlappt native YouTube-Controls (Settings/Volume) — Offset oder andere Position.
- [ ] Solo-Export: `showPlaylistCheckboxes` aus `hgc-config` mit exportieren.
- [ ] RLG-Anbindung (read-only), Check-Status je Zeile bei Duplikat-Videos, Count-0-Löschung (Delete-wins), Alt-Einträge ohne Rep-Länge (0 min).

## Video Library

- [ ] Doppelte Seed-ID `4a1e5b91…` auflösen.
- [ ] Seeds nicht bei jedem `loadStore` neu anhängen → Ledger/Tombstone.
- [ ] Seed-`createdAt` deterministisch statt `Date.now()`.
- [ ] `localFilePath`/`localFileMatchType`/`lastUsedAt` als Gerätefelder kennzeichnen.
- [ ] `saveStore()` am Ende von `loadStore()` entfernen (kein Phantom-Sync).
- [ ] Lokale Videos: gleiche Bedienung wie YouTube (eigene Fullscreen-Logik bleibt).
- [ ] Lokale Dateien einzeln und als ganzen Ordner in die Library übernehmen.
- [ ] Fallback ohne File System Access (`webkitdirectory`) für Brave/Safari/Ecosia.
- [ ] Tag-Filter ausbauen; YouTube-Playlist-Import; Thumbnails.
- [ ] Test mit Chrome als Pflichtschritt vor Abschluss.

## Nutrition

- [ ] **USDA + BLS zusammenführen.** USDA FoodData Central (EN) als zweite Quelle importieren, auf das HGC-Schema abbilden, Duplikate erkennen, Nutzerdaten nie überschreiben. USDA: https://fdc.nal.usda.gov/download-datasets · BLS: https://blsdb.de/
- [ ] Open Food Facts (Markenprodukte, Barcodes) als dritte Quelle.
- [ ] Barcode-Scanner.
- [ ] **Eigene Lebensmittel snapshot-fähig machen:** Bearbeiten soll alte Tagebuch-Einträge nicht rückwirkend verändern; optional Barcode/Import für eigene Foods.
- [ ] UI zum Selbstpflegen eigener Synonyme; fehlende Kräuter/Gewürze im BLS (Oregano, Kurkuma, Muskat, Kümmel, Minze).
- [ ] Profilwahl für DGE-Referenz (aktuell Default Männer 25–51).
- [ ] Optional: Datenpakete/aktualisierbare Kataloge.

## Skilltree

- [ ] **Drei Varianten als Produktidee prüfen** (aus „Erweitertes Skilltree Konzept"): **A Skillgraph** (Was hängt womit zusammen?), **B Progression Tree** (Was lerne ich als Nächstes?), **C Quests & Challenges** (Was tue ich konkret?). Getrennte Sichten/Modi oder ein gemeinsames Modell?
- [ ] **Level-Labels am Skill anzeigen:** „Neu" (XP und Mastery niedrig), „Theoretiker" (viel XP, wenig Mastery), „Praktiker" (wenig XP, viel Mastery), „Sehr erfahren" (beides hoch) — ersetzt bzw. ergänzt die Dreyfus/Gaming-Namen.
- [ ] **Punktwerte diskutieren:** +5 / +10 / +20 für Fortschritt; −5 als bewusste Selbsteinschätzung („habe mich überschätzt") — als Fortschritt behandeln, nicht als Malus.
- [ ] Phase 4b: 5-Stufen-Plan pro Skill (`pointPlan`, Stufe 1–5 → je ein Charakterwert) inkl. Presets; Vorrang vor `pointStat`, dann Tree-Leitwert.
- [ ] Phase 4c: XP-Level als Wissenspunkte, Punkte-Historie/Respec, dynamische Balkenskala im Profil.
- [ ] Phase 5: XP-/Mastery-Quellen automatisieren, Schwellen/Labels konfigurierbar, alte `masteryDisplayMode`-Logik ablösen.
- [ ] Primärachse am Node; Export/Import der Punkte-Zuordnung.
- [ ] Stufen-Farben/Skins pro Design; Feinschliff 160×148 (lange Titel, Cover, Mobile, zwei Achsen).
- [ ] Per-Skill-Override für Fortschritts-Bausteine (bisher global).
- [ ] Hervorhebung: Heat-Kalibrierung mit echten Daten, Fokus-Layout (Karten in Reihen), Prerequisite-Mitte v2, Layout-Preset markieren, Fokus-Queue v2 (Drag, „Heute trainieren"), Fokus-Stufen mit Statistik koppeln, Fallback-Spalte für unverbundene Karten.
- [ ] 3-Panel-View: eingebettete Sub-Trees, Node-Klick als Sprung, Mobile-Layout, Auto-Fit, optionale Zoom-Synchronisation.
- [ ] Freischalt-Animation: mehrere Skills gleichzeitig testen, Abbruch definieren, Dauer/Intensität als Setting, Mobile-Performance.
- [ ] Modularisierung: v2 gespeicherte Scopes (`skillTreeScopes`), v3 Sub-Tree auslagern, v4 Gruppen/Tags, v5 echte Cross-Tree-Kanten; dazu Grenzkanten, opt-in, Scope-Titel, Verwaltung im normalen Skilltree.
- [ ] Design-Test-Reste entfernen: 4 Sample-Nodes (`design-test-*`) und `data/skilltree/designTest.js`; `design-test-arcaneglow` referenziert einen entfernten Stil.
- [ ] Resizable Nodes (Konzept): Presets pro Tree → Resize-Handles mit Snap → Content-Skalierung per Container Queries.
- [ ] Skilltree-Hintergrund je Design (clean / Punkte-Raster / feines Grid).

## Persistence, Sync & Backup (V0.7)

- [ ] Seed-Hygiene: stabile Seed-IDs (Workouts/Skilltrees), Skilltree-Seed-Updates additiv statt Baum-Ersatz, `saveStore()` nach `loadStore()` raus, `hasData` pro Store statt `{trees:{}}`.
- [ ] Sync-Robustheit: ein werfender Store darf den Lauf nicht abbrechen; niemals leere Daten pushen; `updatedAt` je Eintrag + Tombstones.
- [ ] Phasen: Seed-Hygiene · Overlay + Migration (nächste Schema-Version) · Store-Anbindung · Sync-Diagnose/Seed-Verwaltung (Vorschau, Guard, Isolation).
- [ ] Verifikation: frisches Gerät (Seeds erscheinen, keine Duplikate, Löschung bleibt), Queue/Hot-Reload, Account-Guard (Konto A→B), Reload mitten im Merge.
- [ ] Edit-Lock für ungespeicherte In-Memory-Änderungen (Skilltree/RLG).
- [ ] Protokoll-Ausbau (optional): Run-Historie, „nur geänderte", Per-Feld-Diff, „neu seit letztem Öffnen"; Server-History (letzte 10 Versionen) + 3-Punkte-UI.
- [ ] Single-Store-Backup/-Restore zusätzlich zum Vollbackup.

## Social, Challenges & Konto

- [ ] SQL-Migrationen anwenden: `20261103_challenges_realtime`, `20261104_challenge_types`, `20261115_challenges_multiplayer`, `20261117_share_links`.
- [ ] Tests: Multiplayer (3 Accounts, Decline, Owner-Finish), Zwei-Geräte (Eintrag A→B ohne Reload), Cross-Device nach Push, Challenge-Typen mit zwei Accounts.
- [ ] Offene Einladung blockiert den Start — Entfernen/Start erzwingen ermöglichen.
- [ ] Invite-Flow (Link/WhatsApp/SMS, Gast via Anonymous Auth); Realtime für Freundes-Updates.
- [ ] Workout-Einzelvideo als Challenge-Quelle; Challenge-Statistik als Social-Layer ohne Doppelzählung; Altbestand-Import komfortabler.
- [ ] Versus: Profilfarben statt `positive`/`negative` (`profiles.profile_color` + RPC, kuratierte Palette, Kontrast/Kollisionen); Avatare als Storage-URL + Thumbnail statt Data-URL; Coop-Anonymität prüfen.
- [ ] **Konto-Bereich** als eigene Settings-Sektion: E-Mail, Passwort (altes prüfen), Anzeigename, Freundesliste; Cloud-Sync behält nur Sync-Themen.

## UI, Layout & Technik

- [ ] Mobile: Wrapper volle Breite für maximalen Platz.
- [ ] Settings-UX: Sync-Statuskopf + Primäraktion, „Was wird synchronisiert?", Sicherheits-Einstellung bündeln, „Zuletzt gesichert", mobil stapeln.
- [ ] Eine Tool-Registry statt drei Listen (`lifestyleTools`, `navigationLinks`, `OurProjectsData`).
- [ ] `VideoListItem.vue` für Library/Builder/Skilltree; `createModule(type)` für Modul-Defaults.
- [ ] `SkillTree.vue` splitten (Detail-Panel, Toolbar, Layout, Clipboard); `LayoutSettings.vue` und `StatisticsPage` aufteilen.
- [ ] `VideoPlayer`: DOM-ID per `useId()` statt fix `youtube-player`.
- [ ] Prettier als devDependency (oder `format` entfernen); Vitest für Merge/Migration/Nutrition-Search.
- [ ] Share-ID validieren (`/^[a-z0-9-]+$/`); Cloudflare-SPA-Fallback prüfen.
- [ ] Security: `hgc_sync_docs`/`hgc_sync_push` als Migration nachziehen (RLS, Grants, Realtime); Share-Token von MD5 auf SHA-256; CSP-Testmatrix → Enforcement + HSTS/XFO/Referrer/Permissions-Policy; Rate-Limits, Passwort-Reset, Account-Löschung/Datenexport entscheiden.
- [ ] Totholz entfernen: `pages/sorted_out`, `templates/VueTemplate.vue`, `InventoryModule`, `ChallengesModule`, `skilltree/nutritioning.js`, `acrobatics.js`, ungenutzte WAVs/Bilder, `statisticsApi.js`, `boot/axios.js`.

## WorldPeaceMap

- [ ] Restliche ~23 Nodes aus `worldPeaceMap.js` nach Markdown migrieren (inkl. Kategorien aus den 7 Kommentar-Gruppen).
- [ ] Platzhalter in `minimum-wage.md` / `inheritance-tax.md` mit geprüften Quellen füllen.
- [ ] Zwei Levels (unerforscht/erforscht), Meilenstein-Nodes, mehrere Maps (pro Level generiert).
- [ ] Idee: „Eine Landkarte für den Frieden" als One-Piece-Map (Start Grand Line unten, Weltfrieden oben).

## Musik

- [ ] Volume/Mute/letzter Track persistieren (Ort offen: `hgc-config` oder `hgc-music`).
- [ ] i18n der Player-Labels; MediaSession-Metadaten + Action-Handler.
- [ ] Android-/Browser-Fallback ohne `showDirectoryPicker()`.
- [ ] Mehrere Musik-Roots (Quellen-Select, `sourceId`, per-Source-Handles); Smart-Playlists (P4/P5).
- [ ] YouTube als Mini-Player (sichtbares Video, kein Audio-Only).
- [ ] Offene Designpunkte: Umbenennen bricht Playlist-Referenzen (Content-Hash), localStorage-Größe bei vielen Metatags, stabile Track-Identität für Sync.

## Quellen

- [ ] Tags: einheitliches Vokabular (Suche/Autocomplete, Nutzungszahl) + UI.
- [ ] `subLinks` im Editor pflegbar; Drag-Reihenfolge für „Manuell" + Sortier-Persistenz.
- [ ] „Übernehmen" aus den empfohlenen Quellen (Opt-in); Import/Export als JSON.
- [ ] Bias-Kennzeichnung (Perspektive/Rationale) — bewusst zurückgestellt.

## Quests

- [ ] Erledigen-Dialog, Fortschritt `2/5`, Collapse für Unterquests.
- [ ] Progressive Difficulty, Filter/Sortierung (vs. Drag), Dailies-Anbindung.

## Ideen (unbewertet)

- [ ] Pilates als Sportart ergänzen.
- [ ] Lifetime-Happiness-Calculator als Tool.
- [ ] Capacitor-App (inkl. „Connect Folder" auf Android).
- [ ] Mehr Animationen/Designs für den Skill-Orb.
- [ ] Statistik: Charakter-Tab mit Verlauf/Filter (XP pro Tag), Mastery-Historie, i18n.
