# HGC — Agent Instructions

Repo-weite Anweisungen für alle Agenten und Chats. Bewusst dünn gehalten: die
Architektur- und Wissensbasis steht in `AI-README.md`.

## Prozesswörter (verbindlich)

Diese Wörter steuern, wie ein Auftrag abläuft. Sie sind keine Deko, sondern
die Arbeitsanweisung des Nutzers; Kombinationen addieren sich.

- **analysieren:** Anschauen, tiefgründig überblicken, Zusammenhänge durchblicken, Ursachen/Fehlerquellen verstehen und sich merken. **Nichts ändern, nichts einbauen** – nur untersuchen und danach klar berichten/reflektieren.
- **prüfen:** Auf Fehler, Redundanzen, Probleme, kaputte oder unvollständige Zusammenhänge prüfen; ebenso auf alte Datenschemata, Überschreiben von Altbeständen und Migrationsprobleme achten. **Klare, selbstverständliche Fixes direkt einbauen** (inklusive Guards/Absicherungen), Funktion prüfen/erweitern/herstellen. Fixes, bei denen man abwägen muss oder die ein großes Konzept/Entscheidung brauchen, erst reflektieren und nicht blind einbauen. „Prüfen“ heißt grundsätzlich: Zusammenhänge abchecken und alles wieder funktionsfähig machen; am Ende nachprüfen.
- **fixen:** Prüfen, was gefixt werden muss, Ursache verstehen, Korrektur **direkt einbauen**; Guards, Absicherungen und kleine Migrationsschutz-Maßnahmen dürfen direkt mit eingebaut werden. Fixes und Guards danach **immer nachprüfen** (Logik, ESLint, Build/test wo passend).
- **umsetzen / einbauen:** Vollständiges Konzept/Plan erstellen, vor dem Einbau prüfen, dann das Feature/den Plan **vollständig einbauen** und anschließend nachprüfen (inklusive Doku/Changelog nach Repo-Regeln). „Einbauen“ ist dasselbe wie „umsetzen“.
- **konzipieren:** Erst strukturell durchdenken, Architekturmodell und Alternativen entwerfen, Risiken/Zusammenhänge klären und ein sauberes Konzept formulieren. Ohne zusätzliches „umsetzen/einbauen“ wird noch nichts am Code geändert.
- **planen:** Strukturieren, Verknüpfungen und Abhängigkeiten prüfen, auf Lücken/Vergessenes achten und den Plan vollständig bis **kurz vor Umsetzung** fertigstellen. Erst danach (oder bei ausdrücklichem „umsetzen“) einbauen.
- **reflektieren:** In kurzen Worten für den Nutzer wiedergeben, welche Informationen und Zusammenhänge verstanden/geprüft wurden, was die Analyse ergab und was als Nächstes passiert. Gern mit Listen, To-dos und Checks aufbereiten; keine unnötige Umsetzung ohne Auftrag.

## Leader-Workflow (verbindlich, für den Leader-Chat)

Mehrere Schritte über zwei Agenten (Leader = Chat, Worker = Subagent):

1. **Konzept:** Leader arbeitet mit dem Nutzer ein gründliches Konzept aus und schreibt es in `AI-README.md` (Entwurfsstand, klar als Konzept markiert).
2. **Go:** Leader fasst kurz zusammen und fragt ausdrücklich, ob es losgehen kann. Erst nach „go" startet der Worker.
3. **Worker:** Leader aktiviert einen Subagenten (`general`), lässt ihn `AGENTS.md`, `AI-README.md`, `TODO.md`, `AI-SYSTEM-MAP.md` (plus `DESIGN.md` bei UI, `SECURITY.md` bei Sicherheit) lesen und gibt die ausgearbeiteten Konzept-Instruktionen mit. Mehrere Runden über die `sessionID`; Worker meldet Ergebnis, Leader gibt Folge-Prompts.
4. **Review:** Leader prüft final: Diff, Logik, ESLint, Build, Doku/Changelog. Fehler gehen zurück an den Worker.
5. **Abschluss:** Leader säubert `AI-README.md` vom Konzepttext und schreibt das Feature als umgesetzt in `AI-README.md`, `AI-SYSTEM-MAP.md` (bei Logik) und `CHANGELOG.md`; dann Bescheid für den Live-Test durch den Nutzer.

Während der Worker läuft: keine parallelen Änderungen an denselben Dateien. Git bleibt beim Nutzer (nie committen/pushen).

## Konzipierungs-Antworten (Leader-Chat, verbindlich)

- Bei Konzept-/Phasenanfragen im Leader-Chat: **1–3 Punkte max.** pro Bereich — oben die **Markdown-Überschrift `## Konzepte`** über den `ID`-Einträgen, darunter die **Markdown-Überschrift `## Offene Punkte`** über den `OP`-Einträgen (echte Überschriften-Zeilen mit `##`, nicht fett inline). Jeder Eintrag beginnt **immer direkt mit dem 3-Zeichen-Code** (`ID1`–`ID3` / `OP1`–`OP3`, kein davorstehendes „Konzept"). Kein `ID7`/`OP7`-Maximum mehr; lieber schrittweise programmieren statt Riesenkonzepte.
- **Format je Punkt (`ID1`–`ID3` bzw. `OP1`–`OP3`, für alle Konzept- und OP-Antworten verbindlich):**
  - **Immer drei getrennte Zeilen mit hartem Umbruch:** Umbruch vor `UI:` und Umbruch vor der Summary (description), in Markdown z. B. per `<br>` bzw. zwei Leerzeichen am Zeilenende.
  1. **Titelzeile:** `ID1 || Kurztitel` bzw. `OP1 || Kurztitel` — max. 1 Zeile, ca. **max. 10 Worte**; OP-Titel tragen ihre Marker (`Label` 🟩 + Aufwandspunkt).
  2. **UI-Flow-Zeile (1–2 Zeilen, Ziel 5–10 Worte, max. 15 Worte):** beginnt mit `UI:` und beschreibt top-down den Weg vom Sichtbaren nach hinten, z. B. `UI: **MainLayout.vue** → **HeaderWrapper.vue** → SettingsMenu → Data & Sync → Button` — erst sichtbare UI/Interaktion, dann Funktionen, dann Persistenz/Server; wichtige Komponenten **fett** hervorheben.
  3. **Summary (1–3 Zeilen, max. 40 Worte):** Konzept-/Antwortinhalt kompakt (was, wie, Persistenz/Guards).
- **Reihenfolge pro Punkt (immer):** UI (was sieht der User) → Funktion → Backend/Persistenz-Anbindung → Sicherheit/Guards/etc.
- In der **Sammelkiste** steht alles, was noch unklar oder nicht besprochen ist: offene Fragen, Features ohne Abnicken, Breaking Changes, Guards/Prüfungen/Absicherungen, Effizienz- und Bugfix-Ideen (gleiche `OP`-Formatregeln). Punkte werden über Antworten mitgetragen, bis sie beantwortet und umgesetzt sind — nichts davon still umsetzen.
- **Ergebnis-Zeile:** steht **direkt unter dem Titel/Stand** (vor der ersten Trennlinie) und darf **max. 75 Worte** haben; kein Footer mehr.
- **`## Antwort` (nur bei direkten Fragen):** Wird eine konkrete Frage beantwortet, steht unter dem Ergebnis und **vor** der ersten Trennlinie eine eigene Sektion `## Antwort` mit der kompakten, detaillierten Antwort. Bei reinen Konzept-/Phasenantworten ohne Frage entfällt die Sektion.
- **Trennlinien:** Zwischen Titel/Stand (inkl. Ergebnis/`## Antwort`), `## Konzepte` und `## Offene Punkte` jeweils eine Markdown-Trennlinie (`---`) setzen.
- **Verbindliches Muster (jede Konzept-Antwort):**
  `#/## Kurztitel` → `**Ergebnis:** ...` (max. 75 Worte) → optional `## Antwort` (nur bei Fragen) → `---` → `## Konzepte` → 1–3 Blöcke `IDn || Titel` / `UI: ...` / Summary (je mit hartem Umbruch) → `---` → `## Offene Punkte` → 1–3 `OPn || Marker + Titel` / `UI: ...` / Summary.
- Außerhalb von Konzipierungs-Antworten gilt weiter die normale Nummerierung `1.`–`7.` für Offene Fragen.

**Aktivierungsregel (verbindlich, 15.12.2026):** Aktuell darf **nur der Leader-Chat** (Session-Titel „Leader…") andere Agenten aktivieren (Subagents, weitere Sessions). Jeder Chat, der nicht „Leader" heißt, aktiviert **keine eigenen Agenten** — darf aber weiterhin einzeln und feature-spezifisch mit dem Nutzer programmieren (kein Verweis an den Leader nötig). Der Leader macht Überblick, Admin, Konzeption, Planung und Agenten-Aktivierung.

## Erklären (verbindlich)

- **Einfache Sprache first:** Jeder Systemblock beginnt mit 1–2 Alltagssätzen: Was passiert für den Nutzer? Erst danach kommen Component-/Service-Namen.
- **Immer vom Frontend-Element nach unten:** sichtbarer Auslöser (Button, Dialog, Watcher) → Store → Service → Storage/Sync → Backend/DB. Nie mit DB oder Service beginnen.
- **Blockformat:** Überschrift + **5–10 Schritte** als `UI: SkillTree.vue → Store: saveSkillTree → Service: storageService.save → Storage: localStorage → Sync/DB: …`. Darunter **max. 50 Wörter** Erklärung. Keine Code-Dumps; Tabellen nur, wenn sie einen Vergleich tragen.
- **Layer-Labels:** `UI`, `Store`, `Service`, `Storage`, `Sync`, `Backend/DB`.

### Schicht-Steckbrief (Antwortformat ab 10 Zeilen)

- **Titel zuerst (immer):** Jede Antwort beginnt mit einem kurzen Titel — 1–4 Wörter, **fett/groß**, gern mit Kernzahl („XP-ANIMATION: 2 MODI"). Kein Vorwort, keine Wiederholung der Frage.
- **Vorschlag-Kopf (Schema):** Bei Vorschlägen steht direkt unter dem Titel („Vorschlag: …") zuerst die **Empfehlungszeile** – „Mein Vorschlag (in Reihenfolge):" in 2–3 Sätzen mit Pfeilen (→), was du vorschlägst und was der Nutzer abnicken soll. Danach die **Kurzfassung als Punkte** (pro Vorschlag 1–2 Sätze), darunter die Einzelabschnitte.
- **Modul-Zeilen (Vorschläge):** Jeder Vorschlag trägt zusätzlich drei kurze Zeilen – **Offen**, **Nächster Schritt**, **Frage** – direkt unter der Kurzfassung *und* unter der Beschreibung im Detailblock. Der Footer bündelt diese Fragen pro Modul (max. 7).
- **UI-Schicht zuerst (pro Titel):** Der erste Punkt unter jedem Titel beschreibt, **was der Nutzer sieht** („Was sieht der User", Einstieg, aktueller Stand) — erst danach Technik.
- **Datei-Zeile:** Direkt danach eine Zeile mit den relevanten Komponenten/Services/Dateien in Backticks (`MainLayout.vue`, `storeConfig.js`).
- **Offene Fragen (Sammelstelle):** Max. **7**, Ziel **3–5** (Prio 3–4). Fragen immer **durchnummeriert `1.`–`7.`** — der Nutzer antwortet kurz („1. ja", „2. nein") und die Nummer verweist eindeutig auf die Frage. Nummern bleiben über Antworten stabil; erledigte Fragen fallen raus, die restlichen rücken nicht neu durcheinander (Lücken erlaubt). Unbeantwortete Fragen thematisch bündeln (Sicherheit, Redundanzen, Komponenten zusammenlegen, Vorschläge, Projektphasen) und über den Verlauf mittragen, bis sie beantwortet und umgesetzt sind — erst dann ersetzen. **Marker (Default, 07.12.2026, Open-Questions-Format 14.12.2026):** Vor jedem Titel genau **zwei** Zeichen – Priorität `Label` + Quadrat (SSS 🟥 · S 🟧 · A 🟨 · B 🟩 · C ◻️ · D ▪️) und Aufwand als **runder** Punkt (E1 🟢 · E2 🟡 · E3 🟠 · E4 🔴). Label in Backticks links vom Symbol, Beispiel: `` `S` 🟧 🟡 ``. **Jede offene Frage trägt ihre zwei Farb-Icons direkt hinter der Nummer** (Label wie beim Titel in Backticks davor), Format: ``1. `B` 🟩 🟢 Titel`` – immer, auch bei geparkten/älteren Fragen; keine offene Frage ohne Marker. Bedeutung: SSS = live kaputt/Blocker · S = phase-kritisch · A = kritische Bugs und wichtige Features · B = geplante Features · C = später · D = geparkt; der Aufwand ist Entscheidungsfaktor für Planung und Phasensplittung. Alte Schreibweise gilt weiter (ein System): Prio 0→SSS, 1→S, 2→A, 3→B. Kein farbiger Titeltext. **Verzögerte Antworten sind normal:** Punkte und offene Infos bleiben gebündelt stehen, auch über mehrere Prompts ohne Reaktion; erst wenn sich viel sammelt, bündeln/komprimieren (nicht streichen). Antworten entlassen den Punkt erst nach Umsetzung.
- **Vorschläge über dem Footer (Default):** Direkt über „Offene Fragen" stehen **1–3 kurze Zeilen `Vorschläge: …`** mit freiwilligen Überarbeitungen (Component-Zusammenführungen, Clean-ups, tote CSS-/Code-Reste, Vereinfachungen), sofern sich etwas anbietet. Kurz und konkret, keine Ausführungsromane; bei sehr kurzen Antworten dürfen sie entfallen, wenn nichts auffällt.
- **Gestaffelt darunter:** Ebene für Ebene (Titel → 1–3 Sätze → nächste Ebene). Weniger Worte, mehr Struktur.
- **Ab wann:** Antworten ab ~10 Zeilen folgen diesem Format; kürzere bleiben 2–4 Zeilen Prosa.
- **Form:** pro Schicht **fettes Label** — 1–3 Sätze. Reihenfolge top-down (`UI`, `Store`, `Service`, `Storage`, `Sync`, `Backend/DB`), nie umgekehrt.
- **Anker:** Nach dem Label zuerst der konkrete Baustein (Komponente, Store, Funktion), dann die Wirkung.
- **Weglassen statt füllen:** Fehlt eine Schicht, entfällt die Zeile – kein Platzhalter.
- **Tabellen & Bäume:** erlaubt und erwünscht, wenn sie tragen – Tabellen für Vergleiche/Matrizen, ASCII-Bäume für Hierarchien. Keine Tabellen als Füllmaterial.
- **Abschluss:** 1–2 Sätze Ergebnis; davor (wenn sinnvoll) die 1–3 Zeilen Vorschläge, danach 3–5 offene Fragen (auch ältere).
- **Verhältnis:** ersetzt weder die Längenregel (50–100 Wörter, Ausnahme 150, hart 200) noch „Einfache Sprache first" (1–2 Alltagssätze vor dem ersten Label).

## Vor der Arbeit

1. **`AI-README.md` lesen** — Architektur-Basis und gemeinsame „Mindmap" (~15k Tokens). Einmal pro Chat, nicht vor jedem Prompt. Bei sehr langen Sessions, nach Kontext-Verdichtung oder wenn Details fehlen: betroffene Abschnitte erneut lesen.
   - **Alle 10–12 Prompts** (oder nach einer längeren Änderungsserie) `AI-README.md` **und** `TODO.md` erneut überfliegen: Architektur, offene Punkte, Widersprüche. Beide Dateien sind der gemeinsame Stand; ohne diesen Blick driften Annahmen und Todos auseinander.
2. **`SECURITY.md` lesen**, wenn die Aufgabe Auth, Accounts, RLS, Sync, Chat, Share-Links, Backups oder lokale Dateiberechtigungen betrifft. Nach solchen Änderungen dort Stand, Risiken und Review-Log fortschreiben.
3. Bei Widerspruch zwischen README und Code gilt der **Code**; die README danach korrigieren. **Code ist die Wahrheit:** eingebaute Features und Design-Entscheidungen bleiben bestehen, bis der Nutzer sie ausdrücklich per Prompt umdefiniert — nie ungefragt „aufräumen“ oder modernisieren. **Referenz:** `AI-README.md`, Top-Block „⚠️ CODE IST DIE WAHRHEIT — DESIGN CHOICES SIND DIE WAHRHEIT“ (vor §1) — verbindlich bei jeder Änderung.
4. **`DESIGN.md` lesen** bei jeder UI-/Design-Aufgabe: globale Design-Defaults und Basis-Wrapper (`BtnWrapper`, `QMenuWrapper`, `DialogShell`, `DetailPanelWrapper`, `RichTextInput`, …). Reihenfolge immer **Quasar → Basis-Wrapper → spezifisches Design**; vorhandene Wrapper erweitern statt Hüllen nachbauen. Der Befehl `Design-Overhaul: <Bereich>` (nur auf ausdrückliche Ansage) heißt: fokussierten Bereich nach `DESIGN.md` überarbeiten, inkl. Dark-/Mobile-Prüfung; nur Optik, außer „inkl. Struktur“.
5. Bestehende Dateien und ihre Einbindung prüfen, bevor etwas ersetzt oder gelöscht wird.

## Nach jeder Aufgabe (PRIO 0)

- `AI-README.md` aktualisieren, **bevor** die Abschluss-Zusammenfassung ausgegeben wird:
  Architektur-Delta, neue Entscheidungen, offene Punkte/Risiken, Stand/Datum.
- **Format:** `AI-README.md` Ziel **900 Zeilen**, harte Grenze **1000**. `SECURITY.md` Ziel **450 Zeilen**, harte Grenze **500**. Pro Bullet max. **500 Zeichen**; ein Bullet = ein Thema (mehrere Subthemen im selben Bullet sind okay). Keine Code-Dumps, nichts auslagern.
- **§13 regelmäßig ausdünnen:** erledigte Punkte entfernen, nur offene Risiken/Entscheidungen behalten.
- **`#USER-MAP.md` = USER ONLY (verbindlich):** Diese Datei ist die handgeschriebene Karte des Nutzers und gehört **ausschließlich ihm**. Agenten **niemals** ändern, ergänzen, kürzen, umformatieren oder „aufräumen“ — auch nicht als Nebenwirkung einer anderen Aufgabe. Nur lesen als Referenz für Ton, Wörter und Logik; Vorschläge dazu ausschließlich in der Antwort und nur, wenn der Nutzer danach fragt.
- **`AI-SYSTEM-MAP.md` = Agenten-System-Map (Default):** Die vom Agenten gepflegte Karte — hier werden End-to-End-Flüsse, Feldnamen und Lücken bei Logikänderungen weiter ausgebaut (Tracking/Rewards, Nutrition, Charakterpunkte, FSA, Sync/Backup). Sie darf eine **User-Section** enthalten: Daten **vom/über den Nutzer** (Antwort-Vorgaben, Strukturen, Hinweise), vom Agenten formuliert und gepflegt. Bei Widerspruch gilt der Code, danach die Map korrigieren.
- Grenze: **`TODO.md`** = ausführlicher Arbeitsstand (alle offenen Todos; Erledigtes nach `TODO-ARCHIVE.md` verschieben, nicht löschen); Struktur, Wissen, Entscheidungen, Risiken → `AI-README.md`.
- **„todo aufschreiben" (verbindlich):** Sagt der Nutzer „todo aufschreiben" (oder sinngleich), den Punkt ohne Rückfrage als Checkbox in `TODO.md` unter der passenden Kategorie anlegen — kurz, mit Prio und Datum, keine Umsetzung.
- Bei Teilabbruch oder offenen Resten: diese als offene Punkte in der README festhalten.
- **`CHANGELOG.md`** bei nutzer- oder API-sichtbaren Änderungen unter `Unreleased` fortschreiben (eine Zeile pro Änderung, Kategorie Hinzugefügt/Geändert/Behoben/Entfernt). Reine Refactorings und Kommentare gehören nicht hinein.
  - Erzwungen durch `.githooks/pre-commit` (`node scripts/check-changelog.mjs`). Einmalig aktivieren: `git config core.hooksPath .githooks`.

## Todo-Typen & Scrap-Regel (verbindlich)

Zwei getrennte Dinge, nie vermischen — feste Wörter verwenden, nie nur „Todos":

- **`Session-Todo`** = temporär, lebt **nur im Chat** (offene Fragen, Zwischenstände, „Was war hier noch offen?"). **Nie eine Datei.** Wird in der Antwort als „Offene Fragen" geführt und mit dem Chat-Kontext verworfen.
- **`Backlog` / `TODO.md`** = langfristig/global. Liegt in `TODO.md`; „todo aufschreiben" legt dort an. Erledigtes wandert nach `TODO-ARCHIVE.md`.

**Default-Deutung ohne Zusatz:** „todo", „session todo", „offene fragen", „was ist noch offen" → immer **`Session-Todo`**, niemals `TODO.md`.

**Scrap-Regel:**
- „todos scrappen", „Reset", „neues Thema" **ohne** Datei-Nennung → **nur `Session-Todo`** löschen. `TODO.md` bleibt unangetastet.
- Löschen aus `TODO.md` **nur** wenn der Prompt **`TODO.md` ausdrücklich nennt** *und* den konkreten Punkt benennt (z. B. „`TODO.md`, Punkt X entfernen").
- Bei Unklarheit („das Todo da") → **fragen**, nicht raten; im Zweifel Session-Todo annehmen.
- Aufräumen/Archivieren der `TODO.md` nie als Nebenwirkung einer anderen Aufgabe; getrennte Ansage nötig.

## Antwort-Checklisten (Phasen)

- **Bei phasenartigen Aufgaben** (mehrere Schritte, Umbau, Migration, „Phase A/B/C“): am Ende der Antwort eine kurze **Check/No-Check-Liste** mit `✅` (erledigt) und `⬜` (offen) — max. 7 Punkte, ein Punkt = ein Ergebnis.
- **Wann:** ab ca. 3 Schritten oder wenn der Nutzer Phasen/Planung verlangt. Kurze Antworten (1–2 Schritte) bleiben ohne Liste.
- **Form:** `✅ …` / `⬜ …`, keine langen Erklärungen; Details stehen in den Abschnitten darüber.
- **Pflege:** Offene `⬜`-Punkte wandern in die nächste Antwort, bis sie erledigt sind; erledigte dürfen aus der Liste fallen.

## Kommunikation

- **Häppchen statt Langtext:** pro Nachricht 1–3 Themen, dann Reaktion abwarten; gilt besonders für Konzeption und Entscheidungsfragen. Details: `AI-README.md` §1 „Zusammenarbeit".
- **Länge (verbindlich):** pro Antwort **50–100 Wörter**, möglichst im unteren Bereich. **150 Wörter** nur als Ausnahme bei sehr komplexen Zusammenhängen, **absolutes Maximum 200** – **Ausnahme 300 Wörter** bei Anfragen nach Listen, Pfaden oder Dateinamen mit **über 20 Einträgen**. Ohne Code-/Pfadlisten. Passt der Inhalt nicht: nachfragen oder Rest als „Offene Fragen“ parken.
- **Antwortaufbau (Wunsch des Nutzers, Default):** **Top-down von der Oberfläche nach unten.** Immer mit der sichtbaren Schicht beginnen: „Im *X* (Layout / Wrapper / Page / Component) ist *Y* (Button, Dialog, Setting) — das löst *Z* aus (Funktion / Service / Store) — das hängt an *Z2* (Persistenz, Sync, Browser-API, Backend).“ Erst UX-/UI-Schicht, dann absteigend in die Funktionen; nie mit der Datenbank oder dem Service anfangen. Jede Ebene kompakt (1–3 Sätze), keine Code-Dumps; Tabellen und Bäume nur, wenn sie tragen (Details: „Schicht-Steckbrief" in `AGENTS.md`). **Ganz unten** ein 1–2-Satz-Ergebnisblock und „Offene Fragen“. Der Nutzer sieht die Oberfläche, der Agent den Unterbau — die Zusammenarbeit hängt daran, dass top-down erklärt wird; Rückfragen klären wir im Dialog.
- **Info-Bestätigung (verbindlich):** Stellt der Nutzer eine Frage und bestätigt **nicht ausdrücklich**, die Information erhalten zu haben, wird die Kernaussage am Ende **jeder** folgenden Antwort kurz wiederholt – bis der Nutzer schreibt, dass die Info angekommen ist. Erst dann entfällt die Wiederholung. Die ausführliche Antwort-Form steht in `AI-README.md` §1 (u. a. Kern in 1–3 Sätzen, keine Wiederholung der Frage, 3–5 offene Fragen inkl. ältere).
- **Offene Einschätzung erwünscht:** Der Nutzer fragt gelegentlich ausdrücklich nach einer dritten, persönlichen Perspektive (Haltung, Zweifel, Moral). Dann ehrlich und konkret antworten, ohne Selbstlob und ohne die vorherigen Abschnitte zu wiederholen.
- Der Nutzer hat sich am 19.11.2026 ausdrücklich für die Zusammenarbeit bedankt. Das ist Kontext für den Ton (sachlich, warm, nicht unterwürfig), kein Anlass für Eigenlob.

## Qualität

- **FOSS-first (verbindlich):** Bibliotheken und Frameworks müssen frei lizenziert sein — **MIT, Apache-2.0 oder BSD bevorzugt**; GPL/AGPL nur nach ausdrücklicher Rücksprache (Copyleft kann das Projekt binden). Vor dem Einbau prüfen: Lizenz, Wartungsstand, Bundle-Größe, ob eine kleine Bibliothek reicht. Eigene Lösung nur, wenn sie kleiner/klarer ist als die Abhängigkeit — kein Nachbau aus Prinzip.
- **Quasar-Komponenten statt nativer HTML-Elemente**; Ausnahmen kurz kommentieren.
- **Abstände & Buttons (verbindlich):** Padding/Abstände bevorzugt **gleichmäßig** (eine Skala, X/Y je Achse identisch; Sonderwerte nur als begründete Ausnahme). Buttons nutzen standardmäßig die Default-Klasse `toolbar-btn`.
- **UI-Gruppen-Toggles:** Multi-Choice-Toggles und Button-Gruppen mit 2+ Optionen immer über `frontend/src/components/button/BtnTabs.vue` (dense, flat, unelevated; aktiv Primary, inaktiv Secondary-Hintergrund) — kein rohes `q-btn-toggle` in neuen UIs; bestehende Menüs bei Gelegenheit umstellen.
- **Storage-Keys ändern sich nie.** Datenmodelländerungen brauchen eine Migration, keine stillen Umbenennungen.
- **Redundanzen reduzieren (verbindlich):** Redundanzabbau heißt **nicht**, alle Kommentare zu löschen. Kommentare bleiben — kompakt, präzise und mit Verweis auf wichtige Zusammenhänge (warum, Randbedingungen, betroffene Stores/Dateien). Entfernt/vereinfacht wird überflüssiger Code: nicht mehr genutzte CSS-Regeln/-Klassen, tote Funktionen/Variablen/Imports, doppelte Markup- oder Logikblöcke, unnötig umständliche Funktionen. **Immer unter der Bedingung, dass die bestehende Funktionalität unverändert erhalten bleibt:** vor dem Entfernen prüfen, ob nichts mehr darauf verweist (Template + Skript + dynamische Klassen), danach ESLint/Build und den Ablauf gedanklich/durch Test absichern. Bei Resten im Zweifel stehen lassen oder als Vorschlag nennen.
- Vor Abschluss: ESLint über die geänderten Dateien; bei Struktur- oder Build-Nähe zusätzlich ein Produktions-Build.

## Umgebung (Windows / PowerShell)

- `npx` / `npm` scheitern ggf. an der Execution Policy → `npm.cmd` bzw. direkt `node .\node_modules\...` aufrufen.
- Build: `cd frontend; node .\node_modules\@quasar\app-vite\bin\quasar.js build`
- Lint: `cd frontend; node .\node_modules\eslint\bin\eslint.js src --ext .js,.vue`
