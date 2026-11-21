# Algorithmen

Zentraler Zugriffspunkt für Entscheidungs- und Auswahllogik. Hier liegen
**reine Funktionen** – kein Pinia, kein Storage, kein Router, keine
Vue-Abhängigkeit.

## Regeln

- Eingaben kommen als fertige, einfache Objekte vom Aufrufer (Store/Page).
- Ausgaben sind Daten (IDs/Treffer), keine UI und keine Persistenz.
- Zufall immer über injizierbares `rng` (Default `Math.random`).
- Keine Seiteneffekte: gleiche Eingabe + gleicher `rng`-Verlauf = gleiches
  Ergebnis.
- Stores/Pages sammeln Kandidaten, Faktoren und laden Daten; Algorithmen
  entscheiden nur.

## Vorschläge

- `suggestSkills({skills, mode, count, rng, now})`
  - `mode: 'focus'`: Gewicht = `focusTier` (3 Primär, 2 Sekundär,
    1 Beobachten); 0 wird ausgeschlossen.
  - `mode: 'recent'`: Gewicht aus letzter Nutzung; ohne Historie Fallback
    auf Fokus.
- `suggestWorkouts({templates, mode, count, rng, now})`
  - Erledigte Templates werden immer ausgeschlossen.
  - `mode: 'period'`: weekly > daily > session, plus mindestens ein
    Session-Vorschlag wenn verfügbar.
  - `mode: 'recent'`: Gewicht aus letzter Nutzung; Fallback auf Periode.

Default für beide: 3 Vorschläge, Maximum 5.
