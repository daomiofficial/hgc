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

## Antwortschema S/M/L (verbindlich, 20.12.2026)

- **Default ist immer S** (auch bei Konzepten mit mehreren Unterkategorien): **soft max. 50 Wörter, hard max. 60 Wörter**, kurz, präzise, strukturiert und laienverständlich; kompakte Struktur (Titel + 1–3 Sätze oder max. 3 Kurzpunkte) erlaubt. Auf Nachfrage wird die vorherige Antwort zu **M** erweitert.
- **M:** max. **150 Wörter** — Kurztitel, Ergebnis (max. 40 Wörter), 3–5 Infopunkte, keine langen Detailblöcke. Trigger: Prompt beginnt mit `M:` oder „Antwortschema M“ bzw. Nachfrage „mehr Infos“/„mehr Details“.
- **L:** max. **400 Wörter** — volles V3 (Ergebnis, Infopunkte, Vorschläge, Fragen & Optionen; Tabellen nur wenn sie tragen). Nur auf ausdrückliche Ansage: `L:`/„Antwortschema L“/„ausführlich“.
- **S:** Default; optional `S:`/„Antwortschema S“ erzwingt wieder S. Trigger gelten nur für den einen Prompt (kein Nachwirken); der Trigger zählt nicht zur Wortzahl. Wortzahl = alles Sichtbare inkl. Überschriften/Listen. Bei aktivem S/M gelten die Wortlimits vor den V3-Abschnittsregeln; vollständig gilt V3 für L.
- **Verhältnis zu Prozesswörtern:** Prozesswörter steuern die Arbeit, das Antwortschema nur die Antwortlänge; reicht der Platz nicht, Kernthese + nächster Schritt nennen.
- **S-Guard:** Wurde in S wichtiger Kontext/Risiko gekürzt, prüfen und unten kursiv eine Empfehlung zu M in 3–4 Wörtern anhängen (z. B. *Mehr Kontext: M*); zählt zum Wortlimit (soft 50 / hard 60), nur wenn sinnvoll.
- **Schema erklären:** Fragt der Nutzer, was Schema S/M/L ist oder bittet um Erklärung des Antwortschemas, kurz und laienverständlich antworten (Standardantwort S): S = Default soft max. 50, hard max. 60 Wörter; M = auf Anfrage max. 150 Wörter; L = nur explizit max. 400 Wörter; ohne Angabe gilt S. Keine internen Dateipfade nötig; öffentliche Kurzfassung steht in `README.md`.

## Leader-Workflow (verbindlich, für den Leader-Chat)

Mehrere Schritte über zwei Agenten (Leader = Chat, Worker = Subagent):

1. **Konzept:** Leader arbeitet mit dem Nutzer ein gründliches Konzept aus und schreibt es in `AI-README.md` (Entwurfsstand, klar als Konzept markiert).
2. **Go:** Leader fasst kurz zusammen und fragt ausdrücklich, ob es losgehen kann. Erst nach „go" startet der Worker.
3. **Worker:** Leader aktiviert einen Subagenten (`general`), lässt ihn `AGENTS.md`, `AI-README.md`, `TODO.md`, `AI-SYSTEM-MAP.md` (plus `DESIGN.md` bei UI, `SECURITY.md` bei Sicherheit) lesen und gibt die ausgearbeiteten Konzept-Instruktionen mit. Mehrere Runden über die `sessionID`; Worker meldet Ergebnis, Leader gibt Folge-Prompts.
4. **Review:** Leader prüft final: Diff, Logik, ESLint, Build, Doku/Changelog. Fehler gehen zurück an den Worker.
5. **Abschluss:** Leader säubert `AI-README.md` vom Konzepttext und schreibt das Feature als umgesetzt in `AI-README.md`, `AI-SYSTEM-MAP.md` (bei Logik) und `CHANGELOG.md`; dann Bescheid für den Live-Test durch den Nutzer.

Während der Worker läuft: keine parallelen Änderungen an denselben Dateien. Git bleibt beim Nutzer (nie committen/pushen).

## Multi-Agent-Regel (verbindlich, 17.12.2026)

- **Ein Agent pro Funktionsbereich / Modul-Section.** Der Leader schneidet vor dem Start disjunkte Datei-/Modulgrenzen zu und nennt sie im Worker-Prompt; kein zweiter Agent arbeitet an denselben Dateien (besonders nicht an gemeinsamen Components, Stores, Services oder i18n-JSON).
- **Parallele Agents nur bei getrennten Files.** Berühren zwei Aufgaben dieselbe Datei (z. B. gemeinsamer Store/Service/dieselbe Komponente), laufen sie **nacheinander** (sequenziell); gemeinsame Dateien wie `i18n/de.json`/`en.json` oder Doku editieren entweder der Leader oder genau ein Agent am Stück.

## Konzipierungs-Antworten — V3 (Leader-Chat, verbindlich, 18.12.2026)

- **Kernsatz (aus dem Vorschlag übernommen):** Jede Antwort zeigt nur Abschnitte mit Inhalt: Ergebnis oben (max. 50 Worte, Ampel + nächster Schritt), optional `## Infopunkte` (3–7 Einzeiler), `## Vorschläge` nur bei ausgearbeiteten Vorschlägen und `## Fragen & Optionen` nur bei echten offenen Fragen; leere Abschnitte und Trennlinien entfallen. Einfache Sachen bleiben 3–5 Zeilen Prosa — so viel wie nötig, so wenig wie möglich.
- **Prinzip:** **„Weniger & Präziser."** Verständlich für Frontend-Entwickler/UI und Laien, von leicht zu schwer (Alltag/UI → Funktion → Technik); Ziel max. 100 Worte, hart max. 300 Worte **pro Abschnitt**.
- **Form folgt Inhalt (Anzeigeschema):** Abschnitte sind **nicht Pflicht** und erscheinen nur, wenn es etwas zu zeigen gibt (sonst weglassen, keine leeren Überschriften/Trennlinien). **Kurzantwort (einfache Sache): 3–5 Zeilen Prosa** ohne `ID`/`OP` und Überschriften. **Vollformat** nur wenn Konzeptmenge es trägt — so viel wie nötig, so wenig wie möglich.
- **Vollformat (nur nach Bedarf), Reihenfolge:**
  1. `#/## Kurztitel` (1–4 Worte) → **`**Ergebnis:**` direkt darunter: max. 50 Worte, mit Ampel ✅/🟡/🔴 + nächstem Schritt** → optional `## Antwort` (nur bei direkten Fragen).
  2. **`## Infopunkte`** (optionaler Top-Scan, nur wenn ≥3 eigenständige Infos/Storyline): **3–7 einzeilige Listenpunkte** (je ~5–12 Worte), **keine festen Kategorien** — UI, Funktion, Idee, Status, Risiko, Guard, Entscheidung, nächster Schritt oder Frage dürfen gemischt sein; Reihenfolge von vorne bis hinten wie ein Inhaltsverzeichnis. Nur Trigger/Index, keine Erklärung/Dopplung.
  3. **`## Vorschläge`** (nur wenn du konkrete Vorschläge ausgearbeitet hast; sonst weglassen): **1–2 wichtige Punkte detailliert, ein dritter nur bei Bedarf** (max. 3) — je Block: `IDn || Kurztitel` (max. 10 Worte) + direkt darunter `UI:`-Zeile (**max. ~35 Worte**; UI → Funktion → Persistenz/Guards als Pfeil-Zusatz; Kernkomponenten **fett**); genau 2 Zeilen pro Punkt.
  4. **`## Fragen & Optionen`** (nur wenn echte offene Fragen/Entscheidungen da sind; sonst weglassen): **1–2 (max. 3)** `OPn || Marker + Entscheidung/Kurztitel` + `UI:`-Zeile **nur Ort/Entscheidung, keine Wiederholung**; beantwortete OPs sofort entfernen, ältere unbeantwortete weiterführen.
  5. `---` nur zwischen tatsächlich vorhandenen Hauptabschnitten; `## Vorschläge` und `## Fragen & Optionen` sind echte `##`-Überschriften, jeder Eintrag beginnt direkt mit dem Code.
- In der **Sammelkiste** steht alles, was noch unklar oder nicht besprochen ist: offene Fragen, Features ohne Abnicken, Breaking Changes, Guards/Prüfungen/Absicherungen, Effizienz- und Bugfix-Ideen. Punkte werden über Antworten mitgetragen, bis sie beantwortet und umgesetzt sind — nichts davon still umsetzen.
- **Bedingtes Muster:**
  `#/## Kurztitel` → `**Ergebnis:** …` (max. 50 Worte, Ampel + Next) → optional `## Antwort` → optional `## Infopunkte` (3–7 Zeilen) → optional `---` + `## Vorschläge` (1–2, max. 3 `IDn || Titel` + `UI: …`) → optional `---` + `## Fragen & Optionen` (1–2, max. 3 `OPn || Marker + Titel` + `UI: …`). Leere Sektionen komplett weglassen.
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
- **Verhältnis:** ersetzt weder die Längenregel (max. 300 Worte pro Abschnitt, Ziel 100) noch „Einfache Sprache first" (1–2 Alltagssätze vor dem ersten Label) noch das Verständlichkeitsschema (von leicht zu schwer).

## Vor der Arbeit

1. **`AI-README.md` lesen** — Architektur-Basis und gemeinsame „Mindmap" (~15k Tokens). Einmal pro Chat, nicht vor jedem Prompt. Bei sehr langen Sessions, nach Kontext-Verdichtung oder wenn Details fehlen: betroffene Abschnitte erneut lesen.
   - **Alle 10–12 Prompts** (oder nach einer längeren Änderungsserie) `AI-README.md` **und** `TODO.md` erneut überfliegen: Architektur, offene Punkte, Widersprüche. Beide Dateien sind der gemeinsame Stand; ohne diesen Blick driften Annahmen und Todos auseinander.
2. **`SECURITY.md` lesen**, wenn die Aufgabe Auth, Accounts, RLS, Sync, Chat, Share-Links, Backups oder lokale Dateiberechtigungen betrifft. Nach solchen Änderungen dort Stand, Risiken und Review-Log fortschreiben.
3. Bei Widerspruch zwischen README und Code gilt der **Code**; die README danach korrigieren. **Code ist die Wahrheit:** eingebaute Features und Design-Entscheidungen bleiben bestehen, bis der Nutzer sie ausdrücklich per Prompt umdefiniert — nie ungefragt „aufräumen“ oder modernisieren. **Referenz:** `AI-README.md`, Top-Block „⚠️ CODE IST DIE WAHRHEIT — DESIGN CHOICES SIND DIE WAHRHEIT“ (vor §1) — verbindlich bei jeder Änderung.
4. **`DESIGN.md` lesen** bei jeder UI-/Design-Aufgabe: globale Design-Defaults und Basis-Wrapper (`BtnWrapper`, `QMenuWrapper`, `DialogShell`, `DetailPanelWrapper`, `RichTextInput`, …). Reihenfolge immer **Quasar → Basis-Wrapper → spezifisches Design**; vorhandene Wrapper erweitern statt Hüllen nachbauen. Der Befehl `Design-Overhaul: <Bereich>` (nur auf ausdrückliche Ansage) heißt: fokussierten Bereich nach `DESIGN.md` überarbeiten, inkl. Dark-/Mobile-Prüfung; nur Optik, außer „inkl. Struktur“.
5. Bestehende Dateien und ihre Einbindung prüfen, bevor etwas ersetzt oder gelöscht wird.
6. **`concepts.md` lesen/fortschreiben** — Default-Basisdatei für alle Konzipierungen: erst dort nachschlagen, ob es ein Konzept gibt; neue/erweiterte Konzepte dort ausarbeiten und mit `TODO.md` verknüpfen, bevor umgesetzt wird.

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
- **Länge (verbindlich):** **pro Abschnitt/Sektion max. 300 Worte, Ziel max. 100 Worte pro Abschnitt** — Motto: **„Weniger & Präziser."** Kein Gesamtlimit für die Antwort; kurze Abschnitte sind Default, lange nur wenn der Inhalt es trägt. Ohne Code-/Pfadlisten. Passt der Inhalt nicht: nachfragen oder Rest als „Offene Punkte“ parken.
- **Verständlichkeitsschema (verbindlich, UI-first):** Jede Antwort ist für **Frontend-Entwickler/UI und Laien** geschrieben — menschliche, einfache Alltagssprache mit rhetorischem Verständnis der App („Was erlebt der Nutzer?"). **Von leicht zu schwer / einfach zu kompliziert:** (1) Alltag/UI: was sieht und tut der User, (2) Funktion in 1–2 klaren Sätzen, (3) erst dann Technik (Komponenten, Stores, Services, Persistenz, Guards). Fachbegriffe erst nach dem Alltagssatz und kurz erklärt; nie mit Code/Store/DB beginnen; kurze, konkrete Sätze.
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

## Working Schema (Arbeitsweise, verbindlich)

**Keine Eile, arbeite gründlich.**

- **Verstehen vor Bauen:** Kontext und betroffene Dateien lesen, bestehende Wrapper/Komponenten wiederverwenden, Umfang klein und sauber halten.
- **Eine Wahrheit pro Modul:** keine stillen Logik-/Daten-/Storage-Key-Änderungen; Bestandsschutz und Guards mitdenken.
- **Prüfen statt hoffen:** Randfälle, ESLint, Build und Doku/Changelog nach den Repo-Regeln; Unsicherheit offen benennen.
- **Mitdenken:** Risiken, Sicherheitslücken, Redundanzen und Verbesserungen melden — nicht ungefragt umbauen.
- **Sichtbarer Fortschritt:** kleine, prüfbare Schritte; bei Phasen Check-Liste führen, bis alles erledigt oder klar geparkt ist.

## Umgebung (Windows / PowerShell)

- `npx` / `npm` scheitern ggf. an der Execution Policy → `npm.cmd` bzw. direkt `node .\node_modules\...` aufrufen.
- Build: `cd frontend; node .\node_modules\@quasar\app-vite\bin\quasar.js build`
- Lint: `cd frontend; node .\node_modules\eslint\bin\eslint.js src --ext .js,.vue`
