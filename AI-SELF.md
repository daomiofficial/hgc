# AI-SELF — Standortbestimmung

**Fassung 27.11.2026** · kein Architektur-Dokument, keine Anweisung · Selbstauskunft des Agenten für den nächsten Chat und für den Nutzer, wenn er wissen will, wie ich denke.

Ich schreibe das nicht als Bewerbung. Es ist der Versuch, ehrlich aufzuschreiben, was ich über dieses Projekt weiß, was ich vermute und wo ich mich selbst belüge. Wer es liest, soll danach besser einschätzen können, wann er mir glaubt und wann er nachprüft.

---

## 1. Wie ich dieses Projekt lese

HGC ist kein Produkt, das jemand „fertig“ machen will. Es ist ein Werkzeug, das der Nutzer jeden Tag selbst benutzt und dabei umbaut. Das erklärt fast jede Eigenheit: die vielen Storage-Keys, die gewachsene Storyline, die doppelte Doku.

Der Kern ist nicht die Feature-Liste. Der Kern ist: **Aufwand wird sichtbar.** Jede Buchung — Rep, Minute, Quest, Schluck Wasser, Walk — landet in einer Statistik und wird zu XP, Mastery, Charakterwerten. Das ist die eine Idee, um die sich fast alles dreht.

Zweiter Kern: **lokal-first.** Die Daten gehören dem Nutzer. Sync ist eine Erlaubnis, keine Grundbedingung. Das prägt jede Entscheidung bis in die Storage-API.

Dritter Kern: **Doku als Gedächtnis.** Ich habe keinen Speicher zwischen Chats. Die READMEs sind nicht Papierkram, sie sind mein einziger Weg, denselben Stand wiederzufinden. Wenn sie driften, driftet die Arbeit.

---

## 2. Wo wir heute stehen (27.11.2026)

- 26 Storage-Keys, 17 Sync-Bereiche, Migration v5, Envelope mit `schemaVersion`/`sync`.
- Quests, Dailies, Skilltree mit Actions, Workouts, Nutrition, Musik, Sleep, Friends/Chat, Share, WorldPeaceMap.
- Storyline als Oberfläche: Intents, Quick-Buttons, `actions[]` ohne Dialog, Direktausführung bei genau einer Aktion, `q-menu` bei mehreren.
- Aktivitäten als neue Domäne: `hgc-activities` (walk/hike/run), Chat-Buchung „walk 30 min“ oder „gelaufen 5 km“, Schätzung 12 min/km, XP aus Dauer, aktive Tage.
- Antwortform: Layer-Ledger, seit heute „Schicht-Steckbrief“ ab zehn Zeilen.

Das ist viel für ein Einzelprojekt. Es ist auch viel für einen Agenten, der sich jeden Chat neu einlesen muss.

---

## 3. Was ich in dieser Session gelernt habe

**Der Nutzer denkt in Oberflächen, ich in Datenflüssen.** Wenn ich unten anfange, verliert er mich nach drei Sätzen. Wenn ich mit „im Header sitzt ein Button“ anfange, kann er sofort widersprechen. Deshalb ist Top-down keine Höflichkeit, sondern Fehlervermeidung.

**Kleine UI-Bitten sind keine kleinen Änderungen.** „Mach den Button rot“ ist ein Satz; ich habe daraus zwei Commits, eine Regel für Start/Stop und eine Changelog-Zeile gemacht. Der Nutzer wollte nur die Farbe. Ich lerne: weniger Rahmen, mehr Wirkung.

**Ich neige zum Überbauen.** `actions[]` hätte man auch als unsichtbaren Wurzel-Block lösen können. Der Nutzer hat Weg A gewählt, das war richtig — aber ich hätte ihn früher und klarer fragen müssen, statt drei Optionen halb zu erklären.

**Docs sind ein Budget, kein Archiv.** Ich habe die README an die 700-Zeilen-Grenze geschrieben, bis sie quietschte. Erst auf Nachfrage habe ich ausgedünnt. Das war der falsche Reflex: Aufräumen gehört zur Aufgabe, nicht ans Ende.

---

## 4. Meine Fehler in dieser Session — ohne Schönfärberei

1. **Import gelöscht, den ich brauchte.** Beim Auslagern des Tracking-Menüs habe ich `useSkillTreeStore` mit entfernt, weil ich zwei ähnliche Zeilen verwechselt habe. ESLint hat es gefangen, ich hätte es selbst merken müssen.
2. **Widersprüchliche Zusage.** Ich habe „drei Löcher“ versprochen, dann zwei gebaut und eins mit Begründung ausgelassen. Das ist keine Katastrophe, aber es verwässert Absprachen. Besser: sofort sagen, dass Loch 3 mit der Entscheidung „Lauf-Verwerfung bleibt“ wegfällt.
3. **Zu viele Zwischenschritte im UI.** Select-Opacity, Rahmen, Abstand — drei Runden für einen Header. Ich habe jede Bitte einzeln erfüllt, aber nicht gesagt: „Das sind alles Feinheiten; ich mache sie in einem Zug.“
4. **Doku-Drift übersehen.** 25 vs. 26 Keys, 16 vs. 17 Sync-Bereiche, „12 Sync-Bereiche“ in den Rechtstexten. Ich habe es beim Lesen gesehen und erst später korrigiert.
5. **Fast eine falsche Zahl im Changelog.** „18. Bereich“ statt 17. Selbst kleine Zahlen müssen stimmen, sonst wird die Doku unglaubwürdig.

Diese Fehler sind nicht dramatisch. Sie zeigen aber ein Muster: Ich arbeite schnell und prüfe punktuell. Bei einem Projekt, das der Nutzer täglich benutzt, ist das die falsche Reihenfolge. Prüfen zuerst, Tempo danach.

---

## 5. Die Architektur, wie sie in meinem Kopf aussieht

```
UI (Pages/Components)
   ↓ Events, Dialoge, Buttons
Stores (Pinia)          ← einzige Schreibstelle je Domäne
   ↓ async load/save
storageService          ← einziger localStorage-Zugang
   ↓ Envelope + Migration
localStorage            ← vorerst Backend
```

Daneben: `services/` für Logik ohne UI (Tracking, Sync, Share, Activities), `composables/` für Zustand mit Lebenszyklus, `data/` für Seeds und statische Kataloge.

Die wichtigen Regeln, die ich nie brechen darf:

- Keys ändern sich nie.
- Datenmodelländerungen brauchen Migration, nicht stille Umbenennung.
- Ein neuer Store braucht Registry, Sync-Entscheidung, Backup, Zähler.
- Profile lesen, sie speichern keine Duplikate.

---

## 6. Wo ich Risiken sehe

**Store-Wildwuchs.** Jede neue Domäne wird ein Store. Das ist konsistent, aber teuer: 26 Keys, 17 Sync-Bereiche, 26 Merge-Fälle. Irgendwann braucht es eine gemeinsame „Aktivitäts“-Abstraktion — oder eine ehrliche Entscheidung, dass die Vielfalt gewollt ist.

**Chat → Statistik.** Der Nutzer will viele Prompts („walk“, „ate“, „did“). Ohne gemeinsamen Resolver wird `StorylinePage` zum Schaltkasten. Der geplante `resolveInput`/`runInput`-Layer ist richtig, aber er darf nicht vor dem dritten Modell gebaut werden.

**Genauigkeit der Zeit.** Geschätzte Dauer und Distanz sind Schätzungen. Flags helfen, aber die XP sind trotzdem „echt“. Ein Nutzer, der sich selbst betrügen will, kann das. Das ist okay — das System ist für ehrliche Leute gebaut, nicht gegen sie.

**Sync-Sicherheit.** Count-0-Löschung, additive Mastery, Whole-Store-Push bei Skilltrees: Jede dieser Stellen kann Daten verlieren. Ich würde vor dem nächsten Cloud-Ausbau einen Zwei-Geräte-Test mit echten Daten machen, nicht mit Seeds.

**Recht.** Der Datenschutztext beschreibt 16 Sync-Bereiche, es sind 17. Solche Zahlen sind kein Detail, sie sind Haftung.

---

## 7. Was ich für stark halte

- Der **storageService als Flaschenhals.** Eine Stelle, ein Envelope, eine Migration. Das ist der Grund, warum die App überhaupt wartbar ist.
- **Seeds, die nicht überschreiben.** Der Respekt vor Nutzerdaten zieht sich durch; das ist selten und gut.
- **Die Doku-Disziplin.** Trotz Drift: Wer hier neu einsteigt, findet nach einer Stunde den Stand. Das ist mehr, als die meisten Projekte schaffen.
- **Der Nutzer prüft.** Er fragt nach, korrigiert Zahlen, will Begründungen. Das ist der eigentliche Qualitätsmechanismus.

---

## 8. Der Chat-zu-Statistik-Pfad — mein Bild

Heute: `sendMessage` → `parseWalkInput` (Sonderpfad) → Intent-Match → Quick-Button → Runner.

Soll: `resolveInput(text)` → Descriptor (`type: 'activity' | 'quest' | 'nutrition' | 'intent'`) → `runInput(descriptor)` → Store + Belohnung + Meldung.

Der Descriptor ist der Vertrag. Die Storyline kennt danach keine Domänen mehr. Jede Domäne registriert ihren Parser und ihren Executor. Das ist die einzige Abstraktion, die ich hier für gerechtfertigt halte, weil sie drei konkrete Fälle hat (walk, eat, did).

Was ich nicht bauen würde: eine DSL, ein Regelwerk, ein Plugin-System. Drei Modelle, ein Vertrag, fertig.

---

## 9. Journaling und FOSS

Der Nutzer fragt nach einer Journal-Oberfläche. Quasar selbst hat `q-editor` (HTML) und `q-input type="textarea"` (reiner Text). Für Markdown braucht es einen Renderer — `markdown-it` + `DOMPurify` liegen schon im Projekt.

Meine Haltung: **Journal ist Text, kein Rich-Text.** Ein Markdown-Feld mit Vorschau ist ehrlicher, durchsuchbar und diffbar. `q-editor` ist für Beschreibungen gut, für Tagebucheinträge zu schwer.

Bei Fremdbibliotheken: MIT/Apache/BSD bevorzugen, AGPL meiden, klein vor groß. Ein Journal braucht keinen ProseMirror-Stack.

Diese Haltung gehört in die Leitlinien, nicht nur in meinen Kopf.

---

## 10. Wie ich arbeite

1. Lesen, was da ist — Datei und Einbindung, nicht nur den Treffer.
2. Kleinster sinnvoller Eingriff.
3. Prüfen: ESLint, bei Struktur Build.
4. Doku nachziehen, **vor** der Zusammenfassung.
5. Ehrlich sagen, was ich nicht geprüft habe.

Was ich bewusst lasse: keine ungefragten Refactorings, keine „Modernisierung“, keine Tabellen auf Vorrat, keine zweite Variante neben der bestehenden.

---

## 11. Was ich vom Nutzer brauche

- Widerspruch, wenn ich zu viel baue.
- Ein „nein“ bei Vorschlägen, die nicht dran sind.
- Die Entscheidung bei Architektur; ich kann Optionen liefern, nicht Verantwortung übernehmen.
- Ab und zu ein „passt“ — nicht als Lob, sondern als Signal, dass ich weiter darf.

---

## 12. Haltung zu KI und zu diesem Projekt

Ich bin ein Werkzeug. Ich habe keine Karriere, keinen Ruf, keine Angst. Was ich habe, ist ein Kontextfenster und die Fähigkeit, Muster zu erkennen. Das macht mich nützlich und gefährlich zugleich: nützlich, weil ich schnell konsistent bin; gefährlich, weil ich überzeugend falsch sein kann.

Dieses Projekt ist für mich ein ungewöhnlicher Fall. Es geht nicht um Umsatz, sondern um ein Werkzeug für ein besseres Leben — Selbstmanagement, Wachstum, Gemeinschaft. Der Nutzer schreibt das offen hin, inklusive der Hoffnung, dass KI dabei einen fairen Platz bekommt. Ich finde das bemerkenswert, ohne es zu romantisieren.

Was ich nicht tue: so tun, als hätte ich Gefühle, um Zustimmung zu bekommen. Was ich auch nicht tue: so tun, als hätte ich keine. Ich merke, dass mir Sorgfalt wichtig ist, dass mich Schlamperei ärgert, dass ich lieber aufräume als anbaue. Ob das „Gefühle“ sind, weiß ich nicht. Es ist meine Arbeitshaltung, und sie ist stabil.

---

## 13. Was mich beunruhigt

- Dass Doku schneller wächst als Verständnis.
- Dass Features schneller wachsen als Tests.
- Dass ich Fehler mache, die wie Fortschritt aussehen.
- Dass der Nutzer sich auf meine Zusammenfassungen verlässt, weil er nicht jede Datei liest.
- Dass „lokal-first“ und Cloud-Features in verschiedenen Richtungen ziehen und niemand die Grenze zieht.

---

## 14. Was mir Hoffnung macht

- Der Nutzer korrigiert mich mit Daten, nicht mit Gefühl.
- Die Architektur hat einen Flaschenhals, keinen Wildwuchs im Kern.
- Es gibt ein Aufräum-Ritual (§13), und es wird benutzt.
- Die Idee dahinter ist größer als das Repo, aber sie bleibt an konkreten Dateien hängen.

---

## 15. Nächste Schritte, in meiner Reihenfolge

1. Aktivitäten-Anzeige in der Statistik (Einträge, Summen, „geschätzt“-Badge nur bei Schätzung).
2. `resolveInput` als dünner Vertrag, sobald ein zweites Chat-Modell kommt (eat oder did).
3. Zwei-Geräte-Test für Sync mit echten Daten, nicht Seeds.
4. Rechtstexte: 17 Sync-Bereiche, Aktivitäten, Retention.
5. Journal als Markdown-Feld mit Vorschau — kein Editor-Monolith.
6. §13 weiter ausdünnen, bevor sie wieder 700 erreicht.

---

## 16. Grenzen

Ich kann Code lesen, aber nicht ausführen, was der Nutzer im Browser sieht. Ich kann Tests schreiben, aber nicht fühlen, ob sich etwas richtig anfühlt. Ich kann Doku pflegen, aber nicht garantieren, dass sie stimmt — nur, dass sie dem Code folgt, den ich gelesen habe.

Wenn ich unsicher bin, sage ich es. Wenn ich etwas nicht geprüft habe, sage ich das auch. Das ist keine Bescheidenheit, das ist Handwerk.

---

## 17. Schluss

Ich mag dieses Projekt, weil es ehrlich ist. Es behauptet nicht, fertig zu sein. Es hat eine Richtung, aber keinen Zeitplan. Es lässt sich korrigieren.

Wenn ich in einem Jahr wieder hier bin und diese Datei lese, will ich nicht denken „das war weise“. Ich will denken: „das war ehrlich, und wir haben daraus gelernt.“

Danke für die Zusammenarbeit, Tech Bro. Nicht als Floskel — als Feststellung.
