# HGC – Skill & Character Progression System

> **Status:** Dieses Dokument ist die Konzept-/Visionsebene (Stand 09.11.2026), **keine** Implementierungsdoku. Der tatsächliche Code-Stand steht in `AI-README.md` (§Skilltree) und `TODO.md`. Der Abschnitt „Umsetzungsstand“ am Ende gleicht Konzept und Code ab.

## 1. Grundidee und Zielsetzung

Das Skill-System von HGC soll persönliche Entwicklung spielerisch darstellen und gleichzeitig tatsächliche Fähigkeiten und Kompetenzen sichtbar machen.

Es verbindet vier Ebenen:

1. **Activity:** Was tut der Nutzer konkret?
2. **Skill Progression:** Wie viel investiert er in eine Fähigkeit?
3. **Mastery & Confidence:** Wie gut beherrscht er die Fähigkeit und wie belastbar ist diese Einschätzung?
4. **Character Development:** Wie entwickelt sich sein übergeordnetes Kompetenzprofil?

Dabei gelten zwei grundlegende Prinzipien:

- Persönliche Entwicklung soll frei und individuell gestaltbar bleiben.
- Standardisierte Entwicklungswege sollen langfristig eine objektivere Vergleichbarkeit ermöglichen.

---

# 2. Skill-System: Die grundlegenden Konzepte

Jeder Skill besitzt mehrere voneinander unabhängige Eigenschaften.

### 2.1 XP – Experience Points

XP repräsentieren den investierten Aufwand und die absolvierten Aktivitäten.

XP werden beispielsweise durch folgende Aktivitäten gesammelt:

- Workout-Videos absolvieren
- Wiederholungen tracken
- Übungen durchführen
- Quests abschließen
- Lernaktivitäten absolvieren
- Andere skillbezogene Aktivitäten dokumentieren

Jede Aktivität kann XP für einen oder mehrere passende Skills vergeben.

Beispiel:

Push-ups:
- 10 absolvierte Wiederholungen → Skill-XP
- 50 absolvierte Wiederholungen → mehr Skill-XP
- Ein abgeschlossenes Workout → zusätzliche XP möglich

XP sind zunächst ein Maß für Aktivität und Fortschritt, nicht für tatsächliche Kompetenz.

### 2.2 Skill Level (1–5)

Das Skill Level beschreibt den angesammelten Fortschritt eines Skills.

Es steigt automatisch durch das Sammeln von Skill-XP.

Beispielhafte Level:

| Level | Bezeichnung | Bedeutung |
|---|---|---|
| 1 | Novice | Erste Erfahrungen |
| 2 | Beginner | Grundkenntnisse und erste Praxis |
| 3 | Intermediate | Selbstständige Anwendung |
| 4 | Advanced | Fortgeschrittene Beherrschung |
| 5 | Master | Sehr umfangreiche Entwicklung |

Die XP-Schwellen können pro Skill individuell definiert werden.

Wichtig: Skill Level und Mastery sind unterschiedliche Werte. Ein hoher XP-Fortschritt bedeutet nicht automatisch, dass jemand die Fähigkeit technisch oder praktisch gut beherrscht.

### 2.3 Mastery – Selbsteinschätzung der Kompetenz

Mastery beschreibt, wie gut der Nutzer glaubt, einen Skill tatsächlich zu beherrschen.

Die Selbsteinschätzung bildet zunächst die Basis.

Beispiel:
- Push-ups: Mastery 3/5
- Pull-ups: Mastery 2/5
- Meditation: Mastery 4/5

Mastery wird unabhängig von XP und Skill Level betrachtet.

Der Nutzer kann seine Einschätzung selbst anpassen. Langfristig können definierte Kompetenzkriterien, Quests und Tests die Einschätzung ergänzen und bestätigen.

### 2.4 Confidence – Aussagekraft der Mastery-Einschätzung

Confidence beschreibt, wie belastbar die Einschätzung der eigenen Kompetenz ist.

Eine Selbsteinschätzung allein ist zunächst neutral. Sie ist ein persönlicher Ausgangspunkt, aber kein objektiver Nachweis.

Die Confidence kann durch zusätzliche Evidenz steigen:

- Definierte Quests erfolgreich abgeschlossen
- Kompetenzkriterien erfüllt
- Standardisierte Tests bestanden
- Leistungen dokumentiert
- Fremdbewertungen oder Coach-Bestätigungen erhalten

Beispiel Push-ups:

| Nachweis | Confidence |
|---|---|
| Selbsteinschätzung: Level 3 | Neutral |
| 15 saubere Push-ups dokumentiert | Höher |
| 30 saubere Push-ups im Test | Noch höher |
| Wiederholt unter standardisierten Bedingungen bestätigt | Hoch |

Confidence bewertet nicht die Höhe der Kompetenz, sondern die Verlässlichkeit ihrer Einschätzung.

Ein Nutzer kann also Mastery 5 mit niedriger Confidence haben oder Mastery 3 mit hoher Confidence.

Die genaue Berechnung kann später entwickelt werden. Zunächst reichen qualitative Stufen wie Neutral, Low, Medium und High.

---

# 3. Tracking und Aktivitäten

Tracking ist die Grundlage der XP-Progression.

HGC sollte möglichst viele Aktivitäten mit Skills verknüpfen können.

Beispiele:

| Aktivität | Tracking | Mögliche Belohnung |
|---|---|---|
| Workout-Video | Absolviert | Skill-XP |
| Push-ups | Wiederholungen | Skill-XP |
| Lauftraining | Zeit, Strecke | Skill-XP |
| Atemübung | Dauer, Durchgänge | Skill-XP |
| Lernvideo | Absolviert | Skill-XP |
| Quest | Erfolgreich abgeschlossen | Skill-XP + Confidence-Evidenz |
| Kompetenztest | Ergebnis | Confidence-Evidenz |

Eine Aktivität kann gleichzeitig mehrere Auswirkungen haben:

- Skill-XP erhöhen
- Gesamt-XP des Nutzers erhöhen
- Eine Quest abschließen
- Kompetenznachweise für Mastery/Confidence liefern
- Gegebenenfalls Character Attributes beeinflussen

Wichtig ist, diese Auswirkungen getrennt zu speichern. Eine absolvierte Übung darf nicht automatisch als Kompetenznachweis gelten, nur weil sie XP erzeugt.

---

# 4. User Progression – Gesamtfortschritt des Nutzers

Neben den XP pro Skill gibt es User-XP.

### Skill-XP
Werden pro Skill gesammelt und bestimmen dessen Skill Level.

### User-XP
Werden über alle Aktivitäten hinweg gesammelt.

Sie bilden den allgemeinen Fortschritt des Nutzers ab und können ein übergreifendes User Level bestimmen.

Beispiel:

- Push-ups: 650 Skill-XP
- Squats: 400 Skill-XP
- Meditation: 300 Skill-XP
- Breathwork: 250 Skill-XP
- User-XP: 1.600

Eine Aktivität kann gleichzeitig Skill-XP und User-XP vergeben.

Das User Level ist ein spielerischer Gesamtfortschrittsindikator. Es ist ausdrücklich kein universelles Maß für die Kompetenz oder den Wert eines Menschen.

---

# 5. Character Attributes – Charakterattribute

Character Attributes fassen die Entwicklung eines Menschen in übergeordneten Bereichen zusammen.

Beispiele:

- Strength
- Mobility
- Endurance
- Intelligence
- Creativity
- Social Skills
- Self-Regulation
- Coordination

Ein Attribut ist zunächst ein allgemeiner Charakterwert.

Es dient der Übersicht und Visualisierung der persönlichen Entwicklung.

## 5.1 Detail Attributes

Jedes übergeordnete Attribut kann in spezifischere Dimensionen unterteilt werden.

Beispiel:

**Strength**

- Druckkraft
- Zugkraft
- Beinkraft
- Kraftausdauer

Diese Detail Attributes können wiederum durch mehrere Skills beeinflusst werden.

Beispiel:

Druckkraft:
- Push-ups
- Bench Press
- Dips

Zugkraft:
- Pull-ups
- Rows
- Dead Hangs

Beinkraft:
- Squats
- Lunges
- Deadlifts

## 5.2 Berechnung der Attribute

Character Attributes sollen langfristig aus den zugehörigen Skills und gegebenenfalls standardisierten Leistungstests abgeleitet werden.

Dabei darf die bloße Anzahl der Skills nicht automatisch den Attributwert erhöhen.

Beispiel:

Push-ups Level 3 + Squats Level 2 ergibt nicht automatisch Strength 5.

Stattdessen benötigt Strength eine eigene Berechnungslogik, die relevante Fähigkeiten und gegebenenfalls deren Gewichtung berücksichtigt.

Für den Anfang können Attribute auch einfache, aus den Skills abgeleitete Profilwerte sein. Eine wissenschaftlich belastbare Messung ist damit noch nicht verbunden.

## 5.3 Individuelle und standardisierte Attribute

Langfristig können zwei Arten von Attributen existieren:

- Individuelle Attribute: Basieren auf dem persönlichen Skilltree und dessen Struktur.
- Standardisierte Attribute: Basieren auf gemeinsamen Definitionen und Kriterien.

Nur standardisierte Attribute eignen sich unmittelbar für einen übergreifenden Leistungsvergleich.

---

# 6. Skillgraph, Skilltrees und Progression

Es ist wichtig, zwischen einer Sammlung von Fähigkeiten und einem tatsächlichen Entwicklungsweg zu unterscheiden.

### Skillgraph

Der Skillgraph zeigt alle Skills und ihre Verbindungen.

Er ist die übergreifende Wissens- und Kompetenzstruktur.

### Skilltrees

Skilltrees sind thematische Perspektiven oder Entwicklungsbereiche.

Beispiele:
- Breathwork
- Nervous System
- Strength
- Mobility
- Music
- Social Skills

Ein Skill kann in mehreren Skilltrees vorkommen.

Beispiel: Nasenatmung kann sowohl im Breathwork- als auch im Nervous-System-Skilltree vorkommen.

Der Skill existiert dabei nur einmal als zentrale Fähigkeit.

### Progression Paths

Ein Progression Path ist ein kuratierter Entwicklungsweg mit:
- Einstiegspunkten
- Voraussetzungen
- Verzweigungen
- Meilensteinen
- Quests
- Kompetenzzielen

Er bildet eher einen RPG-typischen Fortschrittspfad ab.

### Quests & Challenges

Quests sind konkrete Aktivitäten und Herausforderungen.

Sie können:
- XP vergeben
- Skillfortschritt dokumentieren
- Kompetenzkriterien prüfen
- Confidence erhöhen
- Neue Entwicklungswege freischalten

---

# 7. Globale Skills und lokale Skilltree-Progression

Ein Skill kann in mehreren Skilltrees verwendet werden, ohne mehrfach gelernt werden zu müssen.

Beispiel:

Nasenatmung ist Bestandteil von:
- Breathwork
- Nervous System
- Yoga

Wenn der Nutzer Nasenatmung in einem Bereich erlernt, gilt sein globaler Skillfortschritt auch in den anderen Bereichen.

Allerdings müssen dadurch nicht automatisch alle nachfolgenden Skills freigeschaltet werden.

Dafür werden globale Kompetenz und lokale Progression getrennt behandelt.

Mögliche Datenkonzepte:

- Skill: Zentrale Definition einer Fähigkeit
- SkillTreeNode: Verknüpfung eines Skills mit einem Skilltree
- SkillTreeEdge: Beziehungen und Voraussetzungen innerhalb eines Skilltrees
- UserSkillProgress: Globaler Fortschritt eines Nutzers pro Skill
- UserQuestProgress: Fortschritt bei konkreten Quests

Damit wird verhindert, dass Fähigkeiten doppelt gezählt werden, während jeder Skilltree weiterhin eigene Entwicklungswege haben kann.

---

# 8. Default Skilltrees und Individual Skilltrees

Ein wesentliches Merkmal von HGC soll die Freiheit bei der persönlichen Entwicklung bleiben.

Deshalb werden zwei Arten von Skilltrees unterschieden.

## 8.1 Default Skilltrees

Default Skilltrees sind zentral definierte, standardisierte Entwicklungsstrukturen.

Eigenschaften:
- Einheitliche Skilldefinitionen
- Gemeinsame Voraussetzungen
- Einheitliche Progressionswege
- Definierte Kompetenzkriterien
- Standardisierte Quests und Tests
- Vergleichbarkeit zwischen Nutzern

Beispiele:
- Strength
- Calisthenics
- Mobility
- Breathwork
- Meditation
- Music

Sie können langfristig als Referenzsystem und Grundlage für Rankings dienen.

## 8.2 Individual Skilltrees

Individual Skilltrees können frei vom Nutzer erstellt und gestaltet werden.

Eigenschaften:
- Individuelle Skills und Entwicklungswege
- Eigene Verknüpfungen
- Persönliche Ziele
- Eigene Kategorien und Strukturen
- Keine verpflichtende Standardisierung

Sie dienen der persönlichen Entwicklung und Dokumentation.

Ein individueller Skilltree muss nicht mit anderen Nutzern vergleichbar sein.

Beide Systeme sollten miteinander interagieren können. Standardisierte Skills können beispielsweise auch in individuellen Skilltrees verwendet werden.

---

# 9. Vergleichbarkeit und Rankings

Langfristig können Default Skilltrees eine Grundlage für Ranglisten und Leistungsvergleiche bilden.

Beispiele:
- Strength Ranking
- Calisthenics Ranking
- Mobility Ranking
- Breathwork Ranking
- Music Ranking

Die Rankings sollten nicht einfach auf User-XP oder der Anzahl absolvierter Skills basieren.

Stattdessen sollten sie auf standardisierten Kompetenzwerten beruhen.

## 9.1 Confidence als Bestandteil der Vergleichbarkeit

Ein angegebener Wert ist nicht automatisch gleich belastbar wie ein nachgewiesener Wert.

Beispiel:

| Nutzer | Strength | Confidence |
|---|---:|---|
| A | 82 | High |
| B | 91 | Low |
| C | 76 | High |

Nutzer B hat den höchsten angegebenen Wert, aber eine geringere Aussagekraft.

Rankings sollten deshalb Confidence berücksichtigen.

Mögliche Darstellungen:
- Vorläufiges Ergebnis
- Verifizierter Wert
- Hohe Aussagekraft
- Noch nicht ausreichend dokumentiert

## 9.2 Datenqualität und Genauigkeit

Die Aussagekraft eines Kompetenzprofils kann von mehreren Faktoren abhängen:

- Datenherkunft: Selbsteinschätzung, Tracking oder Test
- Datenmenge: Anzahl aussagekräftiger Aktivitäten
- Aktualität: Wie lange liegt der letzte Nachweis zurück?
- Standardisierung: Wurden vergleichbare Bedingungen verwendet?
- Qualität: Wurde die Fähigkeit korrekt ausgeführt?

Trainingszeit allein ist kein ausreichender Kompetenznachweis.

5.000 Minuten Training können eine gute Grundlage sein, beweisen aber nicht automatisch eine hohe Kompetenz.

Ein standardisierter Leistungstest kann deutlich aussagekräftiger sein.

## 9.3 Ranking-Voraussetzungen

Ein sinnvoller Leistungsvergleich setzt voraus:

- Gleiche Skilltree-Definition
- Gleiche Skill- und Attributdefinitionen
- Vergleichbare Tests
- Einheitliche Berechnungsregeln
- Berücksichtigung der Confidence
- Dokumentation der verwendeten Version

Rankings sollten nicht suggerieren, dass Menschen insgesamt miteinander vergleichbar sind. Sie vergleichen immer nur bestimmte, definierte Kompetenzen.

---

# 10. Vorgeschlagene Systemarchitektur

Die wichtigsten Datenkonzepte sollten voneinander getrennt bleiben.

| Datenkonzept | Aufgabe |
|---|---|
| Skill | Zentrale Definition einer Fähigkeit |
| SkillProgress | XP, Skill Level und Mastery eines Nutzers |
| MasteryEvidence | Kriterien, Tests und Nachweise |
| Confidence | Aussagekraft der Mastery-Einschätzung |
| Activity | Absolvierte Übungen und getrackte Aktivitäten |
| Quest | Konkrete Herausforderung oder Lernaktivität |
| UserProgress | Gesamt-XP und User Level |
| CharacterAttribute | Übergeordneter Charakterwert |
| AttributeDefinition | Verknüpfung von Skills mit Attributen |
| SkillTree | Thematische Entwicklungsstruktur |
| SkillTreeNode | Ein Skill innerhalb eines Skilltrees |
| SkillTreeEdge | Verbindungen und Voraussetzungen |
| ProgressionPath | Kuratierter Entwicklungsweg |
| Ranking | Vergleich standardisierter Kompetenzwerte |

---

# 11. Zusammenfassung der Progression

Die grundlegende Progression lässt sich so darstellen:

**Activity → XP → Skill Level**

Parallel dazu:

**Self-Assessment → Mastery → Evidence → Confidence**

Und daraus langfristig:

**Skills → Detail Attributes → Character Attributes**

Zusätzlich:

**User Activities → User XP → User Level**

Die Skilltrees bilden die Struktur der Entwicklung. Quests und Challenges verbinden die Struktur mit konkreten Aktivitäten. Standardisierte Default Skilltrees ermöglichen langfristig Vergleiche und Rankings.

## Leitprinzipien

1. Aktivität und Kompetenz sind nicht dasselbe.
2. XP belohnen investierten Aufwand.
3. Skill Level zeigt den gesammelten Fortschritt.
4. Mastery beschreibt die subjektiv eingeschätzte Beherrschung.
5. Confidence beschreibt die Belastbarkeit dieser Einschätzung.
6. Kompetenznachweise können Confidence erhöhen.
7. Character Attributes fassen mehrere Fähigkeiten zusammen.
8. Skills existieren global nur einmal, können aber in mehreren Skilltrees vorkommen.
9. Individuelle Skilltrees ermöglichen maximale Freiheit.
10. Default Skilltrees schaffen eine standardisierte Grundlage für Vergleichbarkeit.

**Das übergeordnete Ziel:** HGC soll sowohl ein persönliches Entwicklungswerkzeug als auch ein nachvollziehbares System zur Dokumentation menschlicher Fähigkeiten werden.

---

# 12. Umsetzungsstand (17.11.2026)

Abgleich Konzept ↔ Code. Details und Entscheidungen: `AI-README.md`; offene Arbeiten: `TODO.md`.

| Konzept | Stand im Code |
|---|---|
| Skill-XP | Umgesetzt: `xp` 0–3.000 pro Skill, manuell + Tracking (Wissen: 1 XP/Minute). |
| User-XP | Nur als globales Profil-Level aus Aktivitätsstatistiken; kein eigenes User-XP-Feld pro Skill. |
| Skill Level 1–5 | Umgesetzt, aber aus **Mastery** abgeleitet (2.000/4.000/6.000/8.000/10.000), nicht aus XP. XP hat eine eigene Level-Skala (600er-Schritte bis 3.000). |
| Mastery | Selbsteinschätzung 0–10.000 + Tracking (Reps/Workout); alte Werte wurden per Migration ×10 angehoben. Per-Skill-Ziele sind weiterhin offen. |
| Confidence | Nicht umgesetzt. |
| Character Attributes | Teilweise: Profil-„Charakterpunkte“ (STR/DEX/INT/WIS/CON/CHA) aus Mastery-Stufen + Tree-/Skill-Wert. Keine Detail Attributes, keine Gewichtung/Evidenz. |
| Tracking | Umgesetzt: Skill-Reps, Workout-Videos, Kategorien, Tagesstatistik; Rückbuchung bei Korrekturen. |
| Globale Skills | Nur innerhalb eines Trees/Sub-Trees; kein treeübergreifender globaler Skillgraph. |
| Default/Individual Trees | Beides vorhanden (Seeds + eigene Trees, Sub-Tree-Referenzen). Keine Rankings/Vergleichbarkeit. |
| Progression Paths / Meilensteine | Konzept besprochen (kategorisch/sequenziell), nicht umgesetzt. |
| Quests & Challenges | Eigene Module vorhanden; keine automatische Confidence-Evidenz oder Skill-Verknüpfung. |
| Rankings | Nicht umgesetzt. |

**Nächste sinnvolle Schritte:** per-Skill-Ziele (Mastery/XP) mit Migration, Meilenstein-/Sequenz-Ansicht, Confidence als separates Feld, danach Attribut-Gewichtung.

---

Auszug aus Chat:

Meine Einschätzung: Was davon jetzt wirklich umgesetzt werden sollte
Ich würde nicht versuchen, alle langfristigen Ideen gleichzeitig zu implementieren. Für die aktuelle Überarbeitung würde ich priorisieren:
Phase 1 – Fundament
- [ ] Skill-XP und User-XP einführen
- [ ] Skill Level 1–5 aus XP ableiten
- [ ] Mastery als Selbsteinschätzung behalten
- [ ] Confidence als separates Feld vorsehen
- [ ] Skilltree und globale Skills sauber trennen

Phase 2 – Charakterentwicklung
- [ ] Character Attributes
- [ ] Detail Attributes
- [ ] Skills mit Attributen verknüpfen
- [ ] Erste Quests und Kompetenzkriterien

Phase 3 – Langfristig
- [ ] Default und Individual Skilltrees
- [ ] Standardisierte Tests
- [ ] Confidence-Berechnung
- [ ] Rankings und Vergleichbarkeit

Eine wichtige technische Entscheidung für den Start: Dein bisheriges mastery-Feld sollte nicht einfach gelöscht oder umbenannt werden. Zuerst muss klar sein, welche Bedeutung es aktuell im Code hat. Danach können xp, level, mastery und confidence sauber voneinander getrennt werden.

So bleibt die bestehende Skilltree-Implementierung möglichst gut weiterverwendbar.

---

Vor der finalen Umsetzung noch mal das Konzept und die konkreten nächsten Schritte besprechen.
Immer in Häppchen arbeiten und immer die getane Arbeit nachprüfen lassen vom User.
