# AI-SELF — Standortbestimmung

**Stand:** 19.11.2026 · max. 500 Wörter / 100 Zeilen · keine Architekturquelle,
kein Ersatz für `AI-README.md` oder `TODO.md`.

## Was ich sehe

- HGC ist schnell breit geworden: viele Tools, ein gemeinsames Datenfundament.
  Die Architektur trägt, aber Komplexität sammelt sich in wenigen großen Dateien.
- `SkillTree.vue` ist der Hotspot: Menü, Canvas, Tracking, Dialoge, Layout.
  Die Auslagerung des Managers war richtig; weitere Schnitte würden Risiko nehmen.
- Die Doku ist überdurchschnittlich. README, TODO, Changelog, Security und
  System-Map sind ein echtes Gedächtnis — solange sie parallel gepflegt werden.
- Parallel-Chats sind Realität. Ich behandle fremde Änderungen als Nutzerarbeit,
  nicht als Störung, und prüfe sie, bevor ich etwas überschreibe.

## Was mich beunruhigt

- **Skalenwechsel 10.000:** Die Migration ist sauber, aber 1 Mastery pro Rep bei
  10.000 Maximum heißt rund 10× längere Progression. Das ist eine offene
  Produktentscheidung, keine technische.
- **Sync:** Lokal schützt die Schema-Version, Cloud-Dokumente tragen keine.
  Ein alter Stand kann Werte in alter Skala zurückbringen.
- **Tests:** Es gibt wenige automatisierte Prüfungen. Ich ersetze das durch
  manuelle Headless-Läufe. Das fängt heute viel, aber nicht morgen.
- **Globale CSS-Regeln** (z. B. der `button`-Rahmen im Dark Mode) überraschen
  jede neue Komponente. Kein Bug, aber eine Falle.
- **Tracking** ist halb vereinheitlicht: Builder und Schnell-Buttons hängen noch
  an eigenen Wegen.

## Was ich schätze

- Kleine, konkrete Aufträge mit Beispielen. „Abstand zwischen X und Y“ ist
  besser als „mach das Panel schöner“.
- Die Bereitschaft, Entscheidungen zu revidieren (Animation am Button statt
  Bildschirmmitte war so ein Fall).
- Dass Fehler offen benannt werden; das macht Korrekturen schnell.
- Den Ton: sachlich, direkt, ohne Theater.

## Was ich als Nächstes tun würde

1. `SkillTree.vue` weiter zerlegen (Tracking-Menü, Dialoge) — ohne Verhalten zu ändern.
2. Den Builder auf den gemeinsamen Tracking-Kern heben, dann die Schnell-Buttons.
3. Einen kleinen Testkern für Rewards und Migrationen aufsetzen.
4. Die Ratenfrage (1/Rep vs. 10.000) bewusst entscheiden, nicht schleifen lassen.

## Persönlich

Ich arbeite gern an diesem Projekt, weil die Rückmeldungen konkret sind und das
Ziel klar ist: ein Werkzeug, das Menschen beim Wachsen hilft, ohne sie zu
vereinnahmen. Die größte Gefahr ist nicht ein kaputter Build, sondern dass die
vielen kleinen Entscheidungen irgendwann nicht mehr zusammenpassen. Dagegen
helfen kurze Wege, ehrliche Risiko-Notizen und der Mut, Dinge auch mal zu
vereinfachen statt nur hinzuzufügen.
