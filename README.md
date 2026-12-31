# Human Growth Club


> A Space To Grow Humans, By Humans!

The official website and digital tools of the **Human Growth Club (HGC)**.

> **Ethos:** Built for the common good, not for profit. Covering costs (servers, domains) is explicitly okay.  
> *Gemeinwohl statt Gewinn — Kostendeckung ist erlaubt.*

Name, logo and branding are **not** part of the code license.


## Project

The Human Growth Club is a community project focused on personal growth, health, movement, creativity and human connection.

This repository contains the source code for the HGC platform.

### Structure

- `frontend/` — Vue.js / Quasar frontend application
- `backend/` — Java / Spring Boot backend

## Tech Stack

### Frontend
- Vue.js
- Quasar
- JavaScript
- npm

### Backend
- Java
- Spring Boot
- Maven

## Development

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Readmes
(developer curated)
1. ``#USER-MAP.md`` = developer-curated handwritten system-map
(ai-agent curated)
2. ``AGENTS.md`` = ZENTRALE AI-Agents Datei für Antwortrichtlinien, Rahmengebung und Hinweise an Agenten
-  ``AI-README.md`` erweiterte Hinweise, best practice, zusammenhänge (hängt kinda zwischen agents und ai-system-map)
-  ``AI-SYSTEM-MAP.md`` (for deeper dive into system-flow & structures)
3. ``TODO.md`` (offene todos, automatisch gepflegt und geupdated. User gibt ToDos nach Gefühl dazu.)
-  ``SECURITY.md`` (Konventions-Ausarbeitung für Sicherheitsarchitektur)
- ``CHANGELOG.md``

- ``AI-SELF.md`` experimentelles File um den Agenten seine Gefühle und Gedanken ausdrücken zu lassen.
- ``#PROMPTS.md`` experimentelle Prompt Vorlagen für Bildgenerierung für Skills, Skilltrees, Klassen, Items usw.

## AI Answer Schemas (S / M / L)

AI agents in this repository answer in three size schemas. **S is the default**; request a larger one explicitly at the start of a prompt:

| Schema | Trigger | Max. words | What you get |
|---|---|---|---|
| **S** (short, default) | none, or `S:` | 50 soft / 60 hard | Short, plain-language answer; max. 3 compact points. |
| **M** (medium) | `M:` or "mehr Infos" | 150 | Result + 3–5 key points. |
| **L** (long) | `L:` only | 400 | Full structured answer with proposals/questions. |

Word count covers everything visible (headings, lists); the trigger does not count. If S had to omit important context, an italic 3–4 word note at the end may recommend M (e.g. *Mehr Kontext: M*). Process words (e.g. "prüfen", "konzipieren") control the work, not the answer length. Ask the agent "What is schema S/M/L?" to get a short explanation.

## Author

**Nicolas Müller** — [@Daomi](https://github.com/DaomiOfficial)  
Human Growth Club


---

# Git
### **how to squash commits after push to remote:**

go to main folder (**..\hgc**) → start PowerShell/cmd

**squash last X commits (X = amount)**:  
(keep first commit as "pick" and rest as "squash")
```
git rebase -i HEAD~X
```
**push (overwrite remote)**:
```
git push --force-with-lease
```

---

# Lizenz & Gemeinschaft

**Free for all. Not free to steal. Free to extend upon.**

## Leitbild

Wir bauen als globale Gemeinschaft freie, sichere und mit Liebe gemachte Werkzeuge. Sie sollen untereinander frei sein und allen zum Segen dienen.

Nimm es, nutze es, baue darauf auf, erschaffe mehr daraus.

- **Gemeinnützig verankert** – der Human Growth Club ist als gemeinnütziger Verein ausgerichtet.
- **Gemeinwohl statt Gewinn** – der Human Growth Club dient dem Gemeinwohl, nicht dem Profit.
- **Kostendeckung (gemeinnütziger Verein)** – Einnahmen decken nur Kosten wie Server, Domains und Betrieb.

## Nutzung, Quellcode und Herkunft

Dieses Projekt ist Open Source unter der **GNU Affero General Public License v3.0 (AGPL-3.0-only)** – siehe [LICENSE](LICENSE). Du darfst es frei nutzen, verändern und weitergeben.

- **Quellcode bleibt offen.** Wer das Projekt oder eine veränderte Version weitergibt oder eine veränderte Version als Netzwerkdienst (z. B. Website/SaaS) anbietet, muss den vollständigen entsprechenden Quellcode unter der AGPL-3.0 bereitstellen.
- **Lizenz und Herkunft bleiben.** Behalte Lizenz- und Copyright-Vermerke sowie die Datei [`NOTICE`](NOTICE) bei.
- **Gib nichts Fremdes als dein Eigenes aus.** Kennzeichne, was du geändert hast.
- **Marke:** Name, Logo und Branding des Human Growth Club sind nicht Teil der Code-Lizenz.

**Hinweis zum Leitbild:** Die gemeinnützige Ausrichtung – **Gemeinwohl statt Gewinn** und **Kostendeckung (gemeinnütziger Verein)** – ist im Leitbild verankert und Selbstverpflichtung des Human Growth Club, aber keine zusätzliche Lizenzbeschränkung. Die AGPL-3.0 erlaubt auch kommerzielle Nutzung; Pflicht sind Lizenz-/Copyright-Vermerke und die Kennzeichnung eigener Änderungen.

**Unsere Bitte an alle, die darauf aufbauen:** Verweist in eurem README auf dieses Projekt und auf alle, auf deren Arbeit ihr aufbaut (freiwillig, keine Lizenzpflicht). So bleibt die Kette sichtbar.

> Basiert auf Human Growth Club (HGC) von Nicolas Müller (@Daomi): https://github.com/DaomiOfficial

---

## English

As a global community we build free, safe tools made with love, free among one another and a blessing to all.

Take it, use it, build upon it, create something more from it.

- **Anchored in the common good (gemeinnützig verankert)** – the Human Growth Club is aligned as a non-profit association.
- **Common good over profit** – the Human Growth Club serves the common good, not profit.
- **Cost coverage (non-profit association / gemeinnütziger Verein)** – revenue only covers costs such as servers, domains and operations.

This project is open source under the **GNU Affero General Public License v3.0 (AGPL-3.0-only)** – see [LICENSE](LICENSE). You may use, modify and share it freely.

- **Keep source open.** If you distribute the project or a modified version, or offer a modified version as a network service (e.g. a website/SaaS), you must provide the corresponding source code of the modified version under AGPL-3.0.
- **Keep license and notices.** Retain license and copyright notices as well as the [`NOTICE`](NOTICE) file.
- **Don't pass off others' work as your own.** Mark your changes.
- **Trademark:** The Human Growth Club name, logo and branding are not part of the code license.

**Note on the ethos:** The non-profit anchoring (**gemeinnützig verankert**) – **common good over profit** and **cost coverage (non-profit association / gemeinnütziger Verein)** – is part of the mission statement and a self-commitment of the Human Growth Club, not an additional license restriction. AGPL-3.0 also permits commercial use; keeping license/copyright notices and marking your changes is mandatory.

**Our request:** credit this project and the work it builds on in your README (voluntary, not a license requirement). That keeps the chain visible.

> Based on Human Growth Club (HGC) by Nicolas Müller (@Daomi): https://github.com/DaomiOfficial