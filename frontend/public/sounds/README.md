# Questline-Sounds

Hier liegen die optionalen Audio-Dateien für den Questline-Narrator.
Sie werden als `/sounds/<datei>` ausgeliefert (public-Ordner, kein Build-Hash).

## Vorhandene Dateien

| Datei | Verwendung | Einstellung |
|---|---|---|
| `Moments (RLG Intro).mp3` | Intro-/Quest-Song | pro Questline im Edit-Dialog (einmal oder Loop) |
| `RLG Next Button Sound.wav` | Sound beim nächsten Text | global über das Zahnrad der Questlines-Page |

Die Registry (`src/data/questlines/questlineSounds.js`) nutzt die
URL-codierten Pfade (`%20` für Leerzeichen).

## Hinweise

- Beide Sounds sind optional und standardmäßig **aus**.
- Bei fehlenden Dateien bleibt die App funktionsfähig; es wird nur kein
  Ton abgespielt.
- Browser blockieren Autoplay ohne Nutzer-Interaktion. Beim manuellen
  Start (Start-Button) funktioniert der Intro-Sound direkt; beim
  App-Open-Trigger wird er nach der ersten Interaktion nachgeholt.
- Der Next-Sound wird beim Öffnen des Narrators vorgeladen. Die WAV-Datei
  ist mit ~3 MB recht groß; für den mobilen Einsatz wäre eine kurze
  MP3-/OGG-Version (< 200 KB) deutlich besser. Der Intro-Song (~6 MB)
  wird erst beim Quest-Start geladen.
- Andere Dateinamen: Pfad in `src/data/questlines/questlineSounds.js`
  anpassen (Leerzeichen als `%20`).

