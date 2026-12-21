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