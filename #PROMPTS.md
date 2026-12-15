# Prompts

## Prozesswörter (Bedeutung für den Agenten)

Verbindlich in `AGENTS.md` definiert (Kurzfassung):
- **analysieren:** nur tief prüfen/überblicken/verstehen, nichts ändern.
- **prüfen:** Fehler, Redundanzen, Alt-/Migrationsdaten und Zusammenhänge prüfen; klare Fixes inkl. Guards direkt einbauen, komplexe erst reflektieren; Funktionsfähigkeit herstellen und nachprüfen.
- **fixen:** Ursache prüfen, direkt fixen (Guards erlaubt), danach nachprüfen.
- **umsetzen / einbauen:** vollständig planen, vor Einbau prüfen, einbauen, nachprüfen.
- **konzipieren:** Architektur/Konzept strukturell durchdenken (noch kein Einbau).
- **planen:** strukturieren, Verknüpfungen prüfen, Lücken finden, Plan bis kurz vor Umsetzung.
- **reflektieren:** Verständnis und Zusammenhänge kurz für den Nutzer aufbereiten (Listen, To-dos, Checks).

## Coding Agent Prompts (Templates)
**currently in use**:
- _OpenCode - DeepSeek Flash_
- _ChatGPT - General Idea Refresh/Reflection_

### Wichtige Prompt Worte:

XXXXXX (Feature, Idee, etc.)

- konzipieren
- strukturieren
- planen
- prüfen
- umsetzen
- danach nochmal prüfen

(weitere Optionen):
- analysieren
- Konzept reflektieren
- in todo schreiben (offene Entwicklungs-todos)
- in readme schreiben (system-maps & rulesets)

### New Session Formula

lies agent, ai, todo und system map markdown dateien, sowie
user map readonly, systematisiere die grundstruktur der app
in deinem gedächtnis.

konzentration in dieser session auf:
xxxx

session title: xxxx

### New Feature (Formula)

XXXXX

Bitte Konzept prüfen, erweitern, strukturieren, planen und
nochmal kondensieren und mir sagen wie gut das umsetzbar ist
in 100 worten.

### New Main Feature Formula

bitte für Phase X/Feature planen:

*feature*

analysieren, konzipieren, phase planen, prüfen auf Fehler, rework, fix, und dann:

*more instructions*

### New Side Feature Formula

weiteres Zwischenfeature bitte prüfen:

*feature*

analysieren, konzipieren, phase planen, prüfen auf Fehler, rework, fix, und dann:

*more instructions*

### Zwischenprüfung Prompt

bitte nochmal alle letzten einbauten prüfen, fixen, redundanzen reduzieren, kondensieren.

## Image Generation Prompts (Templates
**currently in use**:
- _Gemini_ 

### Recipe Formula

Single game skill icon, one centered object only, 1:1 square composition,
isolated on a flat neutral dark background (#141414), generous even margin
around the subject (~12%), strong readable silhouette, clear shapes that stay
legible at 48–64 px, consistent light from the top-left, high contrast, crisp
edges, subtle rim light, polished stylized game asset, no text.

Style: {STYLE}  
Subject: {SKILL / MOTIF}  
Accent color: -   
Mood: {MOOD}  

Negative (if unasked for): text, letters, numbers, watermark, signature, frame, border, outer ring,
circular badge, multiple objects, background scenery, clutter, photorealism,
blurry, low contrast

### Simple Skill Formula (1:1)

erstelle einen 1:1 format skillNode der das Element:



beschreibt

### Skill Formula (1:1 square)

Single game skill icon, one centered image situation, 1:1 square composition,
on a flat neutral dark background (#141414), no margin, to the edges. 
strong readable silhouette, clear shapes that stay, shapes from 50% full to over the edges designs & flows.
consistent light, high contrast, crisp
edges, subtle rim light, polished stylized game asset, no text.
skill icon all the way to the edge animated.

Style: Animation, Game Design, Flash, Aura 
Subject: Skill -  Heal 
Accent color: -   
Mood: Healing, Happy

Negative (if unasked for): text, letters, numbers, watermark, signature, frame, border, outer ring,
circular badge, multiple objects, background scenery, clutter, photorealism,
blurry, low contrast

### Class Formula (1:1 round)

Single game skill / class icon, one centered image situation, 1:1 fully round composition,
on a flat neutral dark background (#141414), no margin, to the edges.
strong readable silhouette, clear shapes that stay, shapes from 50% full to over the edges designs & flows.
consistent light, high contrast, crisp
edges, subtle rim light, polished stylized game asset, no text.
skill icon all the way to the edge animated.

Style: Animation, Portrait, Class, class icon, Game Design, Aura
Subject: Class = Monk
Accent color: -   
Mood: Meditative, Wise, Acrobatic, Free, Healed, Strong, Connected

Negative (if unasked for): text, letters, numbers, watermark, signature, frame, border, outer ring,
circular badge, multiple objects, background scenery, clutter, photorealism,
blurry, low contrast

---

Single game skill icon, one centered object only, 1:1 square composition, isolated on a flat neutral dark background (#141414), generous even margin around the subject (~12%), strong readable silhouette, clear shapes that stay legible at 48–64 px, consistent light from the top-left, high contrast, crisp edges, subtle rim light, polished stylized game asset, no text.

Style: digital art, creative, colorful, detailed  
Subject: {SKILL / MOTIF}  
Accent color: -  
Mood: well, upbeat, happy, inspiring (for cooking)  

Negative (if unasked for): text, letters, numbers, watermark, signature, frame, border, outer ring, circular badge, multiple objects, background scenery, clutter, photorealism, blurry, low contrast